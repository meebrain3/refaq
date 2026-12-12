# براعم — نسخة أندرويد

تطبيق Android أصلي بغلاف Kotlin يعرض واجهة براعم المبنية بـ React/Vite داخل WebView محلي. تبقى React مصدر الشاشات والأيقونات والكروت، بينما Kotlin يتولى تكاملات Android وتسجيل الدخول والمساعد وتحديث واجهة الويب OTA.

## إيه اللي جوه

| مسار | وظيفته |
| --- | --- |
| `app/src/main/java/com/meebrain3/refaq/MainActivity.kt` | الـ WebView، شاشة التحميل، اعتراض طلبات الدومين والـ API |
| `UiStore.kt` | نسخة الواجهة المحلية (seed من `assets/ui` + النسخ اللي بتيجي OTA) |
| `OtaUpdater.kt` | يتحقق من manifest والحجم وSHA-256 وحدود ZIP، ثم يجهز النسخة في مجلد مرحلي قبل التفعيل |
| `ApiCache.kt` | كاش طلبات الـ API: نت الأول، وآخر نسخة محفوظة لو النت قطع |
| `NativeSignIn.kt` | تسجيل الدخول بجوجل عن طريق Credential Manager (مش جوه WebView) |
| `app/src/main/assets/ui/` | سنابشوت الواجهة المبنية (تفتح offline من أول تشغيل) |

## إزاي بيشتغل

1. التطبيق بيفتح `https://refaq.pages.dev/` لكن الطلبات بتتخدم من ملفات محلية
   (`WebViewAssetLoader` على نفس الدومين)، فالجلسة والـ origin زي الموقع بالظبط، والواجهة بتفتح offline.
2. في الخلفية بيبص على `https://github.com/meebrain3/refaq/releases/download/rn-ota/web-ota-manifest.json`.
   لو النسخة مختلفة: يتحقق من الحزمة ويفكها بأمان إلى مجلد مرحلي ثم يبدّل الإصدار الحالي بعد نجاح التحقق؛ تعمل النسخة الجديدة عند الفتح التالي. عند تعذر تحميل الصفحة الجديدة يحاول الرجوع للإصدار السابق.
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

`.github/workflows/ota.yml` يبني React/Vite مع `BASE=/` المناسب لمسارات WebView المحلية، ثم ينشر `web-ui.zip` و`web-ota-manifest.json` في صفحة الإصدارات الجامعة `rn-ota` (مع إبقاء `ota` نسخة توافق). يتحقق التطبيق من SHA-256 والحجم وحدود الاستخراج ويستخدم مسار staging قبل تغيير النسخة الحالية. التحديث يخص HTML/CSS/JS والأصول فقط؛ لا يحدّث Kotlin أو كودًا أصليًا. يبقى كود Android بحاجة إلى APK/AAB جديد عبر Google Play. SHA-256 يكشف تلف الملف لكنه ليس توقيعًا مستقلًا للـ manifest؛ للمستوى الإنتاجي الحساس أضيفوا توقيع Ed25519 للـ manifest.

صفحة الإصدارات الجامعة: https://github.com/meebrain3/refaq/releases/tag/rn-ota . تنشر GitHub Actions حزم Android الموقعة `.apk` و`.aab` هناك أيضًا، مع نسخة متوافقة على `android-latest`.

## تحديث السنابشوت المدمج

```bash
npm run build
rm -rf android/app/src/main/assets/ui
cp -r dist/. android/app/src/main/assets/ui/
```

## المساعد (بدون نموذج على الجهاز)

المساعد بيرد من غير أي نموذج لغوي محلي — النموذج المحلي اتشال بقرار صاحب المشروع
(كان بياخد ~30 ميجا مكتبات أصلية و977 م.ب تنزيل).

الترتيب اللي بيحصل في `AssistantRepository`:

1. **قواعد** — سؤال طبي → تحويل لدكتور، سؤال بره الفئة → تنبيه. من غير شبكة.
2. **Workers AI** — لو فيه نت، نفس مسار الـ worker بتاع الموقع.
3. **رد متجمّع من محتوى الفئة** — أوفلاين دايمًا (`AnswerComposer`).

الواجهة بتعرض مصدر الرد تحت كل رد: قاعدة / كلاود / محتوى.

```
android/app/src/main/java/com/meebrain3/refaq/
  assistant/
    AssistantBridge.kt       جسر JS (BaraemNative: ask)
    AssistantRepository.kt   الترتيب: قواعد → Workers AI → رد من المحتوى
    Rules.kt                 قواعد السؤال الطبي وخارج الفئة (منقولة من الـ Worker)
    AnswerComposer.kt        رد من غير شبكة (أوفلاين مضمون)
    ContentStore.kt          محتوى الفئة: محفوظ → شبكة
    RemoteAssistant.kt       Workers AI
```

الواجهة ما اتغيرتش: `src/lib/assistant.js` بينده `window.BaraemNative` لو موجود،
وإلا بيكمل على الشبكة زي الأول.
