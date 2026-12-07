package com.mokshasewavolunteer

import android.animation.Animator
import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.app.Activity
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Outline
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import android.view.WindowManager
import android.view.animation.DecelerateInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * The incoming team call, full screen over the lock screen (the notification's full-screen intent).
 * Plain Android views, so it shows at once: it does not wait for the React app to start. The
 * notification keeps ringing behind it. Accept opens the app's call screen (MainActivity) which
 * answers; Decline declines like the notification's button. It closes itself when the call ends
 * elsewhere (TeamCall.dismissIncoming) or its ring time is over.
 */
class IncomingCallActivity : Activity() {

  companion object {
    private var current: WeakReference<IncomingCallActivity>? = null

    /** The call was answered / declined / ended somewhere else: take the screen away */
    fun close(callId: String) {
      val activity = current?.get() ?: return
      activity.runOnUiThread { if (activity.callId == callId) activity.finish() }
    }
  }

  private var callId = ""
  private var data = JSONObject()
  private val handler = Handler(Looper.getMainLooper())
  private val animators = mutableListOf<Animator>()
  private var handled = false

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
    @Suppress("DEPRECATION")
    window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
    current = WeakReference(this)
    bind(intent)
  }

  override fun onNewIntent(intent: android.content.Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    bind(intent)
  }

  private fun bind(intent: android.content.Intent?) {
    val json = intent?.getStringExtra(TeamCall.EXTRA_DATA)?.let { runCatching { JSONObject(it) }.getOrNull() }
    val id = json?.optString("callId").orEmpty()
    // Nothing to show, or the call is already over (a late tap / a screen restored by Android)
    if (json == null || id.isEmpty() || !TeamCall.isRinging(this, id)) {
      finish()
      return
    }
    callId = id
    data = json
    handled = false
    stopAnimations()
    setContentView(buildView())
    startAnimations()

    // Ring time over: the server makes it a missed call; this screen goes
    val expiresAt = json.optString("expiresAt").toLongOrNull() ?: (System.currentTimeMillis() + 45_000)
    handler.removeCallbacksAndMessages(null)
    handler.postDelayed({ finish() }, (expiresAt - System.currentTimeMillis()).coerceIn(1_000, 60_000) + 2_000)
  }

  // ---- the buttons -----------------------------------------------------------------------------

  private fun onAccept() {
    if (handled) return
    handled = true
    TeamCall.answer(this, data)
    finish()
  }

  private fun onDecline() {
    if (handled) return
    handled = true
    TeamCall.decline(this, data, null)
    finish()
  }

  /** Back leaves the screen; the call keeps ringing in the notification (Answer / Decline there) */
  @Deprecated("Back only hides the call screen")
  override fun onBackPressed() {
    @Suppress("DEPRECATION")
    super.onBackPressed()
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    stopAnimations()
    if (current?.get() === this) current = null
    super.onDestroy()
  }

  // ---- the screen ----------------------------------------------------------------------------------

  private fun dp(value: Float) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, resources.displayMetrics)
  private fun dpi(value: Float) = dp(value).toInt()

  private fun font(name: String, fallback: Int): Typeface =
    runCatching { Typeface.createFromAsset(assets, "fonts/$name") }.getOrElse { Typeface.create(Typeface.SANS_SERIF, fallback) }

  private lateinit var rings: List<View>

  private fun buildView(): View {
    val texts = TeamCall.texts(this)
    val name = data.optString("callerName").ifBlank { texts.teamMember }
    val volunteer = data.optString("callerRole") == "volunteer"
    val detail = data.optString("callerDetail")
    val bold = font("Mukta-Bold.ttf", Typeface.BOLD)
    val medium = font("Mukta-Medium.ttf", Typeface.NORMAL)
    val regular = font("Mukta-Regular.ttf", Typeface.NORMAL)

    val root = FrameLayout(this).apply {
      background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(0xFF0A4A93.toInt(), 0xFF0E2B66.toInt(), 0xFF01204A.toInt()))
      fitsSystemWindows = false
    }

    val column = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setPadding(dpi(24f), dpi(72f), dpi(24f), dpi(56f))
    }
    root.addView(column, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))

    // Top: what it is, who is calling
    column.addView(TextView(this).apply {
      text = texts.appCall
      setTextColor(0xCCFFFFFF.toInt())
      typeface = medium
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      gravity = Gravity.CENTER
      setCompoundDrawablesRelativeWithIntrinsicBounds(R.drawable.ic_stat_notification, 0, 0, 0)
      compoundDrawablePadding = dpi(6f)
      compoundDrawableTintList = android.content.res.ColorStateList.valueOf(0xCCFFFFFF.toInt())
    }, wrap())
    column.addView(TextView(this).apply {
      text = name
      setTextColor(Color.WHITE)
      typeface = bold
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 32f)
      gravity = Gravity.CENTER
      maxLines = 2
      ellipsize = android.text.TextUtils.TruncateAt.END
    }, wrap(top = 14f))
    column.addView(TextView(this).apply {
      text = listOf(if (volunteer) texts.volunteer else texts.staff, detail).filter { it.isNotBlank() }.joinToString("  •  ")
      setTextColor(0xC8FFFFFF.toInt())
      typeface = regular
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      gravity = Gravity.CENTER
      maxLines = 1
      ellipsize = android.text.TextUtils.TruncateAt.END
    }, wrap(top = 2f))
    column.addView(TextView(this).apply {
      text = texts.incoming
      setTextColor(0xFFF5D36B.toInt())
      typeface = medium
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
      gravity = Gravity.CENTER
    }, wrap(top = 10f))

    // Middle: the photo (initials until it loads), soft rings going out while it rings
    val size = dp(150f)
    val stage = FrameLayout(this)
    column.addView(stage, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
    val ringViews = (0 until 3).map {
      View(this).apply {
        background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(0xFFF5D36B.toInt()) }
        alpha = 0f
      }.also { stage.addView(it, FrameLayout.LayoutParams(size.toInt(), size.toInt(), Gravity.CENTER)) }
    }
    rings = ringViews
    val photo = FrameLayout(this).apply {
      background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(if (volunteer) 0xFFDDF4E7.toInt() else 0xFFDCEBFA.toInt())
        setStroke(dpi(3f), 0xD9F5D36B.toInt())
      }
      outlineProvider = object : ViewOutlineProvider() {
        override fun getOutline(view: View, outline: Outline) = outline.setOval(0, 0, view.width, view.height)
      }
      clipToOutline = true
    }
    photo.addView(TextView(this).apply {
      text = initials(name)
      setTextColor(if (volunteer) 0xFF1E7A47.toInt() else 0xFF1E56A0.toInt())
      typeface = bold
      setTextSize(TypedValue.COMPLEX_UNIT_PX, size * 0.34f)
      gravity = Gravity.CENTER
    }, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    stage.addView(photo, FrameLayout.LayoutParams(size.toInt(), size.toInt(), Gravity.CENTER))
    loadPhoto(data.optString("callerAvatar"), photo)

    // Bottom: Decline (left), Accept (right)
    val buttons = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
    }
    buttons.addView(roundButton(texts.decline, 0xFFE53935.toInt(), R.drawable.ic_call_decline, medium) { onDecline() }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
    buttons.addView(roundButton(texts.accept, 0xFF22A45D.toInt(), R.drawable.ic_call_answer, medium, bounce = true) { onAccept() }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
    column.addView(buttons, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
    return root
  }

  private var acceptButton: View? = null

  private fun roundButton(label: String, color: Int, icon: Int, typeface: Typeface, bounce: Boolean = false, onClick: () -> Unit): View {
    val box = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
    }
    val size = dpi(72f)
    val button = ImageView(this).apply {
      setImageResource(icon)
      scaleType = ImageView.ScaleType.CENTER_INSIDE
      setPadding(dpi(20f), dpi(20f), dpi(20f), dpi(20f))
      background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(color) }
      elevation = dp(8f)
      contentDescription = label
      isClickable = true
      isFocusable = true
      setOnClickListener { onClick() }
    }
    if (bounce) acceptButton = button
    box.addView(button, LinearLayout.LayoutParams(size, size))
    box.addView(TextView(this).apply {
      text = label
      setTextColor(0xE6FFFFFF.toInt())
      this.typeface = typeface
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      gravity = Gravity.CENTER
    }, wrap(top = 10f))
    return box
  }

  private fun wrap(top: Float = 0f) = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
    topMargin = dpi(top)
    gravity = Gravity.CENTER_HORIZONTAL
  }

  private fun initials(name: String) =
    name.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }.take(2).joinToString("") { it.first().uppercase() }.ifEmpty { "?" }

  /** The caller's photo (an absolute URL or a path on the API's server), on top of the initials */
  private fun loadPhoto(avatar: String, into: FrameLayout) {
    if (avatar.isBlank()) return
    val url = if (avatar.startsWith("http")) avatar else TeamCall.apiOrigin(this)?.let { it + (if (avatar.startsWith("/")) "" else "/") + avatar } ?: return
    val forCall = callId
    thread(name = "call-photo") {
      val bitmap: Bitmap? = try {
        (URL(url).openConnection() as HttpURLConnection).run {
          connectTimeout = 5000
          readTimeout = 5000
          inputStream.use { BitmapFactory.decodeStream(it) }.also { disconnect() }
        }
      } catch (e: Exception) {
        null
      }
      if (bitmap != null) runOnUiThread {
        if (isFinishing || forCall != callId) return@runOnUiThread
        into.addView(ImageView(this).apply {
          setImageBitmap(bitmap)
          scaleType = ImageView.ScaleType.CENTER_CROP
        }, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
      }
    }
  }

  // ---- animations ------------------------------------------------------------------------------

  private fun startAnimations() {
    if (!::rings.isInitialized) return
    rings.forEachIndexed { index, ring ->
      val grow = ObjectAnimator.ofFloat(ring, View.SCALE_X, 1f, 1.8f)
      val growY = ObjectAnimator.ofFloat(ring, View.SCALE_Y, 1f, 1.8f)
      val fade = ObjectAnimator.ofFloat(ring, View.ALPHA, 0.4f, 0f)
      listOf(grow, growY, fade).forEach {
        it.repeatCount = ValueAnimator.INFINITE
        it.duration = 1800
        it.startDelay = index * 600L
        it.interpolator = DecelerateInterpolator()
      }
      AnimatorSet().apply { playTogether(grow, growY, fade); start() }.also { animators.add(it) }
    }
    acceptButton?.let { button ->
      ObjectAnimator.ofFloat(button, View.TRANSLATION_Y, 0f, -dp(10f), 0f).apply {
        duration = 1100
        repeatCount = ValueAnimator.INFINITE
        start()
      }.also { animators.add(it) }
    }
  }

  private fun stopAnimations() {
    animators.forEach { it.cancel() }
    animators.clear()
  }
}
