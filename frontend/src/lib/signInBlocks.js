export const DEMO_SOURCE_IP = '192.0.2.10'

export function normalizeBlockTarget(type, value) {
  const target = value.trim().toLowerCase()
  if (type === 'account') return target
  if (type !== 'ip' || !/^[\da-f:.]+$/u.test(target)) return ''

  if (!target.includes(':')) {
    const parts = target.split('.')
    return parts.length === 4 && parts.every((part) => /^\d{1,3}$/u.test(part) && Number(part) <= 255)
      ? parts.map(Number).join('.') : ''
  }

  try {
    const ip = new URL(`http://[${target}]`).hostname.slice(1, -1)
    const mapped = /^::ffff:([\da-f]+):([\da-f]+)$/u.exec(ip)
    if (!mapped) return ip

    const high = Number.parseInt(mapped[1], 16)
    const low = Number.parseInt(mapped[2], 16)
    return [high >> 8, high & 255, low >> 8, low & 255].join('.')
  } catch {
    return ''
  }
}

export function findSignInBlock(blocks, type, value) {
  const target = normalizeBlockTarget(type, value)
  return blocks.find((block) => block.type === type && block.target === target)
}

/** "Too many failed attempts. Try again in 10 minutes." from a Retry-After value in seconds. */
export function retryAfterMessage(seconds) {
  const minutes = Math.max(1, Math.ceil(seconds / 60))
  return `Too many failed attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`
}
