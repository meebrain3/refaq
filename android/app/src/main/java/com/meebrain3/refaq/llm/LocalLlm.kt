package com.meebrain3.refaq.llm

import android.content.Context
import com.google.ai.edge.litertlm.Backend
import com.google.ai.edge.litertlm.Contents
import com.google.ai.edge.litertlm.Conversation
import com.google.ai.edge.litertlm.ConversationConfig
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import com.google.ai.edge.litertlm.SamplerConfig
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.io.File

/**
 * النموذج اللغوي على الجهاز (LiteRT-LM).
 *
 * - الملف بيتحمّل مرة واحدة عند أول استخدام، مش جوه الـ APK.
 * - بنجرب GPU الأول (أسرع بكتير) وبعدين CPU لو الجهاز مش قادر.
 * - محادثة واحدة في نفس الوقت: الجهاز بيشغّل نموذج واحد، والطلبات بتصطف.
 */
class LocalLlm(private val context: Context) {

    private val installer = ModelInstaller(context)
    private val mutex = Mutex()

    @Volatile
    private var engine: Engine? = null

    @Volatile
    private var backendName: String = ""

    val modelFile: File get() = installer.targetFile

    fun isModelReady(): Boolean = installer.isReady()

    fun isLoaded(): Boolean = engine != null

    fun backend(): String = backendName

    fun downloadedBytes(): Long = installer.downloadedBytes()

    suspend fun generate(system: String, question: String, maxTokens: Int = 320): String =
        mutex.withLock {
            val eng = ensureEngine()
            val conversation: Conversation = eng.createConversation(
                ConversationConfig(
                    systemInstruction = Contents.of(system),
                    samplerConfig = SamplerConfig(topK = 20, topP = 0.95f, temperature = 0.35f),
                )
            )
            try {
                val out = StringBuilder()
                conversation.sendMessageAsync(question).collect { chunk ->
                    out.append(chunk.toString())
                }
                out.toString()
            } finally {
                runCatching { conversation.close() }
            }
        }

    /** تحميل النموذج لو ناقص، وبعدها تهيئة المحرّك. */
    suspend fun prepare(onProgress: (Int) -> Unit = {}): Boolean {
        if (!installer.isReady()) {
            if (!installer.ensure(onProgress)) return false
        }
        return runCatching { ensureEngine(); true }.getOrDefault(false)
    }

    private fun ensureEngine(): Engine {
        engine?.let { return it }
        val path = modelFile.absolutePath
        val gpu = runCatching {
            Engine(
                EngineConfig(
                    modelPath = path,
                    backend = Backend.GPU(),
                    cacheDir = context.cacheDir.path,
                )
            ).also {
                it.initialize()
                backendName = "gpu"
            }
        }.getOrNull()
        if (gpu != null) {
            engine = gpu
            return gpu
        }
        val cpu = Engine(
            EngineConfig(
                modelPath = path,
                backend = Backend.CPU(),
                cacheDir = context.cacheDir.path,
            )
        )
        cpu.initialize()
        backendName = "cpu"
        engine = cpu
        return cpu
    }

    fun cancel() {
        // LiteRT-LM بيوقف لما الـ Flow يتقفل؛ الطلب الحالي بيخلص لوحده.
    }

    fun close() {
        runCatching { engine?.close() }
        engine = null
        backendName = ""
    }
}
