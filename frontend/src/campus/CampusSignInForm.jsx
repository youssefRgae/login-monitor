import { useQueryClient } from '@tanstack/react-query'
import { ArrowBigUp, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Field } from '../components/Field.jsx'
import { DEMO_PASSWORD } from '../data/campusDirectory.js'
import { readDemoSourceIp, saveDemoSourceIp, signInToSystem } from '../api/campus.js'
import { usesSyntheticData } from '../api/events.js'
import { normalizeBlockTarget } from '../lib/signInBlocks.js'

const MESSAGES = {
  credentials: 'The username or password is incorrect.',
  blocked: 'Sign-in is not available for this account right now. Contact IT support.',
}

export function CampusSignInForm({ system, systemName }) {
  const [values, setValues] = useState({ username: '', password: '' })
  const [sourceIp, setSourceIp] = useState(readDemoSourceIp)
  const [message, setMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [checking, setChecking] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const usernameRef = useRef(null)
  const passwordRef = useRef(null)
  const sourceField = useRef(null)
  const demoOptions = useRef(null)
  const request = useRef(null)

  useEffect(() => () => request.current?.abort(), [])

  const errors = {
    username: values.username.trim() ? null : 'Enter your username.',
    password: values.password ? null : 'Enter your password.',
  }
  const visibleErrors = attempted ? errors : {}

  const update = (name) => (event) => setValues((v) => ({ ...v, [name]: event.target.value }))

  function trackCapsLock(event) {
    if (typeof event.getModifierState === 'function') setCapsLock(event.getModifierState('CapsLock'))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (checking) return
    setAttempted(true)
    setMessage('')

    if (errors.username) return usernameRef.current?.focus()
    if (errors.password) return passwordRef.current?.focus()
    if (usesSyntheticData && !normalizeBlockTarget('ip', sourceIp)) {
      demoOptions.current.open = true
      setMessage('Enter a valid demo source IP address.')
      return sourceField.current?.focus()
    }

    setChecking(true)
    if (usesSyntheticData) saveDemoSourceIp(sourceIp)
    const controller = new AbortController()
    request.current = controller

    try {
      const result = await signInToSystem({ system, ...values, sourceIp, signal: controller.signal })
      if (controller.signal.aborted) return
      if (result.ok) {
        await queryClient.invalidateQueries({ queryKey: ['campus-account', system] })
        navigate(`/${system}/account`, { replace: true })
        return
      }
      setMessage(MESSAGES[result.reason])
      setValues((v) => ({ ...v, password: '' }))
      setAttempted(false)
      passwordRef.current?.focus()
    } catch {
      if (!controller.signal.aborted) setMessage('Sign-in is unavailable. Try again.')
    } finally {
      if (!controller.signal.aborted) setChecking(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5" aria-label={`Sign in to the ${systemName}`}>
      {message && (
        <p role="alert" className="rounded-[10px] border border-danger-ring bg-flag-row px-3.5 py-2.5 text-[0.9375rem] text-danger">
          {message}
        </p>
      )}

      <Field
        id={`${system}-username`}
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
        id={`${system}-password`}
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
        hint={capsLock ? (
          <>
            <ArrowBigUp className="size-4 shrink-0 text-accent" aria-hidden="true" />
            Caps Lock is on.
          </>
        ) : null}
        trailing={(
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-controls={`${system}-password`}
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            title={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-1 right-1 inline-flex w-10 items-center justify-center rounded-[7px] text-ink-muted transition-colors duration-150 hover:bg-line/60 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          >
            {showPassword
              ? <EyeOff className="size-[18px]" strokeWidth={2} aria-hidden="true" />
              : <Eye className="size-[18px]" strokeWidth={2} aria-hidden="true" />}
          </button>
        )}
      />

      <button
        type="submit"
        aria-disabled={checking || undefined}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-5 text-base font-semibold text-on-primary transition-[background-color,transform] duration-150 ease-out hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.985] active:bg-primary-press aria-disabled:cursor-progress aria-disabled:opacity-85"
      >
        {checking ? (
          <>
            <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" />
            Signing in…
          </>
        ) : 'Sign in'}
      </button>

      {usesSyntheticData && (
        <details ref={demoOptions} className="rounded-[10px] bg-[var(--soft)] px-3.5 py-2.5 text-sm text-ink-muted">
          <summary className="cursor-pointer rounded-sm font-medium text-ink campus-focus">Demo accounts</summary>
          <div className="space-y-4 pt-3">
            <p className="leading-relaxed">
              Use <span className="font-mono text-ink">student01</span> to <span className="font-mono text-ink">student28</span> with the password{' '}
              <span className="font-mono text-ink">{DEMO_PASSWORD}</span>. Every attempt, right or wrong, appears in Login Monitor.
            </p>
            <Field
              id={`${system}-source-ip`}
              name="sourceIp"
              label="Source IP address"
              type="text"
              inputRef={sourceField}
              value={sourceIp}
              onChange={(event) => setSourceIp(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              hint="The demo can’t see your real IP. Change it to test IP blocks."
            />
          </div>
        </details>
      )}
    </form>
  )
}
