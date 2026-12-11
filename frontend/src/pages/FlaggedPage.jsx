import { ChevronDown, Flag } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { useDetectionRule } from '../api/useDetectionRule.js'
import { useEvents } from '../api/useEvents.js'
import { EmptyState, EventTime, QueryState } from '../components/dashboard/DashboardParts.jsx'
import { FlagBlockButton } from '../components/dashboard/FlagBlockButton.jsx'
import { FlagEvidence } from '../components/dashboard/FlagEvidence.jsx'
import { describeDetectionRule, getFlagEvidence } from '../data/flagRule.js'
import { formatNumber } from '../lib/format.js'

export default function FlaggedPage() {
  const query = useEvents()
  const { data: rule } = useDetectionRule()
  const [params] = useSearchParams()
  const requestedId = params.get('event')
  const requestedSummary = useRef(null)
  const events = query.data ?? []
  const flagged = events.filter((event) => event.flagged)
  const evidence = getFlagEvidence(events, rule)
  const selectedId = flagged.find(({ id }) => String(id) === requestedId)?.id
  const now = query.dataUpdatedAt

  useEffect(() => {
    if (selectedId == null) return
    const summary = requestedSummary.current
    summary?.focus({ preventScroll: true })
    summary?.scrollIntoView({ block: 'nearest' })
  }, [selectedId])

  return (
    <QueryState query={query} resource="flagged attempts">
      <section className="dash-panel" aria-labelledby="flag-review-heading">
        <div className="dash-panel-header">
          <div>
            <h2 id="flag-review-heading" className="dash-section-title">Flag review</h2>
            <p className="dash-section-description">{rule ? `Current rule: ${describeDetectionRule(rule)} per account` : 'Recorded flags and their triggering failures.'}</p>
          </div>
          <span className="dash-status dash-status-danger">{formatNumber(flagged.length)} {flagged.length === 1 ? 'flag' : 'flags'}</span>
        </div>
        {flagged.length === 0 ? <EmptyState icon={Flag} title="No flagged attempts" description="New flags will appear here when an account meets the detection rule." /> : (
          <ul className="dash-flag-list" key={selectedId ?? 'latest'}>
            {flagged.map((event, index) => {
              const eventEvidence = evidence.get(event.id)
              return (
                <li key={event.id}>
                  <details open={selectedId == null ? index === 0 : selectedId === event.id}>
                    <summary ref={selectedId === event.id ? requestedSummary : null}>
                      <span className="dash-flag-icon"><Flag size={17} aria-hidden="true" /></span>
                      <span className="dash-flag-account"><strong>{event.username}</strong><span><span className="dash-ip">{event.source_ip}</span> <small>{event.system || 'Unknown'}</small></span></span>
                      <EventTime value={event.occurred_at} now={now} />
                      <ChevronDown className="dash-flag-chevron" size={17} aria-hidden="true" />
                    </summary>
                    <div className="dash-flag-detail">
                      <FlagEvidence failures={eventEvidence?.failures ?? []} expectedFailures={eventEvidence?.rule.failureThreshold} now={now} flaggedEvent={event} />
                    </div>
                  </details>
                  <FlagBlockButton event={event} />
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </QueryState>
  )
}
