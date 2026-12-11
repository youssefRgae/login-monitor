import { LogOut } from 'lucide-react'
import { Link } from 'react-router'
import universityLogo from '../assets/sutech-logo.png'
import { SYSTEMS, UNIVERSITY_NAME } from './campusConfig.js'
import './campus.css'

export function UniversityLogo({ className = 'h-11 w-auto' }) {
  return <img src={universityLogo} alt={UNIVERSITY_NAME} width="592" height="283" className={className} />
}

export function PortalLink({ className = '' }) {
  return (
    <Link to="/" className={`campus-focus rounded-md ${className}`}>
      <UniversityLogo />
    </Link>
  )
}

/** Header for the signed-in SIS and LMS pages. */
export function SystemHeader({ system, student, onSignOut, signingOut }) {
  const { code, name } = SYSTEMS[system]
  const initials = student.name.split(' ').map((part) => part[0]).join('')

  return (
    <header className={system === 'sis' ? 'border-b border-line bg-white' : 'bg-[var(--purple-deep)] text-white'}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-4">
          {system === 'sis' ? (
            <PortalLink className="shrink-0" />
          ) : (
            <Link to="/" className="campus-focus shrink-0 rounded-md font-display text-2xl font-bold tracking-[-0.03em] text-white">
              LMS
            </Link>
          )}
          <span className={`hidden truncate border-l pl-4 text-[0.9375rem] font-medium sm:block ${system === 'sis' ? 'border-line text-ink' : 'border-white/25 text-white/85'}`}>
            {system === 'sis' ? name : UNIVERSITY_NAME}
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span
            aria-hidden="true"
            className={`grid size-9 place-items-center rounded-full text-sm font-semibold ${system === 'sis' ? 'bg-[var(--teal-wash)] text-[var(--teal-deep)]' : 'bg-white/15 text-white'}`}
          >
            {initials}
          </span>
          <span className="hidden text-sm font-medium md:block">{student.name}</span>
          <button
            type="button"
            onClick={onSignOut}
            aria-disabled={signingOut || undefined}
            className={`campus-focus inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors duration-150 ${system === 'sis' ? 'text-ink-muted hover:bg-[var(--soft)] hover:text-ink' : 'text-white/85 hover:bg-white/10 hover:text-white'}`}
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Sign out</span>
          </button>
          <span className="sr-only">Signed in to the {code}</span>
        </div>
      </div>
    </header>
  )
}

const signInTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' })

/** This sign-in and the previous one, so students can spot activity they don't recognise. */
export function SignInHistory({ current, previous }) {
  return (
    <section className="campus-panel p-5" aria-labelledby="sign-in-history">
      <h2 id="sign-in-history" className="font-display text-lg font-semibold text-ink">Sign-in activity</h2>
      <dl className="mt-4 space-y-3 text-[0.9375rem]">
        <div>
          <dt className="text-sm text-ink-muted">This sign-in</dt>
          <dd className="mt-0.5 text-ink">
            <time dateTime={current.occurred_at}>{signInTime.format(new Date(current.occurred_at))}</time>
            <span className="ml-2 font-mono text-sm text-ink-muted">{current.source_ip}</span>
          </dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">Previous sign-in</dt>
          <dd className="mt-0.5 text-ink">
            {previous ? (
              <>
                <time dateTime={previous.occurred_at}>{signInTime.format(new Date(previous.occurred_at))}</time>
                <span className="ml-2 font-mono text-sm text-ink-muted">{previous.source_ip}</span>
              </>
            ) : 'None recorded'}
          </dd>
        </div>
      </dl>
      <p className="mt-4 border-t border-line pt-4 text-sm leading-relaxed text-ink-muted">
        Don’t recognise a sign-in? Change your password and contact IT support.
      </p>
    </section>
  )
}
