import { ArrowUpRight, ChevronLeft, ChevronRight, ClipboardList, Flag, X } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { useEvents } from '../api/useEvents.js'
import { EmptyState, EventDetailsButton, EventResult, EventTime, FlagStatus, QueryState } from '../components/dashboard/DashboardParts.jsx'
import { FlagBlockButton } from '../components/dashboard/FlagBlockButton.jsx'
import { SYSTEM_NAMES } from '../data/monitoredSystems.js'
import { matchesFilters } from '../lib/activity.js'
import { formatNumber } from '../lib/format.js'

const PAGE_SIZE = 12

export default function ActivityPage() {
  const query = useEvents()
  const [params, setParams] = useSearchParams()
  const table = useRef(null)
  const focusTable = useRef(false)
  const globalSearch = params.get('q') ?? ''
  const username = params.get('username') ?? ''
  const ip = params.get('ip') ?? ''
  const result = ['success', 'failure'].includes(params.get('result')) ? params.get('result') : 'all'
  const system = Object.hasOwn(SYSTEM_NAMES, params.get('system')) ? params.get('system') : ''
  const flaggedOnly = params.get('flagged') === '1'
  const hasFilters = Boolean(globalSearch || username || ip || result !== 'all' || system || flaggedOnly)
  const events = query.data ?? []
  const filtered = events.filter((event) => (
    matchesFilters(event, { query: globalSearch.trim(), result, flaggedOnly }) &&
    event.username.toLowerCase().includes(username.trim().toLowerCase()) &&
    event.source_ip.toLowerCase().includes(ip.trim().toLowerCase()) &&
    (!system || event.system === system)
  ))
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const requestedPage = Number(params.get('page'))
  const page = Number.isInteger(requestedPage) ? Math.min(pageCount, Math.max(1, requestedPage)) : 1
  const start = (page - 1) * PAGE_SIZE
  const rows = filtered.slice(start, start + PAGE_SIZE)
  const now = query.dataUpdatedAt

  useLayoutEffect(() => {
    if (!focusTable.current) return
    focusTable.current = false
    table.current?.focus({ preventScroll: true })
    table.current?.scrollIntoView({ block: 'start' })
  }, [page])

  function updateParam(name, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    if (name === 'page') focusTable.current = true
    else next.delete('page')
    setParams(next, { replace: name !== 'page' })
  }

  function resetFilters() {
    setParams({}, { replace: true })
  }

  return (
    <div className="dash-panel" aria-labelledby="activity-heading">
      <div className="dash-panel-header">
        <h2 id="activity-heading" className="dash-section-title">Sign-in attempts</h2>
        <span className="dash-header-note">Newest first</span>
      </div>
      <div className="dash-filters" role="group" aria-label="Filter sign-in attempts">
        <label>Username<input className="dash-field" type="search" value={username} onChange={(event) => updateParam('username', event.target.value)} placeholder="Filter username" /></label>
        <label>Source IP<input className="dash-field" type="search" value={ip} onChange={(event) => updateParam('ip', event.target.value)} placeholder="Filter IP address" /></label>
        <div className="dash-filter-field">
          <label htmlFor="activity-result">Result</label>
          <select id="activity-result" className="dash-field" value={result} onChange={(event) => updateParam('result', event.target.value === 'all' ? '' : event.target.value)}>
            <option value="all">All results</option>
            <option value="success">Success</option>
            <option value="failure">Failed</option>
          </select>
        </div>
        <div className="dash-filter-field">
          <label htmlFor="activity-system">System</label>
          <select id="activity-system" className="dash-field" value={system} onChange={(event) => updateParam('system', event.target.value)}>
            <option value="">All systems</option>
            {Object.keys(SYSTEM_NAMES).map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <label className="dash-check"><input type="checkbox" checked={flaggedOnly} onChange={(event) => updateParam('flagged', event.target.checked ? '1' : '')} /><Flag size={15} aria-hidden="true" /> Flagged only</label>
      </div>
      {hasFilters && (
        <div className="dash-filter-summary">
          {globalSearch && (
            <button type="button" className="dash-search-chip" onClick={() => updateParam('q', '')} aria-label={`Clear search for ${globalSearch}`}>
              <span>Search: {globalSearch}</span><X size={14} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="dash-text-link" onClick={resetFilters}>Clear filters</button>
        </div>
      )}
      <QueryState query={query} resource="sign-in attempts">
        <p role="status" className="sr-only">{formatNumber(filtered.length)} matching attempts{rows.length > 0 ? `, page ${page} of ${pageCount}` : ''}.</p>
        {rows.length > 0 ? (
          <>
            <table ref={table} tabIndex={-1} className="dash-table dash-table-activity">
              <caption className="sr-only">Recorded sign-in attempts, newest first</caption>
              <thead><tr><th scope="col">Time</th><th scope="col">Username</th><th scope="col" className="dash-feed-system">System</th><th scope="col">Source IP</th><th scope="col">Result</th><th scope="col">Flag</th></tr></thead>
              <tbody>
                {rows.map((event) => (
                  <tr key={event.id} className={`dash-event-row${event.flagged ? ' dash-flagged-row' : ''}`}>
                    <td><EventTime value={event.occurred_at} now={now} /></td>
                    <th scope="row">
                      <EventDetailsButton event={event} className="dash-row-trigger">
                        <span>{event.username}</span><ArrowUpRight size={13} aria-hidden="true" />
                      </EventDetailsButton>
                      <small className="dash-feed-system-mobile">{event.system || 'Unknown'}</small>
                    </th>
                    <td className="dash-feed-system">{event.system || 'Unknown'}</td>
                    <td className="dash-ip">{event.source_ip}</td>
                    <td><EventResult result={event.result} /></td>
                    <td>
                      <div className="dash-feed-actions">
                        <FlagStatus flagged={event.flagged} />
                        {event.flagged && <FlagBlockButton event={event} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="dash-pagination">
              <span>{formatNumber(start + 1)}–{formatNumber(start + rows.length)} of {formatNumber(filtered.length)} attempts</span>
              <nav aria-label="Activity pagination">
                <button type="button" className="dash-button dash-pagination-button" onClick={() => updateParam('page', page - 1 === 1 ? '' : String(page - 1))} disabled={page === 1} aria-label="Previous page"><ChevronLeft size={16} aria-hidden="true" /><span>Previous</span></button>
                <span aria-current="page">{page} / {pageCount}</span>
                <button type="button" className="dash-button dash-pagination-button" onClick={() => updateParam('page', String(page + 1))} disabled={page === pageCount} aria-label="Next page"><span>Next</span><ChevronRight size={16} aria-hidden="true" /></button>
              </nav>
            </div>
          </>
        ) : events.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No sign-in attempts yet" description="Recorded attempts will appear here." />
        ) : (
          <EmptyState title="No matching attempts" description="Clear or adjust your filters to see more results." />
        )}
      </QueryState>
    </div>
  )
}
