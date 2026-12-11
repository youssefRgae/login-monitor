import { findSignInBlock } from '../lib/signInBlocks.js'
import { usesSyntheticData } from './events.js'
import { readDemoBlocks } from './signInBlocks.js'

export async function signIn({ username, password, sourceIp, signal }) {
  if (usesSyntheticData) {
    const blocks = readDemoBlocks()
    return !findSignInBlock(blocks, 'account', username) && !findSignInBlock(blocks, 'ip', sourceIp)
  }

  const response = await fetch('/api/auth/sign-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username.trim(), password }),
    redirect: 'error',
    signal,
  })
  if (response.status === 401 || response.status === 403) return false
  if (response.status !== 204) throw new Error('Sign-in is unavailable. Try again.')
  return true
}
