package com.clipboardsnippetboard.app

import android.os.Handler
import android.os.Looper
import android.widget.Toast
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class AndroidToastModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "AndroidToast"

    @ReactMethod
    fun show(message: String) {
        Handler(Looper.getMainLooper()).post {
            Toast.makeText(reactContext, message, Toast.LENGTH_SHORT).show()
        }
    }
}
