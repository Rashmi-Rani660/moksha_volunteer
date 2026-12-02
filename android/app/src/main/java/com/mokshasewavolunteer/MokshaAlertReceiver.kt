package com.mokshasewavolunteer

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Gets every FCM message next to React Native Firebase's own receiver. A data-only alert
 * (moksha_alert=1) that arrives while the app is not on screen is shown natively by MokshaAlert,
 * even when the app was closed; while the app is open the JS popup (InAppNotificationBanner) shows it.
 */
class MokshaAlertReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val extras = intent.extras ?: return
    val messageType = intent.getStringExtra("message_type")
    if (messageType != null && messageType != "gcm") return
    val messageId = intent.getStringExtra("google.message_id") ?: return
    if (intent.getStringExtra("moksha_alert") != "1") return
    if (MokshaAlert.isAppVisible) return

    val data = extras.keySet()
      .filterNot { it.startsWith("google.") || it.startsWith("gcm.") || it == "from" || it == "collapse_key" }
      .mapNotNull { key -> (extras.get(key) as? String)?.let { key to it } }
      .toMap()
    MokshaAlert.show(context, data, messageId)
  }
}
