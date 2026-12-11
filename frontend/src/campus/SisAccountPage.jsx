import { Navigate } from 'react-router'
import { CURRENT_TERM, PREVIOUS_TERM } from '../data/campusDirectory.js'
import { SignInHistory, SystemHeader } from './CampusChrome.jsx'
import { SYSTEMS, useCampusPage } from './campusConfig.js'
import { useSignedInAccount } from './useSignedInAccount.js'

const money = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink">{children}</dd>
    </div>
  )
}

export default function SisAccountPage() {
  const { account: student, isPending, signOut, signingOut } = useSignedInAccount('sis')
  useCampusPage(`${student?.name ?? 'Student record'} · ${SYSTEMS.sis.name}`)

  if (isPending) return <div className="campus" />
  if (!student) return <Navigate to="/sis/sign-in" replace />

  const registeredCredits = student.courses.reduce((sum, c) => sum + c.credits, 0)
  const balance = student.tuition.total - student.tuition.paid
  const completed = Math.round((student.creditsCompleted / student.creditsRequired) * 100)

  return (
    <div className="campus campus-sis bg-[var(--soft)]">
      <SystemHeader system="sis" student={student} onSignOut={signOut} signingOut={signingOut} />

      <div className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[2.5rem]">{student.name}</h1>
              <p className="mt-1.5 text-ink-muted">{student.program}, {student.track} track</p>
            </div>
            <span className="inline-flex h-8 items-center rounded-full bg-[var(--teal-wash)] px-3.5 text-sm font-semibold text-[var(--teal-deep)]">
              {student.status}, {CURRENT_TERM}
            </span>
          </div>
          <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Detail label="Student ID"><span className="font-mono">{student.studentId}</span></Detail>
            <Detail label="Level">{student.level}</Detail>
            <Detail label="Academic advisor">{student.advisor}</Detail>
            <Detail label="University email"><span className="break-all">{student.email}</span></Detail>
          </dl>
        </div>
      </div>

      <main className="mx-auto grid max-w-6xl gap-6 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <section className="campus-panel overflow-hidden" aria-labelledby="registration-title">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 pb-3">
              <h2 id="registration-title" className="font-display text-lg font-semibold text-ink">{CURRENT_TERM} registration</h2>
              <p className="text-sm text-ink-muted">{student.courses.length} courses, {registeredCredits} credit hours</p>
            </div>
            <table className="campus-table campus-table-stack">
              <thead>
                <tr><th scope="col">Course</th><th scope="col">Schedule</th><th scope="col">Room</th><th scope="col" className="text-right">Credits</th></tr>
              </thead>
              <tbody>
                {student.courses.map((course) => (
                  <tr key={course.code}>
                    <td className="col-span-2">
                      <span className="block font-medium text-ink">{course.title}</span>
                      <span className="text-sm text-ink-muted"><span className="font-mono">{course.code}</span>, {course.instructor}</span>
                    </td>
                    <td className="text-[0.9375rem] text-ink">{course.day} {course.time}</td>
                    <td className="text-right text-[0.9375rem] text-ink-muted sm:text-left">{course.room}</td>
                    <td className="hidden text-right sm:table-cell">{course.credits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="campus-panel overflow-hidden" aria-labelledby="results-title">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 pb-3">
              <h2 id="results-title" className="font-display text-lg font-semibold text-ink">{PREVIOUS_TERM} results</h2>
              <p className="text-sm text-ink-muted">Term GPA <span className="font-semibold text-ink">{student.termGpa.toFixed(2)}</span></p>
            </div>
            <table className="campus-table">
              <thead>
                <tr><th scope="col">Course</th><th scope="col" className="text-right">Credits</th><th scope="col" className="text-right">Grade</th></tr>
              </thead>
              <tbody>
                {student.previous.map((course) => (
                  <tr key={course.code}>
                    <td>
                      <span className="block font-medium text-ink">{course.title}</span>
                      <span className="font-mono text-sm text-ink-muted">{course.code}</span>
                    </td>
                    <td className="text-right text-ink-muted">{course.credits}</td>
                    <td className="text-right font-semibold text-ink">{course.grade}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="campus-panel p-5" aria-labelledby="standing-title">
            <h2 id="standing-title" className="font-display text-lg font-semibold text-ink">Academic standing</h2>
            <p className="mt-4 font-display text-[2.75rem] leading-none font-semibold tracking-[-0.03em] text-[var(--teal-deep)]">{student.cumulativeGpa.toFixed(2)}</p>
            <p className="mt-1 text-sm text-ink-muted">Cumulative GPA out of 4.00</p>
            <div className="mt-5">
              <div className="flex justify-between text-sm"><span className="text-ink-muted">Credits completed</span><span className="font-medium text-ink">{student.creditsCompleted} of {student.creditsRequired}</span></div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--teal-wash)]" role="progressbar" aria-label="Credits completed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completed}>
                <span className="block h-full rounded-full bg-[var(--teal)]" style={{ width: `${completed}%` }} />
              </div>
            </div>
          </section>

          <section className="campus-panel p-5" aria-labelledby="tuition-title">
            <h2 id="tuition-title" className="font-display text-lg font-semibold text-ink">Tuition, {CURRENT_TERM}</h2>
            <dl className="mt-4 space-y-2.5 text-[0.9375rem]">
              <div className="flex justify-between"><dt className="text-ink-muted">Total</dt><dd className="font-medium text-ink">EGP {money.format(student.tuition.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-muted">Paid</dt><dd className="font-medium text-ink">EGP {money.format(student.tuition.paid)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2.5"><dt className="text-ink-muted">Balance</dt><dd className={`font-semibold ${balance ? 'text-danger' : 'text-[var(--teal-deep)]'}`}>{balance ? `EGP ${money.format(balance)}` : 'Paid in full'}</dd></div>
            </dl>
            {balance > 0 && student.tuition.dueDate && <p className="mt-3 text-sm text-ink-muted">Due by {date.format(new Date(student.tuition.dueDate))}.</p>}
          </section>

          <SignInHistory current={student.currentSignIn} previous={student.previousSignIn} />
        </aside>
      </main>
    </div>
  )
}
