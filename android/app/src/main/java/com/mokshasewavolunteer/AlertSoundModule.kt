package com.mokshasewavolunteer

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * JS side of the Moksha Sewa alert (src/services/notifications/alertSound.ts): the alarm tone for
 * the in-app popup, the permissions that let the popup appear over other apps and the lock screen,
 * and the notification the person chose "View Details" on while the app was closed.
 */
class AlertSoundModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName() = "AlertSound"

  /**
   * Rings until stop(). With the alert's data (JSON) it rings in MokshaAlertService with the alert
   * in the tray, so it keeps ringing if the person leaves the app before tapping View Details.
   */
  @ReactMethod
  fun play(json: String?) {
    if (json == null || !MokshaAlertService.start(context, MokshaAlert.contentFrom(json), json.hashCode(), fullScreen = false)) {
      MokshaAlertPlayer.start(context)
    }
  }

  @ReactMethod
  fun stop() {
    MokshaAlertService.stop(context)
    MokshaAlertPlayer.stop()
  }

  @ReactMethod
  fun getAlertPermissions(promise: Promise) {
    val map = Arguments.createMap()
    map.putBoolean("overlay", Settings.canDrawOverlays(context))
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    map.putBoolean("fullScreen", Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent())
    promise.resolve(map)
  }

  @ReactMethod
  fun openOverlaySettings() {
    openSettings(Settings.ACTION_MANAGE_OVERLAY_PERMISSION)
  }

  @ReactMethod
  fun openFullScreenSettings() {
    if (Build.VERSION.SDK_INT >= 34) openSettings(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT)
  }

  /** JSON of the alert data the app was opened from, or null. Reading it clears it. */
  /** Removes the tray notification with this tag (a team chat's, once that chat has been read). */
  @ReactMethod
  fun cancelNotification(tag: String) {
    (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(tag, 0)
  }

  @ReactMethod
  fun consumePendingAction(promise: Promise) {
    promise.resolve(MokshaAlert.consumePendingAction(context))
  }

  private fun openSettings(action: String) {
    val intent = Intent(action, Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      context.startActivity(intent)
    } catch (_: Exception) {
      context.startActivity(
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }
  }

  override fun invalidate() {
    // The alert keeps ringing (MokshaAlertService) until View Details, even if JS goes away.
    super.invalidate()
  }
}
