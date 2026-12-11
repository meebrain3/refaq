package com.meebrain3.refaq

import android.app.Activity
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

/**
 * تسجيل الدخول بجوجل من داخل التطبيق (Credential Manager) بدل ما نفتح جوجل جوه WebView
 * (جوجل بترفض تسجيل الدخول جوه WebView). بناخد Google ID token، بنبدله بجلسة براعم
 * من الـ API، وبعدها بنحط الجلسة في localStorage بتاع الواجهة.
 */
object NativeSignIn {

    // نفس الـ web client ID اللي الـ worker بيقبل الـ audience بتاعه.
    private const val WEB_CLIENT_ID =
        "384872443522-6m7ebl9mqnl1vit7n946n01v56pu6fuq.apps.googleusercontent.com"
    private const val EXCHANGE_URL = "https://refaq-api.meebrain3.workers.dev/api/auth/google"

    suspend fun signIn(activity: Activity): Result<String> = runCatching {
        val option = GetGoogleIdOption.Builder()
            .setServerClientId(WEB_CLIENT_ID)
            .setFilterByAuthorizedAccounts(false)
            .setAutoSelectEnabled(false)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(option)
            .build()

        val response = CredentialManager.create(activity).getCredential(activity, request)
        val credential = response.credential

        val idToken = when {
            credential is CustomCredential &&
                credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL ->
                GoogleIdTokenCredential.createFrom(credential.data).idToken
            else -> throw IllegalStateException("no_id_token")
        }

        withContext(Dispatchers.IO) { exchange(idToken) }
    }

    private fun exchange(idToken: String): String {
        val conn = URL(EXCHANGE_URL).openConnection() as HttpURLConnection
        try {
            conn.requestMethod = "POST"
            conn.connectTimeout = 10000
            conn.readTimeout = 15000
            conn.doOutput = true
            conn.setRequestProperty("content-type", "application/json")
            val body = JSONObject().put("id_token", idToken).toString()
            OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { it.write(body) }

            val status = conn.responseCode
            val text = (if (status in 200..299) conn.inputStream else conn.errorStream)
                ?.use { it.readBytes().toString(Charsets.UTF_8) }
                .orEmpty()
            if (status !in 200..299) throw IllegalStateException("auth_http_$status")
            val token = JSONObject(text).optString("token")
            if (token.isBlank()) throw IllegalStateException("auth_no_token")
            return token
        } finally {
            conn.disconnect()
        }
    }
}
