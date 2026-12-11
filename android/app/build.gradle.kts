import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystorePath = System.getenv("KEYSTORE_PATH") ?: ""

val DEFAULT_MODEL_URL =
    "https://huggingface.co/litert-community/Qwen3-1.7B/resolve/main/Qwen3-1.7B_dynamic_wi4b32_afp32.litertlm"
val DEFAULT_MODEL_SHA = "2a72330b504a6596d53a2c00923c57173b10f1b83e6a541213ffec08d1fc5de8"

android {
    namespace = "com.meebrain3.refaq"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.meebrain3.refaq"
        minSdk = 24
        targetSdk = 35
        versionCode = (System.getenv("VERSION_CODE") ?: "1").toIntOrNull() ?: 1
        versionName = System.getenv("VERSION_NAME") ?: "1.0.0"
        resourceConfigurations += listOf("ar", "en")

        // النموذج المحلي: Qwen3-1.7B int4 (977 م.ب) من Hugging Face، مفتوح ومن غير كارت.
        buildConfigField("String", "MODEL_URL", "\"${System.getenv("BARAEM_MODEL_URL") ?: DEFAULT_MODEL_URL}\"")
        buildConfigField("String", "MODEL_SHA256", "\"${System.getenv("BARAEM_MODEL_SHA256") ?: DEFAULT_MODEL_SHA}\"")
        buildConfigField("String", "MODEL_FILE_NAME", "\"qwen3-1.7b-int4.litertlm\"")

        // بناء نسخة خفيفة: نحط أسماء الـ ABI اللي عايزينها في ABI_FILTER (مثلاً arm64-v8a)
        val abiFilter = (System.getenv("ABI_FILTER") ?: "").trim()
        if (abiFilter.isNotEmpty()) {
            ndk {
                abiFilters += abiFilter.split(",").map { it.trim() }.filter { it.isNotEmpty() }
            }
        }
    }

    signingConfigs {
        if (keystorePath.isNotEmpty() && file(keystorePath).exists()) {
            create("release") {
                storeFile = file(keystorePath)
                storePassword = System.getenv("KEY_STORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS") ?: "refaq"
                keyPassword = System.getenv("KEY_PASSWORD") ?: System.getenv("KEY_STORE_PASSWORD")
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release")
        }
        debug {
            applicationIdSuffix = ".debug"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }


    buildFeatures {
        buildConfig = true
    }

    // lint الـ release بيكسر مع Kotlin 2.4 (detector من androidx.lifecycle مبني على API أقدم)،
    // والفحص ده مش جزء من ناتج البناء. بنوقفه للـ release بس.
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }

    packaging {
        resources.excludes += setOf("META-INF/*.kotlin_module")
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.credentials:credentials:1.3.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.3.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
    // النموذج المحلي على الجهاز (LiteRT-LM — الاسم الحالي لـ MediaPipe LLM Inference).
    implementation("com.google.ai.edge.litertlm:litertlm-android:0.20.1")
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}
