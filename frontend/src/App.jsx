import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useDemoDataSync } from './api/useCampus.js'
import { RequireAdmin } from './layouts/RequireAdmin.jsx'
import { SignInPage } from './pages/SignInPage.jsx'

const DashboardLayout = lazy(() => import('./layouts/DashboardLayout.jsx'))
const OverviewPage = lazy(() => import('./pages/OverviewPage.jsx'))
const ActivityPage = lazy(() => import('./pages/ActivityPage.jsx'))
const FlaggedPage = lazy(() => import('./pages/FlaggedPage.jsx'))
const AccountsPage = lazy(() => import('./pages/AccountsPage.jsx'))
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'))
const AdministratorPage = lazy(() => import('./pages/AdministratorPage.jsx'))
const SignInBlocksPage = lazy(() => import('./pages/SignInBlocksPage.jsx'))

// The demo university: a portal and the two monitored systems.
const PortalPage = lazy(() => import('./campus/PortalPage.jsx'))
const CampusSignInPage = lazy(() => import('./campus/CampusSignInPage.jsx'))
const SisAccountPage = lazy(() => import('./campus/SisAccountPage.jsx'))
const LmsAccountPage = lazy(() => import('./campus/LmsAccountPage.jsx'))

const campusFallback = <div className="min-h-dvh bg-white" />

function Campus({ children }) {
  return <Suspense fallback={campusFallback}>{children}</Suspense>
}

export default function App() {
  useDemoDataSync()

  return (
    <BrowserRouter useTransitions={false}>
      <Routes>
        <Route path="/" element={<Campus><PortalPage /></Campus>} />
        <Route path="/sis" element={<Navigate to="/sis/sign-in" replace />} />
        <Route path="/sis/sign-in" element={<Campus><CampusSignInPage system="sis" /></Campus>} />
        <Route path="/sis/account" element={<Campus><SisAccountPage /></Campus>} />
        <Route path="/lms" element={<Navigate to="/lms/sign-in" replace />} />
        <Route path="/lms/sign-in" element={<Campus><CampusSignInPage system="lms" /></Campus>} />
        <Route path="/lms/account" element={<Campus><LmsAccountPage /></Campus>} />

        <Route path="/admin" element={<SignInPage />} />
        <Route
          path="/dashboard"
          element={
            <Suspense fallback={<div className="dash-loading min-h-dvh bg-canvas" />}>
              <RequireAdmin><DashboardLayout /></RequireAdmin>
            </Suspense>
          }
        >
          <Route index element={<OverviewPage />} />
          <Route path="activity" element={<ActivityPage />} />
          <Route path="flagged" element={<FlaggedPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="settings">
            <Route index element={<SettingsPage />} />
            <Route path="administrator" element={<AdministratorPage />} />
            <Route path="sign-in-blocks" element={<SignInBlocksPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
