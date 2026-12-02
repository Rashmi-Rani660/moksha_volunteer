package com.mokshasewavolunteer

import android.content.ContentResolver
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log

/**
 * Alert for a new Moksha Sewa notification: the soft bell chime (res/raw/moksha_alarm) on the
 * alarm stream with a gentle vibration, repeating until the person taps "View Details" (stop()).
 * The alarm stream is not muted by silent / vibrate mode, so the alert is always heard.
 * While the app is not on screen it plays inside MokshaAlertService (a foreground service), so
 * Android keeps it ringing.
 */
object MokshaAlertPlayer {
  private const val TAG = "MokshaAlertPlayer"

  /** Off / on pairs in ms, repeated while the alert rings. */
  val VIBRATION = longArrayOf(0, 250, 180, 250, 3000)

  private var player: MediaPlayer? = null
  private var vibrator: Vibrator? = null
  private var audioManager: AudioManager? = null
  private var focusRequest: AudioFocusRequest? = null

  private val attributes: AudioAttributes =
    AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

  @Synchronized
  fun start(context: Context) {
    stop()
    val ctx = context.applicationContext
    val am = ctx.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    audioManager = am
    vibrate(ctx)
    try {
      requestFocus(am)
      val uri = Uri.parse("${ContentResolver.SCHEME_ANDROID_RESOURCE}://${ctx.packageName}/${R.raw.moksha_alarm}")
      player = MediaPlayer().apply {
        setAudioAttributes(attributes)
        setDataSource(ctx, uri)
        isLooping = true
        prepare()
        start()
      }
    } catch (e: Exception) {
      Log.w(TAG, "Could not play alert tone", e)
      player?.release()
      player = null
    }
  }

  @Synchronized
  fun stop() {
    player?.run {
      try {
        if (isPlaying) stop()
      } catch (_: IllegalStateException) {
      }
      release()
    }
    player = null
    vibrator?.cancel()
    vibrator = null
    audioManager?.let { abandonFocus(it) }
  }

  private fun requestFocus(am: AudioManager) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
        .setAudioAttributes(attributes)
        .build()
      focusRequest = request
      am.requestAudioFocus(request)
    } else {
      @Suppress("DEPRECATION")
      am.requestAudioFocus(null, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
    }
  }

  private fun abandonFocus(am: AudioManager) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      focusRequest?.let { am.abandonAudioFocusRequest(it) }
      focusRequest = null
    } else {
      @Suppress("DEPRECATION")
      am.abandonAudioFocus(null)
    }
  }

  private fun vibrate(ctx: Context) {
    val v: Vibrator? =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        (ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        ctx.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
      }
    if (v?.hasVibrator() != true) return
    vibrator = v
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      v.vibrate(VibrationEffect.createWaveform(VIBRATION, 0), attributes)
    } else {
      @Suppress("DEPRECATION")
      v.vibrate(VIBRATION, 0)
    }
  }
}
