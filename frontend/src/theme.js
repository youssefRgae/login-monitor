import { useCallback, useState } from 'react'

export const THEME_STORAGE_KEY = 'login-monitor:theme'

const THEME_COLORS = { light: '#F8F5F0', dark: '#170F20' }

function readTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

function applyTheme(theme) {
  const root = document.documentElement
  root.classList.add('theme-switching')
  root.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLORS[theme])
  // Re-enable transitions after the new colours have painted.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => root.classList.remove('theme-switching')),
  )
}

/** Light by default; the user's choice is saved and restored on reload. */
export function useTheme() {
  const [theme, setTheme] = useState(readTheme)

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      applyTheme(next)
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next)
      } catch {
        // Storage can be unavailable (private mode); the toggle still works.
      }
      return next
    })
  }, [])

  return { theme, toggleTheme }
}
