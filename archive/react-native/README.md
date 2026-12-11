# براعم — تطبيق أندرويد أصلي (React Native)

تطبيق React Native (bare, Kotlin) بيقرا نفس محتوى الويب من نفس الـ endpoints،
وبيحفظه على التليفون للأوفلاين. نفس الهوية البصرية: نفس الألوان والخط (IBM Plex Sans Arabic).

## التشغيل

```bash
cd rn
npm install
npx react-native run-android          # محتاج جهاز/محاكي متوصل
npm run typecheck                    # TypeScript
npm test                             # اختبار رسم الشاشة الرئيسية
```

## الشاشات (المرحلة الأولى)

| الشاشة | الملف | المحتوى |
| --- | --- | --- |
| الرئيسية | `src/screens/HomeScreen.tsx` | المراحل الستة (بطاقة بصورة المرحلة وعدد المواقف) |
| قايمة الفئات | `src/screens/StageScreen.tsx` | فئات المرحلة بأيقوناتها وصورها وخلفيتها |
| صفحة الفئة | `src/screens/CategoryScreen.tsx` | تبويبات: الرئيسية / الدروس / المحاكاة / النمو / المساعد |
| المساعد | `src/screens/AssistantTab.tsx` | شات على نفس API المساعد + مصدر الرد |

## المصادر (نفس الويب)

- `https://refaq.pages.dev/data/index.json` — المراحل
- `https://refaq.pages.dev/data/stage-rows.json` — أيقونات وصور وخلفيات الفئات
- `https://refaq.pages.dev/data/stage-<id>.json` — فئات المرحلة
- `https://refaq-api.meebrain3.workers.dev/api/assistant/content?stage=&category=` — محتوى الفئة (وملف ثابت `data/assistant/<stage>/<file>.json` كخطة تانية)
- `https://refaq-api.meebrain3.workers.dev/api/assistant/ask` — سؤال المساعد

كل JSON بيتحفظ في `AsyncStorage` (`src/cache.ts`): لو النت قطع، التطبيق بيفتح ويعرض آخر نسخة محفوظة
وبيوضّح «نسخة محفوظة».

## الهوية

`src/theme.ts` — نفس متغيرات الويب: `#FAF6EF` خلفية، `#1F6F5C` أخضر، `#B9773A` دافي،
`#23262B` نص، خط IBM Plex Sans Arabic (الملفات في `android/app/src/main/assets/fonts`).

## لسه ما اتعملش

- بناء APK (لسه محتاج قرار) والـ CI بتاعه.
- صور المراحل/الفئات بتتحمّل من النت — مفيش كاش للصور أوفلاين لسه.
- التطبيق بيفتح على الرئيسية من غير تسجيل دخول (الويب بيسأل جوجل الأول).
- الإعدادات/الخصوصية/تسجيل الخروج.

## تحديث الواجهة بدون APK (OTA)

التطبيق بيقرا الـ JS bundle من ملف على التليفون لو موجود، وإلا بيستخدم النسخة المدمجة في الـ APK.
الكود في `android/app/src/main/java/com/refaqapp/ota/OtaManager.kt`.

**إزاي بيشتغل**

1. عند فتح التطبيق (في الخلفية): بيقرا
   `https://github.com/meebrain3/refaq/releases/download/rn-ota/ota-manifest.json`
   — فيه `version` و`bundle` (رابط الباندل) و`sha256` و`minVersionCode`.
2. لو النسخة مختلفة ومش متجاهلة: بينزّل الباندل، بيتأكد من SHA-256، بيحفظه في `files/ota/<version>.bundle`.
3. الفتحة الجاية بتحمّل الباندل الجديد (`getDefaultReactHost(jsBundleFilePath = …)`).
4. بعد 6 ثواني من فتح التطبيق بنجاح: النسخة بتتثبّت (confirm) والنسخ القديمة بتتشال.
5. **أمان**: لو التطبيق وقع (كراش) وهو شغال على باندل OTA، معالج الكراش بيرجّع النسخة السابقة
   فورًا ويحط النسخة اللي كسرت في قائمة المتجاهلة. لو مفيش نسخة سابقة، بيرجع للمدمج في الـ APK.

**إزاي تنشر تحديث**

- تلقائي: أي تعديل في `rn/src/**` أو `rn/App.tsx` أو `rn/index.js` على `main` → الـ workflow
  `.github/workflows/rn-ota.yml` بيبني الباندل (Hermes bytecode) وينشر `index.android.bundle` +
  `ota-manifest.json` على release اسمه `rn-ota`. المستخدم بيفتح التطبيق وخلاص.
- يدوي: `gh workflow run "RN OTA bundle"` أو شغّل الخطوات من Actions.

**إزاي ترجّع لورا (rollback)**

- تلقائي: أول كراش بيرجّع النسخة السابقة لوحده.
- يدوي: انشر نسخة قديمة كأنها جديدة — checkout على الكوميت القديم، وشغّل نفس الـ workflow
  (رقم النسخة بيتولّد من الكوميت + رقم التشغيل، فبتبقى نسخة جديدة في نظر التطبيق).
- أقصى رجوع: مسح بيانات التطبيق (Settings → Apps → براعم → Storage → Clear data) بيرجّعه للمدمج في الـ APK.

**حدود لازم تتقال**

- الـ OTA بيغطي JavaScript بس. أي تغيير أصلي (مكتبة جديدة، صلاحية، نسخة RN) لسه محتاج APK.
- `minVersionCode` في المانيفست بيمنع التطبيقات الأقدم من تحميل باندل مش متوافق معاها.
- الباندل Hermes bytecode — لازم يتبني بنفس نسخة RN اللي في التطبيق.
