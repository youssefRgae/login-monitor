import { useState } from 'react'
import { Navigate } from 'react-router'
import { announcementsFor, courseworkFor, CURRENT_TERM } from '../data/campusDirectory.js'
import { SignInHistory, SystemHeader } from './CampusChrome.jsx'
import { SYSTEMS, useCampusPage } from './campusConfig.js'
import { useSignedInAccount } from './useSignedInAccount.js'

const dueFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const relative = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' })

function fromNow(iso, now) {
  const hours = Math.round((Date.parse(iso) - now) / 3_600_000)
  return Math.abs(hours) < 24 ? relative.format(hours, 'hour') : relative.format(Math.round(hours / 24), 'day')
}

function greeting(now) {
  const hour = new Date(now).getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function LmsAccountPage() {
  const { account: student, isPending, signOut, signingOut, dataUpdatedAt } = useSignedInAccount('lms')
  const [now] = useState(() => Date.now())
  useCampusPage(`Dashboard · ${SYSTEMS.lms.name}`)

  if (isPending) return <div className="campus" />
  if (!student) return <Navigate to="/lms/sign-in" replace />

  const loadedAt = dataUpdatedAt || now
  const coursework = courseworkFor(student, loadedAt)
  const announcements = announcementsFor(student, loadedAt)
  const titles = Object.fromEntries(student.courses.map((c) => [c.code, c.title]))

  return (
    <div className="campus campus-lms bg-[var(--soft)]">
      <SystemHeader system="lms" student={student} onSignOut={signOut} signingOut={signingOut} />

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <h1 className="font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[2.5rem]">
          {greeting(loadedAt)}, {student.name.split(' ')[0]}
        </h1>
        <p className="mt-1.5 text-ink-muted">{CURRENT_TERM}, {student.courses.length} courses</p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 space-y-6">
            <section aria-labelledby="courses-title">
              <h2 id="courses-title" className="font-display text-lg font-semibold text-ink">My courses</h2>
              <ul className="mt-3 grid gap-4 sm:grid-cols-2">
                {student.courses.map((course) => {
                  const progress = student.progress[course.code]
                  return (
                    <li key={course.code} className="campus-panel flex flex-col p-5">
                      <p className="font-mono text-sm text-[var(--purple)]">{course.code}</p>
                      <h3 className="mt-1 text-[1.0625rem] leading-snug font-semibold text-ink">{course.title}</h3>
                      <p className="mt-1 text-sm text-ink-muted">{course.instructor}</p>
                      <div className="mt-auto pt-5">
                        <div className="flex justify-between text-sm">
                          <span className="text-ink-muted">Course progress</span>
                          <span className="font-medium text-ink">{progress}%</span>
                        </div>
                        <div className="campus-progress mt-2" role="progressbar" aria-label={`${course.code} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                          <span style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>

            <section className="campus-panel p-5" aria-labelledby="announcements-title">
              <h2 id="announcements-title" className="font-display text-lg font-semibold text-ink">Announcements</h2>
              <ul className="mt-2 divide-y divide-[var(--line)]">
                {announcements.map((a) => (
                  <li key={a.code + a.hoursAgo} className="py-4 last:pb-0">
                    <p className="text-sm text-ink-muted">
                      <span className="font-medium text-ink">{a.author}</span> in {titles[a.code]},{' '}
                      <time dateTime={a.postedAt}>{fromNow(a.postedAt, loadedAt)}</time>
                    </p>
                    <p className="mt-1.5 max-w-[68ch] leading-relaxed text-ink">{a.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="campus-panel p-5" aria-labelledby="due-title">
              <h2 id="due-title" className="font-display text-lg font-semibold text-ink">Due soon</h2>
              <ol className="mt-3 space-y-4">
                {coursework.map((work, index) => (
                  <li key={work.title} className={`border-l-2 pl-3.5 ${index === 0 ? 'border-[var(--coral)]' : 'border-line'}`}>
                    <p className="font-medium leading-snug text-ink">{work.title}</p>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      {work.kind}, <span className="font-mono">{work.code}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-ink">
                      <time dateTime={work.dueAt}>{dueFormat.format(new Date(work.dueAt))}</time>
                      <span className="text-ink-muted"> ({fromNow(work.dueAt, loadedAt)})</span>
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="campus-panel p-5" aria-labelledby="grades-title">
              <h2 id="grades-title" className="font-display text-lg font-semibold text-ink">Recent grades</h2>
              <ul className="mt-3 space-y-3">
                {student.recentGrades.map((g) => (
                  <li key={g.code + g.title} className="flex items-baseline justify-between gap-3">
                    <span>
                      <span className="block text-[0.9375rem] font-medium text-ink">{g.title}</span>
                      <span className="font-mono text-sm text-ink-muted">{g.code}</span>
                    </span>
                    <span className="shrink-0 font-semibold text-ink tabular-nums">{g.score} / {g.outOf}</span>
                  </li>
                ))}
              </ul>
            </section>

            <SignInHistory current={student.currentSignIn} previous={student.previousSignIn} />
          </aside>
        </div>
      </main>
    </div>
  )
}
