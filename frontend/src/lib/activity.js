const HOUR = 60 * 60 * 1000

export function recentEvents(events, now) {
  return events.filter(({ occurred_at }) => {
    const timestamp = Date.parse(occurred_at)
    return timestamp >= now - 24 * HOUR && timestamp <= now
  })
}

export function summarize(events) {
  const failures = events.filter((e) => e.result === 'failure')
  const flagged = events.filter((e) => e.flagged)

  return {
    attempts: events.length,
    failures: failures.length,
    flagged: flagged.length,
    flaggedAccounts: new Set(flagged.map((e) => e.username)).size,
    accounts: new Set(events.map((e) => e.username)).size,
  }
}

/** Clock-aligned buckets within the rolling 24-hour window. */
export function hourlyBuckets(events, now) {
  const windowStart = now - 24 * HOUR
  const firstHour = new Date(windowStart)
  firstHour.setMinutes(0, 0, 0)
  const start = firstHour.getTime()
  const buckets = []

  for (let hour = start; hour <= now; hour += HOUR) {
    buckets.push({
      hour,
      start: Math.max(hour, windowStart),
      end: Math.min(hour + HOUR, now),
      success: 0,
      failure: 0,
      flagged: 0,
    })
  }

  for (const e of events) {
    const index = Math.floor((Date.parse(e.occurred_at) - start) / HOUR)
    const bucket = buckets[index]
    if (!bucket) continue
    bucket[e.result === 'failure' ? 'failure' : 'success'] += 1
    if (e.flagged) bucket.flagged += 1
  }
  return buckets
}

export function topSources(events, limit = 5) {
  const sources = new Map()
  for (const { source_ip } of events) {
    sources.set(source_ip, (sources.get(source_ip) ?? 0) + 1)
  }
  return [...sources]
    .sort(([ipA, countA], [ipB, countB]) => countB - countA || ipA.localeCompare(ipB))
    .slice(0, limit)
}

export function matchesFilters(event, { query, result, flaggedOnly }) {
  if (flaggedOnly && !event.flagged) return false
  if (result !== 'all' && event.result !== result) return false
  const term = query.toLowerCase()
  return event.username.toLowerCase().includes(term) || event.source_ip.toLowerCase().includes(term)
}
