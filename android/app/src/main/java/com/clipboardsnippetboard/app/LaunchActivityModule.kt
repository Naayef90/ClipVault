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
        }
        reactContext.startActivity(intent)
    }

    @ReactMethod
    fun shareSnippet(data: ReadableMap) {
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
            val chooser = Intent.createChooser(intent, "Share via").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(chooser)
        } catch (_: Exception) { }
    }
}
