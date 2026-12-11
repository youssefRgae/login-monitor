/**
 * A strip of sign-in attempts drawn as tally bars. Successes are quiet purple,
 * failures coral; the run of five failures ends in the flagged attempt, the
 * idea behind the Login Monitor mark. Bars rise once on load, left to right.
 */
const COUNT = 44
const FLAGGED = 35
const FAILURES = new Set([6, 14, 22, 31, 32, 33, 34, 35, 41])

const heights = Array.from({ length: COUNT }, (_, i) => {
  if (i === FLAGGED) return 100
  if (i > FLAGGED - 5 && i < FLAGGED) return 58 + (i - FLAGGED + 5) * 7
  return 22 + ((i * 37) % 53)
})

export function SignalBars({ className = '' }) {
  const gap = 100 / COUNT

  return (
    <div className={`admin-signal ${className}`} aria-hidden="true">
      <div className="admin-signal-flag" style={{ left: `${(FLAGGED + 0.5) * gap}%` }}>
        5th failure, flagged
      </div>
      <div className="admin-signal-bars">
        {heights.map((height, i) => (
          <span
            key={i}
            className={i === FLAGGED ? 'is-flagged' : FAILURES.has(i) ? 'is-failure' : ''}
            style={{ height: `${height}%`, '--i': i }}
          />
        ))}
      </div>
    </div>
  )
}
