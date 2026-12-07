package com.mokshasewavolunteer

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import org.json.JSONObject

/**
 * JS side of team audio calls (src/features/calling/native/teamCallNative.ts).
 *   Audio:          call audio mode + focus, earpiece / speaker / Bluetooth / wired headset, the
 *                   proximity sensor turning the screen off at the ear, the ringtone in the app
 *   Notifications:  incoming / missed call (TeamCall), the ongoing call service (TeamCallService)
 *   Events to JS:   "TeamCallAction" (Answer / Decline / Hang up tapped), "TeamCallAudioRoute"
 */
class TeamCallModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context), LifecycleEventListener {

  override fun getName() = "TeamCall"

  private val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  private val main = Handler(Looper.getMainLooper())
  private var focusRequest: AudioFocusRequest? = null
  private var inCall = false
  private var route = "earpiece"
  private var userChoseRoute = false
  private var proximityLock: PowerManager.WakeLock? = null
  private var ringtone: Ringtone? = null
  private var savedMode = AudioManager.MODE_NORMAL

  init {
    context.addLifecycleEventListener(this)
    TeamCall.emitter = { type, data -> emit("TeamCallAction", JSONObject(data.toString()).put("type", type)) }
  }

  override fun invalidate() {
    TeamCall.emitter = null
    stopRingingInternal()
    if (inCall) stopAudioInternal()
    super.invalidate()
  }

  override fun onHostResume() {}
  override fun onHostPause() {}
  override fun onHostDestroy() {}

  private fun emit(event: String, data: JSONObject) {
    if (!context.hasActiveReactInstance()) return
    val map = Arguments.createMap()
    data.keys().forEach { key -> map.putString(key, data.optString(key)) }
    context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit(event, map)
  }

  @ReactMethod fun addListener(eventName: String) {}
  @ReactMethod fun removeListeners(count: Double) {}

  // ---- settings, actions -----------------------------------------------------------------------

  @ReactMethod
  fun configure(apiBase: String) = TeamCall.configure(context, apiBase)

  // ---- call recording (this phone's microphone; the server mixes both phones' files) ------------

  @ReactMethod
  fun startRecording(callId: String, promise: Promise) {
    promise.resolve(TeamCallRecorder.start(context, callId)?.let { jsonToMap(it) })
  }

  @ReactMethod
  fun stopRecording(promise: Promise) {
    Thread {
      promise.resolve(TeamCallRecorder.stop()?.let { jsonToMap(it) })
    }.start()
  }

  @ReactMethod
  fun setRecordingMuted(muted: Boolean) {
    TeamCallRecorder.muted = muted
  }

  @ReactMethod
  fun deleteRecording(path: String, promise: Promise) {
    promise.resolve(TeamCallRecorder.delete(context, path))
  }

  @ReactMethod
  fun cleanOldRecordings() {
    Thread { TeamCallRecorder.cleanOld(context) }.start()
  }

  private fun jsonToMap(json: JSONObject): WritableMap {
    val map = Arguments.createMap()
    json.keys().forEach { key ->
      when (val value = json.get(key)) {
        is Int -> map.putDouble(key, value.toDouble())
        is Long -> map.putDouble(key, value.toDouble())
        is Double -> map.putDouble(key, value)
        is Boolean -> map.putBoolean(key, value)
        else -> map.putString(key, value.toString())
      }
    }
    return map
  }

  /** The native call screen's / notification's words, in the language chosen in the app */
  @ReactMethod
  fun setTexts(texts: ReadableMap) {
    TeamCall.saveTexts(context, texts.toHashMap().mapValues { it.value?.toString() ?: "" })
  }

  /** Answer / the call screen tapped in a notification while the app was closed or in the background */
  @ReactMethod
  fun consumePendingAction(promise: Promise) {
    val action = TeamCall.consumePendingAction() ?: return promise.resolve(null)
    val map = Arguments.createMap()
    action.keys().forEach { key -> map.putString(key, action.optString(key)) }
    promise.resolve(map)
  }

  @ReactMethod
  fun showOverLockScreen(show: Boolean) {
    context.getCurrentActivity()?.let { TeamCall.showOverLockScreen(it, show) }
  }

  // ---- what a call needs to ring on a locked / idle phone ---------------------------------------

  /**
   * notifications: the call can be shown at all (and the app registers for pushes);
   * fullScreen: Android 14+ lets the call screen open over the lock screen (else only a notification);
   * battery: the phone does not restrict the app in the background (some makers delay its pushes).
   */
  @ReactMethod
  fun getCallPermissions(promise: Promise) {
    val map = Arguments.createMap()
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
    map.putBoolean("notifications", androidx.core.app.NotificationManagerCompat.from(context).areNotificationsEnabled())
    map.putBoolean("fullScreen", Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent())
    val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
    map.putBoolean("battery", pm.isIgnoringBatteryOptimizations(context.packageName))
    promise.resolve(map)
  }

  /** Opens the system screen for one of them: notifications | fullScreen | battery */
  @ReactMethod
  fun openCallSetting(which: String) {
    val pkg = context.packageName
    val intents = when (which) {
      "notifications" -> listOf(
        android.content.Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
          .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, pkg)
      )
      "fullScreen" -> if (Build.VERSION.SDK_INT >= 34) listOf(
        android.content.Intent(android.provider.Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, android.net.Uri.parse("package:$pkg"))
      ) else emptyList()
      "battery" -> listOf(
        android.content.Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, android.net.Uri.parse("package:$pkg")),
        android.content.Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
      )
      else -> emptyList()
    } + android.content.Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.parse("package:$pkg"))
    for (intent in intents) {
      try {
        context.startActivity(intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK))
        return
      } catch (e: Exception) {
        // not on this phone: try the next screen
      }
    }
  }

  // ---- notifications ---------------------------------------------------------------------------

  /** The socket told JS of a call while the app is in the background: ring like a push would */
  @ReactMethod
  fun showIncoming(data: ReadableMap) {
    val map = data.toHashMap().mapValues { it.value?.toString() ?: "" }
    TeamCall.showIncoming(context, map)
  }

  @ReactMethod
  fun dismissIncoming(callId: String) = TeamCall.dismissIncoming(context, callId)

  @ReactMethod
  fun endIncoming(callId: String) = TeamCall.endIncoming(context, callId)

  @ReactMethod
  fun showMissed(callId: String, callerName: String) {
    if (!MokshaAlert.isAppVisible) TeamCall.showMissed(context, callId, callerName)
  }

  @ReactMethod
  fun startOngoing(callId: String, name: String, connectedAt: Double) =
    TeamCallService.start(context, callId, name, connectedAt.toLong())

  @ReactMethod
  fun stopOngoing() = TeamCallService.stop(context)

  @ReactMethod
  fun isAppVisible(promise: Promise) = promise.resolve(MokshaAlert.isAppVisible)

  // ---- ringtone (incoming call while the app is open) -----------------------------------------

  @ReactMethod
  fun startRinging() {
    main.post {
      stopRingingInternal()
      if (audio.ringerMode == AudioManager.RINGER_MODE_NORMAL) {
        ringtone = RingtoneManager.getRingtone(context, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE))?.apply {
          audioAttributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) isLooping = true
          play()
        }
      }
      if (audio.ringerMode != AudioManager.RINGER_MODE_SILENT) vibrator()?.let { v ->
        val pattern = longArrayOf(0, 900, 700)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) v.vibrate(VibrationEffect.createWaveform(pattern, 0))
        else @Suppress("DEPRECATION") v.vibrate(pattern, 0)
      }
    }
  }

  @ReactMethod
  fun stopRinging() {
    main.post { stopRingingInternal() }
  }

  private fun stopRingingInternal() {
    ringtone?.stop()
    ringtone = null
    vibrator()?.cancel()
  }

  @Suppress("DEPRECATION")
  private fun vibrator(): Vibrator? = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator

  // ---- call audio ------------------------------------------------------------------------------

  private val deviceCallback = object : AudioDeviceCallback() {
    override fun onAudioDevicesAdded(addedDevices: Array<out AudioDeviceInfo>) = devicesChanged(addedDevices.any { isBluetooth(it) || isWired(it) })
    override fun onAudioDevicesRemoved(removedDevices: Array<out AudioDeviceInfo>) = devicesChanged(false)
  }

  private fun isBluetooth(d: AudioDeviceInfo) =
    d.type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && d.type == AudioDeviceInfo.TYPE_BLE_HEADSET)

  private fun isWired(d: AudioDeviceInfo) =
    d.type == AudioDeviceInfo.TYPE_WIRED_HEADSET || d.type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || d.type == AudioDeviceInfo.TYPE_USB_HEADSET

  /** A headset came (use it, like a phone call does) or went (back to the earpiece unless on speaker) */
  private fun devicesChanged(headsetAdded: Boolean) {
    if (!inCall) return
    main.postDelayed({
      val routes = availableRoutes()
      when {
        headsetAdded && routes.contains("bluetooth") && route != "speaker" -> applyRoute("bluetooth")
        !routes.contains(route) -> applyRoute(if (routes.contains("wired")) "wired" else "earpiece")
        else -> applyRoute(route)
      }
      emitRoute()
    }, 400)
  }

  private fun availableRoutes(): List<String> {
    val routes = mutableListOf("speaker")
    val outputs = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
    val wired = outputs.any { isWired(it) }
    if (wired) routes.add("wired") else if (outputs.any { it.type == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE }) routes.add("earpiece")
    val bluetooth = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) audio.availableCommunicationDevices.any { isBluetooth(it) } else outputs.any { isBluetooth(it) }
    if (bluetooth) routes.add("bluetooth")
    return routes
  }

  private fun routeMap(): WritableMap = Arguments.createMap().apply {
    putString("route", route)
    putArray("available", Arguments.fromList(availableRoutes()))
  }

  private fun emitRoute() {
    if (!context.hasActiveReactInstance()) return
    context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("TeamCallAudioRoute", routeMap())
  }

  @Suppress("DEPRECATION")
  private fun applyRoute(target: String) {
    val routes = availableRoutes()
    val wanted = if (routes.contains(target)) target else if (routes.contains("wired")) "wired" else "earpiece"
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val devices = audio.availableCommunicationDevices
      val device = when (wanted) {
        "speaker" -> devices.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
        "bluetooth" -> devices.firstOrNull { isBluetooth(it) }
        "wired" -> devices.firstOrNull { isWired(it) }
        else -> devices.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE }
      }
      if (device != null) audio.setCommunicationDevice(device) else audio.clearCommunicationDevice()
    } else {
      if (wanted == "bluetooth") {
        audio.isSpeakerphoneOn = false
        audio.startBluetoothSco()
        audio.isBluetoothScoOn = true
      } else {
        if (audio.isBluetoothScoOn) {
          audio.isBluetoothScoOn = false
          audio.stopBluetoothSco()
        }
        audio.isSpeakerphoneOn = wanted == "speaker"
      }
    }
    route = wanted
    updateProximity()
  }

  /** At the ear (earpiece) the screen turns off when the face is near it, like a phone call */
  private fun updateProximity() {
    val wantLock = inCall && route == "earpiece"
    if (wantLock) {
      if (proximityLock == null) {
        val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        if (power.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) {
          proximityLock = power.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "MokshaVolunteer:TeamCall")
        }
      }
      proximityLock?.let { if (!it.isHeld) it.acquire(4 * 60 * 60 * 1000L) }
    } else {
      proximityLock?.let { if (it.isHeld) it.release() }
    }
  }

  /** The call starts: voice-call audio mode, audio focus, and the earpiece (or a headset if one is there) */
  @ReactMethod
  fun startCallAudio(promise: Promise) {
    main.post {
      try {
        if (!inCall) {
          savedMode = audio.mode
          val attributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
              .setAudioAttributes(attributes)
              .setOnAudioFocusChangeListener { }
              .build()
            audio.requestAudioFocus(focusRequest!!)
          } else {
            @Suppress("DEPRECATION")
            audio.requestAudioFocus(null, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
          }
          audio.mode = AudioManager.MODE_IN_COMMUNICATION
          audio.registerAudioDeviceCallback(deviceCallback, main)
          inCall = true
          userChoseRoute = false
          val routes = availableRoutes()
          applyRoute(
            when {
              routes.contains("bluetooth") -> "bluetooth"
              routes.contains("wired") -> "wired"
              else -> "earpiece"
            }
          )
        }
        promise.resolve(routeMap())
      } catch (e: Exception) {
        promise.reject("audio", e.message, e)
      }
    }
  }

  @ReactMethod
  fun setAudioRoute(target: String, promise: Promise) {
    main.post {
      if (!inCall) return@post promise.resolve(routeMap())
      userChoseRoute = true
      applyRoute(target)
      promise.resolve(routeMap())
    }
  }

  @ReactMethod
  fun getAudioRoute(promise: Promise) {
    main.post { promise.resolve(routeMap()) }
  }

  @ReactMethod
  fun stopCallAudio() {
    main.post { stopAudioInternal() }
  }

  @Suppress("DEPRECATION")
  private fun stopAudioInternal() {
    if (!inCall) return
    inCall = false
    try {
      audio.unregisterAudioDeviceCallback(deviceCallback)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        audio.clearCommunicationDevice()
      } else {
        if (audio.isBluetoothScoOn) {
          audio.isBluetoothScoOn = false
          audio.stopBluetoothSco()
        }
        audio.isSpeakerphoneOn = false
      }
      audio.mode = if (savedMode == AudioManager.MODE_IN_COMMUNICATION) AudioManager.MODE_NORMAL else savedMode
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) focusRequest?.let { audio.abandonAudioFocusRequest(it) }
      else audio.abandonAudioFocus(null)
    } catch (_: Exception) {
    }
    focusRequest = null
    route = "earpiece"
    updateProximity()
  }
}
