package com.mokshasewavolunteer

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.window.OnBackInvokedDispatcher

/** Full-screen alert popup over the lock screen, opened by the notification's full-screen intent. */
class MokshaAlertActivity : Activity() {
  private var alert: MokshaAlertView? = null
  private var notificationId = 0
  private var content: MokshaAlert.Content? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    val view = MokshaAlertView(this, onView = ::openDetails)
    alert = view
    setContentView(view.root)
    // Back does not close the alert: only "View Details" does.
    if (Build.VERSION.SDK_INT >= 33) {
      onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { }
    }
    bind(intent)
  }

  @Deprecated("Back is ignored on the alert")
  override fun onBackPressed() {
    // Back does not close the alert (Android 12 and older).
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    bind(intent)
  }

  private fun bind(intent: Intent?) {
    val json = intent?.getStringExtra(MokshaAlert.EXTRA_DATA)
    if (json == null) {
      finish()
      return
    }
    notificationId = intent.getIntExtra(MokshaAlert.EXTRA_NOTIFICATION_ID, 0)
    val c = MokshaAlert.contentFrom(json)
    content = c
    alert?.bind(c)
    alert?.startAnimations()
  }

  private fun openDetails() {
    val c = content ?: return finish()
    val keyguard = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
    if (keyguard.isKeyguardLocked && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      keyguard.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
        override fun onDismissSucceeded() {
          MokshaAlert.openApp(this@MokshaAlertActivity, c, notificationId)
          finish()
        }
      })
    } else {
      MokshaAlert.openApp(this, c, notificationId)
      finish()
    }
  }

  override fun onDestroy() {
    alert?.stopAnimations()
    super.onDestroy()
  }
}
