// عميل الـ API بتاع براعم: التوكن بيتخزن محليًا وبيتبعت مع كل طلب لـ /api/me/*
import { useEffect, useState } from 'react'

export const API_BASE = 'https://refaq-api.meebrain3.workers.dev'
export const signInUrl = `${API_BASE}/auth/google`

const TOKEN_KEY = 'refaq.api.token'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    /* التخزين مقفول في المتصفح */
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

// الـ Worker بيرجع التوكن في الهاش: #/auth?token=...&state=...
// لازم يتقرأ قبل ما الـ router يشتغل، لأن أي راوت مش معروف بيروح على "/" والتوكن بيضيع.
export function takeTokenFromHash() {
  const hash = window.location.hash || ''
  const q = hash.indexOf('?')
  if (q === -1) return null
  const params = new URLSearchParams(hash.slice(q + 1))
  const token = params.get('token')
  if (!token) return null
  saveToken(token)
  const route = hash.slice(1, q) || '/auth'
  window.history.replaceState(null, '', `#${route}`)
  return token
}

export async function apiFetch(path, options = {}) {
  const token = getToken()
  const headers = { ...(options.headers || {}) }
  if (token) headers.authorization = `Bearer ${token}`
  if (options.body && !headers['content-type']) headers['content-type'] = 'application/json'
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) {
    const message = (data && (data.error_description || data.error)) || `HTTP ${res.status}`
    throw new Error(message)
  }
  return data
}

// حالة الحساب مشتركة بين كل الشاشات: طلب واحد لـ /api/me وكل المكوّنات بتقرأ منه.
let state = { status: getToken() ? 'loading' : 'signed-out', account: null, storage: null, error: null }
let inflight = null
const listeners = new Set()

function publish(next) {
  state = next
  for (const listener of listeners) listener()
}

function load() {
  if (!getToken()) {
    publish({ status: 'signed-out', account: null, storage: null, error: null })
    return Promise.resolve()
  }
  if (inflight) return inflight
  inflight = apiFetch('/api/me')
    .then((data) => publish({ status: 'signed-in', account: data.account, storage: data.storage, error: null }))
    .catch((error) => publish({ status: 'error', account: null, storage: null, error: error.message }))
  return inflight
}

export function useSession() {
  const [, bump] = useState(0)

  useEffect(() => {
    const listener = () => bump((n) => n + 1)
    listeners.add(listener)
    load()
    return () => {
      listeners.delete(listener)
    }
  }, [])

  return state
}

export function refreshSession() {
  inflight = null
  load()
}

export function signOut() {
  clearToken()
  inflight = null
  publish({ status: 'signed-out', account: null, storage: null, error: null })
}
