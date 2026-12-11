import { Link } from 'react-router'
import racksStrip from '../assets/server-racks-strip.webp'
import racks from '../assets/server-racks.webp'
import { usesSyntheticData } from '../api/events.js'
import { Wordmark } from '../components/BrandMark.jsx'
import { SignInForm } from '../components/SignInForm.jsx'
import { ThemeToggle } from '../components/ThemeToggle.jsx'
import { useTheme } from '../theme.js'

export function SignInPage() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(30rem,1fr)_minmax(0,1.12fr)]">
      <title>Sign in · Login Monitor</title>
      {/* Form column */}
      <div className="flex min-h-dvh flex-col px-5 pt-5 pb-6 sm:px-8 sm:pt-7 lg:px-12 lg:pt-9 lg:pb-9">
        <header className="flex items-center justify-between gap-4">
          <Wordmark />
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </header>

        {/* Mobile and tablet: a short strip of the same artwork */}
        <div className="mt-5 overflow-hidden rounded-2xl lg:hidden">
          <img
            src={racksStrip}
            alt=""
            width="900"
            height="358"
            className="h-24 w-full object-cover object-[50%_40%] sm:h-32 dark:brightness-[0.82]"
          />
        </div>

        <main className="flex flex-1 items-start justify-center pt-8 sm:pt-12 lg:pt-[max(2.5rem,calc(50dvh-18.5rem))]">
          <div className="w-full max-w-[24rem]">
            <div className="rounded-2xl bg-surface p-6 shadow-panel sm:p-8">
              <h1 className="font-display text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.025em] text-balance text-ink sm:text-[2.5rem]">
                Sign in
              </h1>
              <p className="mt-2.5 mb-7 text-[0.9375rem] leading-relaxed text-pretty text-ink-muted">
                Sign-in attempts on this system are recorded.
              </p>
              <SignInForm />
            </div>
            {/* Development bypass: authentication is not connected yet. */}
            {usesSyntheticData && <p className="mt-5 text-center text-sm text-ink-muted">
              <Link
                to="/dashboard"
                className="rounded-sm font-medium text-ink underline decoration-field-border underline-offset-4 transition-colors duration-150 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Skip to dashboard
              </Link>
            </p>}
          </div>
        </main>

        <footer className="pt-8 text-[0.8125rem] text-ink-muted lg:hidden">
          Elsewedy University of Technology
        </footer>
      </div>

      {/* Desktop: full-height editorial visual */}
      <aside className="relative hidden lg:block" aria-hidden="true">
        <div className="sticky top-0 h-dvh overflow-hidden">
          <img
            src={racks}
            alt=""
            width="1100"
            height="1686"
            className="absolute inset-0 size-full object-cover object-[45%_40%] dark:brightness-[0.78]"
          />
          <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#140d1f]/85 to-transparent" />
          <div className="absolute bottom-9 left-10 right-10 text-white">
            <p className="font-display text-xl font-semibold tracking-[-0.01em]">
              Elsewedy University of Technology
            </p>
            <p className="mt-1 text-sm text-white/80">
              CET322 Cybersecurity project
            </p>
          </div>
        </div>
      </aside>
    </div>
  )
}
