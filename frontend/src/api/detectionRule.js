import { DEFAULT_DETECTION_RULE, isDetectionRule } from '../data/flagRule.js'
import { usesSyntheticData } from './events.js'
import { adminMutationHeaders } from './signIn.js'

const STORAGE_KEY = 'login-monitor:detection-rule'
const API_PATH = '/api/settings/detection-rule'

async function requestRule(options) {
  const response = await fetch(API_PATH, options)
  if (!response.ok) throw new Error(`Detection rule request failed (${response.status})`)

  const rule = await response.json()
  if (!isDetectionRule(rule)) throw new Error('The server returned an invalid detection rule')
  return rule
}

export async function fetchDetectionRule({ signal } = {}) {
  if (!usesSyntheticData) return requestRule({ signal })

  try {
    const rule = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (isDetectionRule(rule)) return rule
  } catch {
    // A fresh or unavailable store still has a usable demo rule.
  }
  return DEFAULT_DETECTION_RULE
}

export async function updateDetectionRule(rule) {
  if (!isDetectionRule(rule)) throw new Error('Enter positive whole numbers for both rule settings')
  if (!usesSyntheticData) {
    return requestRule({
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...adminMutationHeaders },
      body: JSON.stringify(rule),
    })
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(rule))
  return rule
}
