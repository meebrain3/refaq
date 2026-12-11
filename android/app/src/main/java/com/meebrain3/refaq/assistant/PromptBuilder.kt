package com.meebrain3.refaq.assistant

import org.json.JSONArray
import org.json.JSONObject

/**
 * بيبني الطلب اللي بيروح للنموذج المحلي.
 *
 * النموذج صغير، فمش بنرمي عليه كل محتوى الفئة (٦٠٠٠ حرف ≈ ٢٤٠٠ توكن على 1.7B
 * على معالج واحد). بنختار الدرس الأقرب للسؤال + أفكار الوجبات، فالطلب بيقرب من
 * ٦٠٠–٧٠٠ توكن، وده اللي بيخلي الرد يطلع في ثواني على تليفون عادي.
 */
object PromptBuilder {

    // ملاحظة من التجربة على Qwen3-1.7B: لما نحط مثال كامل بأسلوب معيّن النموذج
    // بينسخ المثال نفسه بدل محتوى الفئة، ولما نحط عناوين زي «خطوة أولى» بينسخ
    // العناوين. الشكل التالي هو اللي طلع أنضف رد وأكتر التزامًا بالمحتوى.
    private val SYSTEM = listOf(
        "إنت مساعد لأهل أطفال صغيرين في تطبيق «براعم». بتتكلم مصري بسيط ومختصر.",
        "شكل الرد المطلوب: سطر وصف، وبعده ٣ سطور خطوات، وبعده سطر «جملة تقولها للطفل: ...».",
        "اكتب السطور نفسها من غير أي تسميات زي «سطر واحد» أو «خطوة أولى» أو «خطوة تانية».",
        "استخدم المحتوى اللي تحت بس. ممنوع تشخيص أو دوا أو جرعة؛ لو السؤال طبي قول إنه محتاج دكتور أطفال.",
        "من غير عناوين ولا ماركداون ولا مقدمات.",
    ).joinToString("\n")

    fun systemPrompt(content: JSONObject, age: String, question: String): String {
        val context = compactContext(content, age, question)
        return if (context.isBlank()) SYSTEM else SYSTEM + "\n\nالمحتوى:\n" + context
    }

    /** الدرس الأقرب لكلمات السؤال + سطر أفكار الوجبات. */
    fun compactContext(content: JSONObject, age: String, question: String): String {
        val ages = content.optJSONArray("ages")
        val firstAge = if (ages != null && ages.length() > 0) ages.getJSONObject(0).optString("id") else age
        val lessons = content.optJSONArray("lessons") ?: return ""
        val words = question.split(' ', '،', '؟', '.', '\n').filter { it.length > 2 }.toSet()

        var best: JSONObject? = null
        var bestBand: JSONObject? = null
        var bestScore = -1

        for (i in 0 until lessons.length()) {
            val lesson = lessons.getJSONObject(i)
            val bands = lesson.optJSONObject("content") ?: continue
            val band = bands.optJSONObject(age) ?: bands.optJSONObject(firstAge) ?: continue
            val blob = buildString {
                append(lesson.optString("title")).append(' ')
                append(band.optString("science")).append(' ')
                append(band.optString("behavior")).append(' ')
                append(band.optJSONArray("actions")?.joined(" ") ?: "")
            }
            val score = words.count { it.isNotEmpty() && blob.contains(it) }
            if (score > bestScore) {
                bestScore = score
                best = lesson
                bestBand = band
            }
        }
        if (best == null || bestBand == null) return ""

        val sb = StringBuilder()
        sb.append("درس: ").append(best.optString("title")).append('\n')
        sb.append("الخلفية: ").append(bestBand.optString("science")).append('\n')
        sb.append("في السن ده: ").append(bestBand.optString("behavior")).append('\n')
        sb.append("خطوات: ").append(bestBand.optJSONArray("actions")?.joined(" / ") ?: "").append('\n')
        sb.append("جملة تقولها: ").append(bestBand.optString("words")).append('\n')
        sb.append("ما تعملهوش: ").append(bestBand.optJSONArray("avoid")?.joined(" / ") ?: "")

        val meals = content.optJSONArray("mealIdeas")
        if (meals != null && meals.length() > 0) {
            sb.append("\n\nأفكار وجبات:")
            for (i in 0 until meals.length()) {
                val m = meals.getJSONObject(i)
                sb.append('\n').append(m.optString("time")).append(": ")
                    .append(m.optJSONArray("ideas")?.joined("، ") ?: "")
            }
        }
        return sb.toString()
    }

    private fun JSONArray.joined(sep: String): String {
        val out = ArrayList<String>(length())
        for (i in 0 until length()) out.add(optString(i))
        return out.joinToString(sep)
    }
}
