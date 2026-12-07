package com.mokshasewavolunteer

import android.app.Application
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentResolver
import android.content.Context
import android.graphics.Color
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.modules.network.OkHttpClientProvider
import java.util.concurrent.TimeUnit
import com.oney.WebRTCModule.WebRTCModuleOptions
import org.webrtc.audio.JavaAudioDeviceModule

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          add(SpeechPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    // React Native's network client waits forever to connect. When one server address of a host
    // (Cloudinary, the API) does not answer on the phone's network, uploads, photos and file
    // downloads then hang; with a time limit per address OkHttp moves on to the next one.
    OkHttpClientProvider.setOkHttpClientFactory {
      OkHttpClientProvider.createClientBuilder(this)
        .connectTimeout(10, TimeUnit.SECONDS)
        .build()
    }
    // WebRTC's microphone, as react-native-webrtc would make it, plus a copy of every 10 ms of it
    // to the call recorder (it only keeps them while a call is being recorded)
    WebRTCModuleOptions.getInstance().audioDeviceModule = JavaAudioDeviceModule.builder(this)
      .setEnableVolumeLogger(false)
      .setSamplesReadyCallback(TeamCallRecorder)
      .createAudioDeviceModule()
    loadReactNative(this)
    createNotificationChannel()
    MokshaAlert.createChannels(this)
    TeamCall.createChannels(this)
    MokshaAlert.trackAppVisibility(this)
  }

  /**
   * Channel the backend's push notifications are sent on (see pushNotification.service.ts):
   * heads-up popup, the Moksha Sewa alert chime, a firm vibration pattern and the gold LED.
   * Android fixes a channel's sound once it exists, so a new sound needs a new channel id;
   * the old "moksha_notifications" channel (default sound) is removed.
   */
  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    manager.deleteNotificationChannel("moksha_notifications")
    val sound = Uri.parse("${ContentResolver.SCHEME_ANDROID_RESOURCE}://$packageName/${R.raw.moksha_alert}")
    val attributes = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_NOTIFICATION)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    val channel = NotificationChannel(
      ALERT_CHANNEL_ID,
      "Moksha Sewa alerts",
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = "Task assignments, case updates and alerts"
      setSound(sound, attributes)
      enableVibration(true)
      vibrationPattern = MokshaAlertPlayer.VIBRATION
      enableLights(true)
      lightColor = Color.parseColor("#D9A21B")
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      setShowBadge(true)
    }
    manager.createNotificationChannel(channel)
  }

  companion object {
    const val ALERT_CHANNEL_ID = "moksha_alerts"
  }
}
