package com.meebrain3.refaq

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** شبكة Android الأصلية: لا يوجد WebView ولا تحميل واجهة من موقع خارجي. */
object NativeApi {
    const val BASE_URL = "https://refaq-api.meebrain3.workers.dev"
    const val CHAT_BASE_URL = "https://zazo-parents-demo-2.meebrain3.workers.dev"
    private const val TIMEOUT_MS = 15_000

    suspend fun me(token: String): JSONObject = request("GET", "/api/me", token = token) as JSONObject

    suspend fun card(stageId: String, name: String): JSONObject? {
        val stage = encode(stageId)
        val category = encode(name)
        val response = request("GET", "/api/cards/$stage/$category") as? JSONObject
        return response?.optJSONObject("card")
    }

    suspend fun foodWeightContent(stageId: String, category: String): JSONObject =
        request("GET", "/api/assistant/content?stage=${encode(stageId)}&category=${encode(category)}") as JSONObject

    suspend fun videos(): JSONArray {
        val response = request("GET", "/api/videos")
        return when (response) {
            is JSONArray -> response
            is JSONObject -> response.optJSONArray("items") ?: JSONArray()
            else -> JSONArray()
        }
    }

    suspend fun specialist(): JSONObject? {
        val response = request("GET", "/api/specialist") as? JSONObject ?: return null
        return (response.optJSONObject("specialist") ?: response)
            .takeIf { it.has("name") || it.has("phone") }
    }

    suspend fun generateStageScenario(stage: String, category: String, question: String, token: String): JSONObject = request(
        "POST",
        "/api/chat/scenario",
        token = token,
        body = JSONObject()
            .put("stage", stage)
            .put("category", category)
            .put("question", question.take(400)),
        timeoutMs = 90000
    ) as JSONObject

    suspend fun askAssistant(stage: String, category: String, age: String, question: String, categoryContext: String = ""): JSONObject =
        request(
            "POST",
            "/api/ask",
            body = JSONObject()
                .put("stage", stage)
                .put("category", category)
                .put("age", age)
                .put("question", question.trim().take(600))
                .put("categoryContext", categoryContext.take(10000)),
            baseUrl = CHAT_BASE_URL,
            timeoutMs = 90000
        ) as JSONObject

    suspend fun generateAssistantLesson(
        stage: String,
        category: String,
        age: String,
        categoryContext: String,
        lessonIndex: Int,
        previousLessons: List<String>,
    ): JSONObject = request(
        "POST",
        "/api/lesson",
        body = JSONObject()
            .put("stage", stage)
            .put("category", category)
            .put("age", age)
            .put("categoryContext", categoryContext.take(10000))
            .put("lessonIndex", lessonIndex)
            .put("previousLessons", JSONArray(previousLessons.takeLast(10))),
        baseUrl = CHAT_BASE_URL,
        timeoutMs = 90000
    ) as JSONObject

    private suspend fun request(
        method: String,
        path: String,
        token: String? = null,
        body: JSONObject? = null,
        baseUrl: String = BASE_URL,
        timeoutMs: Int = TIMEOUT_MS,
    ): Any? = withContext(Dispatchers.IO) {
        val connection = (URL(baseUrl + path).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = TIMEOUT_MS
            readTimeout = timeoutMs
            setRequestProperty("Accept", "application/json")
            token?.takeIf { it.isNotBlank() }?.let { setRequestProperty("Authorization", "Bearer $it") }
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
        }
        try {
            if (body != null) {
                OutputStreamWriter(connection.outputStream, Charsets.UTF_8).use { it.write(body.toString()) }
            }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val text = stream?.use { it.readBytes().toString(Charsets.UTF_8) }.orEmpty()
            if (status !in 200..299) {
                val error = runCatching { JSONObject(text) }.getOrNull()
                throw IllegalStateException(
                    error?.optString("error_description")?.takeIf(String::isNotBlank)
                        ?: error?.optString("error")?.takeIf(String::isNotBlank)
                        ?: "تعذر الاتصال بالخدمة (${status})"
                )
            }
            if (text.isBlank()) null
            else if (text.trimStart().startsWith("[")) JSONArray(text)
            else JSONObject(text)
        } finally {
            connection.disconnect()
        }
    }

    private fun encode(value: String): String = URLEncoder.encode(value, "UTF-8").replace("+", "%20")
}

/** يقرأ البيانات المنشورة مع OTA من مجلد الإصدار، مع fallback إلى أصول APK المدمجة. */
object NativeContent {
    suspend fun readText(context: Context, relativePath: String): String = withContext(Dispatchers.IO) {
        val safePath = relativePath.removePrefix("/")
        val active = runCatching { UiStore.currentDir(context) }.getOrNull()
        val file = active?.let { java.io.File(it, safePath) }
        if (file?.isFile == true) return@withContext file.readText(Charsets.UTF_8)
        context.assets.open("ui/$safePath").bufferedReader(Charsets.UTF_8).use { it.readText() }
    }

    suspend fun readJson(context: Context, relativePath: String): JSONObject =
        JSONObject(readText(context, relativePath))
}

object NativeAssistantContext {
    fun build(data: JSONObject?, stage: String, category: String, age: String): String {
        val summary = JSONObject()
            .put("stage", stage)
            .put("category", category)
            .put("age", JSONObject().put("id", age))
        if (data == null) return summary.toString()
        summary.put("stageTitle", data.optString("stageTitle"))
            .put("description", data.optString("description"))
            .put("reviewStatus", data.optString("editorialStatus"))
            .put("reviewNote", data.optString("reviewNote"))

        val ages = data.optJSONArray("ages")
        if (ages != null) for (i in 0 until ages.length()) {
            val item = ages.optJSONObject(i) ?: continue
            if (item.optString("id") == age) {
                summary.put("age", JSONObject().put("id", age).put("label", item.optString("label")).put("title", item.optString("title")))
                break
            }
        }

        val lessons = JSONArray()
        val lessonArray = data.optJSONArray("lessons")
        if (lessonArray != null) for (i in 0 until lessonArray.length()) {
            val lesson = lessonArray.optJSONObject(i) ?: continue
            val contents = lesson.optJSONObject("content")
            val band = contents?.optJSONObject(age) ?: contents?.keys()?.asSequence()?.firstOrNull()?.let { contents.optJSONObject(it) }
            lessons.put(JSONObject().put("title", lesson.optString("title")).put("intro", lesson.optString("intro")).put("ageContent", band ?: JSONObject()))
        }
        summary.put("lessons", lessons)
            .put("quickTips", data.optJSONArray("quickTips") ?: JSONArray())
            .put("doctorWhen", data.optJSONArray("doctorWhen") ?: JSONArray())
        data.optJSONArray("categories")?.let { categories ->
            for (i in 0 until categories.length()) {
                val item = categories.optJSONObject(i) ?: continue
                if (item.optString("name") == category) {
                    summary.put("categorySummary", item.optJSONObject("card") ?: JSONObject())
                    break
                }
            }
        }
        val sources = JSONArray()
        data.optJSONArray("sources")?.let { sourceArray ->
            for (i in 0 until sourceArray.length()) {
                val source = sourceArray.optJSONObject(i) ?: continue
                sources.put(JSONObject().put("label", source.optString("label")).put("url", source.optString("url")))
            }
        }
        summary.put("sources", sources)
        return summary.toString().take(10000)
    }
}
