/**
 * Sign-in attempts made in this browser on the demo SIS and LMS.
 * Stored in localStorage so every open tab (portal, systems, dashboard) shares
 * them. The Flask backend replaces this store: it records attempts in
 * PostgreSQL and the dashboard reads them from GET /api/events.
 */
export const DEMO_EVENTS_KEY = 'login-monitor:demo-events'
/** Fired in the current tab when demo data changes (other tabs get `storage`). */
export const DEMO_DATA_EVENT = 'login-monitor:demo-data'
const LIMIT = 500

export function readDemoEvents() {
  try {
    const events = JSON.parse(localStorage.getItem(DEMO_EVENTS_KEY))
    if (Array.isArray(events)) return events
  } catch {
    // An unavailable or corrupt store starts empty.
  }
  return []
}

/** Appends one attempt: { username, source_ip, result, system, failure_reason }. */
export function recordDemoEvent(attempt) {
  const events = readDemoEvents()
  const last = Number(String(events.at(-1)?.id ?? 'L0').slice(1)) || 0
  const event = { id: `L${last + 1}`, occurred_at: new Date().toISOString(), ...attempt }

  try {
    localStorage.setItem(DEMO_EVENTS_KEY, JSON.stringify([...events, event].slice(-LIMIT)))
  } catch {
    // Storage full or blocked: the attempt is not kept, sign-in still works.
  }
  window.dispatchEvent(new Event(DEMO_DATA_EVENT))
  return event
}
