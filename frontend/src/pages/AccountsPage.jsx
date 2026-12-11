import { ArrowUpRight, Check, Flag, Search, Users } from 'lucide-react'
import { useRef } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useAccounts } from '../api/useEvents.js'
import { useSignInBlocks } from '../api/useSignInBlocks.js'
import { EmptyState, EventTime, QueryState } from '../components/dashboard/DashboardParts.jsx'
import { administratorPage, signInBlockHref } from '../layouts/dashboardNavigation.js'
import { formatNumber } from '../lib/format.js'
import { normalizeBlockTarget } from '../lib/signInBlocks.js'

export default function AccountsPage() {
  const query = useAccounts()
  const { data: blocks = [] } = useSignInBlocks()
  const [params, setParams] = useSearchParams()
  const searchInput = useRef(null)
  const accounts = query.data ?? []
  const now = query.dataUpdatedAt
  const search = params.get('q') ?? ''
  const status = ['flagged', 'clear', 'blocked'].includes(params.get('status')) ? params.get('status') : ''
  const signIn = ['recorded', 'never'].includes(params.get('signIn')) ? params.get('signIn') : ''
  const searchTerm = search.trim().toLowerCase()
  const hasFilters = Boolean(search || status || signIn)
  const blockedAccounts = new Set(blocks.filter((block) => block.type === 'account').map((block) => block.target))
  const rows = accounts.map((account) => ({
    ...account,
    blocked: blockedAccounts.has(normalizeBlockTarget('account', account.username)),
  })).filter((account) => {
    const statuses = { blocked: account.blocked, flagged: account.flagged, clear: !account.flagged && !account.blocked }
    return account.username.toLowerCase().includes(searchTerm) &&
      (!status || statuses[status]) &&
      (!signIn || Boolean(account.last_sign_in) === (signIn === 'recorded'))
  })

  function updateParam(name, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next, { replace: true })
  }

  function clearFilters() {
    const next = new URLSearchParams(params)
    next.delete('q')
    next.delete('status')
    next.delete('signIn')
    setParams(next, { replace: true })
    searchInput.current?.focus()
  }

  if (params.get('edit') === 'profile') return <Navigate to={`${administratorPage.path}?edit=profile`} replace />

  return (
      <QueryState query={query} resource="accounts">
        <section className="dash-panel dash-accounts-list" aria-labelledby="accounts-heading">
          <div className="dash-panel-header">
            <h2 id="accounts-heading" className="dash-section-title">Monitored accounts</h2>
            <span className="dash-header-note" role="status">
              {hasFilters ? `${formatNumber(rows.length)} of ${formatNumber(accounts.length)} accounts` : `${formatNumber(accounts.length)} ${accounts.length === 1 ? 'account' : 'accounts'}`}
            </span>
          </div>
          <div className="dash-filters dash-accounts-filters" role="group" aria-label="Account filters">
            <label className="dash-accounts-search">
              Search accounts
              <span className="dash-accounts-search-input">
                <Search size={16} aria-hidden="true" />
                <input ref={searchInput} type="search" className="dash-field" placeholder="Search by username" value={search} onChange={(event) => updateParam('q', event.target.value)} />
              </span>
            </label>
            <div className="dash-filter-field">
              <label htmlFor="accounts-status">Status</label>
              <select id="accounts-status" className="dash-field" value={status} onChange={(event) => updateParam('status', event.target.value)}>
                <option value="">All statuses</option>
                <option value="flagged">Flagged</option>
                <option value="blocked">Blocked</option>
                <option value="clear">Clear</option>
              </select>
            </div>
            <div className="dash-filter-field">
              <label htmlFor="accounts-sign-in">Last sign-in</label>
              <select id="accounts-sign-in" className="dash-field" value={signIn} onChange={(event) => updateParam('signIn', event.target.value)}>
                <option value="">All sign-ins</option>
                <option value="recorded">Signed in before</option>
                <option value="never">Never signed in</option>
              </select>
            </div>
            {hasFilters && <button type="button" className="dash-text-link dash-accounts-clear" onClick={clearFilters}>Clear filters</button>}
          </div>
          {accounts.length === 0 && <EmptyState icon={Users} title="No monitored accounts" description="Accounts will appear here when they are available." />}
          {accounts.length > 0 && rows.length === 0 && <EmptyState title="No matching accounts" description="Try a different username or clear the filters." />}
          {rows.length > 0 && (
            <table className="dash-table dash-table-accounts">
              <caption className="sr-only">Monitored accounts, flagged accounts first</caption>
              <thead><tr><th scope="col">Username</th><th scope="col">Last sign-in</th><th scope="col">Failures</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {rows.map((account) => (
                  <tr key={account.username}>
                    <th scope="row"><Link className="dash-record-link" to={`/dashboard/activity?${new URLSearchParams({ username: account.username })}`}><span dir="auto">{account.username}</span><ArrowUpRight size={13} aria-hidden="true" /></Link></th>
                    <td><EventTime value={account.last_sign_in} now={now} /></td>
                    <td className="tabular-nums">{formatNumber(account.failure_count)}</td>
                    <td>
                      <div className="dash-account-access">
                        {account.blocked && <span className="dash-status dash-status-danger">Blocked</span>}
                        {account.flagged && <span className="dash-status dash-status-danger"><Flag size={13} aria-hidden="true" /> Flagged</span>}
                        {!account.flagged && !account.blocked && <span className="dash-status dash-account-clear"><Check size={13} aria-hidden="true" /> Clear</span>}
                        <Link to={signInBlockHref('account', account.username)} className="dash-account-block-link" aria-label={`${account.blocked ? 'Manage block for' : 'Block account'} ${account.username}`}>
                          {account.blocked ? 'Manage block' : 'Block account'}
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </QueryState>
  )
}
