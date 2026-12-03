package com.clipboardsnippetboard.app

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import java.io.File

class CopyChoiceActivity : AppCompatActivity() {

    private val colOrange    = Color.parseColor("#F97316")
    private val colOrangeDk  = Color.parseColor("#EA580C")
    private val colSheet     = Color.parseColor("#FFFFFF")
    private val colOption    = Color.parseColor("#FFF7ED")
    private val colTextDark   = Color.parseColor("#1C1208")
    private val colTextMuted = Color.parseColor("#9A6A3A")
    private val colSubtitle  = Color.parseColor("#EA580C")
    private val colChevron   = Color.parseColor("#C2854A")
    private val colBorder    = Color.parseColor("#33F97316")
    private val colIconDim   = Color.parseColor("#1FF97316")
    private val colIconHi    = Color.parseColor("#33F97316")
    private val colRowHi     = Color.parseColor("#14F97316")

    private var strings: Bundle? = null

    /** Translated text passed from JS; falls back to English. */
    private fun str(key: String, fallback: String): String =
        strings?.getString(key)?.takeIf { it.isNotBlank() } ?: fallback

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        SecureWindow.apply(this)
        window?.setLayout(
            android.view.WindowManager.LayoutParams.MATCH_PARENT,
            android.view.WindowManager.LayoutParams.MATCH_PARENT
        )

        val title    = intent.getStringExtra("title")    ?: ""
        val content  = intent.getStringExtra("content")  ?: ""
        val imageUri = intent.getStringExtra("imageUri") ?: ""
        strings = intent.getBundleExtra("strings")
        val root = buildRoot(title, content, imageUri)
        root.layoutDirection =
            if (intent.getBooleanExtra("rtl", false)) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
        setContentView(root)
    }

    // ── Layout helpers ──────────────────────────────────────────────────────

    private fun dp(v: Float) = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_DIP, v, resources.displayMetrics
    ).toInt()

    private fun sp(v: Float) = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_SP, v, resources.displayMetrics
    )

    private fun roundRect(color: Int, radiusDp: Float, strokeColor: Int = Color.TRANSPARENT): GradientDrawable {
        return GradientDrawable().apply {
            setColor(color)
            cornerRadius = dp(radiusDp).toFloat()
            if (strokeColor != Color.TRANSPARENT) setStroke(1, strokeColor)
        }
    }

    // ── UI construction ─────────────────────────────────────────────────────

    private fun buildRoot(title: String, content: String, imageUri: String): FrameLayout {
        val root = FrameLayout(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#99000000"))
            setOnClickListener { finish() }
        }

        val sheet = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawable().apply {
                setColor(colSheet)
                cornerRadii = floatArrayOf(
                    dp(20f).toFloat(), dp(20f).toFloat(),
                    dp(20f).toFloat(), dp(20f).toFloat(),
                    0f, 0f, 0f, 0f
                )
            }
            setOnClickListener { /* consume — don't dismiss */ }
        }

        // Handle bar
        sheet.addView(View(this).apply {
            background = GradientDrawable().apply {
                setColor(colOrange)
                cornerRadius = dp(2f).toFloat()
                alpha = 153
            }
            layoutParams = LinearLayout.LayoutParams(dp(36f), dp(4f)).apply {
                gravity = Gravity.CENTER_HORIZONTAL
                topMargin = dp(10f)
                bottomMargin = dp(16f)
            }
        })

        // Title
        sheet.addView(TextView(this).apply {
            text = title.ifBlank { str("fallbackTitle", "Copy as…") }
            setTextColor(colTextDark)
            setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(16f))
            typeface = Typeface.DEFAULT_BOLD
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { setMargins(dp(20f), 0, dp(20f), dp(3f)) }
        })

        // Subtitle
        sheet.addView(TextView(this).apply {
            text = str("subtitle", "Choose what to copy to clipboard")
            setTextColor(colSubtitle)
            setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(12f))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { setMargins(dp(20f), 0, dp(20f), dp(18f)) }
        })

        // Options card
        val options = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundRect(colOption, 14f, colBorder)
            clipToOutline = true
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { setMargins(dp(14f), 0, dp(14f), dp(14f)) }
        }

        val type = intent.getStringExtra("type") ?: "both"
        val hasText = type != "image" && content.isNotBlank()
        val hasImage = type != "text" && imageUri.isNotBlank()
        val shareApps = intent.getStringArrayListExtra("shareApps") ?: arrayListOf()

        val rows = mutableListOf<View>()
        if (hasText) rows += buildOption("📝", str("copyText", "Copy Text"), str("copyTextDesc", "Copy the text content only"), false) {
            copyText(content); toast(str("textCopied", "Text copied!")); finish()
        }
        if (hasImage) rows += buildOption("🖼️", str("copyImage", "Copy Image"), str("copyImageDesc", "Copy the image only"), false) {
            copyImage(imageUri); finish()
        }
        // Snippets without chosen apps keep the generic Share row; with apps,
        // the app squares below (ending in "More…") replace it.
        if (shareApps.isEmpty()) rows += buildOption("🔗", str("share", "Share…"), str("shareDesc", "Text + Image via share sheet"), true) {
            shareSnippet(content, imageUri); finish()
        }
        rows.forEachIndexed { i, row ->
            if (i > 0) options.addView(buildDivider())
            options.addView(row)
        }
        if (rows.isNotEmpty()) sheet.addView(options)

        if (shareApps.isNotEmpty()) {
            val dropsText = (intent.getStringArrayListExtra("dropsTextPackages") ?: arrayListOf()).toSet()
            val installed = shareApps.mapNotNull { ShareTargets.firstInstalled(this, it) }
            sheet.addView(buildAppRow(installed, if (hasText) content else "", if (hasImage) imageUri else "", dropsText))
        }

        // Cancel
        sheet.addView(TextView(this).apply {
            text = str("cancel", "Cancel")
            setTextColor(colOrangeDk)
            setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(15f))
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            background = roundRect(colOption, 14f, colBorder)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(52f)
            ).apply { setMargins(dp(14f), 0, dp(14f), dp(24f)) }
            setOnClickListener { finish() }
        })

        root.addView(sheet, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.BOTTOM
        ))

        return root
    }

    private fun buildOption(
        emoji: String,
        label: String,
        desc: String,
        highlighted: Boolean,
        onClick: () -> Unit
    ): LinearLayout {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            setPadding(dp(14f), dp(14f), dp(14f), dp(14f))
            if (highlighted) setBackgroundColor(colRowHi)
            setOnClickListener { onClick() }
        }

        // Icon circle
        val iconWrap = FrameLayout(this).apply {
            background = roundRect(if (highlighted) colIconHi else colIconDim, 10f)
            layoutParams = LinearLayout.LayoutParams(dp(40f), dp(40f)).apply {
                marginEnd = dp(12f)
            }
        }
        iconWrap.addView(TextView(this).apply {
            text = emoji
            setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(18f))
            gravity = Gravity.CENTER
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        })
        row.addView(iconWrap)

        // Text
        val textCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        textCol.addView(TextView(this).apply {
            text = label
            setTextColor(if (highlighted) colOrange else colTextDark)
            setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(14f))
            typeface = Typeface.DEFAULT_BOLD
        })
        textCol.addView(TextView(this).apply {
            text = desc
            setTextColor(colTextMuted)
            setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(11f))
        })
        row.addView(textCol)

        // Chevron
        row.addView(TextView(this).apply {
            text = if (window.decorView.layoutDirection == View.LAYOUT_DIRECTION_RTL || intent.getBooleanExtra("rtl", false)) "‹" else "›"
            setTextColor(if (highlighted) colOrange else colChevron)
            setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(22f))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { marginStart = dp(8f) }
        })

        return row
    }

    /** "Share to" label plus a row of app squares and a final "More…" square. */
    private fun buildAppRow(
        apps: List<ShareTargets.Installed>,
        content: String,
        imageUri: String,
        dropsText: Set<String>
    ): LinearLayout {
        val wrap = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { setMargins(dp(14f), 0, dp(14f), dp(14f)) }
        }
        wrap.addView(TextView(this).apply {
            text = str("shareTo", "Share to")
            setTextColor(colTextMuted)
            setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(12f))
            typeface = Typeface.DEFAULT_BOLD
            setPaddingRelative(dp(6f), 0, dp(6f), dp(8f))
        })
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }
        apps.forEach { app ->
            row.addView(buildAppSquare(app.label, app.icon, null) {
                shareToApp(app, content, imageUri, app.packageName in dropsText)
            })
        }
        row.addView(buildAppSquare(str("more", "More…"), null, "⋯") {
            shareSnippet(content, imageUri); finish()
        })
        wrap.addView(row)
        return wrap
    }

    private fun buildAppSquare(
        label: String,
        icon: android.graphics.drawable.Drawable?,
        glyph: String?,
        onClick: () -> Unit
    ): LinearLayout {
        val cell = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            background = roundRect(colOption, 14f, colBorder)
            setPadding(dp(4f), dp(12f), dp(4f), dp(10f))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginStart = dp(4f); marginEnd = dp(4f)
            }
            contentDescription = label
            setOnClickListener { onClick() }
        }
        if (icon != null) {
            cell.addView(ImageView(this).apply {
                setImageDrawable(icon)
                layoutParams = LinearLayout.LayoutParams(dp(40f), dp(40f))
            })
        } else {
            cell.addView(TextView(this).apply {
                text = glyph ?: ""
                gravity = Gravity.CENTER
                setTextColor(colOrange)
                setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(22f))
                typeface = Typeface.DEFAULT_BOLD
                background = roundRect(colIconHi, 20f)
                layoutParams = LinearLayout.LayoutParams(dp(40f), dp(40f))
            })
        }
        cell.addView(TextView(this).apply {
            text = label
            setTextColor(colTextDark)
            setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(11f))
            gravity = Gravity.CENTER
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(6f) }
        })
        return cell
    }

    private fun buildDivider() = View(this).apply {
        setBackgroundColor(colBorder)
        layoutParams = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, 1
        ).apply { marginStart = dp(66f) }
    }

    // ── Actions ─────────────────────────────────────────────────────────────

    private fun copyText(text: String) {
        if (text.isBlank()) return
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText("snippet", text))
    }

    private fun copyImage(rawUri: String) {
        if (rawUri.isBlank()) { toast(str("noImage", "No image")); return }
        try {
            val file = File(rawUri.removePrefix("file://"))
            if (!file.exists()) { toast(str("imageNotFound", "Image not found")); return }
            val uri: Uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
            val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            cm.setPrimaryClip(ClipData.newUri(contentResolver, "snippet_image", uri))
            toast(str("imageCopied", "Image copied!"))
        } catch (_: Exception) {
            toast(str("imageCopyFailed", "Could not copy image"))
        }
    }

    /** Sends the snippet straight to one app (standard ACTION_SEND, limited to that package). */
    private fun shareToApp(app: ShareTargets.Installed, content: String, imageUri: String, appDropsText: Boolean) {
        try {
            val intent = buildShareIntent(content, imageUri).setPackage(app.packageName)
            if (intent.resolveActivity(packageManager) != null) {
                if (appDropsText && content.isNotBlank()) {
                    // This app ignores shared text, so put it on the clipboard for pasting.
                    copyText(content)
                    toast(str("captionCopied", "Text copied, paste it as your caption"))
                }
                startActivity(intent)
            } else {
                // The app can't take this kind of share (e.g. plain text to an
                // image-only app): copy the text and just open the app.
                if (content.isNotBlank()) {
                    copyText(content)
                    toast(str("pasteInApp", "Text copied, paste it in {app}").replace("{app}", app.label))
                }
                val launch = packageManager.getLaunchIntentForPackage(app.packageName)
                if (launch != null) startActivity(launch) else toast(str("shareFailed", "Could not open share sheet"))
            }
        } catch (_: Exception) {
            toast(str("shareFailed", "Could not open share sheet"))
        }
        finish()
    }

    private fun buildShareIntent(content: String, rawUri: String): Intent =
        Intent(Intent.ACTION_SEND).apply {
            if (rawUri.isNotBlank()) {
                type = "image/*"
                val file = File(rawUri.removePrefix("file://"))
                val uri = FileProvider.getUriForFile(this@CopyChoiceActivity, "$packageName.fileprovider", file)
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            } else {
                type = "text/plain"
            }
            if (content.isNotBlank()) putExtra(Intent.EXTRA_TEXT, content)
        }

    private fun shareSnippet(content: String, rawUri: String) {
        try {
            val intent = buildShareIntent(content, rawUri)
            startActivity(Intent.createChooser(intent, str("shareVia", "Share via")))
        } catch (_: Exception) {
            toast(str("shareFailed", "Could not open share sheet"))
        }
    }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()
}
