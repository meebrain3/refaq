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
 * OTA لحزمة المحتوى الثابت المنشورة مع الموقع، بما فيها بيانات المراحل وصورها.
 * واجهة Android أصلية بـ Compose؛ لا تفتح WebView ولا تنفذ HTML/CSS/JS.
 * لا يتم تنزيل أو تنفيذ كود Kotlin/DEX؛ تحديث التطبيق الأصلي عبر APK/AAB جديد.
 * تبقى النسخة الحالية صالحة حتى يكتمل التنزيل والتحقق وفك الضغط بالكامل.
 */
object OtaUpdater {
    private const val BASE = "https://github.com/meebrain3/refaq/releases/download/rn-ota"
    private const val MANIFEST_URL = "$BASE/web-ota-manifest.json"
    private const val ZIP_URL = "$BASE/web-ui.zip"
    private const val MAX_ZIP_BYTES = 80L * 1024 * 1024
    private const val MAX_UNPACKED_BYTES = 160L * 1024 * 1024
    private const val MAX_ENTRIES = 4000

    fun check(context: Context) {
        val manifest = fetchText(MANIFEST_URL)?.let { runCatching { JSONObject(it) }.getOrNull() } ?: return
        val version = manifest.optString("version").trim()
        val expectedHash = manifest.optString("zip_sha256").lowercase()
        val expectedSize = manifest.optLong("zip_size", -1L)
        if (!version.matches(Regex("[A-Za-z0-9._-]{1,64}"))) return
        if (!expectedHash.matches(Regex("[a-f0-9]{64}"))) return
        if (expectedSize !in 1..MAX_ZIP_BYTES) return

        val prefs = UiStore.prefs(context)
        if (prefs.getString("current_dir", "base") == version) return

        val root = UiStore.root(context)
        root.mkdirs()
        val destination = File(root, version)
        if (!isUsableUi(destination)) {
            val zip = File(root, ".ota-${version}.zip")
            val staging = File(root, ".staging-${version}")
            zip.delete()
            staging.deleteRecursively()
            if (!fetchToFile(ZIP_URL, zip, MAX_ZIP_BYTES)) {
                zip.delete()
                return
            }
            if (zip.length() != expectedSize || sha256(zip) != expectedHash) {
                zip.delete()
                return
            }
            val unpacked = runCatching { unzipSafely(zip, staging) }.getOrDefault(false)
            zip.delete()
            if (!unpacked || !isUsableUi(staging)) {
                staging.deleteRecursively()
                return
            }
            destination.deleteRecursively()
            if (!staging.renameTo(destination)) {
                staging.copyRecursively(destination, overwrite = true)
                staging.deleteRecursively()
            }
            if (!isUsableUi(destination)) {
                destination.deleteRecursively()
                return
            }
        }

        val previous = prefs.getString("current_dir", "base") ?: "base"
        // التبديل لا يحدث إلا بعد تنزيل الحزمة والتحقق منها وفكّها بنجاح.
        prefs.edit().putString("previous_dir", previous).putString("current_dir", version).commit()
        // نحتفظ بالنسخة الحالية والسابقة ونسخة base كمسار استرجاع.
        root.listFiles()?.forEach { old ->
            if (old.isDirectory && old.name != version && old.name != previous && old.name != "base") {
                old.deleteRecursively()
            }
        }
    }

    private fun isUsableUi(dir: File): Boolean =
        File(dir, "index.html").isFile &&
            File(dir, "assets").isDirectory &&
            File(dir, "data/index.json").isFile &&
            File(dir, "data/stage-rows.json").isFile &&
            File(dir, "stages").isDirectory

    private fun unzipSafely(zip: File, target: File): Boolean {
        var expanded = 0L
        var entries = 0
        ZipInputStream(zip.inputStream().buffered()).use { zis ->
            val root = target.canonicalFile
            val rootPath = root.path + File.separator
            var entry = zis.nextEntry
            while (entry != null) {
                entries++
                if (entries > MAX_ENTRIES) return false
                val out = File(root, entry.name).canonicalFile
                if (out.path != root.path && !out.path.startsWith(rootPath)) return false
                if (entry.isDirectory) {
                    out.mkdirs()
                } else {
                    out.parentFile?.mkdirs()
                    FileOutputStream(out).use { output ->
                        val buffer = ByteArray(32 * 1024)
                        while (true) {
                            val n = zis.read(buffer)
                            if (n < 0) break
                            expanded += n
                            if (expanded > MAX_UNPACKED_BYTES) return false
                            output.write(buffer, 0, n)
                        }
                    }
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
        } finally { conn.disconnect() }
    }.getOrNull()

    private fun fetchToFile(url: String, target: File, maxBytes: Long): Boolean = runCatching {
        val conn = open(url)
        try {
            if (conn.responseCode !in 200..299) return@runCatching false
            val declared = conn.contentLengthLong
            if (declared > maxBytes) return@runCatching false
            conn.inputStream.use { input ->
                target.outputStream().buffered().use { output ->
                    val buffer = ByteArray(32 * 1024)
                    var total = 0L
                    while (true) {
                        val n = input.read(buffer)
                        if (n < 0) break
                        total += n
                        if (total > maxBytes) return@runCatching false
                        output.write(buffer, 0, n)
                    }
                }
            }
            true
        } finally { conn.disconnect() }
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
