/**
 * Sign-in and account data for the demo university systems (SIS and LMS).
 *
 * Synthetic mode (default): credentials are checked against campusDirectory.js,
 * every attempt is recorded with recordDemoEvent, and the session lives in
 * sessionStorage for this tab.
 *
 * API mode (VITE_EVENTS_SOURCE=api), served by Flask on the same origin:
 *   POST /api/{system}/sign-in   { username, password }
 *        200 { username }  signed in (server sets the session cookie)
 *        401               wrong username or password
 *        403               account or source IP is blocked
 *        429               too many failed attempts; Retry-After gives the seconds to wait
 *   GET  /api/{system}/me        200 account record, 401 when signed out
 *   POST /api/{system}/sign-out  204
 * {system} is "sis" or "lms". Flask records every attempt in login_events.
 */
import { DEMO_PASSWORD, findStudent } from '../data/campusDirectory.js'
import { DEMO_SOURCE_IP, findSignInBlock, normalizeBlockTarget } from '../lib/signInBlocks.js'
import { recordDemoEvent } from './demoEvents.js'
import { demoSignInHistory, usesSyntheticData } from './events.js'
import { readDemoBlocks } from './signInBlocks.js'

export const CAMPUS_SYSTEMS = ['sis', 'lms']
const SOURCE_IP_KEY = 'login-monitor:demo-source-ip'
const sessionKey = (system) => `login-monitor:${system}-session`

export function readDemoSourceIp() {
  try {
    return localStorage.getItem(SOURCE_IP_KEY) || DEMO_SOURCE_IP
  } catch {
    return DEMO_SOURCE_IP
  }
}

export function saveDemoSourceIp(value) {
  try {
    localStorage.setItem(SOURCE_IP_KEY, value)
  } catch {
    // The value still applies to this attempt.
  }
}

function readSession(system) {
  try {
    return JSON.parse(sessionStorage.getItem(sessionKey(system)))
  } catch {
    return null
  }
}

async function post(path, body, signal) {
  return fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'error',
    signal,
  })
}

/** Returns { ok: true } or { ok: false, reason: 'credentials' | 'blocked' | 'locked', retryAfter? }. */
export async function signInToSystem({ system, username, password, sourceIp, signal }) {
  if (!usesSyntheticData) {
    const response = await post(`/api/${system}/sign-in`, { username: username.trim(), password }, signal)
    if (response.status === 401) return { ok: false, reason: 'credentials' }
    if (response.status === 403) return { ok: false, reason: 'blocked' }
    if (response.status === 429) return { ok: false, reason: 'locked', retryAfter: Number(response.headers.get('Retry-After')) || 600 }
    if (!response.ok) throw new Error('Sign-in is unavailable. Try again.')
    return { ok: true }
  }

  const account = username.trim().toLowerCase()
  const ip = normalizeBlockTarget('ip', sourceIp) || sourceIp
  const blocks = readDemoBlocks()
  const student = findStudent(account)

  let failure = null
  if (findSignInBlock(blocks, 'account', account) || findSignInBlock(blocks, 'ip', ip)) failure = 'blocked'
  else if (!student) failure = 'unknown_account'
  else if (password !== DEMO_PASSWORD) failure = 'wrong_password'

  const event = recordDemoEvent({
    username: account,
    source_ip: ip,
    result: failure ? 'failure' : 'success',
    system: system.toUpperCase(),
    failure_reason: failure,
  })

  if (failure) return { ok: false, reason: failure === 'blocked' ? 'blocked' : 'credentials' }

  sessionStorage.setItem(sessionKey(system), JSON.stringify({
    username: account,
    eventId: event.id,
    signedInAt: event.occurred_at,
    sourceIp: ip,
  }))
  return { ok: true }
}

/**
 * The signed-in student's record for one system, or null when signed out.
 * Includes this sign-in and the previous successful one.
 */
export async function fetchCampusAccount({ system, signal }) {
  if (!usesSyntheticData) {
    const response = await fetch(`/api/${system}/me`, { signal, headers: { Accept: 'application/json' } })
    if (response.status === 401) return null
    if (!response.ok) throw new Error(`GET /api/${system}/me failed with status ${response.status}`)
    return response.json()
  }

  const session = readSession(system)
  const student = session && findStudent(session.username)
  if (!student) return null

  const previous = demoSignInHistory(student.username, system.toUpperCase())
    .filter((e) => e.result === 'success' && e.id !== session.eventId && e.occurred_at < session.signedInAt)
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))[0]

  return {
    ...student,
    currentSignIn: { occurred_at: session.signedInAt, source_ip: session.sourceIp },
    previousSignIn: previous ? { occurred_at: previous.occurred_at, source_ip: previous.source_ip } : null,
  }
}

export async function signOutOfSystem(system) {
  if (!usesSyntheticData) {
    await post(`/api/${system}/sign-out`)
    return
  }
  sessionStorage.removeItem(sessionKey(system))
}
