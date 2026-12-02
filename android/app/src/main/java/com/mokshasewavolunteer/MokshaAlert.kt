package com.mokshasewavolunteer

import android.app.Activity
import android.app.Application
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import org.json.JSONObject

/**
 * Native alert for a push notification that arrives while the app is not on screen (data-only
 * FCM message with moksha_alert=1, see backend pushNotification.service.ts):
 * - phone locked / screen off: full-screen popup over the lock screen (MokshaAlertActivity)
 * - phone in use + "Display over other apps" allowed: the popup drawn over whatever app is open
 * - otherwise: heads-up notification
 * In every case the chime rings and the notification stays in the tray (MokshaAlertService) until
 * the person taps "View Details" (or the notification): there is no dismiss. That opens the app and
 * leaves the notification data for JS (consumePendingAction).
 */
object MokshaAlert {
  /** Heads-up channel, used with the full-screen popup. The tone is played by MokshaAlertPlayer. */
  const val CHANNEL_POPUP = "moksha_alert_popup"
  /** Tray-only channel, used while the overlay popup is already on screen. */
  const val CHANNEL_QUIET = "moksha_alert_tray"

  const val EXTRA_DATA = "moksha_alert_data"
  const val EXTRA_NOTIFICATION_ID = "moksha_alert_notification_id"
  private const val PREFS = "moksha_alert"
  private const val KEY_PENDING = "pending_action"

  data class Content(val title: String, val body: String, val category: String, val json: String)

  private val CATEGORY_LABELS = mapOf("tasks" to "Task Update", "messages" to "New Message", "system" to "System Alert")

  fun contentFrom(data: Map<String, String>): Content {
    val json = JSONObject()
    data.forEach { (k, v) -> json.put(k, v) }
    return Content(
      title = data["title"]?.takeIf { it.isNotBlank() } ?: "Moksha Sewa Volunteer Update",
      body = data["body"].orEmpty(),
      category = data["badge"]?.takeIf { it.isNotBlank() } ?: CATEGORY_LABELS[data["category"]] ?: "New Alert",
      json = json.toString(),
    )
  }

  fun contentFrom(json: String): Content {
    val o = JSONObject(json)
    val map = o.keys().asSequence().associateWith { o.optString(it) }
    return contentFrom(map)
  }

  // ---- Is the React app on screen? (then JS shows its own popup) ---------------------------

  private var startedActivities = 0
  val isAppVisible: Boolean get() = startedActivities > 0

  fun trackAppVisibility(app: Application) {
    app.registerActivityLifecycleCallbacks(object : Application.ActivityLifecycleCallbacks {
      override fun onActivityStarted(activity: Activity) {
        if (activity is MainActivity) startedActivities++
      }
      override fun onActivityStopped(activity: Activity) {
        if (activity is MainActivity) startedActivities = maxOf(0, startedActivities - 1)
      }
      override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}
      override fun onActivityResumed(activity: Activity) {}
      override fun onActivityPaused(activity: Activity) {}
      override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
      override fun onActivityDestroyed(activity: Activity) {}
    })
  }

  // ---- Channels ---------------------------------------------------------------------------

  fun createChannels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val popup = NotificationChannel(CHANNEL_POPUP, "Moksha Sewa task alerts", NotificationManager.IMPORTANCE_HIGH).apply {
      description = "Pop-up alert with alarm tone for task assignments and case updates"
      setSound(null, null)
      enableVibration(false)
      enableLights(true)
      lightColor = Color.parseColor("#D9A21B")
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      setShowBadge(true)
    }
    val quiet = NotificationChannel(CHANNEL_QUIET, "Moksha Sewa alert history", NotificationManager.IMPORTANCE_LOW).apply {
      description = "Alerts already shown as a pop-up"
      setShowBadge(true)
    }
    manager.createNotificationChannel(popup)
    manager.createNotificationChannel(quiet)
  }

  // ---- Showing an alert -------------------------------------------------------------------

  fun show(context: Context, data: Map<String, String>, messageId: String?) {
    val ctx = context.applicationContext
    val content = contentFrom(data)
    val notificationId = (messageId ?: System.currentTimeMillis().toString()).hashCode()
    val keyguard = ctx.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
    val power = ctx.getSystemService(Context.POWER_SERVICE) as PowerManager
    val locked = keyguard.isKeyguardLocked || !power.isInteractive
    val useOverlay = !locked && Settings.canDrawOverlays(ctx)

    if (!MokshaAlertService.start(ctx, content, notificationId, fullScreen = !useOverlay)) {
      (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager)
        .notify(notificationId, buildNotification(ctx, content, notificationId, fullScreen = !useOverlay))
      MokshaAlertPlayer.start(ctx)
    }
    if (useOverlay) {
      MokshaAlertOverlay.show(ctx, content, notificationId)
    }
  }

  /** The tray notification of an alert; stays (ongoing) until the person opens it. */
  fun buildNotification(ctx: Context, content: Content, id: Int, fullScreen: Boolean): Notification {
    val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    val openApp = PendingIntent.getActivity(ctx, id, appIntent(ctx, content.json, id), piFlags)
    val repost = PendingIntent.getService(
      ctx, id + 2, Intent(ctx, MokshaAlertService::class.java).setAction(MokshaAlertService.ACTION_REPOST), piFlags,
    )
    val builder = NotificationCompat.Builder(ctx, if (fullScreen) CHANNEL_POPUP else CHANNEL_QUIET)
      .setSmallIcon(R.drawable.ic_stat_notification)
      .setColor(Color.parseColor("#0E2B66"))
      .setContentTitle(content.title)
      .setContentText(content.body)
      .setStyle(NotificationCompat.BigTextStyle().bigText(content.body))
      .setSubText(content.category)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(if (fullScreen) NotificationCompat.PRIORITY_MAX else NotificationCompat.PRIORITY_LOW)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setAutoCancel(false)
      .setContentIntent(openApp)
      .setDeleteIntent(repost)
    // No setSilent() on the popup: Android suppresses the full-screen intent of a "silent"
    // notification. The popup channel has no sound of its own; MokshaAlertPlayer plays the chime.
    if (!fullScreen) builder.setSilent(true)
    if (fullScreen) {
      val popup = Intent(ctx, MokshaAlertActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION
        putExtra(EXTRA_DATA, content.json)
        putExtra(EXTRA_NOTIFICATION_ID, id)
      }
      builder.setFullScreenIntent(PendingIntent.getActivity(ctx, id + 1, popup, piFlags), true)
    }
    return builder.build().apply { flags = flags or Notification.FLAG_NO_CLEAR }
  }

  fun appIntent(ctx: Context, json: String?, notificationId: Int): Intent =
    Intent(ctx, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
      json?.let { putExtra(EXTRA_DATA, it) }
      putExtra(EXTRA_NOTIFICATION_ID, notificationId)
    }

  /** "View Details" was tapped: closes the popup wherever it is, stops the chime, clears the tray. */
  fun finish(ctx: Context, notificationId: Int) {
    MokshaAlertService.stop(ctx)
    MokshaAlertPlayer.stop()
    MokshaAlertOverlay.dismiss()
    (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(notificationId)
  }

  /** "View Details": open the app on this notification. */
  fun openApp(ctx: Context, content: Content, notificationId: Int) {
    // Start the app while the popup is still on screen: Android 15+ only lets an app with
    // "Display over other apps" open an activity from the background while its window is visible.
    try {
      ctx.startActivity(appIntent(ctx, content.json, notificationId))
    } catch (e: Exception) {
      android.util.Log.w("MokshaAlert", "Could not open the app", e)
    }
    finish(ctx, notificationId)
  }

  // ---- Hand-off to JS ---------------------------------------------------------------------

  /**
   * MainActivity got an intent from an alert (View Details or a tap on the tray notification):
   * closes the alert and, when [keepForJs], leaves its data for JS (consumePendingAction). A newly
   * created MainActivity hands the data to JS as a launch option instead.
   */
  fun handleAppIntent(ctx: Context, intent: Intent?, keepForJs: Boolean) {
    val json = intent?.getStringExtra(EXTRA_DATA) ?: return
    intent.removeExtra(EXTRA_DATA)
    finish(ctx, intent.getIntExtra(EXTRA_NOTIFICATION_ID, 0))
    val prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
    if (keepForJs) prefs.putString(KEY_PENDING, json) else prefs.remove(KEY_PENDING)
    prefs.apply()
  }

  fun consumePendingAction(ctx: Context): String? {
    val prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val json = prefs.getString(KEY_PENDING, null)
    if (json != null) prefs.edit().remove(KEY_PENDING).apply()
    return json
  }
}

/** The popup drawn over other apps while the phone is in use (needs "Display over other apps"). */
object MokshaAlertOverlay {
  private var view: MokshaAlertView? = null

  fun show(ctx: Context, content: MokshaAlert.Content, notificationId: Int) {
    dismiss()
    val wm = ctx.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    val alert = MokshaAlertView(ctx, onView = { MokshaAlert.openApp(ctx, content, notificationId) })
    alert.bind(content)
    val type =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      type,
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
      PixelFormat.TRANSLUCENT,
    )
    try {
      wm.addView(alert.root, params)
      alert.startAnimations()
      view = alert
    } catch (e: Exception) {
      android.util.Log.w("MokshaAlertOverlay", "Could not show overlay", e)
    }
  }

  fun dismiss() {
    val alert = view ?: return
    view = null
    alert.stopAnimations()
    try {
      (alert.root.context.getSystemService(Context.WINDOW_SERVICE) as WindowManager).removeView(alert.root)
    } catch (_: Exception) {
    }
  }
}
