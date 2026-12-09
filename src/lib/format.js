export const num = (n) => new Intl.NumberFormat('en-US').format(n)

export function longDate(date = new Date()) {
  try {
    return date.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })
  } catch {
    return ''
  }
}

export function shortDay(date = new Date()) {
  try {
    return date.toLocaleDateString('ar-EG', { weekday: 'narrow' })
  } catch {
    return ''
  }
}
