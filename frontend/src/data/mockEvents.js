/**
 * Synthetic sign-in events for the last 24 hours. Synthetic accounts only.
 *
 * Shaped like the future Flask response (GET /api/events):
 *   { id, username, source_ip, occurred_at, result, flagged, system }
 *
 * The pattern is deterministic (seeded) and anchored to the current time, so
 * the dashboard always shows "the last 24 hours". `flagged` is never written by
 * hand: every event is passed through applyFlagRule.
 *
 * IP ranges: campus traffic uses private 10.x addresses; outside sources use
 * the documentation ranges 192.0.2.0/24, 198.51.100.0/24 and 203.0.113.0/24.
 */
import { applyFlagRule } from './flagRule.js'

const MIN = 60 * 1000
const HOUR = 60 * MIN

function seededRandom(seed) {
  // mulberry32
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const STUDENTS = Array.from(
  { length: 28 },
  (_, i) => `student${String(i + 1).padStart(2, '0')}`,
)
const STAFF = ['lab.admin', 'ta.network', 'it.helpdesk', 'faculty.cet', 'registrar.svc']
export const MOCK_USERNAMES = [...STUDENTS, ...STAFF]
const SCENARIO_USERS = new Set(['lab.admin', 'student07', 'ta.network', 'student22', 'student15', 'registrar.svc'])

function homeIp(username, index) {
  if (STAFF.includes(username)) return `10.20.1.${10 + index}`
  return `10.20.${8 + (index % 6)}.${40 + index * 3}`
}

/** Share of daily traffic by local hour: quiet overnight, busy in teaching hours. */
const HOURLY_WEIGHT = [
  0.15, 0.1, 0.08, 0.06, 0.06, 0.1, 0.25, 0.55, 1, 1, 0.95, 0.9, 0.8, 0.9, 1,
  0.95, 0.85, 0.7, 0.55, 0.5, 0.45, 0.4, 0.3, 0.2,
]

export function generateMockEvents(now = Date.now(), rule) {
  const rand = seededRandom(322)
  const systemRandom = seededRandom(2026)
  const pick = (list) => list[Math.floor(rand() * list.length)]
  const currentHour = Math.floor(now / HOUR) * HOUR
  const windowStart = now - 24 * HOUR
  const firstHour = Math.floor(windowStart / HOUR) * HOUR
  const raw = []

  const add = (username, sourceIp, at, result, system) => {
    if (at < windowStart || at > now) return
    raw.push({ username, source_ip: sourceIp, occurred_at: at, result, system })
  }

  // Everyday campus traffic, with the occasional mistyped password.
  for (let hourStart = firstHour; hourStart <= currentHour; hourStart += HOUR) {
    const localHour = new Date(hourStart).getHours()
    const count = Math.round(HOURLY_WEIGHT[localHour] * (10 + rand() * 8))
    for (let i = 0; i < count; i++) {
      const index = Math.floor(rand() * MOCK_USERNAMES.length)
      const username = MOCK_USERNAMES[index]
      const ip = rand() < 0.12 ? `10.40.${Math.floor(rand() * 4)}.${20 + Math.floor(rand() * 200)}` : homeIp(username, index)
      const at = hourStart + Math.floor(rand() * HOUR)
      const system = username === 'registrar.svc' || systemRandom() < 0.33 ? 'SIS' : 'LMS'
      if (rand() < 0.1 && !SCENARIO_USERS.has(username)) {
        add(username, ip, at, 'failure', system)
        add(username, ip, at + (20 + Math.floor(rand() * 70)) * 1000, 'success', system)
      } else {
        add(username, ip, at, 'success', system)
      }
    }
  }

  const burst = (username, ip, system, startMinutesAgo, gapsSeconds, endWithSuccessAfter) => {
    let at = now - startMinutesAgo * MIN
    for (const gap of gapsSeconds) {
      at += gap * 1000
      add(username, ip, at, 'failure', system)
    }
    if (endWithSuccessAfter) add(username, ip, at + endWithSuccessAfter * 1000, 'success', system)
  }

  // 1. Brute force on an admin account: 12 failures in about 6 minutes.
  //    Flags the 5th and the 10th failure.
  burst('lab.admin', '203.0.113.45', 'SIS', 96, [0, 31, 27, 35, 29, 33, 30, 26, 34, 28, 32, 30])

  // 2. A student who forgot their password: 5 failures in 7 minutes, then a
  //    successful sign-in. Flags the 5th failure.
  burst('student07', homeIp('student07', 6), 'LMS', 310, [0, 95, 110, 80, 120], 140)

  // 3. Guessing against a TA account from outside: 7 failures in 8.5 minutes.
  //    Flags the 5th failure only.
  burst('ta.network', '192.0.2.77', 'LMS', 790, [0, 70, 85, 60, 90, 75, 80])

  // 4. Recent: 5 failures in 4 minutes. Flagged, near the top of the feed.
  burst('student22', homeIp('student22', 21), 'LMS', 23, [0, 50, 45, 60, 55])

  // 5. Slow guessing: 6 failures, 7 minutes apart. Never 5 inside 10 minutes,
  //    so nothing is flagged.
  burst('student15', '198.51.100.140', 'SIS', 520, [0, 420, 420, 420, 420, 420])

  // 6. Just under the threshold: 4 failures in 9 minutes, then success.
  burst('registrar.svc', homeIp('registrar.svc', 32), 'SIS', 205, [0, 150, 160, 170], 90)

  // 7. Failures on 14 distinct accounts from one source IP.
  {
    let at = now - 182 * MIN
    const remaining = [...STUDENTS]
    for (let i = 0; i < 14; i++) {
      at += (15 + Math.floor(rand() * 15)) * 1000
      const username = pick(remaining)
      remaining.splice(remaining.indexOf(username), 1)
      add(username, '198.51.100.23', at, 'failure', 'LMS')
    }
  }

  return applyFlagRule(
    raw.map((e) => ({ ...e, occurred_at: new Date(e.occurred_at).toISOString() })),
    rule,
  ).map((e, i) => ({ id: i + 1, ...e }))
}
