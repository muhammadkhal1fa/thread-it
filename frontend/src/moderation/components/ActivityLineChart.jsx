import { useRef, useState } from 'react'

const SERIES_META = [
  { key: 'posts', label: 'Posts', color: '#FF4500' },
  { key: 'comments', label: 'Comments', color: '#0079D3' },
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatShortDate(iso) {
  if (!iso) return ''
  const [, m, d] = iso.split('-')
  return `${MONTHS[Number(m) - 1]} ${Number(d)}`
}

function buildBrokenPath(points) {
  if (points.length === 0) return ''
  return points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')
}

function buildSmoothPath(points) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(i + 2, points.length - 1)]
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

export default function ActivityLineChart({ activity, startDate, endDate }) {
  const [curveStyle, setCurveStyle] = useState('broken')
  const [visibleSeries, setVisibleSeries] = useState({ posts: true, comments: true })
  const [hoverIdx, setHoverIdx] = useState(null)
  const svgRef = useRef(null)

  const daily = activity || []
  const W = 620
  const H = 236
  const pad = { top: 16, right: 16, bottom: 30, left: 40 }
  const plotW = W - pad.left - pad.right
  const plotH = H - pad.top - pad.bottom

  const activeSeries = SERIES_META.filter((s) => visibleSeries[s.key])
  const peak =
    activeSeries.length > 0 && daily.length > 0
      ? Math.max(1, ...daily.flatMap((day) => activeSeries.map((s) => day[s.key] || 0)))
      : 1
  const globalMax = Math.max(4, Math.ceil(peak * 1.15))

  const xAt = (idx) => {
    if (daily.length <= 1) return pad.left + plotW / 2
    return pad.left + (idx / (daily.length - 1)) * plotW
  }
  const yAt = (val) => pad.top + plotH - (val / globalMax) * plotH

  const gridTicks = [0, 1, 2, 3, 4].map((i) => ({
    y: pad.top + (i / 4) * plotH,
    label: Math.round(globalMax * (1 - i / 4)),
  }))

  const labelCount = Math.min(5, daily.length)
  const xLabels = []
  for (let i = 0; i < labelCount; i++) {
    const idx = labelCount === 1 ? 0 : Math.round((i / (labelCount - 1)) * (daily.length - 1))
    xLabels.push({
      idx,
      x: xAt(idx),
      anchor: i === 0 ? 'start' : i === labelCount - 1 ? 'end' : 'middle',
      text: formatShortDate(daily[idx].date),
    })
  }

  const toggleSeries = (key) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const updateHoverFromClientX = (clientX) => {
    if (!svgRef.current || daily.length === 0) return
    const rect = svgRef.current.getBoundingClientRect()
    const svgX = ((clientX - rect.left) / rect.width) * W
    const clampedX = Math.max(pad.left, Math.min(W - pad.right, svgX))
    const ratio = daily.length === 1 ? 0 : (clampedX - pad.left) / plotW
    setHoverIdx(Math.round(ratio * (daily.length - 1)))
  }

  const hoveredDay = hoverIdx !== null ? daily[hoverIdx] : null
  const hoverX = hoverIdx !== null ? xAt(hoverIdx) : 0
  const hoverPct = (hoverX / W) * 100
  const tooltipStyle =
    hoverPct > 60
      ? { top: '8px', right: `${Math.max(8, 100 - hoverPct + 3)}%`, left: 'auto' }
      : { top: '8px', left: `${Math.min(70, hoverPct + 3)}%`, right: 'auto' }

  return (
    <section className="mod-card mod-chart-panel">
      <div className="mod-panel-head">
        <div>
          <h2 className="mod-panel-title">Community Activity Over Time</h2>
          <p className="mod-panel-sub">
            {startDate && endDate
              ? `${formatShortDate(startDate)} – ${formatShortDate(endDate)} (${daily.length} days)`
              : `${daily.length} days`}
          </p>
        </div>

        <div className="mod-pill-group" role="group" aria-label="Line style">
          <button
            type="button"
            className={curveStyle === 'broken' ? 'mod-pill-btn active-dark' : 'mod-pill-btn'}
            onClick={() => setCurveStyle('broken')}
          >
            Broken Line
          </button>
          <button
            type="button"
            className={curveStyle === 'smooth' ? 'mod-pill-btn active-dark' : 'mod-pill-btn'}
            onClick={() => setCurveStyle('smooth')}
          >
            Smooth Curve
          </button>
        </div>
      </div>

      <div className="mod-series-pills">
        {SERIES_META.map((series) => {
          const enabled = visibleSeries[series.key]
          return (
            <button
              key={series.key}
              type="button"
              className={enabled ? 'mod-series-chip' : 'mod-series-chip muted'}
              style={{ borderColor: enabled ? series.color : undefined }}
              onClick={() => toggleSeries(series.key)}
            >
              <span className="mod-dot" style={{ background: series.color }} />
              <span>{series.label}</span>
            </button>
          )
        })}
      </div>

      <div className="mod-svg-wrap">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="mod-activity-svg"
          role="img"
          aria-label="Community activity chart"
        >
          {daily.length === 0 ? (
            <text x={W / 2} y={H / 2} textAnchor="middle" style={{ fill: 'var(--muted)' }} fontSize="13">
              No activity data in this timeframe.
            </text>
          ) : (
            <>
              {gridTicks.map((tick) => (
                <g key={tick.y}>
                  <line
                    x1={pad.left}
                    y1={tick.y}
                    x2={W - pad.right}
                    y2={tick.y}
                    style={{ stroke: 'var(--border)' }}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={pad.left - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    style={{ fill: 'var(--muted)' }}
                    fontSize="12"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {xLabels.map((lbl) => (
                <text
                  key={lbl.idx}
                  x={lbl.x}
                  y={H - 6}
                  textAnchor={lbl.anchor}
                  style={{ fill: 'var(--muted)' }}
                  fontSize="12"
                >
                  {lbl.text}
                </text>
              ))}

              {activeSeries.map((series) => {
                const pts = daily.map((day, idx) => ({
                  x: xAt(idx),
                  y: yAt(day[series.key] || 0),
                  raw: day[series.key] || 0,
                }))
                const pathD =
                  curveStyle === 'smooth' ? buildSmoothPath(pts) : buildBrokenPath(pts)
                const areaD =
                  pts.length > 1
                    ? `${pathD} L ${pts[pts.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
                    : ''

                return (
                  <g key={series.key}>
                    {areaD && <path d={areaD} fill={series.color} fillOpacity="0.10" />}
                    <path
                      d={pathD}
                      fill="none"
                      stroke={series.color}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {pts.length <= 35 &&
                      pts.map((pt, idx) =>
                        pt.raw > 0 || pts.length <= 14 ? (
                          <circle
                            key={`${series.key}-${idx}`}
                            cx={pt.x}
                            cy={pt.y}
                            r="3"
                            fill={series.color}
                            style={{ stroke: 'var(--white)' }}
                            strokeWidth="1.5"
                          />
                        ) : null,
                      )}
                  </g>
                )
              })}

              {hoveredDay && (
                <line
                  x1={hoverX}
                  y1={pad.top}
                  x2={hoverX}
                  y2={pad.top + plotH}
                  style={{ stroke: 'var(--muted)' }}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              )}

              <rect
                x={pad.left}
                y={pad.top}
                width={plotW}
                height={plotH}
                fill="transparent"
                style={{ cursor: 'crosshair' }}
                onMouseMove={(e) => updateHoverFromClientX(e.clientX)}
                onTouchMove={(e) => {
                  if (e.touches[0]) updateHoverFromClientX(e.touches[0].clientX)
                }}
                onMouseLeave={() => setHoverIdx(null)}
              />
            </>
          )}
        </svg>

        {hoveredDay && (
          <div className="mod-tooltip" style={tooltipStyle}>
            <div className="mod-tooltip-date">{hoveredDay.date}</div>
            <div className="mod-tooltip-row">
              <span className="mod-text-orange">Posts</span>
              <strong>{hoveredDay.posts || 0}</strong>
            </div>
            <div className="mod-tooltip-row">
              <span className="mod-text-blue">Comments</span>
              <strong>{hoveredDay.comments || 0}</strong>
            </div>
            <div className="mod-tooltip-row mod-tooltip-footer">
              <span>Votes</span>
              <strong>
                {(hoveredDay.upvotes || 0) + (hoveredDay.downvotes || 0)} (&#9650;
                {hoveredDay.upvotes || 0} / &#9660;{hoveredDay.downvotes || 0})
              </strong>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
