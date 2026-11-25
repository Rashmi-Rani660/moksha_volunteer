package com.mokshasewavolunteer

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.widget.Toast
import android.speech.RecognitionListener
import android.speech.ModelDownloadListener
import android.speech.RecognitionSupport
import android.speech.RecognitionSupportCallback
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * Speech to text for the remarks and feedback boxes, using the phone's own recognizer.
 * Emits `onSpeechResults` ({ text, final }), `onSpeechEnd` and `onSpeechError` ({ code }).
 */
class SpeechModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  private val main = Handler(Looper.getMainLooper())
  private var recognizer: SpeechRecognizer? = null
  // Languages already confirmed ready, so the (slow) check runs only once per language.
  private val readyLocales = mutableSetOf<String>()

  override fun getName() = "SpeechToText"

  private fun emit(event: String, params: WritableMap) {
    context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit(event, params)
  }

  private fun textOf(bundle: Bundle?): String? =
    bundle?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()

  private fun results(bundle: Bundle?, final: Boolean) {
    val text = textOf(bundle) ?: return
    emit("onSpeechResults", Arguments.createMap().apply {
      putString("text", text)
      putBoolean("final", final)
    })
  }

  private fun toast(message: String) {
    main.post { Toast.makeText(context, message, Toast.LENGTH_LONG).show() }
  }

  private fun speechIntent(locale: String) =
    Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
      putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
      putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
      putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
    }

  /**
   * The phone's recognizer works on the device, so the language has to be downloaded first.
   * Resolves true when it is ready; otherwise starts the download and resolves false.
   */
  private fun languageReady(locale: String, done: (Boolean) -> Unit) {
    if (Build.VERSION.SDK_INT < 33) {
      done(true)
      return
    }
    val checker = SpeechRecognizer.createSpeechRecognizer(context)
    val intent = speechIntent(locale)
    var finished = false
    val finish = { ready: Boolean ->
      if (!finished) {
        finished = true
        done(ready)
      }
    }
    checker.checkRecognitionSupport(
      intent,
      context.mainExecutor,
      object : RecognitionSupportCallback {
        override fun onSupportResult(support: RecognitionSupport) {
          val installed = support.installedOnDeviceLanguages.any { it.equals(locale, true) }
          val online = support.onlineLanguages.any { it.equals(locale, true) }
          val downloadable = support.supportedOnDeviceLanguages.any { it.equals(locale, true) }
          if (!installed && !online && downloadable) {
            if (Build.VERSION.SDK_INT >= 34) {
              // Downloads in the background; the checker has to stay alive until it is done.
              checker.triggerModelDownload(
                intent,
                context.mainExecutor,
                object : ModelDownloadListener {
                  override fun onProgress(completedPercent: Int) {}
                  override fun onScheduled() = toast("Downloading the voice language...")
                  override fun onSuccess() {
                    toast("Voice language is ready. Tap the mic again.")
                    checker.destroy()
                  }
                  override fun onError(error: Int) {
                    toast("Could not download the voice language.")
                    checker.destroy()
                  }
                },
              )
            } else {
              checker.triggerModelDownload(intent)
            }
            finish(false)
          } else {
            if (!finished) checker.destroy()
            finish(true)
          }
        }

        // The real answer can still follow an error, so wait a moment for it before giving up.
        override fun onError(error: Int) {
          main.postDelayed({
            if (!finished) {
              checker.destroy()
              finish(true)
            }
          }, 2000)
        }
      },
    )
  }

  @ReactMethod
  fun start(locale: String, promise: Promise) {
    main.post {
      if (!SpeechRecognizer.isRecognitionAvailable(context)) {
        promise.reject("unavailable", "Speech recognition is not available on this phone.")
        return@post
      }
      val begin: (Boolean) -> Unit = begin@{ ready ->
        if (ready) readyLocales.add(locale)
        if (!ready) {
          promise.reject("downloading", "The language is being downloaded.")
          return@begin
        }
        recognizer?.destroy()
        recognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
          setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) {}
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(rmsdB: Float) {}
            override fun onBufferReceived(buffer: ByteArray?) {}
            override fun onEndOfSpeech() {}
            override fun onEvent(eventType: Int, params: Bundle?) {}
            override fun onPartialResults(partialResults: Bundle?) = results(partialResults, false)
            override fun onResults(r: Bundle?) {
              results(r, true)
              emit("onSpeechEnd", Arguments.createMap())
            }
            override fun onError(error: Int) {
              emit("onSpeechError", Arguments.createMap().apply { putInt("code", error) })
            }
          })
          startListening(speechIntent(locale))
        }
        promise.resolve(null)
      }
      if (locale in readyLocales) begin(true) else languageReady(locale, begin)
    }
  }

  @ReactMethod
  fun stop() {
    main.post { recognizer?.stopListening() }
  }

  @ReactMethod
  fun destroy() {
    main.post {
      recognizer?.destroy()
      recognizer = null
    }
  }

  // Required by NativeEventEmitter.
  @ReactMethod fun addListener(eventName: String) {}
  @ReactMethod fun removeListeners(count: Int) {}
}
