import { findSignInBlock, normalizeBlockTarget } from '../lib/signInBlocks.js'
import { usesSyntheticData } from './events.js'

const STORAGE_KEY = 'login-monitor:sign-in-blocks'
const API_PATH = '/api/settings/sign-in-blocks'

export function readDemoBlocks() {
  try {
    const blocks = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Array.isArray(blocks)) {
      return blocks.filter((block) => (
        typeof block?.id === 'string' && typeof block.target === 'string' &&
        normalizeBlockTarget(block.type, block.target) === block.target && Boolean(block.target) &&
        Number.isFinite(Date.parse(block.createdAt))
      ))
    }
  } catch {
    // An unavailable demo store starts with no local blocks.
  }
  return []
}

async function request(path, options) {
  const response = await fetch(path, options)
  if (!response.ok) throw new Error('Couldn’t update the sign-in blocks. Try again.')
  return response.status === 204 ? undefined : response.json()
}

export function fetchSignInBlocks({ signal } = {}) {
  return usesSyntheticData ? Promise.resolve(readDemoBlocks()) : request(API_PATH, { signal })
}

export async function addSignInBlock({ type, value }) {
  const target = normalizeBlockTarget(type, value)
  if (!target) throw new Error(type === 'ip' ? 'Enter a valid IPv4 or IPv6 address.' : 'Enter an account username.')

  if (!usesSyntheticData) {
    return request(API_PATH, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' }, body: JSON.stringify({ type, target }) })
  }

  const blocks = readDemoBlocks()
  const existing = findSignInBlock(blocks, type, target)
  if (existing) return existing

  const block = { id: `${type}:${target}`, type, target, createdAt: new Date().toISOString() }
  localStorage.setItem(STORAGE_KEY, JSON.stringify([block, ...blocks]))
  return block
}

export async function removeSignInBlock(id) {
  if (!usesSyntheticData) return request(`${API_PATH}/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'X-Requested-With': 'fetch' } })

  localStorage.setItem(STORAGE_KEY, JSON.stringify(readDemoBlocks().filter((block) => block.id !== id)))
}
