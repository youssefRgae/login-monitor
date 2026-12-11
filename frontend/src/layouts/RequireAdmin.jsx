import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { usesSyntheticData } from '../api/events.js'
import { fetchAdminSession } from '../api/signIn.js'

export function RequireAdmin({ children }) {
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    if (usesSyntheticData) return
    const request = new AbortController()
    fetchAdminSession(request.signal)
      .then((account) => setStatus(account ? 'allowed' : 'denied'))
      .catch(() => {
        if (!request.signal.aborted) setStatus('error')
      })
    return () => request.abort()
  }, [])

  if (usesSyntheticData || status === 'allowed') return children
  if (status === 'denied') return <Navigate to="/admin" replace />
  if (status === 'error') {
    return <p role="alert" className="p-6 text-ink">Could not check your session. Reload to try again.</p>
  }
  return <p role="status" className="sr-only">Checking your administrator session</p>
}
