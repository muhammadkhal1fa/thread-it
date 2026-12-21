import { useState } from 'react'

const PIE_COLORS = [
  '#FF4500',
  '#0079D3',
  '#46D160',
  '#7193FF',
  '#FFB000',
  '#EA0027',
  '#24A0ED',
  '#9494FF',
  '#0DD3BB',
  '#FF66AC',
  '#7E53C1',
  '#FF8717',
]

function polarToCartesian(cx, cy, r, angleRad) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  }
}

function describePieSlice(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0
  const p1 = polarToCartesian(cx, cy, rOuter, startAngle)
  const p2 = polarToCartesian(cx, cy, rOuter, endAngle)

  if (rInner <= 0) {
    return `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`
  }

  const p3 = polarToCartesian(cx, cy, rInner, endAngle)
  const p4 = polarToCartesian(cx, cy, rInner, startAngle)
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ')
}

function buildComputedSlices(slices, totalLabels) {
  let angle = -Math.PI / 2
  const result = []

  for (let idx = 0; idx < slices.length; idx++) {
    const slice = slices[idx]
    const frac = totalLabels > 0 ? slice.count / totalLabels : 0
    const sweep = frac * Math.PI * 2
    const startAngle = angle
    const endAngle = angle + sweep
    const midAngle = angle + sweep / 2
    angle = endAngle
    result.push({
      ...slice,
      idx,
      color: PIE_COLORS[idx % PIE_COLORS.length],
      pct: Math.round(frac * 100),
      startAngle,
      endAngle,
      midAngle,
    })
  }

  return result
}

export default function TopicPieChart({ topics }) {
  const [topicScope, setTopicScope] = useState('top8')
  const [pieStyle, setPieStyle] = useState('donut')
  const [activeIndex, setActiveIndex] = useState(null)

  const sortedTopics = (topics || []).map((t) => ({
    name: t.topicName,
    count: t.postCount,
    avgConf: t.avgConfidence ?? null,
  }))

  const otherFallbackCount =
    sortedTopics.find((t) => t.name === 'Other')?.count || 0
  const totalLabels = sortedTopics.reduce((acc, t) => acc + t.count, 0)

  let slices = sortedTopics
  if (topicScope === 'top8' && sortedTopics.length > 8) {
    const top = sortedTopics.slice(0, 8)
    const rest = sortedTopics.slice(8)
    const restCount = rest.reduce((acc, r) => acc + r.count, 0)
    const weightedConf = rest.reduce(
      (acc, r) => acc + (r.avgConf ?? 0) * r.count,
      0,
    )
    const hasConf = rest.some((r) => r.avgConf !== null)
    slices = [
      ...top,
      {
        name: `More topics (${rest.length})`,
        count: restCount,
        avgConf: hasConf && restCount > 0 ? weightedConf / restCount : null,
      },
    ]
  }

  const cx = 92
  const cy = 92
  const rOuter = 76
  const rInner = pieStyle === 'donut' ? 43 : 0
  const computedSlices = buildComputedSlices(slices, totalLabels)

  const focusedIdx =
    activeIndex !== null && computedSlices[activeIndex] ? activeIndex : 0
  const focused = computedSlices[focusedIdx] || null

  return (
    <section className="mod-card mod-chart-panel">
      <div className="mod-panel-head">
        <div>
          <h2 className="mod-panel-title">Topic Analytics</h2>
          <p className="mod-panel-sub">
            {totalLabels > 0
              ? `${totalLabels} labels · ${sortedTopics.length} topics · ${otherFallbackCount} "Other" fallback`
              : 'No classified posts in this timeframe'}
          </p>
        </div>

        <div className="mod-pill-controls">
          <div className="mod-pill-group" role="group" aria-label="Topic scope">
            <button
              type="button"
              className={topicScope === 'top8' ? 'mod-pill-btn active-blue' : 'mod-pill-btn'}
              onClick={() => {
                setTopicScope('top8')
                setActiveIndex(null)
              }}
            >
              Top 8
            </button>
            <button
              type="button"
              className={topicScope === 'all' ? 'mod-pill-btn active-blue' : 'mod-pill-btn'}
              onClick={() => {
                setTopicScope('all')
                setActiveIndex(null)
              }}
            >
              All
            </button>
          </div>

          <div className="mod-pill-group" role="group" aria-label="Pie style">
            <button
              type="button"
              className={pieStyle === 'donut' ? 'mod-pill-btn active-orange' : 'mod-pill-btn'}
              onClick={() => setPieStyle('donut')}
            >
              Donut
            </button>
            <button
              type="button"
              className={pieStyle === 'pie' ? 'mod-pill-btn active-orange' : 'mod-pill-btn'}
              onClick={() => setPieStyle('pie')}
            >
              Pie
            </button>
          </div>
        </div>
      </div>

      {computedSlices.length === 0 || totalLabels === 0 ? (
        <div className="mod-pie-empty">
          <svg width="160" height="160" viewBox="0 0 184 184" role="img" aria-label="No classified topics">
            <circle
              cx={cx}
              cy={cy}
              r="70"
              fill="none"
              style={{ stroke: 'var(--border)' }}
              strokeWidth="18"
              strokeDasharray="6 4"
            />
            <text x={cx} y={cy + 4} textAnchor="middle" style={{ fill: 'var(--muted)' }} fontSize="12">
              No topics yet
            </text>
          </svg>
          <p className="mod-panel-sub">
            No completed topic classifications exist for this community and timeframe yet.
          </p>
        </div>
      ) : (
        <div className="mod-pie-layout">
          <svg
            width="184"
            height="184"
            viewBox="0 0 184 184"
            className="mod-pie-svg"
            role="img"
            aria-label="Topic distribution pie chart"
          >
            {computedSlices.map((slice) => {
              const isActive = activeIndex === slice.idx
              const offset = isActive ? 5 : 0
              const dx = Math.cos(slice.midAngle) * offset
              const dy = Math.sin(slice.midAngle) * offset

              if (computedSlices.length === 1) {
                return rInner > 0 ? (
                  <circle
                    key={slice.name}
                    cx={cx}
                    cy={cy}
                    r={(rOuter + rInner) / 2}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={rOuter - rInner}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setActiveIndex(slice.idx)}
                    onClick={() => setActiveIndex(slice.idx)}
                  />
                ) : (
                  <circle
                    key={slice.name}
                    cx={cx}
                    cy={cy}
                    r={rOuter}
                    fill={slice.color}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setActiveIndex(slice.idx)}
                    onClick={() => setActiveIndex(slice.idx)}
                  />
                )
              }

              const d = describePieSlice(
                cx,
                cy,
                rOuter,
                rInner,
                slice.startAngle,
                slice.endAngle - 0.015,
              )

              return (
                <path
                  key={slice.name}
                  d={d}
                  fill={slice.color}
                  strokeWidth="1.5"
                  transform={`translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`}
                  // the outline between slices matches the card behind the chart
                  style={{ stroke: 'var(--white)', cursor: 'pointer', transition: 'transform 150ms ease' }}
                  onMouseEnter={() => setActiveIndex(slice.idx)}
                  onClick={() => setActiveIndex(slice.idx)}
                />
              )
            })}

            {pieStyle === 'donut' && (
              <>
                <text
                  x={cx}
                  y={cy - 2}
                  textAnchor="middle"
                  style={{ fill: 'var(--text-strong)' }}
                  fontSize="18"
                  fontWeight="800"
                >
                  {totalLabels}
                </text>
                <text
                  x={cx}
                  y={cy + 15}
                  textAnchor="middle"
                  style={{ fill: 'var(--muted)' }}
                  fontSize="12"
                >
                  labels
                </text>
              </>
            )}
          </svg>

          <div className="mod-pie-side">
            {focused && (
              <div className="mod-slice-inspector">
                <div className="mod-slice-title">{focused.name}</div>
                <div className="mod-slice-meta">
                  {focused.count} posts ({focused.pct}%)
                  {focused.avgConf !== null
                    ? ` · avg confidence ${(focused.avgConf * 100).toFixed(1)}%`
                    : ''}
                </div>
              </div>
            )}

            <ul
              className={
                topicScope === 'all' && computedSlices.length > 10
                  ? 'mod-pie-legend two-col'
                  : 'mod-pie-legend'
              }
            >
              {computedSlices.map((slice) => {
                const isActive = activeIndex === slice.idx
                return (
                  <li key={slice.name}>
                    <button
                      type="button"
                      className={isActive ? 'mod-legend-item active' : 'mod-legend-item'}
                      onMouseEnter={() => setActiveIndex(slice.idx)}
                      onClick={() => setActiveIndex(slice.idx)}
                    >
                      <span className="mod-legend-left">
                        <span
                          className="mod-legend-swatch"
                          style={{ background: slice.color }}
                        />
                        <span className="mod-legend-name">{slice.name}</span>
                      </span>
                      <span className="mod-legend-count">
                        {slice.count} ({slice.pct}%)
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}
    </section>
  )
}
