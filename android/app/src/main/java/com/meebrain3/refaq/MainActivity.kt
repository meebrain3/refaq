package com.meebrain3.refaq

import android.annotation.SuppressLint
import android.os.Bundle
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import com.meebrain3.refaq.assistant.AssistantBridge
import org.json.JSONObject
import java.io.File

/**
 * شل أندرويد بسيط: WebView بيفتح واجهة براعم.
 *
 * - الواجهة بتتخدم من نسخة محلية جوه التطبيق (مش من النت مباشرة)، فبتفتح offline
 *   وبتتحدّث عن طريق الـ OTA من غير ما حد يعيد تثبيت الـ APK.
 * - نفس الدومين (refaq.pages.dev) بيتخدم من الملفات المحلية، فالجلسة (localStorage)
 *   ومساحة البيانات بتفضل زي ما هي، والـ API بيقبل الـ origin ده.
 * - طلبات الـ API بتتخزن آخر نسخة منها، فلو النت قطع بيفضل يشتغل بآخر بيانات.
 */
class MainActivity : AppCompatActivity() {

    companion object {
        const val SITE_HOST = "refaq.pages.dev"
        const val SITE_URL = "https://refaq.pages.dev/"
        const val API_HOST = "refaq-api.meebrain3.workers.dev"
        const val AUTH_URL = "https://refaq-api.meebrain3.workers.dev/auth/google?return=https://refaq.pages.dev/auth"
        const val TOKEN_KEY = "refaq.api.token"

        // يوزر-اجنت متصفح حقيقي: جوجل بترفض تسجيل الدخول جوه WebView لو شافته (wv).
        private const val CHROME_UA =
            "Mozilla/5.0 (Linux; Android 13; SM-S911B) AppleWebKit/537.36 " +
                "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
    }

    private lateinit var webView: WebView
    private lateinit var splash: View
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var loader: WebViewAssetLoader? = null
    private var signInInFlight = false
    private var otaRollbackAttempted = false
    private var assistantBridge: AssistantBridge? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.web)
        splash = findViewById(R.id.splash)

        configureWebView()

        scope.launch {
            val dir = withContext(Dispatchers.IO) { UiStore.ensureSeeded(this@MainActivity) }
            loader = WebViewAssetLoader.Builder()
                .setDomain(SITE_HOST)
                .addPathHandler("/", WebViewAssetLoader.InternalStoragePathHandler(this@MainActivity, dir))
                .build()

            webView.loadUrl(SITE_URL)

            // فحص التحديث في الخلفية: النسخة الجديدة تتحمّل وتشتغل من الفتحة الجاية.
            withContext(Dispatchers.IO) {
                runCatching { OtaUpdater.check(this@MainActivity) }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
            userAgentString = CHROME_UA
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val url = request.url
                if (url.host == SITE_HOST) {
                    return loader?.shouldInterceptRequest(url)
                }
                if (url.host == API_HOST && request.method == "GET") {
                    return ApiCache.serve(this@MainActivity, request)
                }
                return null
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                // زرار «تسجيل الدخول بجوجل» في الواجهة بيروح على الـ worker:
                // بنوقفه وبنعمل تسجيل الدخول بجوجل أصلي (Credential Manager).
                if (url.host == API_HOST && url.path?.startsWith("/auth/google") == true) {
                    startSignIn()
                    return true
                }
                return false
            }

            override fun onPageFinished(view: WebView, url: String) {
                hideSplash()
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) {
                    hideSplash()
                    if (!rollbackBrokenOta()) {
                        Toast.makeText(this@MainActivity, R.string.offline_hint, Toast.LENGTH_LONG).show()
                    }
                }
            }
        }

        // المساعد المحلي: النموذج بيشتغل جوه التطبيق، والواجهة بتنادي BaraemNative.
        val bridge = AssistantBridge(this, webView)
        assistantBridge = bridge
        webView.addJavascriptInterface(bridge, AssistantBridge.JS_NAME)

        webView.webChromeClient = WebChromeClient()
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true)
    }

    /** إذا تعذّر تحميل صفحة OTA الرئيسية، ارجع مرة واحدة إلى آخر نسخة سليمة. */
    private fun rollbackBrokenOta(): Boolean {
        if (otaRollbackAttempted) return false
        val prefs = UiStore.prefs(this)
        val current = prefs.getString("current_dir", "base") ?: "base"
        val previous = prefs.getString("previous_dir", "base") ?: "base"
        if (current == previous || !Regex("[A-Za-z0-9._-]{1,64}").matches(previous)) return false
        val fallback = File(UiStore.root(this), previous)
        if (!File(fallback, "index.html").isFile) return false
        otaRollbackAttempted = true
        prefs.edit().putString("current_dir", previous).commit()
        webView.loadUrl(SITE_URL)
        return true
    }

    private fun startSignIn() {
        if (signInInFlight) return
        signInInFlight = true
        scope.launch {
            val result = NativeSignIn.signIn(this@MainActivity)
            signInInFlight = false
            result.onSuccess { token -> injectToken(token) }
                .onFailure { openAuthInWebView() }
        }
    }

    private fun injectToken(token: String) {
        val js = "try{localStorage.setItem('$TOKEN_KEY', ${JSONObject.quote(token)});}catch(e){}" +
            "location.replace('$SITE_URL#/');"
        webView.evaluateJavascript(js, null)
    }

    /** لو تسجيل الدخول الأصلي مش متاح (مفيش عميل أندرويد مسجّل)، نكمّل بجوجل جوه الويب. */
    private fun openAuthInWebView() {
        webView.loadUrl(AUTH_URL)
    }

    private fun hideSplash() {
        if (splash.visibility != View.VISIBLE) return
        splash.animate().alpha(0f).setDuration(200).withEndAction {
            splash.visibility = View.GONE
        }.start()
    }

    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) webView.onResume()
    }

    override fun onPause() {
        if (::webView.isInitialized) webView.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        assistantBridge?.shutdown()
        assistantBridge = null
        if (::webView.isInitialized) {
            webView.loadUrl("about:blank")
            webView.destroy()
        }
        super.onDestroy()
    }
}
