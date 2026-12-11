package com.meebrain3.refaq

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.zip.ZipInputStream

/**
 * تحديث الواجهة (OTA): التطبيق بيقرا manifest النسخة من GitHub Releases،
 * ولو فيه نسخة أحدث بينزّل الـ zip، بيتأكد من الهاش، بيفكّه في مجلد جديد،
 * وبيخليه هو الحالي — من غير ما حد يعيد تثبيت APK.
 *
 * النسخة الجديدة بتشتغل من أول فتحة جاية للتطبيق (كل اللي اتحمّل في الخلفية).
 */
object OtaUpdater {

    private const val BASE = "https://github.com/meebrain3/refaq/releases/download/ota"
    private const val MANIFEST_URL = "$BASE/ota-manifest.json"
    private const val ZIP_URL = "$BASE/ui.zip"

    fun check(context: Context) {
        val manifest = fetchText(MANIFEST_URL)?.let { JSONObject(it) } ?: return
        val version = manifest.optString("version").trim()
        if (version.isEmpty() || !version.matches(Regex("[A-Za-z0-9._-]{1,64}"))) return

        val prefs = UiStore.prefs(context)
        if (prefs.getString("current_dir", "base") == version) return

        val dir = File(UiStore.root(context), version)
        if (!File(dir, "index.html").exists()) {
            if (!download(dir, manifest)) return
        }

        prefs.edit().putString("current_dir", version).apply()

        // ننضّف النسخ القديمة ونسيب base كنسخة أمان.
        UiStore.root(context).listFiles()?.forEach { old ->
            if (old.name != version && old.name != "base") old.deleteRecursively()
        }
    }

    private fun download(dir: File, manifest: JSONObject): Boolean {
        val expected = manifest.optString("zip_sha256").lowercase()
        val tmp = File(dir.parentFile ?: dir, "ui-download.zip")
        tmp.delete()
        if (!fetchToFile(ZIP_URL, tmp)) return false
        if (expected.isNotEmpty() && sha256(tmp) != expected) {
            tmp.delete()
            return false
        }
        val ok = runCatching {
            dir.deleteRecursively()
            dir.mkdirs()
            unzip(tmp, dir)
            File(dir, "index.html").exists()
        }.getOrDefault(false)
        tmp.delete()
        if (!ok) dir.deleteRecursively()
        return ok
    }

    private fun unzip(zip: File, target: File): Boolean {
        ZipInputStream(zip.inputStream().buffered()).use { zis ->
            var entry = zis.nextEntry
            val root = target.canonicalPath
            while (entry != null) {
                val out = File(target, entry.name)
                if (!out.canonicalPath.startsWith(root + File.separator) && out.canonicalPath != root) {
                    throw IllegalStateException("zip slip: ${entry.name}")
                }
                if (entry.isDirectory) {
                    out.mkdirs()
                } else {
                    out.parentFile?.mkdirs()
                    FileOutputStream(out).use { fos -> zis.copyTo(fos) }
                }
                zis.closeEntry()
                entry = zis.nextEntry
            }
        }
        return true
    }

    private fun fetchText(url: String): String? = runCatching {
        val conn = open(url)
        try {
            if (conn.responseCode !in 200..299) return@runCatching null
            conn.inputStream.use { it.readBytes().toString(Charsets.UTF_8) }
        } finally {
            conn.disconnect()
        }
    }.getOrNull()

    private fun fetchToFile(url: String, target: File): Boolean = runCatching {
        val conn = open(url)
        try {
            if (conn.responseCode !in 200..299) return@runCatching false
            conn.inputStream.use { input -> target.outputStream().use { input.copyTo(it) } }
            true
        } finally {
            conn.disconnect()
        }
    }.getOrDefault(false)

    private fun open(url: String): HttpURLConnection {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = 8000
        conn.readTimeout = 30000
        conn.instanceFollowRedirects = true
        conn.setRequestProperty("User-Agent", "refaq-android")
        return conn
    }

    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buf = ByteArray(64 * 1024)
            while (true) {
                val read = input.read(buf)
                if (read <= 0) break
                digest.update(buf, 0, read)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it.toInt() and 0xff) }
    }
}
