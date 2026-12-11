import { ArrowLeft } from 'lucide-react'
import { Link, Navigate } from 'react-router'
import { useCampusAccount } from '../api/useCampus.js'
import { CURRENT_TERM } from '../data/campusDirectory.js'
import { PortalLink } from './CampusChrome.jsx'
import { SYSTEMS, UNIVERSITY_NAME, useCampusPage } from './campusConfig.js'
import { CampusSignInForm } from './CampusSignInForm.jsx'

function BackToPortal({ light = false }) {
  return (
    <Link
      to="/"
      className={`campus-focus inline-flex items-center gap-1.5 rounded-md text-sm font-medium transition-colors duration-150 ${light ? 'text-white/80 hover:text-white' : 'text-ink-muted hover:text-ink'}`}
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      University services
    </Link>
  )
}

/** SIS: formal records office. A teal band names the system above the form. */
function SisSignIn() {
  const { name } = SYSTEMS.sis
  return (
    <div className="campus campus-sis flex flex-col bg-[var(--soft)]">
      <header className="bg-white">
        <div className="mx-auto flex h-20 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <PortalLink />
          <BackToPortal />
        </div>
      </header>
      <div className="bg-[var(--teal-deep)] text-white">
        <div className="mx-auto max-w-5xl px-5 py-9 sm:px-8 sm:py-12">
          <p className="font-display text-xl font-semibold text-[#8fd3d9]">SIS</p>
          <h1 className="mt-1 font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.5rem]">{name}</h1>
        </div>
      </div>
      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1fr_24rem] md:gap-14">
        <div className="max-w-[46ch] space-y-4 text-[0.9375rem] leading-relaxed text-ink-muted md:pt-2">
          <p className="text-lg text-ink">Sign in to see your registration, results and tuition for {CURRENT_TERM}.</p>
          <p>Your username is the one on your student card. If you’ve forgotten your password, the IT help desk in Building A can reset it.</p>
        </div>
        <section className="campus-panel p-6 shadow-[0_12px_32px_-18px_rgb(15_76_84/0.35)] sm:p-7" aria-labelledby="sis-sign-in-title">
          <h2 id="sis-sign-in-title" className="mb-6 font-display text-2xl font-semibold text-ink">Sign in</h2>
          <CampusSignInForm system="sis" systemName={name} />
        </section>
      </main>
    </div>
  )
}

/** LMS: a lighter learning space. Full-height purple panel beside the form. */
function LmsSignIn() {
  const { name } = SYSTEMS.lms
  return (
    <div className="campus campus-lms grid lg:grid-cols-[minmax(0,1fr)_minmax(28rem,34rem)]">
      <aside className="flex flex-col justify-between gap-10 bg-[var(--purple-deep)] px-5 py-7 text-white sm:px-10 sm:py-10 lg:min-h-dvh lg:px-14 lg:py-12">
        <BackToPortal light />
        <div>
          <p aria-hidden="true" className="campus-tile-mark text-[#c9bdf0]">LMS</p>
          <h1 className="mt-5 font-display text-[1.875rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.25rem]">{name}</h1>
          <p className="mt-3 max-w-[40ch] text-white/75">{UNIVERSITY_NAME}, {CURRENT_TERM}</p>
        </div>
      </aside>
      <main className="flex items-start justify-center px-5 py-10 sm:px-10 lg:items-center lg:py-12">
        <section className="w-full max-w-[24rem]" aria-labelledby="lms-sign-in-title">
          <h2 id="lms-sign-in-title" className="font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-ink">Welcome back</h2>
          <p className="mt-2 mb-7 text-[0.9375rem] text-ink-muted">Sign in to continue to your courses.</p>
          <CampusSignInForm system="lms" systemName={name} />
        </section>
      </main>
    </div>
  )
}

export default function CampusSignInPage({ system }) {
  const { data: account, isPending } = useCampusAccount(system)
  useCampusPage(`Sign in · ${SYSTEMS[system].name}`)

  if (isPending) return <div className="campus" />
  if (account) return <Navigate to={`/${system}/account`} replace />
  return system === 'sis' ? <SisSignIn /> : <LmsSignIn />
}
