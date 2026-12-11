import { useEffect } from 'react'
import { Link } from 'react-router'
import { usesSyntheticData } from '../api/events.js'
import logoOnDark from '../assets/sutech-logo-on-dark.png'
import logoOnLight from '../assets/sutech-logo-on-light.png'
import { SignalBars } from '../components/SignalBars.jsx'
import { SignInForm } from '../components/SignInForm.jsx'
import { ThemeToggle } from '../components/ThemeToggle.jsx'
import { useTheme } from '../theme.js'
import './adminSignIn.css'

const UNIVERSITY = 'Elsewedy University of Technology'
const PAGE_COLORS = { light: '#F8F5F0', dark: '#110A1A' }

export function SignInPage() {
  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAGE_COLORS[theme])
  }, [theme])

  return (
    <div className="admin-signin flex flex-col">
      <title>Administrator sign-in · Login Monitor</title>

      <header className="mx-auto flex w-full max-w-[90rem] items-center justify-between gap-4 px-6 pt-6 sm:px-10 sm:pt-8 lg:px-14">
        <span className="block">
          <img src={logoOnLight} alt={UNIVERSITY} width="592" height="283" className="admin-logo-light h-16 w-auto sm:h-20 lg:h-24" />
          <img src={logoOnDark} alt={UNIVERSITY} width="592" height="283" className="admin-logo-dark h-16 w-auto sm:h-20 lg:h-24" />
        </span>
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>

      <div className="mx-auto grid w-full max-w-[90rem] flex-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(30rem,1fr)]">
        <section className="flex flex-col px-6 pt-10 pb-4 sm:px-10 lg:px-14 lg:pt-14 lg:pb-14" aria-labelledby="admin-headline">
          <div className="lg:mt-auto">
            <h1 id="admin-headline" className="max-w-[13ch] font-display text-[2.75rem] leading-[0.98] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-[3.5rem] lg:text-[clamp(3.5rem,5vw,4.75rem)]">
              Every sign-in, accounted for.
            </h1>
            <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-ink-muted sm:text-lg">
              Live sign-in activity from the Student Information System and the Learning Management System.
              The fifth failed attempt on an account within ten minutes is flagged for review.
            </p>
          </div>
          <SignalBars className="mt-10 lg:mt-14" />
          <p className="mt-6 hidden text-sm text-ink-muted lg:block">CET322 Cybersecurity project</p>
        </section>

        <main className="flex items-start justify-center px-5 pt-6 pb-10 sm:px-10 lg:items-center lg:py-12">
          <div className="w-full max-w-[26rem]">
            <section className="admin-card rounded-[1.75rem] p-7 sm:p-9" aria-labelledby="admin-sign-in-title">
              <h2 id="admin-sign-in-title" className="font-display text-[2rem] leading-tight font-semibold tracking-[-0.025em] text-ink">
                Administrator sign-in
              </h2>
              <p className="mt-2 mb-7 text-[0.9375rem] leading-relaxed text-ink-muted">
                For Login Monitor administrators only. Sign-in attempts on this system are recorded.
              </p>
              <SignInForm />
            </section>
            {usesSyntheticData && (
              <p className="mt-5 text-center text-sm text-ink-muted">
                <Link to="/dashboard" className="rounded-sm font-medium text-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                  Skip to dashboard
                </Link>
              </p>
            )}
            <p className="mt-8 text-center text-sm text-ink-muted lg:hidden">CET322 Cybersecurity project</p>
          </div>
        </main>
      </div>
    </div>
  )
}
