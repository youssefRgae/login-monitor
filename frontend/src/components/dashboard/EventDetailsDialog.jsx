import { ArrowRight, Flag, LogIn, ShieldBan, X } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { getFlagEvidence } from '../../data/flagRule.js'
import { describeSystem } from '../../data/monitoredSystems.js'
import { signInBlockHref } from '../../layouts/dashboardNavigation.js'
import { formatFull } from '../../lib/format.js'
import { EventResult } from './DashboardParts.jsx'
import { FlagEvidence } from './FlagEvidence.jsx'

const FAILURE_REASONS = {
  wrong_password: 'Wrong password',
  unknown_account: 'Unknown username',
  blocked: 'Blocked account or source IP',
  locked: 'Locked after repeated failures',
  inactive: 'Inactive account',
}

export function EventDetailsDialog({ inspection, events, now, rule }) {
  const dialog = useRef(null)
  const event = inspection?.event

  useLayoutEffect(() => {
    if (!inspection || dialog.current.open) return
    dialog.current.toggleAttribute('data-keyboard', inspection.keyboard)
    dialog.current.showModal()
  }, [inspection])

  const evidence = event?.flagged ? getFlagEvidence(events, rule).get(event.id) : undefined
  function close(interaction) {
    dialog.current.toggleAttribute('data-keyboard', interaction.detail === 0)
    dialog.current.close()
  }

  return (
    <dialog
      ref={dialog}
      className="dash-event-dialog"
      aria-labelledby="event-details-heading"
      onCancel={() => dialog.current.setAttribute('data-keyboard', '')}
      onClick={(e) => { if (e.target === e.currentTarget) close(e) }}
    >
      {event && (
        <div className="dash-event-dialog-content">
          <header className="dash-event-header">
            <span className="dash-event-icon"><LogIn size={21} strokeWidth={1.8} aria-hidden="true" /></span>
            <div>
              <h2 id="event-details-heading">Sign-in attempt</h2>
              <p>Event #{event.id}</p>
            </div>
            <button type="button" className="dash-icon-button" onClick={close} aria-label="Close attempt details"><X size={20} aria-hidden="true" /></button>
          </header>
          <dl className="dash-event-fields">
            <div><dt>Username</dt><dd>{event.username}</dd></div>
            <div><dt>System</dt><dd>{describeSystem(event.system)}</dd></div>
            <div><dt>Source IP</dt><dd className="dash-ip">{event.source_ip}</dd></div>
            <div><dt>Time</dt><dd><time dateTime={event.occurred_at}>{formatFull(event.occurred_at)}</time></dd></div>
            <div><dt>Result</dt><dd><EventResult result={event.result} /></dd></div>
            {FAILURE_REASONS[event.failure_reason] && <div><dt>Reason</dt><dd>{FAILURE_REASONS[event.failure_reason]}</dd></div>}
            <div><dt>Flag</dt><dd>{event.flagged ? <span className="dash-status dash-status-danger"><Flag size={13} aria-hidden="true" /> Flagged</span> : 'Clear'}</dd></div>
          </dl>
          {event.flagged && (
            <section className="dash-event-evidence" aria-label="Flag evidence">
              <FlagEvidence failures={evidence?.failures ?? []} expectedFailures={evidence?.rule.failureThreshold} now={now} />
              <Link to={`/dashboard/flagged?event=${encodeURIComponent(event.id)}`} className="dash-text-link" onClick={close}>
                Open flag review <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </section>
          )}
          <div className="dash-event-blocks">
            <Link className="dash-button" to={signInBlockHref('account', event.username)} onClick={close}><ShieldBan size={15} aria-hidden="true" /> Block account</Link>
            <Link className="dash-button" to={signInBlockHref('ip', event.source_ip)} onClick={close}><ShieldBan size={15} aria-hidden="true" /> Block source IP</Link>
          </div>
        </div>
      )}
    </dialog>
  )
}
