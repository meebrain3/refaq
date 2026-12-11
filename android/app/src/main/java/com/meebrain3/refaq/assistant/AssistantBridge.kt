package com.meebrain3.refaq.assistant

import android.content.Context
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.meebrain3.refaq.llm.LocalLlm
import com.meebrain3.refaq.llm.ModelInstaller
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * الجسر بين واجهة الويب والمساعد المحلي.
 * الواجهة بتنادي: BaraemNative.status() / prepare() / ask(requestJson) / cancel().
 * الرد بيرجع للواجهة عبر window.__baraemResult(json) بنفس id الطلب.
 */
class AssistantBridge(
    context: Context,
    private val webView: WebView,
) {
    private val scope = CoroutineScope(Dispatchers.Main + SupervisorJob())
    private val llm = LocalLlm(context.applicationContext)
    private val installer = ModelInstaller(context.applicationContext)
    private val repository = AssistantRepository(context.applicationContext, llm, installer, scope) { js ->
        webView.post { webView.evaluateJavascript(js, null) }
    }

    @JavascriptInterface
    fun status(): String = repository.statusJson().toString()

    @JavascriptInterface
    fun prepare() {
        scope.launch { repository.prepareModel() }
    }

    @JavascriptInterface
    fun ask(requestJson: String) {
        scope.launch { repository.ask(requestJson) }
    }

    @JavascriptInterface
    fun cancel() {
        llm.cancel()
    }

    fun shutdown() {
        llm.close()
        scope.cancel()
    }

    companion object {
        const val JS_NAME = "BaraemNative"
    }
}
