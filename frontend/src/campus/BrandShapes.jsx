/**
 * The three shapes of the SU Tech logo (coral block, teal dome, purple bowl),
 * drawn large as the art for the SIS and LMS sign-in pages. They settle into
 * place once on load; reduced-motion users see them in place.
 */
const PALETTES = {
  sis: { coral: '#e8735b', dome: '#2fa3ad', bowl: '#6a55a8', overlap: 0.92 },
  lms: { coral: '#ef7d64', dome: '#27929c', bowl: '#8d78d6', overlap: 0.9 },
}

export function BrandShapes({ system, className = '' }) {
  const p = PALETTES[system]
  return (
    <svg viewBox="0 0 420 380" className={`campus-shapes ${className}`} aria-hidden="true" focusable="false">
      <path className="campus-shape" style={{ '--i': 0 }} fill={p.coral} fillOpacity={p.overlap} d="M20 120 H200 V330 H130 A110 110 0 0 1 20 220 Z" />
      <path className="campus-shape" style={{ '--i': 1 }} fill={p.dome} fillOpacity={p.overlap} d="M140 210 V140 A120 120 0 0 1 380 140 V210 Z" />
      <path className="campus-shape" style={{ '--i': 2 }} fill={p.bowl} fillOpacity={p.overlap} d="M160 222 H400 A120 120 0 0 1 160 222 Z" />
    </svg>
  )
}
