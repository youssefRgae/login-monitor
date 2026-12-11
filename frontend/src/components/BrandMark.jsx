/**
 * Five tally bars: the fifth failed attempt is the one Login Monitor flags,
 * so the fifth bar carries the coral accent.
 */
export function BrandMark({ className = '' }) {
  const bars = [0, 1, 2, 3, 4]
  return (
    <svg
      viewBox="0 0 22 16"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {bars.map((i) => (
        <rect
          key={i}
          x={i * 4.5}
          y="0"
          width="2.6"
          height="16"
          rx="1.3"
          className={i === 4 ? 'fill-coral' : 'fill-primary'}
        />
      ))}
    </svg>
  )
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
      <BrandMark className="h-4 w-[22px]" />
      <span className="font-display text-[1.0625rem] font-semibold tracking-[-0.01em] text-ink">
        Login Monitor
      </span>
    </span>
  )
}
