package com.meebrain3.refaq.assistant

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject

/**
 * ترتيب المساعد:
 * 1) قواعد صارمة (سؤال طبي → دكتور، سؤال بره الفئة → تنبيه) من غير أي شبكة.
 * 2) Workers AI لو فيه نت.
 * 3) رد متجمّع من محتوى الفئة (أوفلاين دايمًا).
 */
class AssistantRepository(
    private val context: Context,
    private val emit: (String) -> Unit,
) {
    private val content = ContentStore(context)

    suspend fun ask(requestJson: String) {
        val started = System.currentTimeMillis()
        val request = runCatching { JSONObject(requestJson) }.getOrNull() ?: return
        val id = request.optString("id")
        val stage = request.optString("stage").trim()
        val category = request.optString("category").trim()
        val age = request.optString("age").trim()
        val question = request.optString("question").trim().take(600)
        val categoryContext = request.optString("categoryContext").take(10000)

        if (question.isBlank()) {
            reply(id, "error", "اكتبي سؤالك الأول.", "rule", started)
            return
        }

        Rules.medicalTermIn(question)?.let {
            reply(id, "doctor", Rules.DOCTOR_ANSWER, "rule", started)
            return
        }
        if (Rules.isOffTopic(question)) {
            reply(id, "scope", Rules.OFF_TOPIC_ANSWER, "rule", started)
            return
        }

        val body = withContext(Dispatchers.IO) { content.load(stage, category) }

        // 1) Workers AI لو فيه نت
        val remote = withContext(Dispatchers.IO) { RemoteAssistant.ask(stage, category, age, question, categoryContext) }
        if (remote != null) {
            val answer = remote.optString("answer")
            if (answer.isNotBlank()) {
                reply(id, remote.optString("kind", "answer"), answer, remote.optString("source", "workers-ai"), started)
                return
            }
        }

        // 2) أوفلاين: رد متجمّع من محتوى الفئة
        val composed = body?.let { AnswerComposer.compose(it, age, question) }
        if (composed != null) {
            reply(id, "answer", composed, "content", started)
            return
        }
        reply(id, "error", "مش قادر أوصل للرد دلوقتي. جربي تاني بعد شوية.", "none", started)
    }

    private fun reply(id: String, kind: String, answer: String, source: String, startedAt: Long) {
        publish(
            JSONObject()
                .put("id", id)
                .put("kind", kind)
                .put("answer", answer)
                .put("source", source)
                .put("ms", System.currentTimeMillis() - startedAt)
        )
    }

    private fun publish(payload: JSONObject) {
        val js = "window.__baraemResult && window.__baraemResult(" + payload.toString() + ");"
        emit(js)
    }
}
