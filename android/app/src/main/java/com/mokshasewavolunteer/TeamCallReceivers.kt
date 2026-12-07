package com.mokshasewavolunteer

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONObject

/**
 * Gets every FCM message next to React Native Firebase's own receiver (like MokshaAlertReceiver).
 * A team call push (team_call=1, data-only, high priority) rings natively when the app is not on
 * screen — in the background or closed; while the app is open its socket already shows the call.
 *   event=incoming  ring (TeamCall.showIncoming) and tell the server this phone is ringing
 *   event=end       stop ringing; an unanswered call becomes a missed-call notification
 */
class CallPushReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val extras = intent.extras ?: return
    val messageType = intent.getStringExtra("message_type")
    if (messageType != null && messageType != "gcm") return
    if (intent.getStringExtra("team_call") != "1") return

    val data = extras.keySet()
      .filterNot { it.startsWith("google.") || it.startsWith("gcm.") || it == "from" || it == "collapse_key" }
      .mapNotNull { key -> (extras.get(key) as? String)?.let { key to it } }
      .toMap()
    val callId = data["callId"] ?: return

    when (data["event"]) {
      "incoming" -> {
        if (MokshaAlert.isAppVisible) return
        TeamCall.showIncoming(context, data)
        val token = data["actionToken"].orEmpty()
        if (token.isNotEmpty()) {
          val pending = goAsync()
          TeamCall.postCallAction(context, callId, token, "ringing") { pending.finish() }
        }
      }
      "end" -> {
        TeamCall.endIncoming(context, callId)
        if (data["missed"] == "1" && !MokshaAlert.isAppVisible) {
          TeamCall.showMissed(context, callId, data["callerName"].orEmpty())
        }
      }
    }
  }
}

/** Decline on the incoming-call notification, and Hang up on the ongoing call's notification. */
class CallActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val data = intent.getStringExtra(TeamCall.EXTRA_DATA)?.let { runCatching { JSONObject(it) }.getOrNull() } ?: return
    val callId = data.optString("callId")
    if (callId.isEmpty()) return
    when (intent.action) {
      TeamCall.ACTION_DECLINE -> {
        // Works with the app closed too: the push's one-time token proves it is this phone's call
        val pending = goAsync()
        TeamCall.decline(context, data) { pending.finish() }
      }
      TeamCall.ACTION_HANGUP -> {
        // Only an app that is running has an ongoing call: JS hangs up over its socket
        TeamCall.emitter?.invoke("hangup", JSONObject().put("callId", callId))
        if (TeamCall.emitter == null) TeamCallService.stop(context)
      }
    }
  }
}
