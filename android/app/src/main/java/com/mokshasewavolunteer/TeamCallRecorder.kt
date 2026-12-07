package com.mokshasewavolunteer

import android.content.Context
import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaFormat
import android.util.Log
import org.json.JSONObject
import org.webrtc.audio.JavaAudioDeviceModule
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * Records this phone's side of a team call: the microphone audio WebRTC captures (the app's audio
 * device module hands every 10 ms of it here, see MainApplication) is encoded to AAC on a background
 * thread and written as an ADTS .aac file — every frame stands alone, so a recording cut off by the
 * app closing still plays up to that point. While the call is muted only silence is written: what
 * the person says on mute is never recorded. The server mixes both phones' files into one recording.
 */
object TeamCallRecorder : JavaAudioDeviceModule.SamplesReadyCallback {
  private const val TAG = "TeamCallRecorder"
  private const val BIT_RATE = 32_000
  private const val KEEP_FILES_MS = 7L * 24 * 60 * 60 * 1000

  private val worker = Executors.newSingleThreadExecutor { Thread(it, "team-call-recorder") }
  @Volatile private var active: Recording? = null
  /** The call is on mute: silence is recorded instead of the microphone */
  @Volatile var muted = false

  fun dir(ctx: Context) = File(ctx.filesDir, "call_recordings").apply { mkdirs() }

  /** Starts recording this call; false when it cannot (another recording is going on, no storage) */
  fun start(ctx: Context, callId: String): JSONObject? {
    val safe = callId.replace(Regex("[^A-Za-z0-9-]"), "").take(64)
    if (safe.isEmpty()) return null
    active?.let { if (it.callId == safe) return it.describe() }
    stop()
    return try {
      val recording = Recording(safe, File(dir(ctx), "$safe.aac"), System.currentTimeMillis())
      muted = false
      active = recording
      recording.describe()
    } catch (e: Exception) {
      Log.w(TAG, "Recording not started", e)
      null
    }
  }

  /** Stops and closes the file: { callId, path, startedAt, durationMs, bytes }, or null */
  fun stop(): JSONObject? {
    val recording = active ?: return null
    active = null
    return try {
      worker.submit<JSONObject> { recording.finish(); recording.describe() }.get(5, TimeUnit.SECONDS)
    } catch (e: Exception) {
      Log.w(TAG, "Recording not closed cleanly", e)
      recording.describe()
    }
  }

  override fun onWebRtcAudioRecordSamplesReady(samples: JavaAudioDeviceModule.AudioSamples) {
    val recording = active ?: return
    if (samples.audioFormat != AudioFormat.ENCODING_PCM_16BIT) return
    val pcm = if (muted) ByteArray(samples.data.size) else samples.data
    val rate = samples.sampleRate
    val channels = samples.channelCount
    worker.execute { recording.feed(pcm, rate, channels) }
  }

  /** A file of this app's recordings folder, once uploaded (or too old) */
  fun delete(ctx: Context, path: String): Boolean {
    val file = File(path)
    val inside = file.canonicalPath.startsWith(dir(ctx).canonicalPath + File.separator)
    if (!inside || active?.file?.canonicalPath == file.canonicalPath) return false
    return file.delete()
  }

  /** Recordings that never got uploaded within a week are not kept on the phone */
  fun cleanOld(ctx: Context) {
    val cutoff = System.currentTimeMillis() - KEEP_FILES_MS
    dir(ctx).listFiles()?.forEach { if (it.lastModified() < cutoff && active?.file != it) it.delete() }
  }

  private class Recording(val callId: String, val file: File, val startedAt: Long) {
    private val out = FileOutputStream(file)
    private var codec: MediaCodec? = null
    private var sampleRate = 0
    private var channels = 0
    private var frames = 0L
    private var failed = false
    private val info = MediaCodec.BufferInfo()

    fun describe(): JSONObject = JSONObject()
      .put("callId", callId)
      .put("path", file.absolutePath)
      .put("startedAt", startedAt)
      .put("durationMs", if (sampleRate > 0) frames * 1000 / sampleRate else 0)
      .put("bytes", file.length())

    fun feed(pcm: ByteArray, rate: Int, ch: Int) {
      if (failed) return
      try {
        if (codec == null) open(rate, ch)
        if (rate != sampleRate || ch != channels) return
        val encoder = codec ?: return
        var offset = 0
        var tries = 0
        while (offset < pcm.size && tries < 20) {
          val index = encoder.dequeueInputBuffer(5_000)
          if (index < 0) {
            drain(false)
            tries++
            continue
          }
          val buffer = encoder.getInputBuffer(index) ?: continue
          buffer.clear()
          val n = minOf(buffer.remaining(), pcm.size - offset)
          buffer.put(pcm, offset, n)
          encoder.queueInputBuffer(index, 0, n, frames * 1_000_000L / sampleRate, 0)
          frames += n / (2 * channels)
          offset += n
        }
        drain(false)
      } catch (e: Exception) {
        Log.w(TAG, "Recording stopped: encoder failed", e)
        failed = true
        release()
      }
    }

    private fun open(rate: Int, ch: Int) {
      if (adtsRateIndex(rate) < 0 || ch !in 1..2) {
        failed = true
        return
      }
      val format = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, rate, ch).apply {
        setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC)
        setInteger(MediaFormat.KEY_BIT_RATE, BIT_RATE)
        setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 16 * 1024)
      }
      codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC).apply {
        configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
        start()
      }
      sampleRate = rate
      channels = ch
    }

    private fun drain(endOfStream: Boolean) {
      val encoder = codec ?: return
      var idle = 0
      while (true) {
        val index = encoder.dequeueOutputBuffer(info, if (endOfStream) 10_000 else 0)
        when {
          index == MediaCodec.INFO_TRY_AGAIN_LATER -> {
            if (!endOfStream || ++idle > 50) return
          }
          index < 0 -> Unit // format / buffers changed
          else -> {
            val data = encoder.getOutputBuffer(index)
            if (data != null && info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) {
              val frame = ByteArray(info.size)
              data.position(info.offset)
              data.get(frame, 0, info.size)
              out.write(adtsHeader(info.size))
              out.write(frame)
            }
            encoder.releaseOutputBuffer(index, false)
            if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) return
          }
        }
      }
    }

    fun finish() {
      val encoder = codec
      try {
        if (encoder != null && !failed) {
          val index = encoder.dequeueInputBuffer(10_000)
          if (index >= 0) {
            encoder.queueInputBuffer(index, 0, 0, frames * 1_000_000L / maxOf(sampleRate, 1), MediaCodec.BUFFER_FLAG_END_OF_STREAM)
          }
          drain(true)
        }
      } catch (e: Exception) {
        Log.w(TAG, "Recording end not written", e)
      } finally {
        release()
      }
    }

    private fun release() {
      try { codec?.stop() } catch (_: Exception) {}
      try { codec?.release() } catch (_: Exception) {}
      codec = null
      try { out.flush(); out.close() } catch (_: Exception) {}
    }

    /** 7-byte ADTS header of one AAC-LC frame */
    private fun adtsHeader(payload: Int): ByteArray {
      val length = payload + 7
      val rate = adtsRateIndex(sampleRate)
      return byteArrayOf(
        0xFF.toByte(),
        0xF1.toByte(),
        ((1 shl 6) or (rate shl 2) or (channels shr 2)).toByte(),
        (((channels and 3) shl 6) or (length shr 11)).toByte(),
        ((length and 0x7FF) shr 3).toByte(),
        (((length and 7) shl 5) or 0x1F).toByte(),
        0xFC.toByte(),
      )
    }

    private fun adtsRateIndex(rate: Int) =
      intArrayOf(96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350).indexOf(rate)
  }
}
