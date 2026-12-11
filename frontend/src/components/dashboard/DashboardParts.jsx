import { Check, CircleAlert, Flag, ListFilter, ShieldCheck, X } from 'lucide-react'
import { useOutletContext } from 'react-router'
import { profileInitials } from '../../lib/adminProfile.js'
import { formatEventTime, formatFull } from '../../lib/format.js'

export function EventTime({ value, now }) {
  if (!value) return <span className="text-ink-muted">Never</span>

  const { day, time } = formatEventTime(value, now)
  return (
    <time dateTime={value} title={formatFull(value)} className="dash-time">
      <span>{day}</span>
      <span>{time}</span>
    </time>
  )
}

export function EventResult({ result }) {
  const failed = result === 'failure'
  const Icon = failed ? X : Check
  return (
    <span className={`dash-status ${failed ? 'dash-status-danger' : 'dash-status-success'}`}>
      <Icon size={13} aria-hidden="true" />
      {failed ? 'Failed' : 'Success'}
    </span>
  )
}

export function FlagStatus({ flagged }) {
  if (!flagged) return <span className="text-ink-muted"><span aria-hidden="true">—</span><span className="sr-only">Clear</span></span>

  return (
    <span className="dash-status dash-status-danger dash-feed-flag">
      <Flag size={13} aria-hidden="true" />
      <span>Flagged</span>
    </span>
  )
}

export function EventDetailsButton({ event, className, label = `View attempt details for ${event.username}`, children }) {
  const { inspectEvent } = useOutletContext()
  return (
    <button type="button" className={className} aria-label={label} aria-haspopup="dialog" onClick={(interaction) => inspectEvent({ event, keyboard: interaction.detail === 0 })}>
      {children}
    </button>
  )
}

export function AdminAvatar({ name }) {
  return <span aria-hidden="true" className="dash-avatar" dir="auto">{profileInitials(name)}</span>
}

export function AdminBadge() {
  return <span className="dash-status dash-status-neutral dash-admin-badge"><ShieldCheck size={13} aria-hidden="true" /> Admin</span>
}

export function QueryState({ query, resource, children }) {
  if (query.isPending) {
    return (
      <div className="dash-panel dash-query-loading" role="status">
        <span className="sr-only">Loading {resource}…</span>
        <div className="dash-skeleton" aria-hidden="true"><i /><i /><i /></div>
      </div>
    )
  }

  if (query.isError && !query.data) {
    return (
      <div className="dash-panel">
        <EmptyState icon={CircleAlert} title={`Couldn’t load ${resource}`}>
          <button type="button" className="dash-button mt-3" onClick={() => query.refetch()}>Try again</button>
        </EmptyState>
      </div>
    )
  }

  return children
}

export function EmptyState({ icon: Icon = ListFilter, title, description, children }) {
  return (
    <div className="dash-empty">
      <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
      <p>{title}</p>
      {description && <p>{description}</p>}
      {children}
    </div>
  )
}
