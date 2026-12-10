// البطاقة بتيجي من الـ API (D1) عشان أي تعديل من لوحة الإدارة يبان في التطبيق فورًا.
import { useEffect, useState } from 'react'
import { API_BASE } from './api'

const cache = new Map()

export function useCard(stageId, name) {
  const key = `${stageId}/${name}`
  const [state, setState] = useState(() =>
    cache.has(key) ? { status: 'ready', card: cache.get(key) } : { status: 'loading', card: null }
  )

  useEffect(() => {
    let alive = true
    if (cache.has(key)) {
      setState({ status: 'ready', card: cache.get(key) })
      return () => {
        alive = false
      }
    }
    setState({ status: 'loading', card: null })
    fetch(`${API_BASE}/api/cards/${encodeURIComponent(stageId)}/${encodeURIComponent(name)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const card = (data && data.card) || null
        cache.set(key, card)
        if (alive) setState({ status: 'ready', card })
      })
      .catch(() => {
        if (alive) setState({ status: 'error', card: null })
      })
    return () => {
      alive = false
    }
  }, [key, stageId, name])

  return state
}
