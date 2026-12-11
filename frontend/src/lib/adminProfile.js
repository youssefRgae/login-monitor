export const ADMIN_PROFILE_KEY = 'login-monitor:admin-profile'

export function readAdminProfile() {
  const defaults = { displayName: 'Administrator', email: '' }

  try {
    const saved = JSON.parse(localStorage.getItem(ADMIN_PROFILE_KEY))
    return {
      displayName: typeof saved?.displayName === 'string' ? saved.displayName.trim().slice(0, 64) || defaults.displayName : defaults.displayName,
      email: typeof saved?.email === 'string' ? saved.email.trim().slice(0, 254) : defaults.email,
    }
  } catch {
    return defaults
  }
}

export function profileInitials(name) {
  const words = name.trim().split(/\s+/u)
  const first = Array.from(words[0])
  return (words.length === 1 ? first.slice(0, 2).join('') : first[0] + Array.from(words.at(-1))[0]).toLocaleUpperCase()
}
