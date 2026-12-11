package com.meebrain3.refaq.assistant

import android.content.Context
import android.webkit.JavascriptInterface
import android.webkit.WebView
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * الجسر بين واجهة الويب والمساعد.
 * الواجهة بتنادي: BaraemNative.ask(requestJson).
 * الرد بيرجع للواجهة عبر window.__baraemResult(json) بنفس id الطلب.
 */
class AssistantBridge(
    context: Context,
    private val webView: WebView,
) {
    private val scope = CoroutineScope(Dispatchers.Main + SupervisorJob())
    private val repository = AssistantRepository(context.applicationContext) { js ->
        webView.post { webView.evaluateJavascript(js, null) }
    }

    @JavascriptInterface
    fun ask(requestJson: String) {
        scope.launch { repository.ask(requestJson) }
    }

    fun shutdown() {
        scope.cancel()
    }

    companion object {
        const val JS_NAME = "BaraemNative"
    }
}
