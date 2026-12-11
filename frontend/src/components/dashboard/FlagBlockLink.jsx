import { ShieldBan } from 'lucide-react'
import { Link } from 'react-router'
import { signInBlocksPage } from '../../layouts/dashboardNavigation.js'

export function FlagBlockLink({ event }) {
  const targets = new URLSearchParams({ account: event.username, ip: event.source_ip })

  return (
    <Link className="dash-button dash-flag-block-link" to={`${signInBlocksPage.path}?${targets}`} aria-label={`Block sign-in for ${event.username}`}>
      <ShieldBan size={14} aria-hidden="true" /> Block
    </Link>
  )
}
