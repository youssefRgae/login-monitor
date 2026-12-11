import { generateMockEvents, MOCK_USERNAMES } from '../data/mockEvents.js'
import { applyFlagRule, DEFAULT_DETECTION_RULE } from '../data/flagRule.js'
import { SYSTEM_NAMES } from '../data/monitoredSystems.js'
import { readDemoEvents } from './demoEvents.js'

/**
 * Switch to the Flask endpoints with VITE_EVENTS_SOURCE=api.
 * GET /api/events returns { id?, username, source_ip, occurred_at, result, flagged, system?, failure_reason? }[].
 * system is LMS or SIS. Older records may omit it.
 * Flagged records can include a detection_rule snapshot to retain their original threshold and window.
 * GET /api/accounts returns { username, last_sign_in, failure_count, flagged }[]
 * with last_sign_in set to the latest successful sign-in or null.
 */
const USE_API = import.meta.env.VITE_EVENTS_SOURCE === 'api'
let mockSnapshot

export const usesSyntheticData = !USE_API

async function get(path, signal) {
  const response = await fetch(path, {
    signal,
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error(`GET ${path} failed with status ${response.status}`)
  }
  return response.json()
}

function mockData(rule = DEFAULT_DETECTION_RULE) {
  if (mockSnapshot?.rule.failureThreshold === rule.failureThreshold && mockSnapshot.rule.windowMinutes === rule.windowMinutes) return mockSnapshot

  const capturedAt = mockSnapshot?.capturedAt ?? Date.now()
  mockSnapshot = { capturedAt, rule, events: generateMockEvents(capturedAt, rule) }
  return mockSnapshot
}

/** Synthetic history plus attempts made on the demo SIS and LMS, flagged together. */
function demoEvents(rule = DEFAULT_DETECTION_RULE) {
  const synthetic = mockData(rule).events
  const live = readDemoEvents()
  return live.length ? applyFlagRule([...synthetic, ...live], rule) : synthetic
}

function demoAccounts(events) {
  const accounts = new Map(MOCK_USERNAMES.map((username) => [username, {
    username,
    last_sign_in: null,
    failure_count: 0,
    flagged: false,
  }]))

  for (const event of events) {
    const account = accounts.get(event.username)
    if (!account) continue
    if (event.result === 'success' && (!account.last_sign_in || event.occurred_at > account.last_sign_in)) account.last_sign_in = event.occurred_at
    if (event.result === 'failure') account.failure_count += 1
    if (event.flagged) account.flagged = true
  }
  return [...accounts.values()]
}

/** Every demo attempt for one account and system, for the SIS and LMS account pages. */
export function demoSignInHistory(username, system) {
  const synthetic = mockSnapshot?.events ?? generateMockEvents(Date.now())
  return [...synthetic, ...readDemoEvents()].filter((e) => e.username === username && e.system === system)
}

export async function fetchEvents({ signal, rule } = {}) {
  if (!USE_API) return demoEvents(rule)

  const events = await get('/api/events', signal)
  return events.map((event, index) => {
    const system = typeof event.system === 'string' ? event.system.trim().toUpperCase() : ''
    return {
      ...event,
      id: event.id ?? `event-${index}`,
      system: Object.hasOwn(SYSTEM_NAMES, system) ? system : null,
    }
  })
}

export async function fetchAccounts({ signal, rule } = {}) {
  return USE_API ? get('/api/accounts', signal) : demoAccounts(demoEvents(rule))
}
