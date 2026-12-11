import { ArrowRight, Flag, Network } from 'lucide-react'
import { Link } from 'react-router'
import { useDetectionRule } from '../api/useDetectionRule.js'
import { useEvents } from '../api/useEvents.js'
import { AttemptsChart } from '../components/dashboard/AttemptsChart.jsx'
import { EmptyState, EventDetailsButton, EventTime, QueryState } from '../components/dashboard/DashboardParts.jsx'
import { FlagBlockButton } from '../components/dashboard/FlagBlockButton.jsx'
import { describeDetectionRule } from '../data/flagRule.js'
import { hourlyBuckets, recentEvents, summarize, topSources } from '../lib/activity.js'
import { formatNumber, formatPercent } from '../lib/format.js'

function Metrics({ events, rule }) {
  const { attempts, failures, flagged, flaggedAccounts, accounts } = summarize(events)
  const metrics = [
    ['Total attempts', attempts, `${formatNumber(accounts)} active accounts`],
    ['Failed attempts', failures, `${formatPercent(failures, attempts)} of all attempts`],
    ['Flagged attempts', flagged, rule ? describeDetectionRule(rule) : 'Recorded flags'],
    ['Accounts with flags', flaggedAccounts, `Of ${formatNumber(accounts)} active accounts`],
  ]

  return (
    <dl aria-label="Sign-in metrics for the last 24 hours" className="dash-panel dash-metrics">
      {metrics.map(([label, value, detail]) => (
        <div key={label} className="dash-metric">
          <dt>{label}</dt>
          <dd><span>{formatNumber(value)}</span><small>{detail}</small></dd>
        </div>
      ))}
    </dl>
  )
}

function TopSources({ events }) {
  const sources = topSources(events)
  return (
    <section className="dash-panel dash-sources" aria-labelledby="sources-heading">
      <div className="dash-panel-header dash-panel-header-compact">
        <div>
          <h2 id="sources-heading" className="dash-section-title">Top source IPs</h2>
          <p className="dash-section-description">Ranked by sign-in attempts</p>
        </div>
        <Network size={18} strokeWidth={1.7} className="text-ink-muted" aria-hidden="true" />
      </div>
      {sources.length === 0 ? <EmptyState icon={Network} title="No source IPs recorded" /> : (
        <ol className="dash-source-list">
          {sources.map(([ip, count]) => (
            <li key={ip}>
              <div>
                <Link className="dash-ip-link" to={`/dashboard/activity?${new URLSearchParams({ ip })}`} aria-label={`View activity from ${ip}`}>{ip}</Link>
                <span className="tabular-nums">{formatNumber(count)}<span className="sr-only"> attempts</span></span>
              </div>
              <div className="dash-source-track" aria-hidden="true"><span style={{ width: `${count / sources[0][1] * 100}%` }} /></div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function LatestFlags({ events, now }) {
  const flagged = events.filter((event) => event.flagged).slice(0, 4)
  return (
    <section className="dash-panel" aria-labelledby="latest-flags-heading">
      <div className="dash-panel-header">
        <h2 id="latest-flags-heading" className="dash-section-title">Latest flagged attempts</h2>
        <Link to="/dashboard/flagged" className="dash-text-link">View all flags <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
      {flagged.length === 0 ? <EmptyState icon={Flag} title="No flagged attempts in the last 24 hours" /> : (
        <table className="dash-table dash-table-latest">
          <caption className="sr-only">Most recent flags in the last 24 hours</caption>
          <thead><tr><th scope="col">Username</th><th scope="col">Source IP</th><th scope="col">Time</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {flagged.map((event) => (
              <tr key={event.id} className="dash-event-row">
                <th scope="row">
                  <EventDetailsButton event={event} className="dash-row-trigger">
                    <Flag size={15} className="text-danger" aria-hidden="true" />
                    <span>{event.username}</span>
                  </EventDetailsButton>
                </th>
                <td className="dash-ip">{event.source_ip}</td>
                <td><EventTime value={event.occurred_at} now={now} /></td>
                <td><FlagBlockButton event={event} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

export default function OverviewPage() {
  const query = useEvents()
  const { data: rule } = useDetectionRule()
  const now = query.dataUpdatedAt
  const events = recentEvents(query.data ?? [], now)

  return (
    <QueryState query={query} resource="sign-in activity">
      <div className="dash-overview">
        <Metrics events={events} rule={rule} />
        <div className="dash-overview-grid">
          <AttemptsChart buckets={hourlyBuckets(events, now)} />
          <TopSources events={events} />
        </div>
        <LatestFlags events={events} now={now} />
      </div>
    </QueryState>
  )
}
