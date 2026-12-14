// ملفات المحتوى المفصل تحفظ في /data/assistant/<stage>/<slug>.json.
// الفهرس مشترك بين الويب وAndroid؛ ملفات 0–2 الحالية تبقى كما هي.
import CATEGORY_CONTENT_INDEX from '../data/assistant-content-index.json'

const cache = new Map()

// توافق مع أي شاشة أو رابط قديم يستخدم خريطة المرحلة الأولى.
export const STAGE_02_SLUGS = {
  'الخوف والقلق': 'fear-anxiety',
  'النوم': 'sleep',
  'البكاء والمغص': 'crying-colic',
  'الحمام والتبول': 'potty-toilet',
  'التسنين': 'teething',
  'الضرب والعدوان': 'hitting-aggression',
  'العناد ونوبات الغضب': 'tantrums',
  'الغيرة': 'jealousy',
  'تأخر الكلام والنطق': 'speech-delay',
  'الشاشات والموبايل': 'screens',
  'العقاب من الأهل': 'parental-punishment',
  'الاستقلال والمسؤولية': 'independence',
  'التوحد والتأخر النمائي': 'autism-developmental-delay',
  'الخجل والانطواء': 'shyness-withdrawal',
  'الصداقات والتنمر': 'friendships-bullying',
  'الكذب': 'lying'
}

export function slugFor(stageId, categoryName) {
  return CATEGORY_CONTENT_INDEX?.[stageId]?.[categoryName]
    || (stageId === '0-2' ? STAGE_02_SLUGS[categoryName] || null : null)
}

const AGE_BANDS = {
  '3-5': [
    { id: '3-4', label: '٣ سنوات', title: 'بداية الاستقلال واللغة' },
    { id: '4-5', label: '٤ سنوات', title: 'التعلم باللعب والتعاون' },
    { id: '5-6', label: '٥ سنوات', title: 'الاستعداد للمدرسة والمسؤولية البسيطة' }
  ],
  '6-8': [
    { id: '6-7', label: '٦ سنوات', title: 'التكيف مع المدرسة والعادات' },
    { id: '7-8', label: '٧ سنوات', title: 'التعاون والثقة بالقدرات' },
    { id: '8-9', label: '٨ سنوات', title: 'المسؤولية والمهارات الاجتماعية' }
  ],
  '9-11': [
    { id: '9-10', label: '٩ سنوات', title: 'توسع الاستقلال والصداقات' },
    { id: '10-11', label: '١٠ سنوات', title: 'تطور المسؤولية والحوار' },
    { id: '11-12', label: '١١ سنة', title: 'الاستعداد للتغيرات وبداية المراهقة' }
  ],
  '12-14': [
    { id: '12-13', label: '١٢ سنة', title: 'بداية المراهقة والحاجة للخصوصية' },
    { id: '13-14', label: '١٣ سنة', title: 'تغيرات النمو وتكوين الهوية' },
    { id: '14-15', label: '١٤ سنة', title: 'تزايد الاستقلال واتخاذ القرار' }
  ],
  '15-18': [
    { id: '15-16', label: '١٥ سنة', title: 'الاستقلال مع بقاء الدعم' },
    { id: '16-17', label: '١٦ سنة', title: 'التخطيط والمسؤولية الشخصية' },
    { id: '17-18', label: '١٧–١٨ سنة', title: 'الانتقال إلى الرشد واتخاذ القرار' }
  ]
}

export function buildPendingCategoryContent(stageId, category, stageTitle) {
  return {
    stage: stageId,
    stageTitle: stageTitle || '',
    category,
    description: 'الصفحة الداخلية جاهزة، لكن الدليل التخصصي المناسب لهذا العمر لم يُنشر بعد.',
    homeIntro: 'لن نعرض نصائح عامة على أنها إرشادات متخصصة. يجري إعداد محتوى هذه الفئة ومراجعته قبل نشره.',
    ages: AGE_BANDS[stageId] || [],
    lessons: [],
    scenarios: [],
    quickTips: [],
    doctorWhen: [],
    suggestions: [],
    sources: [],
    editorialStatus: 'pending'
  }
}

export async function loadCategoryContent(stageId, slug) {
  const key = `${stageId}|${slug}`
  if (cache.has(key)) return cache.get(key)
  const base = import.meta.env.BASE_URL || '/'
  const url = `${base}data/assistant/${stageId}/${encodeURIComponent(slug)}.json`
  const res = await fetch(url)
  if (!res.ok) {
    const error = new Error(`مش قادرين نحمّل محتوى الفئة (${res.status})`)
    error.status = res.status
    throw error
  }
  const data = await res.json()
  cache.set(key, data)
  return data
}
