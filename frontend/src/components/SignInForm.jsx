import { ArrowBigUp, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { usesSyntheticData } from '../api/events.js'
import { signIn } from '../api/signIn.js'
import { DEMO_SOURCE_IP, normalizeBlockTarget } from '../lib/signInBlocks.js'
import { Field } from './Field.jsx'

const PREVIEW_DELAY_MS = 500

function validate({ username, password }) {
  return {
    username: username.trim() ? null : 'Enter your username.',
    password: password ? null : 'Enter your password.',
  }
}

export function SignInForm() {
  const [values, setValues] = useState({ username: '', password: '' })
  const [sourceIp, setSourceIp] = useState(DEMO_SOURCE_IP)
  const [message, setMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [status, setStatus] = useState('idle') // idle | checking
  const navigate = useNavigate()
  const usernameRef = useRef(null)
  const passwordRef = useRef(null)
  const timer = useRef(null)
  const request = useRef(null)
  const sourceOptions = useRef(null)
  const sourceField = useRef(null)

  useEffect(() => () => {
    clearTimeout(timer.current)
    request.current?.abort()
  }, [])

  const errors = validate(values)
  const visibleErrors = attempted ? errors : {}

  function update(name) {
    return (event) => {
      setValues((v) => ({ ...v, [name]: event.target.value }))
    }
  }

  function trackCapsLock(event) {
    if (typeof event.getModifierState === 'function') {
      setCapsLock(event.getModifierState('CapsLock'))
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (status === 'checking') return
    setAttempted(true)
    setMessage('')

    if (errors.username) return usernameRef.current?.focus()
    if (errors.password) return passwordRef.current?.focus()

    if (usesSyntheticData && !normalizeBlockTarget('ip', sourceIp)) {
      setMessage('Enter a valid demo source IP address.')
      sourceOptions.current.open = true
      sourceField.current?.focus()
      return
    }

    setStatus('checking')
    const controller = new AbortController()
    request.current = controller

    async function submit() {
      try {
        const allowed = await signIn({ ...values, sourceIp, signal: controller.signal })
        if (controller.signal.aborted) return
        if (allowed) navigate('/dashboard')
        else setMessage('Sign-in was denied. Contact your administrator if you need access.')
      } catch {
        if (!controller.signal.aborted) setMessage('Sign-in is unavailable. Try again.')
      } finally {
        if (!controller.signal.aborted) setStatus('idle')
      }
    }

    if (usesSyntheticData) timer.current = setTimeout(submit, PREVIEW_DELAY_MS)
    else void submit()
  }

  const checking = status === 'checking'

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      <Field
        id="username"
        name="username"
        label="Username"
        type="text"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        inputRef={usernameRef}
        value={values.username}
        onChange={update('username')}
        error={visibleErrors.username}
      />

      <Field
        id="password"
        name="password"
        label="Password"
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        inputRef={passwordRef}
        value={values.password}
        onChange={update('password')}
        onKeyDown={trackCapsLock}
        onKeyUp={trackCapsLock}
        onBlur={() => setCapsLock(false)}
        error={visibleErrors.password}
        hint={
          capsLock ? (
            <>
              <ArrowBigUp className="size-4 shrink-0 text-accent" aria-hidden="true" />
              Caps Lock is on.
            </>
          ) : null
        }
        trailing={
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-controls="password"
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            title={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-1 right-1 inline-flex w-10 items-center justify-center rounded-[7px] text-ink-muted transition-colors duration-150 hover:bg-line/60 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          >
            {showPassword ? (
              <EyeOff className="size-[18px]" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Eye className="size-[18px]" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        }
      />

      {usesSyntheticData && (
        <details ref={sourceOptions} className="rounded-lg border border-line px-3 py-2 text-sm text-ink-muted">
          <summary className="cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Demo source IP <span className="font-mono text-xs">{sourceIp}</span></summary>
          <div className="pt-3">
            <Field id="demo-source-ip" name="sourceIp" label="Source IP address" type="text" inputRef={sourceField} value={sourceIp} onChange={(event) => setSourceIp(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} hint="Used to test IP blocks in this browser." />
          </div>
        </details>
      )}

      {message && <p role="alert" className="rounded-lg border border-danger-ring bg-flag-row px-3 py-2 text-sm text-danger">{message}</p>}

      <div className="pt-2">
        <button
          type="submit"
          aria-disabled={checking || undefined}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-5 text-base font-semibold text-on-primary shadow-[0_1px_2px_rgb(43_31_79/0.12)] transition-[background-color,transform] duration-150 ease-out hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.985] active:bg-primary-press aria-disabled:cursor-progress aria-disabled:opacity-85"
        >
          {checking ? (
            <>
              <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>
      </div>
    </form>
  )
}
