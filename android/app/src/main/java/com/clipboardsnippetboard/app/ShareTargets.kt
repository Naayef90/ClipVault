package com.clipboardsnippetboard.app

import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.util.Base64
import java.io.ByteArrayOutputStream

/**
 * Looks up the share apps Snippy supports. Only works for packages declared in
 * AndroidManifest.xml <queries> (Android 11+ package visibility); Snippy never
 * asks to see all installed apps.
 */
object ShareTargets {
    data class Installed(val packageName: String, val label: String, val icon: Drawable)

    fun find(context: Context, packageName: String): Installed? {
        val pm = context.packageManager
        return try {
            val info = pm.getApplicationInfo(packageName, 0)
            if (!info.enabled) return null
            Installed(packageName, pm.getApplicationLabel(info).toString(), pm.getApplicationIcon(info))
        } catch (_: PackageManager.NameNotFoundException) {
            null
        }
    }

    /** "a|b" → first installed of a, b. */
    fun firstInstalled(context: Context, candidates: String): Installed? =
        candidates.split('|').asSequence().mapNotNull { find(context, it.trim()) }.firstOrNull()

    fun iconPngBase64(icon: Drawable, sizePx: Int): String {
        val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        icon.setBounds(0, 0, sizePx, sizePx)
        icon.draw(canvas)
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
        bitmap.recycle()
        return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }
}
