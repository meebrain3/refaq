// عميل المساعد الذكي.
// على أندرويد: الجسر (BaraemNative) بيمسك السؤال بنفسه — قواعد، وبعدها Workers AI،
// وبعدها رد متجمّع من محتوى الفئة أوفلاين.
import { API_BASE, apiFetch } from './api'

export const CHAT_API_BASE = 'https://zazo-parents-demo-2.meebrain3.workers.dev'

const cache = new Map()

// ---- جسر النموذج المحلي (أندرويد بس) ----

let nativeSeq = 0
const nativePending = new Map()

function nativeBridge() {
  try {
    return typeof window !== 'undefined' && window.BaraemNative ? window.BaraemNative : null
  } catch {
    return null
  }
}

function nativeStatus() {
  const bridge = nativeBridge()
  if (!bridge || typeof bridge.status !== 'function') return null
  try {
    return JSON.parse(bridge.status())
  } catch {
    return null
  }
}

/** حالة النموذج المحلي: { available, ready, loaded, backend, downloadedBytes } */
export function localModelStatus() {
  const status = nativeStatus()
  if (!status) return { available: false, ready: false }
  return { available: true, ...status }
}

/** تحميل النموذج (أول تشغيل). التقدّم بيوصل من التطبيق. */
export function prepareLocalModel() {
  const bridge = nativeBridge()
  if (bridge && typeof bridge.prepare === 'function') bridge.prepare()
}

if (typeof window !== 'undefined' && !window.__baraemResult) {
  window.__baraemResult = (payload) => {
    const id = payload && payload.id
    const entry = nativePending.get(id)
    if (!entry) return
    nativePending.delete(id)
    if (payload.kind === 'answer' || payload.kind === 'doctor' || payload.kind === 'scope' || payload.kind === 'no_content') {
      entry.resolve(payload)
    } else {
      entry.reject(new Error(payload.answer || 'مش قادر أوصل للرد'))
    }
  }
}

function askNative(bridge, request) {
  return new Promise((resolve, reject) => {
    const id = `q${++nativeSeq}`
    nativePending.set(id, { resolve, reject })
    try {
      bridge.ask(JSON.stringify({ id, ...request }))
    } catch (err) {
      nativePending.delete(id)
      reject(err)
    }
    setTimeout(() => {
      if (nativePending.has(id)) {
        nativePending.delete(id)
        reject(new Error('الرد اتأخر'))
      }
    }, 120000)
  })
}

export async function loadFoodWeight(stage, category) {
  const key = `${stage}|${category}`
  if (cache.has(key)) return cache.get(key)
  const url = `${API_BASE}/api/assistant/content?stage=${encodeURIComponent(stage)}&category=${encodeURIComponent(category)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`مش قادرين نحمّل المحتوى (${res.status})`)
  const data = await res.json()
  cache.set(key, data)
  return data
}

export function buildCategoryContext({ stage, category, age, data }) {
  if (!data || typeof data !== 'object') return ''
  const ageInfo = (data.ages || []).find((item) => item.id === age) || null
  const lessons = (data.lessons || []).map((lesson) => {
    const content = lesson.content || {}
    return {
      title: lesson.title,
      intro: lesson.intro,
      ageContent: content[age] || content[Object.keys(content)[0]] || null
    }
  })
  const compact = {
    stage: data.stage || stage,
    stageTitle: data.stageTitle || '',
    category: data.category || category,
    age: ageInfo ? { id: ageInfo.id, label: ageInfo.label, title: ageInfo.title } : { id: age },
    description: data.description || '',
    reviewStatus: data.editorialStatus || '',
    reviewNote: data.reviewNote || '',
    lessons,
    quickTips: data.quickTips || [],
    doctorWhen: data.doctorWhen || [],
    sources: (data.sources || []).map((source) => ({ label: source.label, url: source.url }))
  }
  try { return JSON.stringify(compact).slice(0, 10000) } catch { return '' }
}

async function chatRequest(path, payload) {
  const response = await fetch(`${CHAT_API_BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = null }
  if (!response.ok) throw new Error((data && (data.error || data.detail)) || `الرد ما وصلش (${response.status})`)
  return data || {}
}

export async function generateNextLesson({ stage, category, age, categoryContext, lessonIndex, previousLessons }) {
  return chatRequest('/api/lesson', { stage, category, age, categoryContext, lessonIndex, previousLessons })
}

export async function generateStageScenario({ stage, category, age, question = '' }) {
  return apiFetch('/api/chat/scenario', {
    method: 'POST',
    body: JSON.stringify({
      stage,
      category,
      question: [age, question].filter(Boolean).join(': ').slice(0, 400)
    })
  })
}

export async function askAssistant({ stage, category, age, question, categoryContext }) {
  // طول ما التطبيق فيه جسر، سلسلة الأندرويد بتحكم بنفسها:
  // قواعد → نموذج محلي → Workers AI → رد متجمّع من محتوى الفئة (أوفلاين).
  const bridge = nativeBridge()
  if (bridge) {
    try {
      return await askNative(bridge, { stage, category, age, question, categoryContext })
    } catch {
      // الجسر ما قدرش: نكمل على الشبكة زي الأول
    }
  }

  return chatRequest('/api/ask', { stage, category, age, question, categoryContext })
}
