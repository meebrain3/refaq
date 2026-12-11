package com.refaqapp.ota

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/**
 * تحديث الـ JS bundle (OTA) من غير APK جديد.
 *
 * الفكرة:
 * 1. عند فتح التطبيق: بنقرا مانيفست صغير من GitHub Releases فيه النسخة ورابط الباندل والهاش.
 * 2. لو النسخة مختلفة: بننزّل، بنتأكد من SHA-256، وبنحفظها في مجلد التطبيق.
 * 3. الباندل الجديد بيتحمّل من الفتحة الجاية (getDefaultReactHost -> jsBundleFilePath).
 * 4. لو التطبيق كراش وهو شغال على باندل OTA: بترجع تلقائيًا للنسخة السابقة (أو للمدمج في الـ APK)
 *    والنسخة اللي كسرت بتتحط في قائمة المتجاهلة.
 *
 * مفيش أي سر ولا خدمة مدفوعة: المانيفست والباندل ملفات عامة على GitHub Releases.
 */
object OtaManager {

    private const val PREFS = "refaq_ota"
    private const val KEY_ACTIVE = "active_version"
    private const val KEY_ACTIVE_PATH = "active_path"
    private const val KEY_PREVIOUS_PATH = "previous_path"
    private const val KEY_PENDING = "pending_version"
    private const val KEY_BLOCKED = "blocked_versions"

    // نفس الـ release اللي الـ workflow بينشر فيه (rn-ota)
    private const val MANIFEST_URL =
        "https://github.com/meebrain3/refaq/releases/download/rn-ota/ota-manifest.json"

    private const val MIN_BUNDLE_BYTES = 200L * 1024 // أي باندل حقيقي أكبر من كده

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun otaDir(context: Context) = File(context.filesDir, "ota").apply { mkdirs() }

    /** المسار اللي RN هيقرا منه، أو null لو المفروض يستخدم المدمج في الـ APK. */
    fun activeBundlePath(context: Context): String? {
        val p = prefs(context)
        val path = p.getString(KEY_ACTIVE_PATH, null) ?: return null
        val file = File(path)
        if (!file.exists() || file.length() < MIN_BUNDLE_BYTES) {
            // الملف اتشال أو ناقص: نرجع للمدمج
            p.edit().remove(KEY_ACTIVE_PATH).remove(KEY_ACTIVE).apply()
            return null
        }
        return file.absolutePath
    }

    /** بيتنادى بعد ما التطبيق يقوم كويس — بيثبت النسخة الجديدة وبيشيل القديمة. */
    fun confirm(context: Context) {
        val p = prefs(context)
        if (p.getString(KEY_PENDING, null) == null) return
        p.edit().putString(KEY_ACTIVE, p.getString(KEY_PENDING, null)).remove(KEY_PENDING).apply()
        val keep = p.getString(KEY_ACTIVE_PATH, null)
        otaDir(context).listFiles()?.forEach { f ->
            if (f.absolutePath != keep) f.delete()
        }
    }

    /** كراش: نرجع للنسخة السابقة ونمنع النسخة دي من الرجوع تاني. */
    fun onCrash(context: Context) {
        val p = prefs(context)
        val active = p.getString(KEY_ACTIVE_PATH, null) ?: return
        val version = p.getString(KEY_ACTIVE, null) ?: p.getString(KEY_PENDING, null)
        val previous = p.getString(KEY_PREVIOUS_PATH, null)

        val blocked = (p.getStringSet(KEY_BLOCKED, emptySet()) ?: emptySet()).toMutableSet()
        if (version != null) blocked.add(version)

        val edit = p.edit().putStringSet(KEY_BLOCKED, blocked).remove(KEY_PENDING).remove(KEY_ACTIVE)
        if (previous != null && File(previous).exists()) {
            edit.putString(KEY_ACTIVE_PATH, previous).putString(KEY_PREVIOUS_PATH, null)
        } else {
            edit.remove(KEY_ACTIVE_PATH).remove(KEY_PREVIOUS_PATH)
        }
        edit.apply()
        File(active).delete()
    }

    /** فحص وتنزيل نسخة أحدث. بيتنادى في الخلفية عند فتح التطبيق. */
    fun check(context: Context) {
        val p = prefs(context)
        val manifest = fetchManifest() ?: return
        val version = manifest.optString("version").trim()
        val url = manifest.optString("bundle").trim()
        val sha = manifest.optString("sha256").trim().lowercase()
        val minVersionCode = manifest.optInt("minVersionCode", 0)
        if (version.isEmpty() || url.isEmpty() || sha.isEmpty()) return
        if (version == p.getString(KEY_ACTIVE, null) || version == p.getString(KEY_PENDING, null)) return
        if ((p.getStringSet(KEY_BLOCKED, emptySet()) ?: emptySet()).contains(version)) return
        if (minVersionCode > 0 && appVersionCode(context) < minVersionCode) return

        val target = File(otaDir(context), "$version.bundle")
        if (target.exists() && target.length() > MIN_BUNDLE_BYTES) {
            activate(context, version, target)
            return
        }

        val tmp = File(otaDir(context), "$version.part")
        if (!download(url, tmp)) {
            tmp.delete()
            return
        }
        if (sha256(tmp) != sha) {
            tmp.delete()
            return
        }
        tmp.renameTo(target)
        activate(context, version, target)
    }

    private fun activate(context: Context, version: String, file: File) {
        val p = prefs(context)
        val current = p.getString(KEY_ACTIVE_PATH, null)
        p.edit()
            .putString(KEY_PENDING, version)
            .putString(KEY_PREVIOUS_PATH, current)
            .putString(KEY_ACTIVE_PATH, file.absolutePath)
            .apply()
    }

    private fun appVersionCode(context: Context): Int = runCatching {
        context.packageManager.getPackageInfo(context.packageName, 0).versionCode
    }.getOrDefault(0)

    private fun fetchManifest(): JSONObject? = runCatching {
        val conn = open(MANIFEST_URL)
        try {
            if (conn.responseCode !in 200..299) return@runCatching null
            val text = conn.inputStream.use { it.readBytes().toString(Charsets.UTF_8) }
            JSONObject(text)
        } finally {
            conn.disconnect()
        }
    }.getOrNull()

    private fun download(url: String, target: File): Boolean = runCatching {
        val conn = open(url)
        try {
            if (conn.responseCode !in 200..299) return@runCatching false
            conn.inputStream.use { input -> target.outputStream().use { input.copyTo(it) } }
            target.length() > MIN_BUNDLE_BYTES
        } finally {
            conn.disconnect()
        }
    }.getOrDefault(false)

    private fun open(url: String): HttpURLConnection {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = 10000
        conn.readTimeout = 30000
        conn.instanceFollowRedirects = true
        conn.setRequestProperty("User-Agent", "refaq-rn")
        return conn
    }

    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buf = ByteArray(256 * 1024)
            while (true) {
                val read = input.read(buf)
                if (read <= 0) break
                digest.update(buf, 0, read)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it.toInt() and 0xff) }
    }
}
