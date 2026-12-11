import { Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usesSyntheticData } from '../../api/events.js'
import { useDetectionRule, useSaveDetectionRule } from '../../api/useDetectionRule.js'
import { describeDetectionRule, isDetectionRule } from '../../data/flagRule.js'
import { QueryState } from './DashboardParts.jsx'

function RuleForm({ rule, onSave, onCancel, pending }) {
  const firstField = useRef(null)
  const [error, setError] = useState('')

  useEffect(() => {
    firstField.current?.focus()
  }, [])

  async function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const nextRule = {
      failureThreshold: Number(data.get('failureThreshold')),
      windowMinutes: Number(data.get('windowMinutes')),
    }
    if (!isDetectionRule(nextRule)) {
      setError('Enter positive whole numbers within the supported range.')
      return
    }

    setError('')
    try {
      await onSave(nextRule)
    } catch {
      setError('Couldn’t save the rule. Try again.')
    }
  }

  return (
    <form className="dash-settings-form" aria-label="Edit detection rule" onSubmit={submit}>
      <div className="dash-settings-fields">
        <label>
          Failure threshold
          <input ref={firstField} name="failureThreshold" className="dash-field" type="number" min={usesSyntheticData ? 1 : 2} max={usesSyntheticData ? undefined : 50} step="1" required defaultValue={rule.failureThreshold} disabled={pending} />
        </label>
        <label>
          Rolling window (minutes)
          <input name="windowMinutes" className="dash-field" type="number" min="1" max={usesSyntheticData ? undefined : 1440} step="1" required defaultValue={rule.windowMinutes} disabled={pending} />
        </label>
      </div>
      {error && <p className="dash-settings-error" role="alert">{error}</p>}
      <div className="dash-settings-actions">
        {usesSyntheticData && <p>Saving updates flags for the last 24 hours of demo activity.</p>}
        <div>
          <button type="button" className="dash-button" onClick={onCancel} disabled={pending}>Cancel</button>
          <button type="submit" className="dash-button dash-button-primary" disabled={pending}>{pending ? 'Saving…' : 'Save rule'}</button>
        </div>
      </div>
    </form>
  )
}

export function DetectionRuleSettings() {
  const query = useDetectionRule()
  const mutation = useSaveDetectionRule()
  const [editing, setEditing] = useState(false)
  const editButton = useRef(null)
  const wasEditing = useRef(false)
  const rule = query.data

  useEffect(() => {
    if (wasEditing.current && !editing) editButton.current?.focus()
    wasEditing.current = editing
  }, [editing])

  async function save(nextRule) {
    await mutation.mutateAsync(nextRule)
    setEditing(false)
  }

  return (
    <QueryState query={query} resource="the detection rule">
      {rule && (
        <section className="dash-panel" aria-labelledby="rule-heading">
          <div className="dash-panel-header">
            <div>
              <h2 id="rule-heading" className="dash-section-title">Detection rule</h2>
              <p className="dash-section-description">Flag an account after {describeDetectionRule(rule)}.</p>
            </div>
            {!editing && (
              <button ref={editButton} type="button" className="dash-button" onClick={() => { mutation.reset(); setEditing(true) }}>
                <Pencil size={15} aria-hidden="true" /> Edit rule
              </button>
            )}
          </div>
          {editing && <RuleForm rule={rule} onSave={save} pending={mutation.isPending} onCancel={() => setEditing(false)} />}
          <span role="status" className="sr-only">{mutation.isSuccess && !editing ? 'Detection rule saved.' : ''}</span>
          <dl className="dash-settings-list">
            <div><dt>Failure threshold</dt><dd>{rule.failureThreshold} {rule.failureThreshold === 1 ? 'attempt' : 'attempts'}</dd></div>
            <div><dt>Rolling window</dt><dd>{rule.windowMinutes} {rule.windowMinutes === 1 ? 'minute' : 'minutes'}</dd></div>
            <div><dt>Scope</dt><dd>Per account, across both systems and all source IPs</dd></div>
            <div><dt>After a flag</dt><dd>A new count starts for the account</dd></div>
            <div><dt>Successful sign-ins</dt><dd>Failures stay in the rolling window</dd></div>
          </dl>
        </section>
      )}
    </QueryState>
  )
}
