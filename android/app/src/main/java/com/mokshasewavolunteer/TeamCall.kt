package com.mokshasewavolunteer

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * Team audio calls (WebRTC in JS, see src/features/calling): the Android side of a call that the app
 * cannot draw itself — the incoming-call notification (Answer / Decline, ringtone, over the lock
 * screen, also when the app is closed), the missed-call notification, and handing a tapped action
 * to JS. Pushes arrive in CallPushReceiver; audio routing is in TeamCallModule; the ongoing call's
 * notification keeps the microphone alive in TeamCallService.
 */
object TeamCall {
  private const val TAG = "TeamCall"
  const val CHANNEL_INCOMING = "team_calls_incoming"
  const val CHANNEL_ONGOING = "team_calls_ongoing"
  const val CHANNEL_MISSED = "team_calls_missed"

  const val EXTRA_ACTION = "team_call_action"
  const val EXTRA_DATA = "team_call_data"

  const val ACTION_DECLINE = "com.mokshasewavolunteer.TEAM_CALL_DECLINE"
  const val ACTION_HANGUP = "com.mokshasewavolunteer.TEAM_CALL_HANGUP"

  private const val PREFS = "team_calls"
  private const val NOTIFY_BASE = 52_000

  /** Calls already shown or finished here, so a late or repeated push does not ring again */
  private val seen = LinkedHashSet<String>()
  private val ended = LinkedHashSet<String>()

  /** A tapped Answer / the full-screen call screen, waiting for JS to pick it up */
  @Volatile var pendingAction: JSONObject? = null

  /** Set while the React app runs: JS hears notification taps at once */
  @Volatile var emitter: ((String, JSONObject) -> Unit)? = null

  fun notificationId(callId: String) = NOTIFY_BASE + (callId.hashCode() and 0x0FFF)
  private fun missedId(callId: String) = NOTIFY_BASE + 0x1000 + (callId.hashCode() and 0x0FFF)

  private fun remember(set: LinkedHashSet<String>, callId: String) {
    synchronized(set) {
      set.add(callId)
      while (set.size > 50) set.remove(set.first())
    }
  }

  private fun has(set: LinkedHashSet<String>, callId: String) = synchronized(set) { set.contains(callId) }

  // ---- settings JS gives us (the API address for Decline from a closed app) -------------------

  fun configure(ctx: Context, apiBase: String) {
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("apiBase", apiBase.trimEnd('/')).apply()
  }

  private fun apiBase(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("apiBase", null)

  /** scheme://host[:port] of the API, for photos given as a server path */
  fun apiOrigin(ctx: Context): String? = apiBase(ctx)?.let { runCatching { URL(it) }.getOrNull() }?.let { u ->
    "${u.protocol}://${u.host}" + (if (u.port != -1) ":${u.port}" else "")
  }

  /** The words of the native call screen / notification in the language chosen in the app */
  data class Texts(
    val incoming: String, val accept: String, val decline: String, val appCall: String,
    val staff: String, val volunteer: String, val teamMember: String,
  )

  fun saveTexts(ctx: Context, texts: Map<String, String>) {
    val edit = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
    texts.forEach { (key, value) -> if (value.isNotBlank()) edit.putString("text_$key", value) }
    edit.apply()
  }

  fun texts(ctx: Context): Texts {
    val prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    fun t(key: String, fallback: String) = prefs.getString("text_$key", null) ?: fallback
    return Texts(
      incoming = t("incoming", "Incoming Audio Call"),
      accept = t("accept", "Accept"),
      decline = t("decline", "Decline"),
      appCall = t("appCall", "Moksha Sewa • Audio Call"),
      staff = t("staff", "Staff"),
      volunteer = t("volunteer", "Volunteer"),
      teamMember = t("teamMember", "Team member"),
    )
  }

  // ---- channels ------------------------------------------------------------------------------

  fun createChannels(ctx: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = ctx.getSystemService(NotificationManager::class.java)
    val ringtone = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
    val ringAttrs = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL_INCOMING, "Incoming team calls", NotificationManager.IMPORTANCE_HIGH).apply {
        description = "Audio calls from staff and volunteers"
        setSound(ringtone, ringAttrs)
        enableVibration(true)
        vibrationPattern = longArrayOf(0, 900, 700, 900, 700)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        setBypassDnd(false)
      }
    )
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL_ONGOING, "Ongoing team call", NotificationManager.IMPORTANCE_LOW).apply {
        description = "Shown while you are on a call"
        setSound(null, null)
        enableVibration(false)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      }
    )
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL_MISSED, "Missed team calls", NotificationManager.IMPORTANCE_DEFAULT).apply {
        description = "Calls you did not answer"
        lockscreenVisibility = Notification.VISIBILITY_PRIVATE
      }
    )
  }

  // ---- incoming call -------------------------------------------------------------------------

  private fun appIntent(ctx: Context, action: String, data: JSONObject, requestCode: Int): PendingIntent {
    val intent = Intent(ctx, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
      putExtra(EXTRA_ACTION, action)
      putExtra(EXTRA_DATA, data.toString())
    }
    return PendingIntent.getActivity(ctx, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  /**
   * Rings: a call-style notification with Answer / Decline and the ringtone (insistent: it keeps
   * ringing until answered, declined or taken away). On a locked phone it opens the app's call
   * screen full-screen. Shown once per call, and never after the call's ring time.
   */
  fun showIncoming(ctx: Context, data: Map<String, String>) {
    val callId = data["callId"] ?: return
    if (has(seen, callId) || has(ended, callId)) return
    val expiresAt = data["expiresAt"]?.toLongOrNull() ?: (System.currentTimeMillis() + 45_000)
    val left = expiresAt - System.currentTimeMillis()
    if (left <= 1000) return
    if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) return
    remember(seen, callId)

    val json = JSONObject(data as Map<*, *>)
    val id = notificationId(callId)
    val texts = texts(ctx)
    val name = data["callerName"]?.takeIf { it.isNotBlank() } ?: texts.teamMember
    val role = if (data["callerRole"] == "volunteer") texts.volunteer else texts.staff
    val detail = data["callerDetail"]?.takeIf { it.isNotBlank() }
    val caller = Person.Builder().setName(name).setImportant(true).build()

    val open = appIntent(ctx, "open", json, id)
    // Locked / screen off: the native call screen (shows at once, does not wait for the React app)
    val screen = PendingIntent.getActivity(
      ctx,
      id + 3,
      Intent(ctx, IncomingCallActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION
        putExtra(EXTRA_DATA, json.toString())
      },
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val answer = appIntent(ctx, "accept", json, id + 1)
    val decline = PendingIntent.getBroadcast(
      ctx,
      id + 2,
      Intent(ctx, CallActionReceiver::class.java).apply {
        action = ACTION_DECLINE
        putExtra(EXTRA_DATA, json.toString())
      },
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val builder = NotificationCompat.Builder(ctx, CHANNEL_INCOMING)
      .setSmallIcon(R.drawable.ic_stat_notification)
      .setColor(ctx.getColor(R.color.notification_accent))
      .setContentTitle(name)
      .setContentText(listOfNotNull(texts.incoming, role, detail).joinToString(" • "))
      .setCategory(NotificationCompat.CATEGORY_CALL)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setAutoCancel(false)
      .setTimeoutAfter(left)
      .setContentIntent(open)
      .setFullScreenIntent(screen, true)
      .setStyle(NotificationCompat.CallStyle.forIncomingCall(caller, decline, answer))
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      builder.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE))
    }
    val notification = builder.build().apply { flags = flags or Notification.FLAG_INSISTENT }
    try {
      NotificationManagerCompat.from(ctx).notify(id, notification)
    } catch (e: SecurityException) {
      Log.w(TAG, "No permission to show the call notification", e)
    }
  }

  fun dismissIncoming(ctx: Context, callId: String) {
    NotificationManagerCompat.from(ctx).cancel(notificationId(callId))
    IncomingCallActivity.close(callId)
  }

  /** Still ringing here: not answered, declined or ended on this phone */
  fun isRinging(ctx: Context, callId: String) = !has(ended, callId)

  /** Accept on the native call screen: the app's call screen opens (over the lock screen) and answers */
  fun answer(ctx: Context, data: JSONObject) {
    val callId = data.optString("callId")
    if (callId.isEmpty()) return
    remember(ended, callId) // no second ring / screen for this call
    NotificationManagerCompat.from(ctx).cancel(notificationId(callId))
    val intent = Intent(ctx, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
      putExtra(EXTRA_ACTION, "accept")
      putExtra(EXTRA_DATA, data.toString())
    }
    ctx.startActivity(intent)
  }

  /**
   * Decline (native call screen or the notification's button): stop ringing, tell the running app
   * (its socket rejects) and the server (with the push's one-time token, works with the app closed).
   */
  fun decline(ctx: Context, data: JSONObject, done: (() -> Unit)?) {
    val callId = data.optString("callId")
    if (callId.isEmpty()) {
      done?.invoke()
      return
    }
    endIncoming(ctx, callId)
    emitter?.invoke("decline", JSONObject().put("callId", callId))
    postCallAction(ctx, callId, data.optString("actionToken"), "decline", done)
  }

  /** The call is over: stop ringing and never show it again */
  fun endIncoming(ctx: Context, callId: String) {
    remember(ended, callId)
    dismissIncoming(ctx, callId)
  }

  fun showMissed(ctx: Context, callId: String, callerName: String) {
    if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) return
    val data = JSONObject().put("callId", callId)
    val notification = NotificationCompat.Builder(ctx, CHANNEL_MISSED)
      .setSmallIcon(R.drawable.ic_stat_notification)
      .setColor(ctx.getColor(R.color.notification_accent))
      .setContentTitle("Missed call")
      .setContentText(if (callerName.isNotBlank()) "$callerName called you" else "You missed a team call")
      .setCategory(NotificationCompat.CATEGORY_MISSED_CALL)
      .setAutoCancel(true)
      .setContentIntent(appIntent(ctx, "history", data, missedId(callId)))
      .build()
    try {
      NotificationManagerCompat.from(ctx).notify(missedId(callId), notification)
    } catch (e: SecurityException) {
      Log.w(TAG, "No permission to show the missed call notification", e)
    }
  }

  // ---- from a notification tap to JS ------------------------------------------------------------

  /** MainActivity got an intent: a call's Answer / full-screen screen / missed call opens the app */
  fun handleAppIntent(activity: Activity, intent: Intent?) {
    val action = intent?.getStringExtra(EXTRA_ACTION) ?: return
    val data = intent.getStringExtra(EXTRA_DATA)?.let { runCatching { JSONObject(it) }.getOrNull() } ?: JSONObject()
    intent.removeExtra(EXTRA_ACTION)
    intent.removeExtra(EXTRA_DATA)
    data.put("action", action)
    if (action == "open" || action == "accept") {
      // Over the lock screen, screen on: the call screen is what the person sees
      showOverLockScreen(activity, true)
      data.optString("callId").takeIf { it.isNotEmpty() }?.let { if (action == "accept") dismissIncoming(activity, it) }
    }
    pendingAction = data
    emitter?.invoke("action", data)
  }

  fun consumePendingAction(): JSONObject? {
    val action = pendingAction
    pendingAction = null
    return action
  }

  fun showOverLockScreen(activity: Activity, show: Boolean) {
    activity.runOnUiThread {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
        activity.setShowWhenLocked(show)
        activity.setTurnScreenOn(show)
      } else {
        @Suppress("DEPRECATION")
        val flags = android.view.WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or android.view.WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        if (show) activity.window.addFlags(flags) else activity.window.clearFlags(flags)
      }
    }
  }

  // ---- tiny HTTP calls that work without the React app (Decline, "ringing") ---------------------

  /** POST {apiBase}/team-calls/{callId}/{what} with the call's one-time action token */
  fun postCallAction(ctx: Context, callId: String, token: String, what: String, done: (() -> Unit)? = null) {
    val base = apiBase(ctx)
    if (base.isNullOrEmpty() || token.isEmpty() || !callId.matches(Regex("^[0-9a-fA-F-]{36}$"))) {
      done?.invoke()
      return
    }
    thread(name = "team-call-$what") {
      try {
        val connection = (URL("$base/team-calls/$callId/$what").openConnection() as HttpURLConnection).apply {
          requestMethod = "POST"
          connectTimeout = 8000
          readTimeout = 8000
          doOutput = true
          setRequestProperty("Content-Type", "application/json")
        }
        connection.outputStream.use { it.write(JSONObject().put("token", token).toString().toByteArray()) }
        connection.responseCode
        connection.disconnect()
      } catch (e: Exception) {
        Log.w(TAG, "Call $what not sent", e)
      } finally {
        done?.invoke()
      }
    }
  }
}
