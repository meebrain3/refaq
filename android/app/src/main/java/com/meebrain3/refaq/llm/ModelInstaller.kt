package com.meebrain3.refaq.llm

import android.content.Context
import android.os.StatFs
import com.meebrain3.refaq.BuildConfig
import java.io.File
import java.io.RandomAccessFile
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/**
 * تنزيل ملف النموذج عند أول تشغيل.
 *
 * - التنزيل بيكمل من مكانه لو النت قطع (Range + ملف .part).
 * - بيتأكد من SHA-256 قبل ما يعتمده.
 * - بيرفض التنزيل لو المساحة مش كفاية.
 *
 * مكان الملف الافتراضي: GitHub Release على مستودع التطبيق (مجاني ومن غير كارت).
 */
class ModelInstaller(private val context: Context) {

    private val dir: File get() = File(context.filesDir, "models").apply { mkdirs() }

    val targetFile: File get() = File(dir, BuildConfig.MODEL_FILE_NAME)

    private val partFile: File get() = File(dir, BuildConfig.MODEL_FILE_NAME + ".part")

    fun isConfigured(): Boolean = BuildConfig.MODEL_URL.isNotBlank()

    fun isReady(): Boolean = targetFile.exists() && targetFile.length() > MIN_BYTES

    fun downloadedBytes(): Long = if (isReady()) targetFile.length() else partFile.length()

    suspend fun ensure(onProgress: (Int) -> Unit = {}): Boolean {
        if (isReady()) return true
        if (!isConfigured()) return false
        if (!hasRoom()) return false

        val ok = runCatching { download(onProgress) }.getOrDefault(false)
        if (!ok) return false

        val expected = BuildConfig.MODEL_SHA256
        if (expected.isNotBlank() && !sha256(partFile).equals(expected, ignoreCase = true)) {
            partFile.delete()
            return false
        }
        return partFile.renameTo(targetFile)
    }

    private fun hasRoom(): Boolean {
        val stat = StatFs(dir.absolutePath)
        val free = stat.availableBytes
        return free > MIN_BYTES + 200L * 1024 * 1024
    }

    private fun download(onProgress: (Int) -> Unit): Boolean {
        val existing = if (partFile.exists()) partFile.length() else 0L
        val conn = URL(BuildConfig.MODEL_URL).openConnection() as HttpURLConnection
        conn.connectTimeout = 15000
        conn.readTimeout = 30000
        conn.instanceFollowRedirects = true
        if (existing > 0) conn.setRequestProperty("Range", "bytes=$existing-")
        try {
            val code = conn.responseCode
            if (code != 200 && code != 206) return false
            val total = conn.contentLengthLong + if (code == 206) existing else 0L

            conn.inputStream.use { input ->
                RandomAccessFile(partFile, "rw").use { out ->
                    if (code == 200) out.setLength(0)
                    out.seek(if (code == 206) existing else 0L)
                    val buffer = ByteArray(256 * 1024)
                    var written = out.length()
                    while (true) {
                        val read = input.read(buffer)
                        if (read <= 0) break
                        out.write(buffer, 0, read)
                        written += read
                        if (total > 0) onProgress(((written * 100) / total).toInt())
                    }
                }
            }
            return partFile.length() > MIN_BYTES
        } finally {
            conn.disconnect()
        }
    }

    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buffer = ByteArray(1 shl 20)
            while (true) {
                val read = input.read(buffer)
                if (read <= 0) break
                digest.update(buffer, 0, read)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }

    companion object {
        // أصغر حجم معقول لأي نموذج لغوي (ميغابايتات، مش ملف خطأ HTML)
        private const val MIN_BYTES = 100L * 1024 * 1024
    }
}
