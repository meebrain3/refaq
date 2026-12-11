package com.meebrain3.refaq.assistant

import android.content.Context
import com.meebrain3.refaq.llm.LocalLlm
import com.meebrain3.refaq.llm.ModelInstaller
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject

/**
 * ترتيب المساعد على الجهاز:
 * 1) قواعد صارمة (سؤال طبي → دكتور، سؤال بره الفئة → تنبيه) من غير نموذج.
 * 2) النموذج المحلي لو متحمّل، وردّه بيتفحص قبل ما يظهر.
 * 3) Workers AI لو فيه نت (نفس المسار القديم).
 * 4) رد متجمّع من محتوى الفئة (أوفلاين دايمًا).
 */
class AssistantRepository(
    private val context: Context,
    private val llm: LocalLlm,
    private val installer: ModelInstaller,
    private val scope: CoroutineScope,
    private val emit: (String) -> Unit,
) {
    private val content = ContentStore(context)

    fun statusJson(): JSONObject = JSONObject()
        .put("ready", llm.isModelReady())
        .put("configured", installer.isConfigured())
        .put("loaded", llm.isLoaded())
        .put("backend", llm.backend())
        .put("downloadedBytes", llm.downloadedBytes())
        .put("modelFile", llm.modelFile.name)

    fun prepareModel() {
        scope.launch {
            withContext(Dispatchers.IO) { llm.prepare { pct -> publish(JSONObject().put("event", "download").put("percent", pct)) } }
            publish(statusJson().put("event", "status"))
        }
    }

    suspend fun ask(requestJson: String) {
        val started = System.currentTimeMillis()
        val request = runCatching { JSONObject(requestJson) }.getOrNull() ?: return
        val id = request.optString("id")
        val stage = request.optString("stage").trim()
        val category = request.optString("category").trim()
        val age = request.optString("age").trim()
        val question = request.optString("question").trim().take(600)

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

        // 1) النموذج المحلي
        if (body != null && llm.isModelReady()) {
            val system = PromptBuilder.systemPrompt(body, age, question)
            val local = withContext(Dispatchers.IO) {
                runCatching { llm.generate(system, question) }.getOrNull()
            }
            val clean = cleanAnswer(local)
            if (clean != null && acceptable(clean)) {
                reply(id, "answer", clean, "local", started)
                return
            }
        }

        // 2) Workers AI لو فيه نت
        val remote = withContext(Dispatchers.IO) { RemoteAssistant.ask(stage, category, age, question) }
        if (remote != null) {
            val answer = remote.optString("answer")
            if (answer.isNotBlank()) {
                reply(id, remote.optString("kind", "answer"), answer, remote.optString("source", "workers-ai"), started)
                return
            }
        }

        // 3) أوفلاين بدون نموذج: رد متجمّع من المحتوى
        val composed = body?.let { AnswerComposer.compose(it, age, question) }
        if (composed != null) {
            reply(id, "answer", composed, "content", started)
            return
        }
        reply(id, "error", "مش قادر أوصل للرد دلوقتي. جربي تاني بعد شوية.", "none", started)
    }

    /** نفس تنظيف الـ Worker: من غير ماركداون ولا نجوم ولا سطور زيادة. */
    private fun cleanAnswer(text: String?): String? {
        if (text.isNullOrBlank()) return null
        return text
            .replace(Regex("[*_`#>]"), "")
            .replace(Regex("(?m)^\\s*[-•]\\s*"), "")
            .replace(Regex("\\n{3,}"), "\n\n")
            .trim()
            .take(1200)
    }

    /**
     * فلتر جودة للنموذج الصغير: بنرفض الرد اللي فيه لاتيني غريب، أو قصير أوي،
     * أو بيكرر نفس السطر (الموديلات الصغيرة بتلف حوالين نفسها).
     */
    private fun acceptable(answer: String): Boolean {
        if (answer.length < 40) return false
        if (Regex("[A-Za-z]{2,}").containsMatchIn(answer.replace("WHO", ""))) return false
        val lines = answer.split('\n').map { it.trim() }.filter { it.isNotEmpty() }
        if (lines.size >= 3) {
            val distinct = lines.distinct().size.toDouble() / lines.size
            if (distinct < 0.6) return false
        }
        return true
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
