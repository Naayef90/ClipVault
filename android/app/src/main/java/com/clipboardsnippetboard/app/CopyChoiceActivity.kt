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

        options.addView(buildOption("📝", str("copyText", "Copy Text"), str("copyTextDesc", "Copy the text content only"), false) {
            copyText(content); toast(str("textCopied", "Text copied!")); finish()
        })
        options.addView(buildDivider())
        options.addView(buildOption("🖼️", str("copyImage", "Copy Image"), str("copyImageDesc", "Copy the image only"), false) {
            copyImage(imageUri); finish()
        })
        options.addView(buildDivider())
        options.addView(buildOption("🔗", str("share", "Share…"), str("shareDesc", "Text + Image via share sheet"), true) {
            shareSnippet(content, imageUri); finish()
        })

        sheet.addView(options)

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

    private fun shareSnippet(content: String, rawUri: String) {
        try {
            val intent = Intent(Intent.ACTION_SEND).apply {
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
            startActivity(Intent.createChooser(intent, str("shareVia", "Share via")))
        } catch (_: Exception) {
            toast(str("shareFailed", "Could not open share sheet"))
        }
    }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()
}
