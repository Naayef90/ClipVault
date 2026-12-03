package com.clipboardsnippetboard.app

import android.content.Intent
import androidx.core.content.FileProvider
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import java.io.File

class LaunchActivityModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "LaunchActivity"

    @ReactMethod
    fun openCopyChoice(data: ReadableMap) {
        val intent = Intent(reactContext, CopyChoiceActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            putExtra("title",    data.getString("title")    ?: "")
            putExtra("content",  data.getString("content")  ?: "")
            putExtra("imageUri", data.getString("imageUri") ?: "")
            // Translated UI text and direction come from JS, so the popup
            // follows the in-app language choice rather than the phone's.
            if (data.hasKey("strings")) {
                val strings = data.getMap("strings")
                val bundle = android.os.Bundle()
                strings?.toHashMap()?.forEach { (k, v) -> bundle.putString(k, v?.toString()) }
                putExtra("strings", bundle)
            }
            if (data.hasKey("rtl")) putExtra("rtl", data.getBoolean("rtl"))
        }
        reactContext.startActivity(intent)
    }

    /** Restarts the app process, used after a language change flips RTL/LTR. */
    @ReactMethod
    fun restartApp() {
        val launch = reactContext.packageManager
            .getLaunchIntentForPackage(reactContext.packageName) ?: return
        val restart = Intent.makeRestartActivityTask(launch.component)
        reactContext.startActivity(restart)
        Runtime.getRuntime().exit(0)
    }

    @ReactMethod
    fun shareSnippet(data: ReadableMap) {
        val chooserTitle = if (data.hasKey("chooserTitle")) data.getString("chooserTitle") ?: "Share via" else "Share via"
        val content  = data.getString("content")  ?: ""
        val imageUri = data.getString("imageUri") ?: ""
        try {
            val intent = Intent(Intent.ACTION_SEND).apply {
                if (imageUri.isNotBlank()) {
                    type = "image/*"
                    val file = File(imageUri.removePrefix("file://"))
                    val uri = FileProvider.getUriForFile(
                        reactContext, "${reactContext.packageName}.fileprovider", file
                    )
                    putExtra(Intent.EXTRA_STREAM, uri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                } else {
                    type = "text/plain"
                }
                if (content.isNotBlank()) putExtra(Intent.EXTRA_TEXT, content)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            val chooser = Intent.createChooser(intent, chooserTitle).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(chooser)
        } catch (_: Exception) { }
    }
}
