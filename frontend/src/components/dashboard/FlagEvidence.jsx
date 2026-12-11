import { ArrowUpRight } from 'lucide-react'
import { EventDetailsButton, EventTime } from './DashboardParts.jsx'

export function FlagEvidence({ failures, expectedFailures, now, flaggedEvent }) {
  return (
    <>
      <div className="dash-evidence-heading">
        <h3>Triggering failures</h3>
        {flaggedEvent && (
          <EventDetailsButton event={flaggedEvent} className="dash-text-link">
            View flagged attempt <ArrowUpRight size={14} aria-hidden="true" />
          </EventDetailsButton>
        )}
      </div>
      {expectedFailures != null && failures.length !== expectedFailures && (
        <p className="dash-section-description">{failures.length} of {expectedFailures} failures are available in the recorded activity.</p>
      )}
      <ol className="dash-evidence" role="list">
        {failures.map((failure, index) => (
          <li key={failure.id} className={flaggedEvent && !failure.flagged ? 'dash-event-row' : undefined}>
            {flaggedEvent && !failure.flagged ? (
              <EventDetailsButton event={failure} className="dash-evidence-number dash-row-trigger" label={`View failure ${index + 1} for ${failure.username}`}>
                {index + 1}
              </EventDetailsButton>
            ) : (
              <span className={`dash-evidence-number${failure.flagged ? ' dash-evidence-trigger' : ''}`}>{index + 1}<span className="sr-only">.</span></span>
            )}
            <EventTime value={failure.occurred_at} now={now} />
            <span className="dash-ip">{failure.source_ip}</span>
            <span className="dash-evidence-system">{failure.system || 'Unknown'}</span>
            <span className={failure.flagged ? 'dash-status dash-status-danger' : 'text-ink-muted'}>{failure.flagged ? 'Flag raised' : 'Failed'}</span>
          </li>
        ))}
      </ol>
    </>
  )
}
