package com.meebrain3.refaq

import android.content.Context
import java.io.File

/**
 * نسخة الواجهة اللي التطبيق بيخدمها: ملفات جوه مساحة التطبيق.
 *
 * أول تشغيل: بننسخ النسخة المدمجة في الـ APK (assets/ui) لمجلد داخلي اسمه base.
 * بعد كده الـ OTA بينزّل نسخة أحدث في مجلد باسم النسخة، وبيبقى هو الحالي.
 */
object UiStore {

    private const val PREFS = "refaq_ui"
    private const val KEY_CURRENT = "current_dir"
    private const val BASE = "base"

    fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun root(context: Context) = File(context.filesDir, "ui")

    fun currentDir(context: Context): File {
        val name = prefs(context).getString(KEY_CURRENT, BASE) ?: BASE
        val dir = File(root(context), name)
        if (!isUsableContent(dir)) {
            val base = File(root(context), BASE)
            if (isUsableContent(base)) {
                prefs(context).edit().putString(KEY_CURRENT, BASE).apply()
                return base
            }
        }
        return dir
    }

    fun ensureSeeded(context: Context): File {
        val dir = currentDir(context)
        if (isUsableContent(dir)) return dir
        return seed(context)
    }

    private fun isUsableContent(dir: File): Boolean = File(dir, "data/index.json").isFile

    private fun seed(context: Context): File {
        val target = File(root(context), BASE)
        target.deleteRecursively()
        target.mkdirs()
        copyAssetDir(context, "ui", target)
        prefs(context).edit().putString(KEY_CURRENT, BASE).apply()
        return target
    }

    private fun copyAssetDir(context: Context, assetPath: String, target: File) {
        val children = context.assets.list(assetPath).orEmpty()
        if (children.isEmpty()) {
            // ملف
            target.parentFile?.mkdirs()
            context.assets.open(assetPath).use { input ->
                target.outputStream().use { output -> input.copyTo(output) }
            }
            return
        }
        target.mkdirs()
        for (child in children) {
            copyAssetDir(context, "$assetPath/$child", File(target, child))
        }
    }
}
