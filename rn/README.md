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
