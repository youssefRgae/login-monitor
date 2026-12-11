import { ShieldBan, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useAddSignInBlock, useSignInBlocks } from '../../api/useSignInBlocks.js'
import { findSignInBlock, normalizeBlockTarget } from '../../lib/signInBlocks.js'

function BlockConfirmation({ event, onClose, onConfirmed }) {
  const query = useSignInBlocks()
  const add = useAddSignInBlock()
  const account = normalizeBlockTarget('account', event.username ?? '')
  const ip = normalizeBlockTarget('ip', event.source_ip ?? '')
  const [type, setType] = useState(account ? 'account' : 'ip')
  const target = type === 'account' ? account : ip
  const alreadyBlocked = Boolean(findSignInBlock(query.data ?? [], type, target))
  const canConfirm = target && query.data && !alreadyBlocked && !add.isPending

  async function confirm(interaction) {
    interaction.preventDefault()
    if (!canConfirm) return

    const keyboard = interaction.nativeEvent.submitter?.matches(':focus-visible') ?? false
    try {
      const block = await add.mutateAsync({ type, value: target })
      onConfirmed(block, keyboard)
    } catch {
      // The mutation's error state keeps the selection available for retry.
    }
  }

  return (
    <div className="dash-event-dialog-content">
      <header className="dash-event-header">
        <span className="dash-event-icon"><ShieldBan size={21} strokeWidth={1.8} aria-hidden="true" /></span>
        <div>
          <h2 id="flag-block-heading">Block sign-in</h2>
          <p id="flag-block-instructions">Choose the account or source IP to block for future sign-ins.</p>
        </div>
        <button type="button" className="dash-icon-button" onClick={onClose} aria-label="Close block confirmation"><X size={20} aria-hidden="true" /></button>
      </header>
      <form className="dash-block-confirm-form" onSubmit={confirm}>
        <fieldset className="dash-block-choices" disabled={add.isPending}>
          <legend className="sr-only">Block target</legend>
          <label>
            <input type="radio" name="block-target" value="account" checked={type === 'account'} onChange={() => { setType('account'); add.reset() }} disabled={!account} />
            <span><strong>Account</strong><span dir="auto">{event.username || 'Unavailable'}</span></span>
          </label>
          <label>
            <input type="radio" name="block-target" value="ip" checked={type === 'ip'} onChange={() => { setType('ip'); add.reset() }} disabled={!ip} />
            <span><strong>Source IP</strong><span className="dash-ip" dir="auto">{event.source_ip || 'Unavailable'}</span></span>
          </label>
        </fieldset>
        {query.isPending && <p className="dash-section-description" role="status">Checking existing blocks…</p>}
        {query.isError && !query.data && <p className="dash-block-confirm-error" role="alert">Couldn’t load existing blocks. <button type="button" className="dash-text-link" onClick={() => query.refetch()}>Try again</button></p>}
        {alreadyBlocked && <p className="dash-section-description" role="status">This target is already blocked.</p>}
        {add.isError && <p className="dash-block-confirm-error" role="alert">Couldn’t add the block. Try again.</p>}
        <div className="dash-block-confirm-actions">
          <button type="button" className="dash-button" onClick={onClose}>Cancel</button>
          <button type="submit" className="dash-button dash-button-primary" disabled={!canConfirm}>{add.isPending ? 'Blocking…' : 'Confirm block'}</button>
        </div>
      </form>
    </div>
  )
}

export function FlagBlockDialog({ request, onBlocked }) {
  const dialog = useRef(null)
  const currentRequest = useRef(null)

  useLayoutEffect(() => {
    if (!request) return
    currentRequest.current = request
    dialog.current.toggleAttribute('data-keyboard', request.keyboard)
    if (!dialog.current.open) dialog.current.showModal()
  }, [request])

  function close(interaction) {
    dialog.current.toggleAttribute('data-keyboard', interaction.detail === 0)
    dialog.current.close()
  }

  function onConfirmed(block, keyboard) {
    if (currentRequest.current === request && dialog.current.open) {
      dialog.current.toggleAttribute('data-keyboard', keyboard)
      dialog.current.close()
    }
    onBlocked(block.target)
  }

  return (
    <dialog ref={dialog} id="flag-block-dialog" className="dash-event-dialog dash-block-confirm-dialog" aria-labelledby="flag-block-heading" aria-describedby="flag-block-instructions"
      onCancel={() => dialog.current.setAttribute('data-keyboard', '')}
      onClick={(interaction) => { if (interaction.target === interaction.currentTarget) close(interaction) }}
    >
      {request && <BlockConfirmation key={request.id} event={request.event} onClose={close} onConfirmed={onConfirmed} />}
    </dialog>
  )
}
