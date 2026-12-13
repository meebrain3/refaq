// The Worker is the source of truth for administrator-edited cards and category IDs.
import { useEffect, useState } from 'react'
import { API_BASE } from './api'

const cache = new Map()

export function useCard(stageId, name, categoryId) {
  const key = categoryId ? `category:${categoryId}` : `${stageId}/${name}`
  const [state, setState] = useState(() =>
    cache.has(key) ? { status: 'ready', ...cache.get(key) } : { status: 'loading', card: null, category: null, assistantContent: null }
  )

  useEffect(() => {
    let alive = true
    if (cache.has(key)) {
      setState({ status: 'ready', ...cache.get(key) })
      return () => {
        alive = false
      }
    }
    setState({ status: 'loading', card: null, category: null, assistantContent: null })
    const url = categoryId
      ? `${API_BASE}/api/categories/${encodeURIComponent(categoryId)}`
      : `${API_BASE}/api/cards/${encodeURIComponent(stageId)}/${encodeURIComponent(name || '')}`
    fetch(url, { headers: { accept: 'application/json' }, cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        const resolvedId = Number((data && data.category && data.category.id) || (data && data.id))
        let assistantContent = (data && data.assistantContent) || (data && data.category && data.category.assistantContent) || null
        if (Number.isInteger(resolvedId) && resolvedId > 0 && !assistantContent) {
          try {
            const assistantRes = await fetch(`${API_BASE}/api/categories/${resolvedId}/assistant-content`, {
              headers: { accept: 'application/json' },
              cache: 'no-store',
            })
            if (assistantRes.ok) {
              const assistantData = await assistantRes.json()
              assistantContent = assistantData && assistantData.assistantContent || null
            }
          } catch {
            // The category card remains usable if its optional assistant content is unavailable.
          }
        }
        const result = {
          card: (data && data.card) || null,
          category: (data && data.category) || null,
          assistantContent,
        }
        cache.set(key, result)
        if (alive) setState({ status: 'ready', ...result })
      })
      .catch(() => {
        if (alive) setState({ status: 'error', card: null, category: null, assistantContent: null })
      })
    return () => {
      alive = false
    }
  }, [key, stageId, name, categoryId])

  return state
}
