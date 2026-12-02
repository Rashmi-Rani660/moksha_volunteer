package com.mokshasewavolunteer

import android.animation.Animator
import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.animation.PropertyValuesHolder
import android.animation.ValueAnimator
import android.content.Context
import android.view.LayoutInflater
import android.view.View
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import android.widget.TextView

/**
 * The alert popup card (layout moksha_alert_view): dimmed backdrop, ringing bell, category chip,
 * title, message and View Details. No dismiss: it stays until "View Details" is tapped.
 * Shared by the overlay and the lock-screen activity.
 */
class MokshaAlertView(
  context: Context,
  private val onView: () -> Unit,
) {
  val root: View = LayoutInflater.from(context).inflate(R.layout.moksha_alert_view, null)
  private val card: View = root.findViewById(R.id.alert_card)
  private val ring: View = root.findViewById(R.id.alert_ring)
  private val bell: View = root.findViewById(R.id.alert_bell)
  private val animators = mutableListOf<Animator>()

  init {
    card.clipToOutline = true
    // Taps outside the card do nothing: only "View Details" closes the alert.
    root.setOnClickListener { }
    card.setOnClickListener { }
    root.findViewById<View>(R.id.alert_view).setOnClickListener { onView() }
  }

  fun bind(content: MokshaAlert.Content) {
    root.findViewById<TextView>(R.id.alert_category).text = content.category.uppercase()
    root.findViewById<TextView>(R.id.alert_title).text = content.title
    root.findViewById<TextView>(R.id.alert_body).apply {
      text = content.body
      visibility = if (content.body.isBlank()) View.GONE else View.VISIBLE
    }
  }

  fun startAnimations() {
    stopAnimations()
    root.alpha = 0f
    card.scaleX = 0.85f
    card.scaleY = 0.85f
    root.animate().alpha(1f).setDuration(200).start()
    card.animate().scaleX(1f).scaleY(1f).setDuration(320).setInterpolator(OvershootInterpolator(1.6f)).start()

    val pulse = ObjectAnimator.ofPropertyValuesHolder(
      ring,
      PropertyValuesHolder.ofFloat(View.SCALE_X, 1f, 1.85f),
      PropertyValuesHolder.ofFloat(View.SCALE_Y, 1f, 1.85f),
      PropertyValuesHolder.ofFloat(View.ALPHA, 0.55f, 0f),
    ).apply {
      duration = 1400
      repeatCount = ValueAnimator.INFINITE
      interpolator = DecelerateInterpolator()
    }
    val shake = ObjectAnimator.ofFloat(bell, View.ROTATION, 0f, 16f, -16f, 16f, -16f, 0f, 0f, 0f).apply {
      duration = 1300
      repeatCount = ValueAnimator.INFINITE
    }
    animators += AnimatorSet().apply { playTogether(pulse, shake) }
    animators.forEach { it.start() }
  }

  fun stopAnimations() {
    animators.forEach { it.cancel() }
    animators.clear()
  }
}
