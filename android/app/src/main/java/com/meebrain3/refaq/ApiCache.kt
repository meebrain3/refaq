package com.meebrain3.refaq

import android.content.Context
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/**
 * كاش لطلبات الـ API: بنجيب من النت الأول، ولو النت قطع بنخدم آخر نسخة محفوظة.
 * كده التطبيق بيفتح ويشتغل بآخر بيانات (المواقف، البطاقات، بيانات الحساب) وهو offline.
 */
object ApiCache {

    private const val CONNECT_TIMEOUT = 5000
    private const val READ_TIMEOUT = 12000
    private const val SITE_ORIGIN = "https://refaq.pages.dev"

    private class Live(val status: Int, val contentType: String, val body: ByteArray)

    fun serve(context: Context, request: WebResourceRequest): WebResourceResponse? {
        val url = request.url.toString()
        val dir = File(context.filesDir, "api-cache").apply { mkdirs() }
        val key = sha1(url)
        val bodyFile = File(dir, "$key.body")
        val metaFile = File(dir, "$key.meta")

        val live = runCatching { fetch(url, request.requestHeaders) }.getOrNull()
        if (live != null && live.status in 200..299 && live.body.isNotEmpty()) {
            runCatching {
                bodyFile.writeBytes(live.body)
                metaFile.writeText("${live.contentType}\n${live.status}")
            }
            return response(live.contentType, live.status, live.body)
        }

        if (bodyFile.exists() && bodyFile.length() > 0) {
            val contentType = metaFile.takeIf { it.exists() }
                ?.readText()?.lineSequence()?.firstOrNull()
                ?.takeIf { it.isNotBlank() }
                ?: "application/json; charset=utf-8"
            return response(contentType, 200, bodyFile.readBytes())
        }

        return null
    }

    private fun fetch(url: String, headers: Map<String, String>): Live {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = CONNECT_TIMEOUT
        conn.readTimeout = READ_TIMEOUT
        conn.instanceFollowRedirects = true
        conn.requestMethod = "GET"
        for ((k, v) in headers) {
            if (k.equals("authorization", true) || k.equals("accept", true)) {
                conn.setRequestProperty(k, v)
            }
        }
        val status = conn.responseCode
        val stream = if (status in 200..299) conn.inputStream else conn.errorStream
        val body = runCatching { stream?.use { it.readBytes() } ?: ByteArray(0) }.getOrDefault(ByteArray(0))
        val contentType = conn.contentType ?: "application/json; charset=utf-8"
        conn.disconnect()
        return Live(status, contentType, body)
    }

    private fun response(contentType: String, status: Int, body: ByteArray): WebResourceResponse {
        val res = WebResourceResponse(contentType, "utf-8", ByteArrayInputStream(body))
        res.setStatusCodeAndReasonPhrase(status, if (status < 400) "OK" else "Error")
        res.setResponseHeaders(
            mapOf(
                "Access-Control-Allow-Origin" to SITE_ORIGIN,
                "Access-Control-Allow-Credentials" to "false",
                "Cache-Control" to "no-store"
            )
        )
        return res
    }

    private fun sha1(value: String): String {
        val digest = MessageDigest.getInstance("SHA-1").digest(value.toByteArray())
        return digest.joinToString("") { "%02x".format(it.toInt() and 0xff) }
    }
}
