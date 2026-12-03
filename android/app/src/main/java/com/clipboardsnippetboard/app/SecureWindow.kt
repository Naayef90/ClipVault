package com.clipboardsnippetboard.app

import android.app.Activity
import android.content.Context
import android.view.WindowManager

/**
 * Remembers whether app lock is on and applies FLAG_SECURE, which blanks the
 * app in the recent-apps view and blocks screenshots. Stored natively so each
 * activity can apply it in onCreate, before anything is drawn.
 */
object SecureWindow {
    private const val PREFS = "snippy_secure_window"
    private const val KEY = "secure"

    fun isSecure(context: Context): Boolean =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY, false)

    fun setSecure(context: Context, secure: Boolean) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(KEY, secure).apply()
    }

    fun apply(activity: Activity, secure: Boolean = isSecure(activity)) {
        if (secure) activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }
}
