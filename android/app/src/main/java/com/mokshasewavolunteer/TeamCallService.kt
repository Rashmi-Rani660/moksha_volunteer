package com.mokshasewavolunteer

import android.app.Notification
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject

/**
 * Foreground service for a call that is going on: Android keeps the microphone and the voice
 * working while the app is in the background or the screen is off, and shows the ongoing call
 * (who, the running time, Hang up). Started by JS when a call connects, stopped when it ends.
 */
class TeamCallService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      stopSelfNow()
      return START_NOT_STICKY
    }
    val callId = intent?.getStringExtra("callId").orEmpty()
    val name = intent?.getStringExtra("name").orEmpty()
    val connectedAt = intent?.getLongExtra("connectedAt", 0L) ?: 0L
    val notification = build(this, callId, name, connectedAt)
    try {
      val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else 0
      ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, type)
    } catch (e: Exception) {
      // Android refused a foreground service now (e.g. started from the background): show the call anyway
      Log.w("TeamCall", "Ongoing call service not started", e)
      try {
        NotificationManagerCompat.from(this).notify(NOTIFICATION_ID, notification)
      } catch (_: SecurityException) {
      }
      stopSelf()
    }
    return START_NOT_STICKY
  }

  private fun stopSelfNow() {
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    NotificationManagerCompat.from(this).cancel(NOTIFICATION_ID)
    stopSelf()
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    // The app was swiped away during a call: the call cannot go on without it
    stopSelfNow()
    super.onTaskRemoved(rootIntent)
  }

  companion object {
    const val NOTIFICATION_ID = 52_900
    private const val ACTION_STOP = "stop"

    fun start(ctx: Context, callId: String, name: String, connectedAt: Long) {
      val intent = Intent(ctx, TeamCallService::class.java)
        .putExtra("callId", callId)
        .putExtra("name", name)
        .putExtra("connectedAt", connectedAt)
      try {
        ContextCompat.startForegroundService(ctx, intent)
      } catch (e: Exception) {
        Log.w("TeamCall", "Ongoing call service not started", e)
      }
    }

    fun stop(ctx: Context) {
      try {
        ctx.startService(Intent(ctx, TeamCallService::class.java).setAction(ACTION_STOP))
      } catch (_: Exception) {
        NotificationManagerCompat.from(ctx).cancel(NOTIFICATION_ID)
      }
    }

    private fun build(ctx: Context, callId: String, name: String, connectedAt: Long): Notification {
      val open = PendingIntent.getActivity(
        ctx,
        NOTIFICATION_ID,
        Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      val hangUp = PendingIntent.getBroadcast(
        ctx,
        NOTIFICATION_ID + 1,
        Intent(ctx, CallActionReceiver::class.java).apply {
          action = TeamCall.ACTION_HANGUP
          putExtra(TeamCall.EXTRA_DATA, JSONObject().put("callId", callId).toString())
        },
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      val person = Person.Builder().setName(name.ifBlank { "Team call" }).build()
      val builder = NotificationCompat.Builder(ctx, TeamCall.CHANNEL_ONGOING)
        .setSmallIcon(R.drawable.ic_stat_notification)
        .setColor(ctx.getColor(R.color.notification_accent))
        .setContentTitle(name.ifBlank { "Team call" })
        .setContentText("Moksha Sewa audio call")
        .setCategory(NotificationCompat.CATEGORY_CALL)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setSilent(true)
        .setContentIntent(open)
        .setStyle(NotificationCompat.CallStyle.forOngoingCall(person, hangUp))
      if (connectedAt > 0) builder.setWhen(connectedAt).setUsesChronometer(true).setShowWhen(true)
      return builder.build()
    }
  }
}
