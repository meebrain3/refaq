const KEY = 'refaq.v1'

const empty = { stages: {} }

export function readState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...empty }
    const parsed = JSON.parse(raw)
    return { ...empty, ...parsed, stages: parsed.stages || {} }
  } catch {
    return { ...empty }
  }
}

export function writeState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* التخزين مقفول (تصفح خاص مثلاً) — التطبيق بيكمل من غير حفظ */
  }
}

export function dateKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

export function lastDays(count = 7) {
  const out = []
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    out.push({ key: dateKey(d), date: d })
  }
  return out
}

export function stageRecord(state, stageId) {
  return state.stages[stageId] || { checks: {} }
}

export function checksOn(state, stageId, key = dateKey()) {
  return stageRecord(state, stageId).checks[key] || []
}

export function toggleCheck(state, stageId, index, key = dateKey()) {
  const record = stageRecord(state, stageId)
  const today = record.checks[key] || []
  const next = today.includes(index) ? today.filter((i) => i !== index) : [...today, index].sort((a, b) => a - b)
  return {
    ...state,
    stages: {
      ...state.stages,
      [stageId]: { ...record, checks: { ...record.checks, [key]: next } }
    }
  }
}

export function starDays(state, stageId, itemCount) {
  const record = stageRecord(state, stageId)
  if (!itemCount) return []
  return Object.entries(record.checks)
    .filter(([, list]) => list.length >= itemCount)
    .map(([key]) => key)
}

export function totalStars(state, stageId, itemCount) {
  return starDays(state, stageId, itemCount).length
}
