import { useEffect, useState } from 'react'
import { API_BASE } from './api'

// Page content is plain JSON rendered as text by callers; never inject CMS HTML.
export function useSiteContent(key, fallback) {
  const [state, setState] = useState(() => ({ status: 'loading', content: fallback }))

  useEffect(() => {
    let alive = true
    setState({ status: 'loading', content: fallback })
    fetch(`${API_BASE}/api/site-content/${encodeURIComponent(key)}`, {
      headers: { accept: 'application/json' },
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) return null
        return response.json()
      })
      .then((payload) => {
        if (!alive) return
        const content = payload && Object.prototype.hasOwnProperty.call(payload, 'content')
          ? payload.content
          : fallback
        setState({ status: 'ready', content: content ?? fallback })
      })
      .catch(() => {
        if (alive) setState({ status: 'ready', content: fallback })
      })
    return () => {
      alive = false
    }
  }, [key])

  return state
}
