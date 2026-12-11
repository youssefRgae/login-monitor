import { Table2 } from 'lucide-react'
import { useId, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatClock, formatNumber } from '../../lib/format.js'

const GAP = 1.5
const RADIUS = 4

/** Rectangle with rounded top corners and a square base. */
function topRoundedPath(x, y, w, h) {
  const r = Math.min(RADIUS, w / 2, h)
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}

function Segment({ x, y, width, height, fill, payload, kind }) {
  if (!height || height <= 0) return null
  const isTop = kind === 'failure' || payload.failure === 0
  // The failure segment sits on top: give up 2px at its base as the surface gap.
  const h = kind === 'failure' && payload.success > 0 ? height - Math.min(GAP, height / 3) : height
  return isTop ? (
    <path d={topRoundedPath(x, y, width, h)} fill={fill} />
  ) : (
    <rect x={x} y={y} width={width} height={h} fill={fill} />
  )
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const bucket = payload[0].payload
  const rows = [
    { key: 'failure', label: 'Failed', value: bucket.failure },
    { key: 'success', label: 'Successful', value: bucket.success },
  ]
  return (
    <div className="min-w-40 rounded-[10px] border border-line bg-surface px-3 py-2.5 text-[0.8125rem] shadow-panel">
      <p className="mb-1.5 text-ink-muted tabular-nums">
        {formatClock(bucket.start)}–{formatClock(bucket.end)}
      </p>
      <ul className="space-y-1">
        {rows.map((row) => (
          <li key={row.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`dash-chart-swatch dash-chart-${row.key}`}
            />
            <span className="font-semibold text-ink tabular-nums">{formatNumber(row.value)}</span>
            <span className="text-ink-muted">{row.label}</span>
          </li>
        ))}
        {bucket.flagged > 0 ? (
          <li className="pt-0.5 text-ink-muted">
            <span className="font-semibold text-danger tabular-nums">{bucket.flagged}</span> flagged
          </li>
        ) : null}
      </ul>
    </div>
  )
}

function LegendKey({ tone, children }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={`dash-chart-swatch dash-chart-${tone}`}
      />
      {children}
    </span>
  )
}

/** Sign-in attempts per hour, successes and failures stacked. */
export function AttemptsChart({ buckets, loading }) {
  const [showTable, setShowTable] = useState(false)
  const tableId = useId()
  const peak = buckets.reduce((best, b) => (b.failure > (best?.failure ?? -1) ? b : best), null)
  const summary =
    peak?.failure
      ? `Peak failures: ${formatNumber(peak.failure)} from ${formatClock(peak.start)} to ${formatClock(peak.end)}.`
      : 'No failed attempts in the last 24 hours.'

  return (
    <section
      aria-labelledby="chart-heading"
      className="dash-panel dash-chart-panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="chart-heading" className="dash-section-title">Attempts over time</h2>
          <p className="dash-section-description">{loading ? 'Loading hourly counts…' : summary}</p>
        </div>
        <div className="flex items-center gap-4 text-[0.8125rem] text-ink-muted">
          <LegendKey tone="success">Successful</LegendKey>
          <LegendKey tone="failure">Failed</LegendKey>
        </div>
      </div>

      <figure className="mt-3">
        <figcaption className="sr-only">
          Stacked columns of successful and failed sign-ins by hour, in local time. {summary} Open the table for exact values.
        </figcaption>
        <div className="dash-chart-plot">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 340, height: 208 }}>
            <BarChart data={buckets} margin={{ top: 8, right: 3, bottom: 0, left: -7 }} barCategoryGap="28%" accessibilityLayer>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <XAxis
                dataKey="hour"
                tickFormatter={formatClock}
                tickLine={false}
                axisLine={{ stroke: 'var(--chart-axis)' }}
                tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
                interval="equidistantPreserveStart"
                minTickGap={27}
                tickMargin={8}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
                width={30}
                tickCount={5}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ fill: 'var(--chart-cursor)', stroke: 'none' }}
                isAnimationActive={false}
              />
              <Bar
                dataKey="success"
                name="Successful"
                stackId="attempts"
                fill="var(--dash-chart-success)"
                maxBarSize={24}
                isAnimationActive={false}
                shape={(props) => <Segment {...props} kind="success" />}
              />
              <Bar
                dataKey="failure"
                name="Failed"
                stackId="attempts"
                fill="var(--dash-chart-failure)"
                maxBarSize={24}
                isAnimationActive={false}
                shape={(props) => <Segment {...props} kind="failure" />}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>

      <div className="dash-chart-footer">
        <button
          type="button"
          aria-expanded={showTable}
          aria-controls={tableId}
          onClick={() => setShowTable((s) => !s)}
          className="dash-text-link"
        >
          <Table2 className="size-4" aria-hidden="true" />
          {showTable ? 'Hide table' : 'View as table'}
        </button>
        <span className="dash-chart-timezone">Local time</span>
        <div id={tableId} hidden={!showTable} className="mt-2 max-h-72 overflow-auto">
          <table className="w-full text-left text-[0.8125rem] tabular-nums">
            <caption className="sr-only">Attempts per hour</caption>
            <thead className="sticky top-0 bg-surface text-ink-muted">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">Hour</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Successful</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Failed</th>
                <th scope="col" className="py-2 text-right font-medium">Flagged</th>
              </tr>
            </thead>
            <tbody className="text-ink">
              {[...buckets].reverse().map((b) => (
                <tr key={b.start} className="border-t border-line">
                  <th scope="row" className="py-1.5 pr-4 font-normal">
                    {formatClock(b.start)}–{formatClock(b.end)}
                  </th>
                  <td className="py-1.5 pr-4 text-right">{b.success}</td>
                  <td className="py-1.5 pr-4 text-right">{b.failure}</td>
                  <td className="py-1.5 text-right">{b.flagged}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
