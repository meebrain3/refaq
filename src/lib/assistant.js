// عميل المساعد الذكي: المحتوى بيتقرا من D1 عن طريق الـ Worker، والسؤال بيروح لـ /api/assistant/ask
import { API_BASE } from './api'

const cache = new Map()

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
