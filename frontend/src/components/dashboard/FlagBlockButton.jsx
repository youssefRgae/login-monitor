import { ShieldBan } from 'lucide-react'
import { useOutletContext } from 'react-router'

export function FlagBlockButton({ event }) {
  const { confirmSignInBlock } = useOutletContext()

  return (
    <button type="button" className="dash-button dash-flag-block-button" aria-label={`Block sign-in for ${event.username}`} aria-haspopup="dialog" aria-controls="flag-block-dialog" onClick={(interaction) => confirmSignInBlock(event, interaction.detail === 0)}>
      <ShieldBan size={14} aria-hidden="true" /> Block
    </button>
  )
}
