package com.mokshasewavolunteer

import android.content.Intent
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "MokshaVolunteer"

  /**
   * Saved state is not restored (null): after Android kills the app in the background, restoring
   * react-native-screens fragments crashes (ScreenStackFragment InstantiationException), e.g. when
   * the app is reopened from the alert popup. React Navigation rebuilds the screens itself.
   * Opened from an alert ("View Details" or its notification): the alert's data goes to JS as the
   * launch option `alertData` (getLaunchOptions), so the app opens straight on that task without
   * the splash screens; here the alert is only closed.
   */
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    MokshaAlert.handleAppIntent(this, intent, keepForJs = false)
  }

  /** The app was already open: JS picks the alert up when it comes to the front (consumePendingAction). */
  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    MokshaAlert.handleAppIntent(this, intent, keepForJs = true)
  }

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      object : DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled) {
        override fun getLaunchOptions(): Bundle? =
          intent?.getStringExtra(MokshaAlert.EXTRA_DATA)?.let { Bundle().apply { putString("alertData", it) } }
      }
}
