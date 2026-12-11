import { findSignInBlock } from '../lib/signInBlocks.js'
import { usesSyntheticData } from './events.js'
import { readDemoBlocks } from './signInBlocks.js'

export const adminMutationHeaders = { 'X-Requested-With': 'fetch' }

/** Returns { ok: true }, { ok: false } or { ok: false, retryAfter } after too many failures. */
export async function signIn({ username, password, sourceIp, signal }) {
  if (usesSyntheticData) {
    const blocks = readDemoBlocks()
    return { ok: !findSignInBlock(blocks, 'account', username) && !findSignInBlock(blocks, 'ip', sourceIp) }
  }

  const response = await fetch('/api/auth/sign-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...adminMutationHeaders },
    body: JSON.stringify({ username: username.trim(), password }),
    redirect: 'error',
    signal,
  })
  if (response.status === 401 || response.status === 403) return { ok: false }
  if (response.status === 429) return { ok: false, retryAfter: Number(response.headers.get('Retry-After')) || 600 }
  if (response.status !== 204) throw new Error('Sign-in is unavailable. Try again.')
  return { ok: true }
}

export async function fetchAdminSession(signal) {
  const response = await fetch('/api/auth/me', { signal, cache: 'no-store' })
  if (response.status === 401 || response.status === 403) return null
  if (!response.ok) throw new Error('Administrator session check failed.')
  return response.json()
}

export async function signOut() {
  const response = await fetch('/api/auth/sign-out', { method: 'POST', headers: adminMutationHeaders })
  if (!response.ok) throw new Error('Could not sign out. Try again.')
}
