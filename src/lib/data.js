import { useEffect, useState } from 'react'
import indexFallback from '../data/index.json'
import stage02 from '../data/stage-0-2.json'
import stage35 from '../data/stage-3-5.json'
import stage68 from '../data/stage-6-8.json'
import stage911 from '../data/stage-9-11.json'
import stage1214 from '../data/stage-12-14.json'
import stage1518 from '../data/stage-15-18.json'
import stageRows from '../data/stage-rows.json'
import stageHeads from '../data/stage-heads.json'
import { API_BASE } from './api'

const cache = new Map()
const stageFallbacks = {
  '0-2': stage02,
  '3-5': stage35,
  '6-8': stage68,
  '9-11': stage911,
  '12-14': stage1214,
  '15-18': stage1518,
}
const bundled = {
  'index.json': indexFallback,
  'stage-rows.json': stageRows,
  'stage-heads.json': stageHeads,
  ...Object.fromEntries(Object.entries(stageFallbacks).map(([id, value]) => [`stage-${id}.json`, value])),
}

async function readApi(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
  })
  if (!response.ok) return null
  return response.json()
}

function normalizeCategory(category, fallbackCategories = []) {
  const fallback = fallbackCategories.find((item) => item.name === category.name) || {}
  return {
    ...fallback,
    ...category,
    card: category.card || fallback.card || null,
  }
}

function normalizeStage(stage, fallback = {}) {
  const apiCategories = Array.isArray(stage.categories) ? stage.categories : []
  const categories = apiCategories.map((category) => normalizeCategory(category, fallback.categories || []))
  const apiReadyCount = categories.filter((category) => category.ready || category.card).length
  return {
    ...fallback,
    id: stage.id || fallback.id,
    title: stage.title || fallback.title,
    cases: Number.isFinite(Number(stage.cases)) ? Number(stage.cases) : fallback.cases,
    categoryCount: categories.length || Number(stage.categoryCount ?? stage.category_count ?? fallback.categoryCount ?? 0),
    readyCount: Math.max(apiReadyCount, Number(fallback.readyCount) || 0),
    categories,
    routine: fallback.routine || [],
    source: 'api',
  }
}

async function loadFromApi(name) {
  if (name === 'index.json') {
    const response = await readApi('/api/stages')
    if (!Array.isArray(response?.stages)) return null
    const stages = response.stages.map((stage) => normalizeStage(
      stage,
      indexFallback.stages.find((item) => item.id === stage.id) || {}
    ))
    return {
      ...indexFallback,
      source: 'api',
      stages,
      totalCases: stages.reduce((total, stage) => total + (Number(stage.cases) || 0), 0),
    }
  }

  const match = name.match(/^stage-(\d+-\d+)\.json$/)
  if (!match) return null
  const stageId = match[1]
  const response = await readApi(`/api/stages/${encodeURIComponent(stageId)}`)
  if (!response?.stage) return null
  return normalizeStage(response.stage, stageFallbacks[stageId] || {})
}

// Data first comes from the Worker so administrator edits can appear without rebuilding.
// Bundled JSON remains a reliable fallback for offline/preview builds and public-site errors.
export async function loadJson(name) {
  if (cache.has(name)) return cache.get(name)

  let data = null
  try {
    data = await loadFromApi(name)
  } catch {
    // Use the bundled snapshot below when the API is unavailable.
  }

  if (!data) {
    const url = `${import.meta.env.BASE_URL}data/${name}`
    try {
      const response = await fetch(url, { cache: 'no-cache' })
      if (response.ok) data = await response.json()
    } catch {
      // The static JSON may not be copied into public/ in older builds.
    }
  }

  if (!data) data = bundled[name] || null
  if (!data) throw new Error(`مش قادر أحمّل ${name}`)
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
