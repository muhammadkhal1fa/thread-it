import './PostSummaryBox.css'

export function SummarizeButton({
  open,
  loading,
  compact = false,
  disabled = false,
  disabledReason = '',
  onClick,
}) {
  const isActive = open && !disabled
  const className = compact
    ? `post-summary-btn compact${isActive ? ' active' : ''}`
    : `post-summary-btn${isActive ? ' active' : ''}`
  const wrapClassName = compact
    ? 'post-summary-btn-wrap compact'
    : 'post-summary-btn-wrap'

  return (
    <span
      className={wrapClassName}
      title={disabled ? disabledReason : undefined}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className={className}
        disabled={disabled}
        aria-expanded={disabled ? undefined : open}
        onClick={() => {
          if (!disabled) onClick()
        }}
      >
        <svg
          width={compact ? 13 : 16}
          height={compact ? 13 : 16}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="15" y2="12" />
          <line x1="4" y1="17" x2="11" y2="17" />
        </svg>
        <span>{loading ? 'Summarizing…' : 'Summarize'}</span>
      </button>
    </span>
  )
}

export function PostSummaryDrawer({
  open,
  loading,
  data,
  error,
  compact = false,
  onClose,
  onRetry,
}) {
  if (!open) return null

  return (
    <div
      className={compact ? 'post-summary-drawer compact' : 'post-summary-drawer'}
      role="region"
      aria-label="AI post summary"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="post-summary-head">
        <div className="post-summary-label-group">
          <span className="post-summary-tldr-badge">TL;DR</span>
          <span className="post-summary-meta">AI Summary</span>
          {data?.commentCountAnalyzed > 0 && (
            <span className="post-summary-meta">
              · {data.commentCountAnalyzed} top comment{data.commentCountAnalyzed === 1 ? '' : 's'}
            </span>
          )}
        </div>
        <button
          type="button"
          className="post-summary-close"
          aria-label="Close summary"
          onClick={onClose}
        >
          &times;
        </button>
      </div>

      {loading && (
        <div className="post-summary-skeleton" aria-live="polite">
          <div className="post-summary-shimmer wide" />
          <div className="post-summary-shimmer medium" />
          <div className="post-summary-shimmer short" />
        </div>
      )}

      {!loading && error && (
        <div className="post-summary-error-row">
          <span>{error}</span>
          <button type="button" className="post-summary-retry" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <div className="post-summary-content">
          <p className="post-summary-tldr" dir="auto">{data.tldr}</p>
          {data.keyPoints?.length > 0 && (
            <ul className="post-summary-points">
              {data.keyPoints.map((point, idx) => (
                <li key={idx} dir="auto">{point}</li>
              ))}
            </ul>
          )}
          {data.discussionPulse && (
            <p className="post-summary-pulse" dir="auto">
              <strong>Discussion:</strong> {data.discussionPulse}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
