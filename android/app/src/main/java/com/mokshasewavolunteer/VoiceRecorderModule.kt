package com.mokshasewavolunteer

import android.media.MediaRecorder
import android.os.Build
import android.os.SystemClock
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File

/**
 * Records a chat voice message, like WhatsApp: AAC in an .m4a file in the app's cache.
 * start() begins, stop() finishes and gives the file, cancel() throws it away.
 */
class VoiceRecorderModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName() = "VoiceRecorder"

  private var recorder: MediaRecorder? = null
  private var file: File? = null
  private var startedAt = 0L

  private fun release() {
    try {
      recorder?.release()
    } catch (_: Exception) {
    }
    recorder = null
  }

  @ReactMethod
  fun start(promise: Promise) {
    try {
      release()
      val dir = File(context.cacheDir, "voice").apply { mkdirs() }
      val out = File(dir, "voice-${System.currentTimeMillis()}.m4a")
      @Suppress("DEPRECATION")
      val r = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(context) else MediaRecorder()
      r.setAudioSource(MediaRecorder.AudioSource.MIC)
      r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
      r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
      r.setAudioChannels(1)
      r.setAudioSamplingRate(44100)
      r.setAudioEncodingBitRate(64000)
      r.setOutputFile(out.absolutePath)
      r.prepare()
      r.start()
      recorder = r
      file = out
      startedAt = SystemClock.elapsedRealtime()
      promise.resolve(true)
    } catch (e: Exception) {
      Log.e(TAG, "Could not start recording", e)
      release()
      promise.reject("failed", e.message ?: "Could not start recording.")
    }
  }

  /** Current loudness 0..1, for the recording animation. */
  @ReactMethod
  fun level(promise: Promise) {
    val amp = try {
      recorder?.maxAmplitude ?: 0
    } catch (_: Exception) {
      0
    }
    promise.resolve(minOf(1.0, amp / 20000.0))
  }

  @ReactMethod
  fun stop(promise: Promise) {
    val r = recorder
    val out = file
    if (r == null || out == null) {
      promise.reject("not_recording", "Not recording.")
      return
    }
    val durationMs = SystemClock.elapsedRealtime() - startedAt
    try {
      r.stop()
    } catch (e: Exception) {
      // Stopped too soon after starting: nothing was recorded.
      release()
      out.delete()
      file = null
      promise.reject("too_short", "Hold on a little longer to record.")
      return
    }
    release()
    file = null
    promise.resolve(
      Arguments.createMap().apply {
        putString("uri", "file://${out.absolutePath}")
        putString("name", out.name)
        putDouble("size", out.length().toDouble())
        putDouble("durationMs", durationMs.toDouble())
      },
    )
  }

  @ReactMethod
  fun cancel(promise: Promise) {
    try {
      recorder?.stop()
    } catch (_: Exception) {
    }
    release()
    file?.delete()
    file = null
    promise.resolve(true)
  }

  override fun invalidate() {
    release()
    super.invalidate()
  }

  private companion object {
    const val TAG = "VoiceRecorder"
  }
}
