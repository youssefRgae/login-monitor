import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, ChevronRight, Menu, Search, ShieldCheck, X } from 'lucide-react'
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, matchPath, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { usesSyntheticData } from '../api/events.js'
import { signOut } from '../api/signIn.js'
import { useDetectionRule } from '../api/useDetectionRule.js'
import { useEvents } from '../api/useEvents.js'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar.jsx'
import { EventDetailsDialog } from '../components/dashboard/EventDetailsDialog.jsx'
import { FlagBlockDialog } from '../components/dashboard/FlagBlockDialog.jsx'
import { ADMIN_PROFILE_KEY, readAdminProfile } from '../lib/adminProfile.js'
import './dashboard.css'
import { administratorPage, dashboardItems, SETTINGS_PATH, signInBlocksPage } from './dashboardNavigation.js'

export default function DashboardLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  const [collapsed, setCollapsed] = useState(false)
  const [inspection, setInspection] = useState(null)
  const [blockRequest, setBlockRequest] = useState(null)
  const [blockedTarget, setBlockedTarget] = useState('')
  const [adminProfile, setAdminProfile] = useState(readAdminProfile)
  const [signOutPending, setSignOutPending] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const drawer = useRef(null)
  const title = useRef(null)
  const { data, dataUpdatedAt } = useEvents()
  const { data: rule } = useDetectionRule()
  const settingsPage = [administratorPage, signInBlocksPage].find(({ path }) => matchPath(path, pathname))
  const page = settingsPage ?? dashboardItems.find(({ path }) => matchPath(path, pathname)) ?? dashboardItems[0]
  const flagCount = data?.filter(({ flagged }) => flagged).length
  const search = page.name === 'Activity Feed' ? searchParams.get('q') ?? '' : ''

  useEffect(() => {
    const themeColor = document.querySelector('meta[name="theme-color"]')
    if (!themeColor) return
    const previousColor = themeColor.content
    themeColor.content = '#FFFFFF'
    return () => { themeColor.content = previousColor }
  }, [])

  useEffect(() => {
    const previousTitle = document.title
    document.title = `${page.name} · Login Monitor`
    return () => { document.title = previousTitle }
  }, [page.name])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    function closeOnDesktop(event) {
      if (event.matches) drawer.current?.close()
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  const previousPath = useRef(pathname)
  useLayoutEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [pathname])

  function searchActivity(event) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('q').trim()
    const query = value ? `?${new URLSearchParams({ q: value })}` : ''
    navigate(`/dashboard/activity${query}`)
    title.current?.focus({ preventScroll: true })
  }

  function openDrawer(event) {
    drawer.current.toggleAttribute('data-keyboard', event.detail === 0)
    drawer.current.showModal()
  }

  function closeDrawer(event) {
    drawer.current.toggleAttribute('data-keyboard', event.detail === 0)
    drawer.current.close()
  }

  function saveAdminProfile(profile) {
    localStorage.setItem(ADMIN_PROFILE_KEY, JSON.stringify(profile))
    setAdminProfile(profile)
  }

  function confirmSignInBlock(event, keyboard) {
    setBlockedTarget('')
    setBlockRequest((previous) => ({ event, keyboard, id: (previous?.id ?? 0) + 1 }))
  }

  async function signOutAdmin() {
    setSignOutPending(true)
    setSignOutError('')
    try {
      await signOut()
      navigate('/admin', { replace: true })
      queryClient.clear()
    } catch (error) {
      setSignOutError(error.message)
      setSignOutPending(false)
    }
  }

  const signOutProps = {
    onSignOut: usesSyntheticData ? undefined : signOutAdmin, signOutPending, signOutError,
  }

  return (
    <div className="dash-shell" data-collapsed={collapsed}>
      <a className="dash-skip" href="#dashboard-main">Skip to main content</a>
      <aside className="dash-sidebar">
        <DashboardSidebar collapsed={collapsed} onCollapse={() => setCollapsed((value) => !value)} flagCount={flagCount} adminProfile={adminProfile} {...signOutProps} />
      </aside>
      <dialog ref={drawer} id="dashboard-drawer" className="dash-drawer" aria-label="Dashboard navigation"
        onCancel={() => drawer.current.setAttribute('data-keyboard', '')}
        onClick={(event) => { if (event.target === event.currentTarget) closeDrawer(event) }}
      >
        <DashboardSidebar onClose={closeDrawer} flagCount={flagCount} adminProfile={adminProfile} {...signOutProps} />
      </dialog>
      <EventDetailsDialog inspection={inspection} events={data ?? []} now={dataUpdatedAt} rule={rule} />
      <FlagBlockDialog request={blockRequest} onBlocked={setBlockedTarget} />
      <p role="status" className="sr-only">{blockedTarget && `Sign-in blocked for ${blockedTarget}.`}</p>
      {blockedTarget && (
        <div className="dash-block-feedback">
          <ShieldCheck size={18} aria-hidden="true" />
          <p aria-hidden="true">Sign-in blocked for <strong dir="auto">{blockedTarget}</strong>.</p>
          <button type="button" className="dash-icon-button" aria-label="Dismiss block notification" onClick={() => setBlockedTarget('')}><X size={16} aria-hidden="true" /></button>
        </div>
      )}

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-inner">
            <div className="dash-location">
              <button type="button" className="dash-icon-button dash-menu" aria-label="Open navigation" aria-haspopup="dialog" aria-controls="dashboard-drawer" onClick={openDrawer}>
                <Menu size={20} aria-hidden="true" />
              </button>
              <nav aria-label="Breadcrumb" className="dash-breadcrumb">
                <Link to="/dashboard">Dashboard</Link>
                <ChevronRight size={13} aria-hidden="true" />
                {settingsPage && <><Link to={SETTINGS_PATH}>Settings</Link><ChevronRight size={13} aria-hidden="true" /></>}
                <span aria-current="page">{page.name}</span>
              </nav>
            </div>
            <form role="search" aria-label="Global search" className="dash-search" onSubmit={searchActivity}>
              <input key={search} type="search" name="q" aria-label="Search by username or IP" placeholder="Search username or IP" defaultValue={search} autoComplete="off" />
              <button type="submit" aria-label="Search activity" title="Search activity">
                <Search size={17} aria-hidden="true" />
              </button>
            </form>
          </div>
        </header>

        <main id="dashboard-main" tabIndex={-1} className="dash-content">
          <header className="dash-page-header">
            <div>
              <h1 ref={title} tabIndex={-1}>{page.name}</h1>
              <p>{page.description}{page.name === 'Overview' && usesSyntheticData ? ' Synthetic accounts only.' : ''}</p>
            </div>
            {page.name === 'Overview' && (
              <Link to="/dashboard/flagged" className="dash-button dash-button-primary">
                Review flagged attempts <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
          </header>
          <Suspense fallback={<p role="status" className="sr-only">Loading {page.name}…</p>}>
            <Outlet context={{ inspectEvent: setInspection, confirmSignInBlock, adminProfile, saveAdminProfile }} />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
