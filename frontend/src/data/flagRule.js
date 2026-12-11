/**
 * The CET322 defaults are five failures on the same account in ten minutes.
 *
 * Interpretation used here (the backend should match it):
 * - Only failures count; a success does not reset the count.
 * - The rolling window includes its boundary.
 * - After an attempt is flagged, counting starts again from zero, so a long
 *   burst can reach the threshold again.
 */
const MINUTE = 60_000
export const DEFAULT_DETECTION_RULE = Object.freeze({ failureThreshold: 5, windowMinutes: 10 })

export function isDetectionRule(rule) {
  return Number.isSafeInteger(rule?.failureThreshold) && rule.failureThreshold > 0 &&
    Number.isSafeInteger(rule.windowMinutes) && rule.windowMinutes > 0 &&
    Number.isSafeInteger(rule.windowMinutes * MINUTE)
}

export function describeDetectionRule({ failureThreshold, windowMinutes }) {
  return `${failureThreshold} ${failureThreshold === 1 ? 'failure' : 'failures'} in ${windowMinutes} ${windowMinutes === 1 ? 'minute' : 'minutes'}`
}

function oldestFirst(events) {
  return [...events].sort(
    (a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at),
  )
}

/** Returns new event objects (oldest first) with `flagged` set by the rule. */
export function applyFlagRule(events, rule = DEFAULT_DETECTION_RULE) {
  const recentFailures = new Map()

  return oldestFirst(events).map((event) => {
    if (event.result !== 'failure') return { ...event, flagged: false }

    const timestamp = Date.parse(event.occurred_at)
    const window = (recentFailures.get(event.username) ?? []).filter(
      (failureAt) => timestamp - failureAt <= rule.windowMinutes * MINUTE,
    )
    window.push(timestamp)

    const flagged = window.length === rule.failureThreshold
    recentFailures.set(event.username, flagged ? [] : window)
    return { ...event, flagged }
  })
}

/** Use recorded flags to locate the corresponding failures in the event log. */
export function getFlagEvidence(events, currentRule = DEFAULT_DETECTION_RULE) {
  const evidence = new Map()
  const failuresByAccount = new Map()

  for (const event of oldestFirst(events)) {
    if (event.result !== 'failure') continue

    const username = event.username.toLowerCase()
    if (!failuresByAccount.has(username)) failuresByAccount.set(username, [])
    const failures = failuresByAccount.get(username)
    failures.push(event)
    if (!event.flagged) continue

    const rule = isDetectionRule(event.detection_rule) ? event.detection_rule : currentRule
    const cutoff = Date.parse(event.occurred_at) - rule.windowMinutes * MINUTE
    evidence.set(event.id, {
      rule,
      failures: failures.filter((failure) => Date.parse(failure.occurred_at) >= cutoff).slice(-rule.failureThreshold),
    })
    failuresByAccount.delete(username)
  }

  return evidence
}
