import { Link } from 'react-router'
import { UniversityLogo } from './CampusChrome.jsx'
import { SYSTEMS, UNIVERSITY_NAME, useCampusPage } from './campusConfig.js'

const TILES = [
  { system: 'sis', tone: 'bg-[var(--teal-deep)] text-white', mark: 'text-[#8fd3d9]', button: 'bg-white text-[var(--teal-deep)]' },
  { system: 'lms', tone: 'bg-[var(--purple)] text-white', mark: 'text-[#c9bdf0]', button: 'bg-white text-[var(--purple-deep)]' },
]

export default function PortalPage() {
  useCampusPage(`University services · ${UNIVERSITY_NAME}`)

  return (
    <div className="campus flex flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 pt-6 sm:px-8 sm:pt-8">
        <UniversityLogo className="h-12 w-auto sm:h-14" />
        <Link
          to="/admin"
          className="campus-focus rounded-full px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors duration-150 hover:bg-[var(--soft)] hover:text-ink"
        >
          Administrator sign-in
        </Link>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-12 pb-16 sm:px-8 sm:pt-20">
        <h1 className="max-w-[16ch] font-display text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-[3.5rem]">
          University services
        </h1>
        <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-ink-muted">
          Choose a service and sign in with your university username.
        </p>

        <ul className="mt-10 grid gap-5 sm:mt-14 md:grid-cols-2 md:gap-6" aria-label="Services">
          {TILES.map(({ system, tone, mark, button }) => {
            const { code, name, summary } = SYSTEMS[system]
            return (
              <li key={system}>
                <Link
                  to={`/${system}/sign-in`}
                  aria-label={`${name}: sign in`}
                  className={`campus-tile campus-focus group flex min-h-[19rem] flex-col justify-between p-7 sm:p-9 ${tone}`}
                >
                  <span aria-hidden="true" className={`campus-tile-mark ${mark}`}>{code}</span>
                  <span className="mt-10 block">
                    <span className="block font-display text-[1.625rem] leading-tight font-semibold tracking-[-0.015em]">{name}</span>
                    <span className="mt-2 block max-w-[38ch] text-[0.9375rem] leading-relaxed text-white/80">{summary}</span>
                    <span className={`mt-6 inline-flex h-11 items-center rounded-full px-5 text-[0.9375rem] font-semibold ${button}`}>
                      Sign in to {code}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-5 text-sm text-ink-muted sm:px-8">
          Sign-in attempts to university services are recorded for security monitoring. CET322 demo with synthetic accounts.
        </p>
      </footer>
    </div>
  )
}
