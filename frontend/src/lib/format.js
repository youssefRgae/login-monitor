const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})
const shortTimeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const fullFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  hourCycle: 'h23',
})
const numberFormat = new Intl.NumberFormat('en-GB')

export const formatNumber = (n) => numberFormat.format(n)
export const formatClock = (ms) => shortTimeFormat.format(ms)
export const formatFull = (iso) => fullFormat.format(new Date(iso))

function startOfDay(ms) {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** "Today", "Yesterday" or "9 Dec", plus "14:32:05". */
export function formatEventTime(iso, now = Date.now()) {
  const ms = Date.parse(iso)
  const days = Math.round((startOfDay(now) - startOfDay(ms)) / 86_400_000)
  const day = days === 0 ? 'Today' : days === 1 ? 'Yesterday' : dateFormat.format(ms)
  return { day, time: timeFormat.format(ms) }
}

export function formatPercent(part, whole) {
  if (!whole) return '0%'
  return `${Math.round((part / whole) * 100)}%`
}
