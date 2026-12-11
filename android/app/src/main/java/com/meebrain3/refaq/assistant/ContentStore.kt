package com.meebrain3.refaq.assistant

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * محتوى الفئة اللي المساعد بيبني عليه ردّه.
 *
 * الترتيب: نسخة محفوظة على الجهاز (أحدث من ٧ أيام) → نسخة مدمجة في التطبيق
 * (assets/content) → الشبكة. كده المساعد بيشتغل أوفلاين من أول تشغيل.
 */
class ContentStore(private val context: Context) {

    private val cacheDir = File(context.filesDir, "content").apply { mkdirs() }

    fun load(stage: String, category: String): JSONObject? {
        val key = "$stage|$category"
        val cacheFile = File(cacheDir, sha1(key) + ".json")
        if (cacheFile.exists() && System.currentTimeMillis() - cacheFile.lastModified() < SEVEN_DAYS) {
            runCatching { return JSONObject(cacheFile.readText()) }
        }
        bundled(stage, category)?.let { return it }
        return fetch(stage, category) ?: runCatching {
            if (cacheFile.exists()) JSONObject(cacheFile.readText()) else null
        }.getOrNull()
    }

    private fun bundled(stage: String, category: String): JSONObject? = runCatching {
        val index = JSONObject(context.assets.open("content/index.json").reader().readText())
        val file = index.optString("$stage|$category", "")
        if (file.isBlank()) return null
        JSONObject(context.assets.open("content/$file").reader().readText())
    }.getOrNull()

    private fun fetch(stage: String, category: String): JSONObject? {
        val url = "$API_BASE/api/assistant/content?stage=" +
            java.net.URLEncoder.encode(stage, "UTF-8") + "&category=" +
            java.net.URLEncoder.encode(category, "UTF-8")
        return runCatching {
            val conn = URL(url).openConnection() as HttpURLConnection
            conn.connectTimeout = 8000
            conn.readTimeout = 12000
            try {
                if (conn.responseCode != 200) return null
                val text = conn.inputStream.bufferedReader().readText()
                val parsed = JSONObject(text)
                File(cacheDir, sha1("$stage|$category") + ".json").writeText(text)
                parsed
            } finally {
                conn.disconnect()
            }
        }.getOrNull()
    }

    private fun sha1(s: String): String =
        java.security.MessageDigest.getInstance("SHA-1")
            .digest(s.toByteArray())
            .joinToString("") { "%02x".format(it) }

    companion object {
        const val API_BASE = "https://refaq-api.meebrain3.workers.dev"
        private const val SEVEN_DAYS = 7L * 24 * 60 * 60 * 1000
    }
}
