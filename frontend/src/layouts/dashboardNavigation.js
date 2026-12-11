import { Activity, Flag, LayoutDashboard, Settings, Users } from 'lucide-react'

export const SETTINGS_PATH = '/dashboard/settings'
export const administratorPage = {
  name: 'Administrator profile',
  path: `${SETTINGS_PATH}/administrator`,
  description: 'Manage the name and email address shown for the dashboard administrator.',
}
export const signInBlocksPage = {
  name: 'Sign-in blocks',
  path: `${SETTINGS_PATH}/sign-in-blocks`,
  description: 'Block new sign-in attempts from a username or an IP address.',
}

export function signInBlockHref(type, target) {
  return `${signInBlocksPage.path}?${new URLSearchParams({ type, target })}`
}

export const dashboardItems = [
  { name: 'Overview', path: '/dashboard', icon: LayoutDashboard, description: 'University LMS and SIS sign-ins over the last 24 hours.' },
  { name: 'Activity Feed', path: '/dashboard/activity', icon: Activity, description: 'Search and filter recorded sign-in attempts.' },
  { name: 'Flagged Attempts', path: '/dashboard/flagged', icon: Flag, description: 'Review flagged sign-ins and the failures that triggered them.' },
  { name: 'Accounts', path: '/dashboard/accounts', icon: Users, description: 'Last successful sign-in, recorded failures, and flags by account.' },
  { name: 'Settings', path: SETTINGS_PATH, icon: Settings, description: 'Manage sign-in blocks, the detection rule, and your administrator profile.' },
]
