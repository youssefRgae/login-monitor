import { LogOut, PanelLeftClose, PanelLeftOpen, Pencil, X } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import universityLogo from '../../assets/sutech-logo.png'
import { administratorPage, dashboardItems, SETTINGS_PATH } from '../../layouts/dashboardNavigation.js'
import { formatNumber } from '../../lib/format.js'
import { AdminAvatar, AdminBadge } from './DashboardParts.jsx'

export function DashboardSidebar({ collapsed = false, onCollapse, onClose, flagCount, adminProfile, onSignOut, signOutPending, signOutError }) {
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const collapseLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar'
  const signOutLabel = signOutPending ? 'Signing out' : 'Sign out'
  const signOutContent = (
    <>
      <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
      <span className="dash-nav-label">{signOutLabel}</span>
    </>
  )

  return (
    <div className="dash-sidebar-inner" data-collapsed={collapsed}>
      <div className="dash-sidebar-heading">
        {onClose && (
          <button type="button" className="dash-icon-button dash-drawer-close" onClick={onClose} aria-label="Close navigation">
            <X size={20} aria-hidden="true" />
          </button>
        )}
        <Link to="/dashboard" onClick={onClose} className="dash-brand" aria-label="Elsewedy University, Login Monitor overview" title={collapsed ? 'Login Monitor overview' : undefined}>
          <span className="dash-university-logo"><img src={universityLogo} width="592" height="283" alt="" /></span>
        </Link>
        {onCollapse && (
          <button type="button" onClick={onCollapse} className="dash-icon-button dash-collapse" title={collapseLabel} aria-label={collapseLabel} aria-expanded={!collapsed} aria-controls="dashboard-navigation">
            <CollapseIcon size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav id={onCollapse ? 'dashboard-navigation' : undefined} aria-label="Dashboard" className="dash-nav">
        {dashboardItems.map(({ icon: Icon, name, path }) => {
          const count = name === 'Flagged Attempts' ? flagCount : null
          const label = count == null ? name : `${name}, ${formatNumber(count)} ${count === 1 ? 'flag' : 'flags'}`
          return (
            <NavLink key={path} to={path} end={path !== SETTINGS_PATH} onClick={onClose} className="dash-nav-link" aria-label={label} title={collapsed ? label : undefined}>
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              <span className="dash-nav-label">{name}</span>
              {count != null && <span aria-hidden="true" className="dash-nav-badge tabular-nums">{formatNumber(count)}</span>}
            </NavLink>
          )
        })}
      </nav>

      <div className="dash-sidebar-footer">
        <div className="dash-profile-footer">
          <Link className="dash-profile" to={`${administratorPage.path}?edit=profile`} onClick={onClose} aria-label={`Edit admin profile for ${adminProfile.displayName}`} title={collapsed ? 'Edit admin profile' : undefined}>
            <AdminAvatar name={adminProfile.displayName} />
            <span className="dash-profile-label">
              <span className="dash-profile-name" dir="auto">{adminProfile.displayName}</span>
              <AdminBadge />
            </span>
            <Pencil className="dash-profile-edit" size={15} aria-hidden="true" />
          </Link>
        </div>
        {onSignOut ? (
          <button type="button" onClick={onSignOut} disabled={signOutPending} className="dash-nav-link" aria-label={signOutLabel} title={collapsed ? signOutLabel : undefined}>
            {signOutContent}
          </button>
        ) : (
          <Link to="/admin" onClick={onClose} className="dash-nav-link" aria-label={signOutLabel} title={collapsed ? signOutLabel : undefined}>
            {signOutContent}
          </Link>
        )}
        {signOutError && <p role="alert" className="px-2 text-xs text-danger">{signOutError}</p>}
      </div>
    </div>
  )
}
