// محتوى صفحات الفئات (مرحلة 0-2): ملف JSON لكل فئة في /data/assistant/0-2/<slug>.json
// الصفحة بتقرا الملف من نفس الموقع، والمساعد بيروح للـ API (/api/assistant/ask) اللي بيقرا نفس المحتوى من D1.

const cache = new Map()

// اسم الفئة زي ما هو في الخريطة ← اسم الملف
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
  if (stageId !== '0-2') return null
  return STAGE_02_SLUGS[categoryName] || null
}

export async function loadCategoryContent(stageId, slug) {
  const key = `${stageId}|${slug}`
  if (cache.has(key)) return cache.get(key)
  const base = import.meta.env.BASE_URL || '/'
  const url = `${base}data/assistant/${stageId}/${slug}.json`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`مش قادرين نحمّل محتوى الفئة (${res.status})`)
  const data = await res.json()
  cache.set(key, data)
  return data
}
