# براعم — نسخة أندرويد

شل Kotlin بسيط حوالين واجهة براعم (React). الواجهة نفسها ما اتلمستش: التطبيق بيخدمها من نسخة
محلية جوه التطبيق، وبيحدّثها OTA من غير ما حد يعيد تثبيت APK.

## إيه اللي جوه

| مسار | وظيفته |
| --- | --- |
| `app/src/main/java/com/meebrain3/refaq/MainActivity.kt` | الـ WebView، شاشة التحميل، اعتراض طلبات الدومين والـ API |
| `UiStore.kt` | نسخة الواجهة المحلية (seed من `assets/ui` + النسخ اللي بتيجي OTA) |
| `OtaUpdater.kt` | يقرا `ota-manifest.json` من GitHub Releases، ينزّل `ui.zip`، يتأكد من SHA-256، يفكّه |
| `ApiCache.kt` | كاش طلبات الـ API: نت الأول، وآخر نسخة محفوظة لو النت قطع |
| `NativeSignIn.kt` | تسجيل الدخول بجوجل عن طريق Credential Manager (مش جوه WebView) |
| `app/src/main/assets/ui/` | سنابشوت الواجهة المبنية (تفتح offline من أول تشغيل) |

## إزاي بيشتغل

1. التطبيق بيفتح `https://refaq.pages.dev/` لكن الطلبات بتتخدم من ملفات محلية
   (`WebViewAssetLoader` على نفس الدومين)، فالجلسة والـ origin زي الموقع بالظبط، والواجهة بتفتح offline.
2. في الخلفية بيبص على `https://github.com/meebrain3/refaq/releases/download/ota/ota-manifest.json`.
   لو النسخة مختلفة: بينزّل `ui.zip`، بيتأكد من الهاش، بيفكّه في مجلد جديد، وبيخليه الحالي — يشتغل من الفتحة الجاية.
3. طلبات `GET` على `refaq-api.meebrain3.workers.dev` بتتخزن، فلو النت قطع التطبيق بيفضل شغال بآخر بيانات.
4. زرار «تسجيل الدخول بجوجل» في الواجهة بيوقّف التنقّل ويشغّل تسجيل الدخول الأصلي:
   Google ID token → `POST /api/auth/google` → جلسة → بتتحط في `localStorage` بتاع الواجهة.

## الأسرار (GitHub → Settings → Secrets and variables → Actions)

| السر | إيه هو |
| --- | --- |
| `SIGNING_KEY_B64` | الـ keystore (JKS) كـ base64 |
| `KEY_STORE_PASSWORD` | باسورد الـ keystore |
| `KEY_ALIAS` | `refaq` |
| `KEY_PASSWORD` | باسورد المفتاح (نفس باسورد الـ keystore) |

مفيش أي سر في الكود. الـ workflow بيفكّ الـ keystore من السر وقت البناء بس.

## الهوية

- Package: `com.meebrain3.refaq`
- توقيع: v1 + v2 + v3، SHA-256withRSA
- SHA-1 للشهادة: `16:65:9D:96:9B:BA:47:02:11:82:64:26:0C:09:42:39:CB:93:59:EB`
- SHA-256: `C9:A9:58:EA:6C:47:1A:98:C7:A6:0F:AA:63:25:A2:FA:13:73:54:12:31:47:52:9A:25:9D:B6:6E:F5:DA:94:E6`

> لتسجيل الدخول بجوجل الأصلي لازم عميل OAuth من نوع Android في نفس مشروع جوجل بتاع الـ web client
> (`384872443522-…`): package `com.meebrain3.refaq` + الـ SHA-1 اللي فوق.
> لو العميل ده مش مسجّل، التطبيق بيرجع تلقائيًا لتسجيل الدخول بجوجل جوه الويب.

## بناء

البناء بيحصل على GitHub Actions: `.github/workflows/android.yml` على كل تعديل في `android/`،
وبينتج APK و AAB موقّعين في Release اسمه `android-latest`.

محليًا (محتاج JDK 17 + Android SDK):

```bash
cd android
KEYSTORE_PATH=/path/to/keystore.jks \
KEY_STORE_PASSWORD=… KEY_ALIAS=refaq KEY_PASSWORD=… \
gradle :app:assembleRelease :app:bundleRelease
```

## تحديث الواجهة (OTA)

`.github/workflows/ota.yml` بيبني الواجهة على كل تعديل في `src/` أو `public/` أو `index.html`،
وبينشر `ui.zip` + `ota-manifest.json` في Release اسمه `ota`. التطبيق بيقرا الـ manifest
وبينزّل النسخة الجديدة لوحدها.

## تحديث السنابشوت المدمج

```bash
npm run build
rm -rf android/app/src/main/assets/ui
cp -r dist/. android/app/src/main/assets/ui/
```

## المساعد المحلي (نموذج على الجهاز)

المساعد بيرد من نموذج لغوي شغال جوه التطبيق نفسه، من غير نت. Workers AI بقى خطة احتياطية.

- النموذج: **Qwen3-1.7B int4** بصيغة `.litertlm`، 977 م.ب — المقارنة والقياسات في
  [`docs/model-choice.md`](../docs/model-choice.md)، ونص تجربة أوفلاين في
  [`docs/offline-test.md`](../docs/offline-test.md).
- الملف مش جوه الـ APK: بيتحمّل أول مرة من Hugging Face (مفتوح، من غير كارت) مع
  استكمال تنزيل وفحص SHA-256، وبعدها بيشتغل أوفلاين.
- المحرّك: LiteRT-LM (الاسم الحالي لـ MediaPipe LLM Inference) — بيجرب GPU الأول
  وبعدين CPU.

```
android/app/src/main/java/com/meebrain3/refaq/
  assistant/
    AssistantBridge.kt       جسر JS (BaraemNative: status / prepare / ask / cancel)
    AssistantRepository.kt   الترتيب: قواعد → نموذج محلي → Workers AI → رد من المحتوى
    PromptBuilder.kt         طلب مختصر (الدرس الأقرب للسؤال + أفكار وجبات)
    Rules.kt                 قواعد السؤال الطبي وخارج الفئة (منقولة من الـ Worker)
    AnswerComposer.kt        رد من غير نموذج خالص (أوفلاين مضمون)
    ContentStore.kt          محتوى الفئة: محفوظ → شبكة
    RemoteAssistant.kt       Workers AI
  llm/
    LocalLlm.kt              المحرّك (GPU ثم CPU)
    ModelInstaller.kt        تنزيل النموذج أول مرة
```

الواجهة ما اتغيرتش: `src/lib/assistant.js` بينده `window.BaraemNative` لو موجود،
وإلا بيكمل على الشبكة زي الأول.

النموذج الافتراضي في `android/app/build.gradle.kts`، وتقدر تغيّره وقت البناء:

```bash
BARAEM_MODEL_URL=… BARAEM_MODEL_SHA256=… gradle :app:assembleRelease
```
