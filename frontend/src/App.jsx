import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { SignInPage } from './pages/SignInPage.jsx'

const DashboardLayout = lazy(() => import('./layouts/DashboardLayout.jsx'))
const OverviewPage = lazy(() => import('./pages/OverviewPage.jsx'))
const ActivityPage = lazy(() => import('./pages/ActivityPage.jsx'))
const FlaggedPage = lazy(() => import('./pages/FlaggedPage.jsx'))
const AccountsPage = lazy(() => import('./pages/AccountsPage.jsx'))
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'))
const AdministratorPage = lazy(() => import('./pages/AdministratorPage.jsx'))
const SignInBlocksPage = lazy(() => import('./pages/SignInBlocksPage.jsx'))

export default function App() {
  return (
    <BrowserRouter useTransitions={false}>
      <Routes>
        <Route path="/" element={<SignInPage />} />
        {/* No auth guard yet: the dashboard is open while the backend is built. */}
        <Route
          path="/dashboard"
          element={
            <Suspense fallback={<div className="dash-loading min-h-dvh bg-canvas" />}>
              <DashboardLayout />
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
