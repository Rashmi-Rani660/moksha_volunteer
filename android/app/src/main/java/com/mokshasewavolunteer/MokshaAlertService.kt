package com.mokshasewavolunteer

import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.content.ContextCompat

/**
 * Keeps an alert ringing until the person taps "View Details": a foreground service whose
 * notification is the alert itself (stays in the tray, comes back if swiped away) and which plays
 * the chime (MokshaAlertPlayer). Without it Android would stop the sound once the app is in the
 * background. Stopped by MokshaAlert.finish().
 */
class MokshaAlertService : Service() {

  private var json: String? = null
  private var notificationId = 0
  private var fullScreen = true

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_REPOST -> {
        // The tray notification was swiped away while the alert is still unanswered: show it again.
        json?.let { notify(MokshaAlert.contentFrom(it)) }
        return START_NOT_STICKY
      }
      ACTION_SHOW -> {
        val data = intent.getStringExtra(MokshaAlert.EXTRA_DATA) ?: return stop()
        // A newer alert replaces the one ringing now.
        json?.let { (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).cancel(notificationId) }
        json = data
        notificationId = intent.getIntExtra(MokshaAlert.EXTRA_NOTIFICATION_ID, 0)
        fullScreen = intent.getBooleanExtra(EXTRA_FULL_SCREEN, true)
        val notification = MokshaAlert.buildNotification(this, MokshaAlert.contentFrom(data), notificationId, fullScreen)
        try {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(notificationId, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
          } else {
            startForeground(notificationId, notification)
          }
        } catch (e: Exception) {
          // Android refused a foreground service: still show the alert and ring.
          Log.w(TAG, "startForeground failed", e)
          (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).notify(notificationId, notification)
        }
        MokshaAlertPlayer.start(this)
        return START_NOT_STICKY
      }
      else -> return stop()
    }
  }

  private fun notify(content: MokshaAlert.Content) {
    val notification = MokshaAlert.buildNotification(this, content, notificationId, fullScreen = false)
    (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).notify(notificationId, notification)
  }

  private fun stop(): Int {
    stopSelf()
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    MokshaAlertPlayer.stop()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      stopForeground(STOP_FOREGROUND_REMOVE)
    } else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
    json = null
    super.onDestroy()
  }

  companion object {
    private const val TAG = "MokshaAlertService"
    const val ACTION_SHOW = "com.mokshasewavolunteer.alert.SHOW"
    const val ACTION_REPOST = "com.mokshasewavolunteer.alert.REPOST"
    const val EXTRA_FULL_SCREEN = "moksha_alert_full_screen"

    fun start(ctx: Context, content: MokshaAlert.Content, notificationId: Int, fullScreen: Boolean): Boolean =
      try {
        val intent = Intent(ctx, MokshaAlertService::class.java).apply {
          action = ACTION_SHOW
          putExtra(MokshaAlert.EXTRA_DATA, content.json)
          putExtra(MokshaAlert.EXTRA_NOTIFICATION_ID, notificationId)
          putExtra(EXTRA_FULL_SCREEN, fullScreen)
        }
        ContextCompat.startForegroundService(ctx, intent)
        true
      } catch (e: Exception) {
        Log.w(TAG, "Could not start the alert service", e)
        false
      }

    fun stop(ctx: Context) {
      ctx.stopService(Intent(ctx, MokshaAlertService::class.java))
    }
  }
}
