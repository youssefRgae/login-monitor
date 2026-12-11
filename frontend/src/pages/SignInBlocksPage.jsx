import { ShieldBan, ShieldCheck } from 'lucide-react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { usesSyntheticData } from '../api/events.js'
import { useAddSignInBlock, useRemoveSignInBlock, useSignInBlocks } from '../api/useSignInBlocks.js'
import { EmptyState, QueryState } from '../components/dashboard/DashboardParts.jsx'
import { formatFull } from '../lib/format.js'
import { findSignInBlock, normalizeBlockTarget } from '../lib/signInBlocks.js'

function BlockForm({ blocks, initialType, initialTarget, linkedTargets, add, input, notify }) {
  const [type, setType] = useState(initialType)
  const [value, setValue] = useState(initialTarget)
  const [error, setError] = useState('')
  const existing = findSignInBlock(blocks, type, value)

  function changeType(event) {
    const nextType = event.target.value
    setType(nextType)
    setValue(linkedTargets[nextType])
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    notify('')
    if (!normalizeBlockTarget(type, value)) {
      setError(type === 'ip' ? 'Enter a valid IPv4 or IPv6 address.' : 'Enter an account username.')
      input.current?.focus()
      return
    }

    try {
      const block = await add.mutateAsync({ type, value })
      notify(`${block.target} is now blocked.`)
      setValue('')
    } catch {
      setError('Couldn’t add the block. Try again.')
    }
  }

  return (
    <section className="dash-panel" aria-labelledby="add-block-heading">
      <div className="dash-panel-header">
        <div>
          <h2 id="add-block-heading" className="dash-section-title">Add a block</h2>
          {usesSyntheticData && <p className="dash-section-description">Demo blocks apply to sign-ins in this browser.</p>}
        </div>
      </div>
      <form className="dash-settings-form" aria-label="Add a sign-in block" onSubmit={submit}>
        <div className="dash-settings-fields">
          <div className="dash-block-field">
            <label htmlFor="block-type">Target type</label>
            <select id="block-type" className="dash-field" value={type} onChange={changeType}>
              <option value="account">Account</option>
              <option value="ip">IP address</option>
            </select>
          </div>
          <label>
            {type === 'ip' ? 'IP address' : 'Username'}
            <input ref={input} id="block-target" className="dash-field" value={value} onChange={(event) => { setValue(event.target.value); setError('') }} placeholder={type === 'ip' ? '192.0.2.10' : 'student07'} autoCapitalize="none" spellCheck={false} required />
          </label>
        </div>
        {error && <p className="dash-settings-error" role="alert">{error}</p>}
        <div className="dash-settings-actions">
          {existing && <p role="status">This target is already blocked.</p>}
          <div><button type="submit" className="dash-button dash-button-primary" disabled={add.isPending || Boolean(existing)}><ShieldBan size={15} aria-hidden="true" /> {add.isPending ? 'Blocking…' : 'Block sign-in'}</button></div>
        </div>
      </form>
    </section>
  )
}

export default function SignInBlocksPage() {
  const [params] = useSearchParams()
  const query = useSignInBlocks()
  const add = useAddSignInBlock()
  const remove = useRemoveSignInBlock()
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const input = useRef(null)
  const blocks = query.data ?? []
  const type = params.get('type') === 'ip' ? 'ip' : 'account'
  const linkedTargets = { account: params.get('account') ?? '', ip: params.get('ip') ?? '' }
  const target = params.get('target') ?? linkedTargets[type]

  async function unblock(block) {
    setError('')
    setNotice('')
    try {
      await remove.mutateAsync(block.id)
      setNotice(`${block.target} was unblocked.`)
      input.current?.focus()
    } catch {
      setError('Couldn’t remove the block. Try again.')
    }
  }

  return (
    <QueryState query={query} resource="sign-in blocks">
      <div className="dash-blocks">
        <BlockForm key={params.toString()} blocks={blocks} initialType={type} initialTarget={target} linkedTargets={linkedTargets} add={add} input={input} notify={setNotice} />
        <section className="dash-panel" aria-labelledby="active-blocks-heading">
          <div className="dash-panel-header">
            <h2 id="active-blocks-heading" className="dash-section-title">Active blocks</h2>
            <span className="dash-header-note">{blocks.length} {blocks.length === 1 ? 'block' : 'blocks'}</span>
          </div>
          {notice && <p className="dash-block-notice" role="status">{notice}</p>}
          {error && <p className="dash-block-error" role="alert">{error}</p>}
          {blocks.length === 0 ? <EmptyState icon={ShieldCheck} title="No active blocks" /> : (
            <ul className="dash-block-list" role="list">
              {blocks.map((block) => (
                <li key={block.id}>
                  <div>
                    <p className={block.type === 'ip' ? 'dash-ip' : undefined} dir="auto">{block.target}</p>
                    <p>{block.type === 'ip' ? 'IP address' : 'Account'} <span aria-hidden="true">·</span> <time dateTime={block.createdAt}>{formatFull(block.createdAt)}</time></p>
                  </div>
                  <button type="button" className="dash-button" disabled={remove.isPending} onClick={() => unblock(block)} aria-label={`Unblock ${block.target}`}>Unblock</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </QueryState>
  )
}
