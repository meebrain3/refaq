import { useEffect, useState } from 'react'

const cache = new Map()

// المحتوى بيتقرأ وقت التشغيل من /data/*.json، فممكن يتغيّر من غير إعادة بناء.
export async function loadJson(name) {
  if (cache.has(name)) return cache.get(name)
  const url = `${import.meta.env.BASE_URL}data/${name}`
  const res = await fetch(url, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`مش قادر أحمّل ${name} (${res.status})`)
  const data = await res.json()
  cache.set(name, data)
  return data
}

export function useJson(name) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null })
  useEffect(() => {
    let alive = true
    setState({ status: 'loading', data: null, error: null })
    loadJson(name)
      .then((data) => alive && setState({ status: 'ready', data, error: null }))
      .catch((error) => alive && setState({ status: 'error', data: null, error: error.message }))
    return () => {
      alive = false
    }
  }, [name])
  return state
}
