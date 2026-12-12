# بنية براعم بعد ترتيب الواجهات

## التطبيقات النشطة

- `src/` و`public/` وملفات Vite في الجذر: واجهة React للويب، وهي مصدر الشاشات والكروت والأيقونات.
- `android/`: تطبيق Android أصلي بـ Kotlin. `MainActivity` يوفر WebView أصليًا آمنًا، ويدير تسجيل الدخول والتكاملات المحلية/المساعد. واجهة React/Vite المنشورة محليًا هي التي ترسم الشاشات والكروت داخل التطبيق.
- `.github/workflows/deploy.yml`: نشر الويب على GitHub Pages.
- `.github/workflows/ota.yml`: بناء واجهة React ونشرها في صفحة `rn-ota` بالأسماء `web-ui.zip` و`web-ota-manifest.json`؛ يبقى إصدار `ota` كمرآة توافق.
- `.github/workflows/android.yml`: بناء APK/AAB ونشرهما في صفحة الإصدارات الجامعة `rn-ota`، مع إبقاء مرآة `android-latest`. تغييرات كود Kotlin/Android تتطلب إصدار APK/AAB جديدًا؛ لا يجري تنزيل DEX أو استبدال كود Kotlin عبر OTA.

## React Native

تم نقل المشروع السابق إلى `archive/react-native/` مع ملفي GitHub Actions الخاصين به إلى `archive/react-native-workflows/`. هذه الملفات محفوظة للرجوع، وليست workflows نشطة.

## سلوك OTA

تحديث الواجهة يحدث عند فحص النسخة، ويُفعّل عند فتح التطبيق التالي. التحديث يتحقق من صيغة الإصدار، وحجم الملف، وSHA-256، وحدود الاستخراج ومسارات ZIP، ثم يفك الحزمة إلى مجلد مرحلي ويبدّل الإصدار الحالي بعد اكتمال التحقق. تبقى نسخة `base` والإصدار السابق مسارين للاسترجاع إذا فشل التحديث، ويحاول WebView الرجوع مرة واحدة إلى الإصدار السابق إذا فشل تحميل الصفحة الرئيسية الجديدة.

SHA-256 يكشف تلف/عدم تطابق الحزمة، لكنه ليس توقيعًا رقميًا مستقلًا عن مصدر manifest. المصدر الحالي هو GitHub Releases عبر HTTPS وGitHub Actions. للإنتاج عالي الحساسية، أضيفوا توقيع Ed25519 للـ manifest بمفتاح خاص محفوظ في GitHub Secrets ومفتاح عام مثبت داخل APK.

صفحة الإصدارات الجامعة: https://github.com/meebrain3/refaq/releases/tag/rn-ota . لا يستبدل نشر React OTA manifest حزمة RN القديم: يستخدم أسماء `web-*` مستقلة. الـ OTA هنا لواجهة React ومحتوياتها فقط. لا يحدّث كود Kotlin أو المكتبات الأصلية؛ توزع تلك عبر Google Play كـ APK/AAB، ويمكن استخدام Play In-App Updates لاقتراح التحديث.
