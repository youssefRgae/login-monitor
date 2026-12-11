import { LockKeyhole } from 'lucide-react'
import { Navigate } from 'react-router'
import { useCampusAccount } from '../api/useCampus.js'
import { CURRENT_TERM } from '../data/campusDirectory.js'
import { BrandShapes } from './BrandShapes.jsx'
import { UniversityLogo } from './CampusChrome.jsx'
import { SYSTEMS, UNIVERSITY_NAME, useCampusPage } from './campusConfig.js'
import { CampusSignInForm } from './CampusSignInForm.jsx'

/**
 * Both systems share one composition: a full-colour page with a faint texture
 * that belongs to the system (student IDs for the SIS, course codes for the
 * LMS), the logo shapes settling in, and the form on a floating white card.
 */
const PAGES = {
  sis: {
    background: 'bg-[var(--teal-deep)]',
    mark: 'text-[#9fdde2]',
    texture: '240110100 240110137 240110174 240110211 240110248 240110285 240110322 240110359 ',
    title: 'Welcome back',
    lead: 'Sign in with the username on your student card.',
    help: 'Forgot your password? The IT help desk in Building A can reset it.',
  },
  lms: {
    background: 'bg-[var(--purple-deep)]',
    mark: 'text-[#d6cbf5]',
    texture: 'CET322 CET314 CET331 CET341 MTH221 HUM201 CET221 CET231 CET241 CET251 MTH211 ',
    title: 'Welcome back',
    lead: 'Sign in to continue to your courses.',
    help: null,
  },
}

function SignInLayout({ system }) {
  const { code, name, summary } = SYSTEMS[system]
  const page = PAGES[system]

  return (
    <div className={`campus campus-${system} relative isolate min-h-dvh overflow-hidden ${page.background}`}>
      <p aria-hidden="true" className="campus-code-texture pointer-events-none absolute inset-0 -z-10 overflow-hidden p-6 break-all">
        {page.texture.repeat(60)}
      </p>
      <BrandShapes
        system={system}
        className="pointer-events-none absolute -top-16 -right-20 -z-10 w-[18rem] sm:w-[24rem] lg:top-auto lg:-right-10 lg:-bottom-24 lg:w-[min(48vw,44rem)]"
      />

      <div className="mx-auto grid min-h-dvh max-w-7xl gap-10 px-5 py-8 sm:px-10 lg:grid-cols-[minmax(26rem,30rem)_1fr] lg:items-center lg:gap-16 lg:py-12">
        <header className="campus-fade-in pt-24 text-white sm:pt-32 lg:order-2 lg:self-start lg:pt-16">
          <p className={`font-display text-[clamp(4.5rem,12vw,8.5rem)] leading-[0.8] font-bold tracking-[-0.05em] ${page.mark}`}>{code}</p>
          <h1 className="mt-5 font-display text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.25rem]">{name}</h1>
          <p className="mt-2 max-w-[44ch] text-white/75">{summary}</p>
          <p className="mt-1 text-white/60">{UNIVERSITY_NAME}, {CURRENT_TERM}</p>
        </header>

        <main className="lg:order-1">
          <section className="rounded-[1.75rem] bg-white p-7 shadow-[0_30px_80px_-30px_rgb(4_14_20/0.7)] sm:p-9" aria-labelledby={`${system}-sign-in-title`}>
            <UniversityLogo className="h-11 w-auto" />
            <h2 id={`${system}-sign-in-title`} className="mt-8 font-display text-[2rem] leading-tight font-semibold tracking-[-0.025em] text-ink">{page.title}</h2>
            <p className="mt-2 mb-7 text-[0.9375rem] text-ink-muted">{page.lead}</p>
            <CampusSignInForm system={system} systemName={name} />
            <div className="mt-7 space-y-2 border-t border-line pt-5">
              <p className="flex items-start gap-2 text-sm leading-relaxed text-ink-muted">
                <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                Sign-in attempts are recorded to protect your account.
              </p>
              {page.help && <p className="text-sm leading-relaxed text-ink-muted">{page.help}</p>}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

export default function CampusSignInPage({ system }) {
  const { data: account, isPending } = useCampusAccount(system)
  useCampusPage(`Sign in · ${SYSTEMS[system].name}`)

  if (isPending) return <div className="campus" />
  if (account) return <Navigate to={`/${system}/account`} replace />
  return <SignInLayout system={system} />
}
