package com.meebrain3.refaq.assistant

import com.meebrain3.refaq.NativeApi
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * الخطة الاحتياطية: نفس مسار المساعد اللي شغال دلوقتي على Cloudflare Workers AI.
 * بيتنادى بس لما النموذج المحلي مش متحمّل أو الجهاز مش قادر يشغّله.
 */
object RemoteAssistant {

    fun ask(stage: String, category: String, age: String, question: String, categoryContext: String = ""): JSONObject? = runCatching {
        val body = JSONObject()
            .put("stage", stage)
            .put("category", category)
            .put("age", age)
            .put("question", question)
            .put("categoryContext", categoryContext.take(10000))
            .toString()

        val conn = URL("${NativeApi.CHAT_BASE_URL}/api/ask").openConnection() as HttpURLConnection
        conn.requestMethod = "POST"
        conn.doOutput = true
        conn.connectTimeout = 8000
        conn.readTimeout = 90000
        conn.setRequestProperty("content-type", "application/json; charset=utf-8")
        try {
            conn.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
            if (conn.responseCode != 200) return null
            JSONObject(conn.inputStream.bufferedReader().readText())
        } finally {
            conn.disconnect()
        }
    }.getOrNull()
}
