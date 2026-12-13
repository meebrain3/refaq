// عميل المساعد الذكي.
// على أندرويد: الجسر (BaraemNative) بيمسك السؤال بنفسه — قواعد، وبعدها Workers AI،
// وبعدها رد متجمّع من محتوى الفئة أوفلاين.
import { API_BASE, apiFetch } from './api'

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
    if (payload.kind === 'answer' || payload.kind === 'doctor' || payload.kind === 'scope') {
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

export async function askAssistant({ stage, category, age, question }) {
  // طول ما التطبيق فيه جسر، سلسلة الأندرويد بتحكم بنفسها:
  // قواعد → نموذج محلي → Workers AI → رد متجمّع من محتوى الفئة (أوفلاين).
  const bridge = nativeBridge()
  if (bridge) {
    try {
      return await askNative(bridge, { stage, category, age, question })
    } catch {
      // الجسر ما قدرش: نكمل على الشبكة زي الأول
    }
  }

  // فئة الأكل والوزن لها endpoint قديم وواجهة خاصة؛ باقي الفئات تستخدم بحث المرحلة وGroq.
  if (!(stage === '0-2' && category === 'الأكل والوزن')) {
    try {
      const reply = await apiFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ stage, category, question }),
      })
      if (reply.kind === 'no_content' && reply.specialist?.name) {
        reply.answer = `${reply.answer}\n${reply.specialist.name}${reply.specialist.contact ? ` · ${reply.specialist.contact}` : ''}`
      }
      return reply
    } catch (error) {
      if (/missing_session|bad_session|session_expired/.test(error.message || '')) {
        throw new Error('سجّلي الدخول أولًا عشان تستخدمي المساعد.')
      }
      throw error
    }
  }

  const res = await fetch(`${API_BASE}/api/assistant/ask`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ stage, category, age, question })
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  if (!res.ok) {
    const detail = data && (data.detail || data.error)
    throw new Error(detail || `الرد ما وصلش (${res.status})`)
  }
  return data
}
