package com.meebrain3.refaq.assistant

import org.json.JSONArray
import org.json.JSONObject

/**
 * رد من غير نموذج خالص: بيتجمّع من محتوى الفئة نفسه.
 * ده اللي بيشتغل لما الجهاز مش قادر يشغّل النموذج ومفيش نت، فالمساعد بيفضل
 * يرد أوفلاين في كل الأحوال.
 */
object AnswerComposer {

    fun compose(content: JSONObject, age: String, question: String): String? {
        val ages = content.optJSONArray("ages")
        val firstAge = if (ages != null && ages.length() > 0) ages.getJSONObject(0).optString("id") else age
        val lessons = content.optJSONArray("lessons") ?: return null
        val words = question.split(' ', '،', '؟', '.', '\n').filter { it.length > 2 }.toSet()

        var bestBand: JSONObject? = null
        var bestTitle = ""
        var bestScore = -1
        for (i in 0 until lessons.length()) {
            val lesson = lessons.getJSONObject(i)
            val bands = lesson.optJSONObject("content") ?: continue
            val band = bands.optJSONObject(age) ?: bands.optJSONObject(firstAge) ?: continue
            val blob = lesson.optString("title") + " " + band.optString("behavior") + " " +
                (band.optJSONArray("actions")?.joined(" ") ?: "")
            val score = words.count { it.isNotEmpty() && blob.contains(it) }
            if (score > bestScore) {
                bestScore = score
                bestBand = band
                bestTitle = lesson.optString("title")
            }
        }
        val band = bestBand ?: return null
        val actions = band.optJSONArray("actions")
        val lines = ArrayList<String>()
        lines.add("الموقف ده مرتبط بـ«$bestTitle» في السن ده، وده شكله الطبيعي: " + band.optString("behavior"))
        if (actions != null) {
            for (i in 0 until minOf(3, actions.length())) lines.add(actions.optString(i))
        }
        val wordsLine = band.optString("words")
        if (wordsLine.isNotBlank()) lines.add("جملة تقولها للطفل: «$wordsLine»")
        return lines.joinToString("\n")
    }

    private fun JSONArray.joined(sep: String): String {
        val out = ArrayList<String>(length())
        for (i in 0 until length()) out.add(optString(i))
        return out.joinToString(sep)
    }
}
