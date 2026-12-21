import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { timeAgo } from '../../utils/format.js'
import {
  evaluateReport,
  fetchAllReports,
  fetchCommunityReports,
  fetchReportDetail,
  reopenReport,
  submitModerationDecision,
} from '../services/moderationReports.service.js'
import './ModReportsPanel.css'

const TARGET_TYPE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'comment', label: 'Comments' },
  { id: 'post', label: 'Posts' },
]

const STATUS_TABS = [
  { id: 'open', label: 'Open', countKey: 'open' },
  { id: 'action_taken', label: 'Action Taken', countKey: 'action_taken' },
  { id: 'dismissed', label: 'Dismissed', countKey: 'dismissed' },
]

const STATUS_LABELS = {
  submitted: 'Open',
  investigating: 'Open',
  violation_found: 'Violation Flag',
  no_violation: 'Open',
  action_taken: 'Action Taken',
  dismissed: 'Dismissed',
}

const ACTION_OPTIONS = [
  { id: 'dismiss_report', label: 'Dismiss Report', danger: false },
  { id: 'no_action', label: 'No Suspension', danger: false },
  { id: 'temporary_suspension', label: 'Temp Suspend', danger: true },
  { id: 'permanent_suspension', label: 'Perm Suspend', danger: true },
]

const DURATION_PRESETS = [1, 3, 7, 14, 30]

const FINAL_STATUSES = new Set(['action_taken', 'dismissed'])

function formatActionLabel(actionType) {
  if (!actionType) return 'Unknown'
  return actionType.replace(/_/g, ' ')
}

function formatEvidenceField(field, isPostReport) {
  if (field === 'post_title') return 'Post Title:'
  if (field === 'body') return isPostReport ? 'Post Body:' : 'Comment Body:'
  if (field === 'parent_body') return 'Parent Comment:'
  const pretty = String(field || 'Excerpt')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
  return `${pretty}:`
}

function renderAiPill(evaluation) {
  if (!evaluation) {
    return <span className="mod-ai-pill none">AI: Not evaluated</span>
  }
  const pct =
    evaluation.confidence === null || evaluation.confidence === undefined
      ? null
      : Math.round(Number(evaluation.confidence) * 100)
  const suffix = pct === null ? '' : ` · ${pct}%`

  if (evaluation.finding === 'violation') {
    return <span className="mod-ai-pill violation">AI: Violation{suffix}</span>
  }
  if (evaluation.finding === 'no_violation') {
    return <span className="mod-ai-pill clean">AI: No violation{suffix}</span>
  }
  return <span className="mod-ai-pill uncertain">AI: Uncertain{suffix}</span>
}

function DotsMenuIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  )
}

function ReopenIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <polyline points="3 3 3 8 8 8" />
    </svg>
  )
}

export default function ModReportsPanel({
  communityId,
  communityName,
  isAllCommunities = false,
  isPlatformAdmin = false, // an admin's suspensions apply platform-wide, a moderator's only in this community
}) {
  const isAll = isAllCommunities || String(communityId) === 'all'
  const [targetTypeFilter, setTargetTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('open')
  const [queueData, setQueueData] = useState({ reports: [], counts: {} })
  const [loadingQueue, setLoadingQueue] = useState(true)
  const [queueError, setQueueError] = useState('')

  const [selectedTarget, setSelectedTarget] = useState(null)
  const selectedReportId = selectedTarget?.reportId ?? null
  const [detailData, setDetailData] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState('')

  const [evaluating, setEvaluating] = useState(false)
  const [reopeningId, setReopeningId] = useState(null)
  const [openMenuKey, setOpenMenuKey] = useState(null)
  const panelRef = useRef(null)

  const [actionType, setActionType] = useState('dismiss_report')
  const [durationDays, setDurationDays] = useState(7)
  const [removeContent, setRemoveContent] = useState(false)
  const [decisionReason, setDecisionReason] = useState('')
  const [submittingDecision, setSubmittingDecision] = useState(false)
  const [actionFeedback, setActionFeedback] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    if (!openMenuKey) return

    const handleClickOutside = (event) => {
      if (!event.target.closest('.mod-reopen-menu-wrap')) {
        setOpenMenuKey(null)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenMenuKey(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [openMenuKey])

  const applyDecisionDefaults = useCallback((report) => {
    const finding = report?.evaluation?.finding
    if (finding === 'violation') {
      setActionType('temporary_suspension')
      setRemoveContent(true)
    } else {
      setActionType('dismiss_report')
      setRemoveContent(false)
    }
    setDurationDays(7)
    setDecisionReason('')
    setActionError('')
  }, [])

  const loadQueue = useCallback(
    async (preferredReportId = null, overrideStatus = null) => {
      if (!isAll && !communityId) return
      const activeStatus = overrideStatus ?? statusFilter
      try {
        setQueueError('')
        const query = {
          targetType: targetTypeFilter,
          status: activeStatus,
          limit: 50,
          offset: 0,
        }
        const data = isAll
          ? await fetchAllReports(query)
          : await fetchCommunityReports(communityId, query)
        const list = data?.reports || []
        setQueueData({
          reports: list,
          counts: data?.counts || {},
        })

        setSelectedTarget((prev) => {
          const wantedId = preferredReportId ?? prev?.reportId ?? null
          const matched = wantedId
            ? list.find((r) => r.reportId === wantedId)
            : null
          if (matched) {
            return { reportId: matched.reportId, communityId: matched.communityId }
          }
          if (list[0]) {
            return { reportId: list[0].reportId, communityId: list[0].communityId }
          }
          return null
        })
      } catch (err) {
        setQueueError(err.message || 'Could not load reports.')
      } finally {
        setLoadingQueue(false)
      }
    },
    [isAll, communityId, targetTypeFilter, statusFilter],
  )

  const loadDetail = useCallback(
    async (reportId, reportCommunityId = null) => {
      const targetCommunityId = isAll ? reportCommunityId : communityId
      if (!targetCommunityId || !reportId) {
        setDetailData(null)
        return
      }
      setLoadingDetail(true)
      setDetailError('')
      try {
        const data = await fetchReportDetail(targetCommunityId, reportId)
        setDetailData(data)
        applyDecisionDefaults(data?.report)
      } catch (err) {
        setDetailError(err.message || 'Could not load report details.')
      } finally {
        setLoadingDetail(false)
      }
    },
    [isAll, communityId, applyDecisionDefaults],
  )

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!active) return
      await loadQueue()
    }
    run()
    return () => {
      active = false
    }
  }, [loadQueue])

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!active) return
      await loadDetail(selectedTarget?.reportId ?? null, selectedTarget?.communityId ?? null)
    }
    run()
    return () => {
      active = false
    }
  }, [selectedTarget, loadDetail])

  const handleFilterChange = (nextStatus) => {
    setActionFeedback('')
    setOpenMenuKey(null)
    setLoadingQueue(true)
    setStatusFilter(nextStatus)
  }

  const handleSelectReport = (item) => {
    setActionFeedback('')
    setActionError('')
    setOpenMenuKey(null)
    setSelectedTarget({ reportId: item.reportId, communityId: item.communityId })
  }

  const handleActionTypeChange = (nextAction) => {
    setActionType(nextAction)
    setActionError('')
    if (nextAction === 'dismiss_report') {
      setRemoveContent(false)
    } else if (
      nextAction === 'temporary_suspension' ||
      nextAction === 'permanent_suspension'
    ) {
      setRemoveContent(true)
    }
  }

  const handleRunEvaluation = async () => {
    const targetCommunityId = selectedTarget?.communityId ?? (isAll ? null : communityId)
    if (!selectedReportId || !targetCommunityId || evaluating) return
    setEvaluating(true)
    setActionError('')
    setActionFeedback('')
    try {
      await evaluateReport(targetCommunityId, selectedReportId)
      setActionFeedback('Advisory AI evaluation saved.')
      await Promise.all([
        loadQueue(selectedReportId),
        loadDetail(selectedReportId, targetCommunityId),
      ])
    } catch (err) {
      setActionError(err.message || 'AI evaluation failed.')
    } finally {
      setEvaluating(false)
    }
  }

  const handleReopenReport = async (targetReportId, targetCommunityId = null) => {
    const effectiveCommId =
      targetCommunityId ?? selectedTarget?.communityId ?? (isAll ? null : communityId)
    if (!targetReportId || !effectiveCommId || reopeningId) return
    setOpenMenuKey(null)
    setReopeningId(targetReportId)
    setActionError('')
    setActionFeedback('')
    try {
      await reopenReport(effectiveCommId, targetReportId)
      setLoadingQueue(true)
      setStatusFilter('open')
      setSelectedTarget({ reportId: targetReportId, communityId: effectiveCommId })
      setActionFeedback(`Report #${targetReportId} re-opened and moved back to Open queue.`)
      await Promise.all([
        loadQueue(targetReportId, 'open'),
        loadDetail(targetReportId, effectiveCommId),
      ])
    } catch (err) {
      setActionError(err.message || 'Could not re-open report.')
    } finally {
      setReopeningId(null)
    }
  }

  const handleDecisionSubmit = async (event) => {
    event.preventDefault()
    const targetCommunityId = selectedTarget?.communityId ?? (isAll ? null : communityId)
    if (!selectedReportId || !targetCommunityId || submittingDecision) return

    const trimmedReason = decisionReason.trim()
    if (trimmedReason.length < 5) {
      setActionError('Decision reason must be at least 5 characters.')
      return
    }

    const payload = {
      actionType,
      decisionReason: trimmedReason,
      removeContent: actionType === 'dismiss_report' ? false : removeContent,
    }

    if (actionType === 'temporary_suspension') {
      const days = Number(durationDays)
      if (!Number.isInteger(days) || days < 1 || days > 365) {
        setActionError('Suspension duration must be between 1 and 365 days.')
        return
      }
      payload.durationDays = days
    }

    setSubmittingDecision(true)
    setActionError('')
    setActionFeedback('')
    try {
      await submitModerationDecision(targetCommunityId, selectedReportId, payload)
      setActionFeedback(`Decision recorded (${formatActionLabel(actionType)}).`)
      await Promise.all([
        loadQueue(selectedReportId),
        loadDetail(selectedReportId, targetCommunityId),
      ])
    } catch (err) {
      setActionError(err.message || 'Could not submit decision.')
    } finally {
      setSubmittingDecision(false)
    }
  }

  const activeRegulations = useMemo(
    () => detailData?.activeRegulations || [],
    [detailData],
  )

  const regLookup = useMemo(() => {
    const map = new Map()
    for (const reg of activeRegulations) {
      map.set(Number(reg.regulation_id), reg)
    }
    return map
  }, [activeRegulations])

  const report = detailData?.report || null
  const isPostReport = report?.targetType === 'post'
  const targetAuthor = isPostReport
    ? report?.postAuthor || report?.targetAuthor
    : report?.commentAuthor || report?.targetAuthor
  const isFinalized =
    Boolean(report?.decision) || (report && FINAL_STATUSES.has(report.status))
  const reports = queueData.reports
  const counts = queueData.counts || {}

  const sortedRegFindings = useMemo(() => {
    const list = report?.evaluation?.regulationFindings || []
    return [...list].sort((a, b) => Number(b.matched) - Number(a.matched))
  }, [report])

  return (
    <section
      className="mod-reports-wrap"
      aria-label="Moderation Reports Queue"
      ref={panelRef}
    >
      <div className="mod-reports-toolbar">
        <div className="mod-reports-tabs" role="tablist" aria-label="Report queue tabs">
          {STATUS_TABS.map((tab) => {
            const count = counts[tab.countKey] ?? 0
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                className={
                  statusFilter === tab.id
                    ? 'mod-reports-tab active'
                    : 'mod-reports-tab'
                }
                onClick={() => handleFilterChange(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="mod-reports-tab-count">{count}</span>
              </button>
            )
          })}
        </div>

        <div className="mod-reports-toolbar-right">
          <div className="mod-target-filter" role="group" aria-label="Target type filter">
            {TARGET_TYPE_FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={
                  targetTypeFilter === item.id
                    ? 'mod-target-btn active'
                    : 'mod-target-btn'
                }
                onClick={() => {
                  setActionFeedback('')
                  setOpenMenuKey(null)
                  setLoadingQueue(true)
                  setTargetTypeFilter(item.id)
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="mod-back-btn"
            onClick={() => {
              setLoadingQueue(true)
              loadQueue(selectedReportId)
            }}
          >
            Refresh
          </button>
        </div>
      </div>

      {queueError && <div className="mod-error-banner">{queueError}</div>}

      <div className="mod-reports-grid">
        <div className="mod-reports-list-col">
          {loadingQueue ? (
            <div className="mod-reports-empty">Loading reports…</div>
          ) : reports.length === 0 ? (
            <div className="mod-reports-empty">
              No reports in{' '}
              <strong>{STATUS_TABS.find((t) => t.id === statusFilter)?.label}</strong>
              {isAll
                ? ' across all communities'
                : communityName
                  ? ` for t/${communityName}`
                  : ''}
              .
            </div>
          ) : (
            reports.map((item) => {
              const isSelected = item.reportId === selectedReportId
              const rowAuthor =
                item.targetAuthor || item.commentAuthor || item.postAuthor
              const rowPreview =
                item.targetPreview ||
                (item.targetType === 'post' ? item.postTitle : item.commentPreview)
              const rowMenuKey = `row-${item.reportId}`
              const isDismissed = item.status === 'dismissed'
              const isDecidedNoViolation =
                item.status === 'no_violation' && Boolean(item.decision)
              const badgeStatus = isDecidedNoViolation ? 'action_taken' : item.status

              return (
                <div
                  key={item.reportId}
                  role="button"
                  tabIndex={0}
                  className={
                    isSelected ? 'mod-report-row selected' : 'mod-report-row'
                  }
                  onClick={() => handleSelectReport(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleSelectReport(item)
                    }
                  }}
                >
                  <div className="mod-report-row-top">
                    <span className="mod-report-row-author">
                      <span className={`mod-type-tag ${item.targetType}`}>
                        {item.targetType}
                      </span>{' '}
                      {isAll && item.communityName && (
                        <>
                          <span className="mod-community-tag">t/{item.communityName}</span>{' '}
                        </>
                      )}
                      u/{rowAuthor?.username || '[deleted]'} · #{item.reportId}
                    </span>

                    <div className="mod-report-row-right">
                      <span className={`mod-status-pill ${badgeStatus}`}>
                        {STATUS_LABELS[badgeStatus] || badgeStatus}
                      </span>

                      {isDismissed && (
                        <div
                          className="mod-reopen-menu-wrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className={
                              openMenuKey === rowMenuKey
                                ? 'mod-reopen-trigger open'
                                : 'mod-reopen-trigger'
                            }
                            aria-label="More report actions"
                            aria-haspopup="menu"
                            aria-expanded={openMenuKey === rowMenuKey}
                            onClick={() =>
                              setOpenMenuKey((prev) =>
                                prev === rowMenuKey ? null : rowMenuKey,
                              )
                            }
                          >
                            <DotsMenuIcon />
                          </button>

                          {openMenuKey === rowMenuKey && (
                            <div className="mod-reopen-menu" role="menu">
                              <button
                                type="button"
                                className="mod-reopen-item"
                                role="menuitem"
                                disabled={reopeningId === item.reportId}
                                onClick={() => handleReopenReport(item.reportId, item.communityId)}
                              >
                                <ReopenIcon />
                                <span>
                                  {reopeningId === item.reportId
                                    ? 'Re-opening…'
                                    : 'Re-open report'}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="mod-report-row-preview" dir="auto">
                    {rowPreview || '(no content text)'}
                  </p>
                  <div className="mod-report-row-meta">
                    {renderAiPill(item.evaluation)}
                    <span>{timeAgo(item.createdAt)}</span>
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="mod-reports-detail-card">
          {loadingDetail && (
            <div className="mod-reports-detail-placeholder">Loading report details…</div>
          )}

          {!loadingDetail && detailError && (
            <div className="mod-error-banner">{detailError}</div>
          )}

          {!loadingDetail && !detailError && !report && (
            <div className="mod-reports-detail-placeholder">
              Select a report from the queue to inspect context, run the advisory AI
              evaluator, and record a decision.
            </div>
          )}

          {!loadingDetail && !detailError && report && (
            <div className="mod-reports-detail-body">
              <div className="mod-detail-head">
                <div className="mod-detail-head-info">
                  <h3>
                    Report #{report.reportId} · {isPostReport ? 'Post' : 'Comment'} by{' '}
                    {targetAuthor ? (
                      <Link to={`/u/${encodeURIComponent(targetAuthor.username)}`}>
                        u/{targetAuthor.username}
                      </Link>
                    ) : (
                      '[deleted]'
                    )}
                  </h3>
                  <p className="mod-detail-sub">
                    {report.communityName && (
                      <>
                        in{' '}
                        <Link to={`/t/${encodeURIComponent(report.communityName)}`}>
                          t/{report.communityName}
                        </Link>
                        {' · '}
                      </>
                    )}
                    Post:{' '}
                    <Link to={`/post/${report.postId}`}>{report.postTitle}</Link>
                    {' · '}Reported by u/{report.reporter?.username || 'unknown'}
                    {' · '}
                    {timeAgo(report.createdAt)}
                  </p>
                </div>

                <div className="mod-detail-badges">
                  {targetAuthor && (
                    <span className="mod-history-pill">
                      {targetAuthor.priorReportsInCommunity ??
                        targetAuthor.priorCommentReportsInCommunity ??
                        0}{' '}
                      prior reports · {targetAuthor.priorSuspensionsInCommunity ?? 0} susp
                    </span>
                  )}
                  <span
                    className={`mod-status-pill ${
                      report.status === 'no_violation' && report.decision
                        ? 'action_taken'
                        : report.status
                    }`}
                  >
                    {STATUS_LABELS[
                      report.status === 'no_violation' && report.decision
                        ? 'action_taken'
                        : report.status
                    ] || report.status}
                  </span>

                  {report.status === 'dismissed' && (
                    <div className="mod-reopen-menu-wrap">
                      <button
                        type="button"
                        className={
                          openMenuKey === `detail-${report.reportId}`
                            ? 'mod-reopen-trigger open'
                            : 'mod-reopen-trigger'
                        }
                        aria-label="More report actions"
                        aria-haspopup="menu"
                        aria-expanded={openMenuKey === `detail-${report.reportId}`}
                        onClick={() =>
                          setOpenMenuKey((prev) =>
                            prev === `detail-${report.reportId}`
                              ? null
                              : `detail-${report.reportId}`,
                          )
                        }
                      >
                        <DotsMenuIcon />
                      </button>

                      {openMenuKey === `detail-${report.reportId}` && (
                        <div className="mod-reopen-menu" role="menu">
                          <button
                            type="button"
                            className="mod-reopen-item"
                            role="menuitem"
                            disabled={reopeningId === report.reportId}
                            onClick={() => handleReopenReport(report.reportId, report.communityId)}
                          >
                            <ReopenIcon />
                            <span>
                              {reopeningId === report.reportId
                                ? 'Re-opening…'
                                : 'Re-open report'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {!isPostReport && report.parentComment?.body && (
                <div className="mod-parent-quote">
                  <span className="mod-quote-label">
                    Parent comment by u/{report.parentComment.authorUsername || '[deleted]'}
                  </span>
                  <p dir="auto">{report.parentComment.body}</p>
                </div>
              )}

              <div className="mod-reported-comment-box">
                <div className="mod-quote-label">
                  {isPostReport ? 'Reported post' : 'Reported comment'}
                </div>
                {isPostReport ? (
                  report.postIsRemoved ? (
                    <p className="mod-reported-body gone">[removed by moderator]</p>
                  ) : (
                    <>
                      <p className="mod-reported-post-title" dir="auto">
                        {report.postTitle}
                      </p>
                      {report.postBody && (
                        <p className="mod-reported-body" dir="auto">
                          {report.postBody}
                        </p>
                      )}
                    </>
                  )
                ) : (
                  <p
                    className={
                      report.comment?.isRemoved || report.comment?.isDeleted
                        ? 'mod-reported-body gone'
                        : 'mod-reported-body'
                    }
                    dir="auto"
                  >
                    {report.comment?.isRemoved
                      ? '[removed by moderator]'
                      : report.comment?.isDeleted
                        ? '[deleted by user]'
                        : report.comment?.body || '(no text)'}
                  </p>
                )}
                <div className="mod-reporter-reason">
                  <strong>Report reason:</strong> {report.reason}
                </div>
              </div>

              <div className="mod-ai-eval-box">
                <div className="mod-ai-eval-head">
                  <div className="mod-ai-eval-title">
                    <span className="mod-ai-shield-dot" aria-hidden="true" />
                    <span>AI Evaluation</span>
                    {renderAiPill(report.evaluation)}
                  </div>
                  {!isFinalized && (
                    <button
                      type="button"
                      className="mod-ai-run-btn"
                      disabled={evaluating}
                      onClick={handleRunEvaluation}
                    >
                      {evaluating
                        ? 'Evaluating…'
                        : report.evaluation
                          ? 'Re-run AI'
                          : 'Run AI Evaluation'}
                    </button>
                  )}
                </div>

                <p className="mod-ai-advisory-note">
                  Advisory only against Active Platform Regulations — human moderators
                  hold final authority.
                </p>

                {report.evaluation ? (
                  <div className="mod-ai-eval-content">
                    <p className="mod-ai-explanation">
                      {report.evaluation.explanation}
                    </p>

                    {sortedRegFindings.length > 0 && (
                      <div className="mod-ai-regs-list">
                        {sortedRegFindings.map((rf) => {
                          const meta = regLookup.get(Number(rf.regulation_id))
                          return (
                            <span
                              key={rf.regulation_id}
                              className={
                                rf.matched
                                  ? 'mod-reg-pill matched'
                                  : 'mod-reg-pill clear'
                              }
                            >
                              {rf.matched ? 'Matched' : 'Clear'}: Reg #{rf.regulation_id}
                              {meta ? ` (${meta.title})` : ''} · {rf.severity}
                            </span>
                          )
                        })}
                      </div>
                    )}

                    {report.evaluation.evidence?.length > 0 && (
                      <div className="mod-ai-evidence-list">
                        {report.evaluation.evidence.map((ev, idx) => (
                          <div
                            key={`${ev.field}-${idx}`}
                            className="mod-ai-evidence-item"
                          >
                            <span className="mod-ai-evidence-field">
                              {formatEvidenceField(ev.field, isPostReport)}
                            </span>
                            <span className="mod-ai-evidence-quote" dir="auto">
                              &ldquo;{ev.excerpt}&rdquo;
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mod-ai-empty">
                    No AI evaluation yet. Click <strong>Run AI Evaluation</strong> to
                    check this {isPostReport ? 'post' : 'comment'} against platform
                    regulations.
                  </p>
                )}
              </div>

              {actionFeedback && (
                <div className="mod-success-banner">{actionFeedback}</div>
              )}
              {actionError && (
                <div className="mod-error-banner">{actionError}</div>
              )}

              {isFinalized ? (
                <div
                  className={
                    report.status === 'dismissed'
                      ? 'mod-decision-recorded dismissed'
                      : 'mod-decision-recorded'
                  }
                >
                  <div className="mod-decision-recorded-title">
                    Decision Recorded · {formatActionLabel(report.decision?.actionType)}
                  </div>
                  <p>{report.decision?.decisionReason || 'Resolved.'}</p>
                  <div className="mod-decision-recorded-meta">
                    By u/{report.decision?.moderatorUsername || 'moderator'}
                    {isPostReport
                      ? report.postIsRemoved
                        ? ' · Post removed'
                        : ' · Post kept'
                      : report.comment?.isRemoved
                        ? ' · Comment removed'
                        : ' · Comment kept'}
                    {report.suspension
                      ? ` · ${report.suspension.scope === 'platform' ? 'platform-wide ' : ''}${report.suspension.suspensionType} suspension (${report.suspension.status}${
                          report.suspension.endDate
                            ? `, ends ${new Date(report.suspension.endDate).toLocaleDateString()}`
                            : ''
                        })`
                      : ''}
                  </div>
                </div>
              ) : (
                <form className="mod-decision-form" onSubmit={handleDecisionSubmit}>
                  <div className="mod-decision-head">
                    <span>Moderator Decision</span>
                    <span className="mod-decision-hint">Logged in audit trail</span>
                  </div>

                  <div className="mod-action-grid">
                    {ACTION_OPTIONS.map((opt) => {
                      const active = actionType === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`mod-action-choice${active ? ' active' : ''}${
                            opt.danger ? ' danger' : ''
                          }`}
                          onClick={() => handleActionTypeChange(opt.id)}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>

                  <div className="mod-decision-options">
                    {(actionType === 'temporary_suspension' || actionType === 'permanent_suspension') && (
                      <p className="mod-suspension-scope">
                        {isPlatformAdmin
                          ? 'Platform-wide: the user will not be able to post, comment, vote, join, create communities or chat anywhere on thread-it.'
                          : `Community only: the user will not be able to post, comment, vote or join in t/${report.communityName || communityName || 'this community'}.`}
                      </p>
                    )}
                    {actionType === 'temporary_suspension' && (
                      <div className="mod-duration-row">
                        <span className="mod-duration-label">Duration:</span>
                        {DURATION_PRESETS.map((days) => (
                          <button
                            key={days}
                            type="button"
                            className={
                              Number(durationDays) === days
                                ? 'mod-duration-btn active'
                                : 'mod-duration-btn'
                            }
                            onClick={() => setDurationDays(days)}
                          >
                            {days}d
                          </button>
                        ))}
                        <input
                          type="number"
                          min={1}
                          max={365}
                          aria-label="Custom suspension duration in days"
                          value={durationDays}
                          onChange={(e) => setDurationDays(e.target.value)}
                          className="mod-duration-input"
                        />
                        <span className="mod-duration-label">days</span>
                      </div>
                    )}

                    {actionType !== 'dismiss_report' ? (
                      <label className="mod-remove-toggle">
                        <input
                          type="checkbox"
                          checked={removeContent}
                          onChange={(e) => setRemoveContent(e.target.checked)}
                        />
                        <span>
                          {isPostReport
                            ? 'Remove post from community'
                            : 'Remove comment from thread'}
                        </span>
                      </label>
                    ) : (
                      <span className="mod-decision-hint">
                        {isPostReport ? 'Post' : 'Comment'} remains visible when dismissing a report.
                      </span>
                    )}
                  </div>

                  <textarea
                    value={decisionReason}
                    onChange={(e) => {
                      setDecisionReason(e.target.value)
                      if (actionError) setActionError('')
                    }}
                    placeholder="Required decision reason (5–1000 chars, recorded in audit trail)..."
                    maxLength={1000}
                    rows={3}
                  />

                  <div className="mod-decision-submit-row">
                    <span className="mod-decision-hint">
                      {decisionReason.trim().length} / 1000 chars
                      {/* says why Submit Decision is greyed out */}
                      {decisionReason.trim().length < 5 && ' · write a reason (at least 5 characters) to submit'}
                    </span>
                    <button
                      type="submit"
                      className="btn btn-primary mod-submit-decision-btn"
                      disabled={submittingDecision || decisionReason.trim().length < 5}
                    >
                      {submittingDecision ? 'Submitting…' : 'Submit Decision'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
