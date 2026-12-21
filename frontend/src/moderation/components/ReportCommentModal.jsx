import { useEffect, useState } from 'react'
import {
  fetchPlatformRegulations,
  NOT_LOGGED_IN,
  submitCommentReport,
  submitPostReport,
} from '../services/moderationReports.service.js'
import './ReportCommentModal.css'

export default function ReportCommentModal({
  targetType = 'comment',
  postId,
  comment = null,
  post = null,
  onClose,
  onAuthRequired,
}) {
  const isPost = targetType === 'post'

  const [regulations, setRegulations] = useState([])
  const [loadingRegs, setLoadingRegs] = useState(true)
  const [regsError, setRegsError] = useState('')
  const [selectedRegId, setSelectedRegId] = useState(null)

  const [details, setDetails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submittedReport, setSubmittedReport] = useState(null)

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    let cancelled = false

    const loadRegulations = async () => {
      try {
        const data = await fetchPlatformRegulations()
        if (cancelled) return
        setRegulations(data?.regulations || [])
      } catch (err) {
        if (cancelled) return
        setRegsError(err.message || 'Could not load violation categories.')
      } finally {
        if (!cancelled) {
          setLoadingRegs(false)
        }
      }
    }

    loadRegulations()
    return () => {
      cancelled = true
    }
  }, [])

  const trimmedDetails = details.trim()
  const authorName = comment?.author?.username || '[deleted]'
  const postCommunity =
    typeof post?.community === 'string'
      ? post.community
      : post?.community?.name || ''

  const selectedReg = regulations.find(
    (reg) => Number(reg.regulation_id) === Number(selectedRegId),
  )

  const hasRegulations = regulations.length > 0
  const canSubmit =
    !submitting &&
    (selectedReg
      ? true
      : !hasRegulations && !loadingRegs && trimmedDetails.length >= 5)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (hasRegulations && !selectedReg) {
      setError('Please select a reason for reporting.')
      return
    }
    if (!hasRegulations && trimmedDetails.length < 5) {
      setError('Please describe the issue in at least 5 characters.')
      return
    }

    const reason = selectedReg
      ? trimmedDetails
        ? `[Reg #${selectedReg.regulation_id}] ${selectedReg.category_name} — ${trimmedDetails}`.slice(
            0,
            1000,
          )
        : `[Reg #${selectedReg.regulation_id}] ${selectedReg.category_name}`.slice(
            0,
            1000,
          )
      : trimmedDetails

    setError('')
    setSubmitting(true)
    try {
      const created = isPost
        ? await submitPostReport({ postId, reason })
        : await submitCommentReport({
            postId,
            commentId: comment.comment_id,
            reason,
          })
      setSubmittedReport(created)
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onClose()
        if (onAuthRequired) onAuthRequired('login')
        return
      }
      setError(err.message || 'Could not submit report.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="mod-report-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="mod-report-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mod-report-title"
      >
        <div className="mod-report-modal-head">
          <div className="mod-report-modal-title-wrap">
            <span className="mod-report-flag-badge" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                <line x1="4" y1="22" x2="4" y2="15" />
              </svg>
            </span>
            <h2 id="mod-report-title">{isPost ? 'Report Post' : 'Report Comment'}</h2>
          </div>
          <button
            type="button"
            className="mod-report-close-btn"
            aria-label="Close report dialog"
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        {submittedReport ? (
          <div className="mod-report-success">
            <div className="mod-report-success-icon" aria-hidden="true">&#10003;</div>
            <h3>Report submitted</h3>
            <p>
              Thank you for helping keep Threadit safe. Report #{submittedReport.reportId} has
              been sent to community moderators for review.
            </p>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form className="mod-report-form" onSubmit={handleSubmit}>
            <div className="mod-report-preview">
              {isPost ? (
                <>
                  <div className="mod-report-preview-meta">
                    {postCommunity ? `Post in t/${postCommunity}` : 'Reported post'}
                  </div>
                  <p className="mod-report-preview-title" dir="auto">
                    {post?.title || 'Untitled post'}
                  </p>
                  {post?.body && (
                    <p className="mod-report-preview-body" dir="auto">
                      {post.body}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div className="mod-report-preview-meta">Comment by u/{authorName}</div>
                  <p className="mod-report-preview-body" dir="auto">
                    {comment?.body}
                  </p>
                </>
              )}
            </div>

            <div className="mod-report-chips-wrap">
              <span className="mod-report-label">
                {isPost
                  ? 'Why are you reporting this post?'
                  : 'Why are you reporting this comment?'}
              </span>

              {loadingRegs ? (
                <div className="mod-reg-state">Loading violation categories…</div>
              ) : regsError ? (
                <div className="mod-report-error">{regsError}</div>
              ) : regulations.length === 0 ? (
                <div className="mod-reg-state">
                  No active violation categories found — please describe the issue below.
                </div>
              ) : (
                <div className="mod-reg-list" role="radiogroup" aria-label="Violation categories">
                  {regulations.map((reg) => {
                    const isSelected = Number(selectedRegId) === Number(reg.regulation_id)
                    return (
                      <label
                        key={reg.regulation_id}
                        className={isSelected ? 'mod-reg-option selected' : 'mod-reg-option'}
                      >
                        <input
                          type="radio"
                          name="platform-regulation"
                          value={reg.regulation_id}
                          checked={isSelected}
                          onChange={() => {
                            setSelectedRegId(reg.regulation_id)
                            setError('')
                          }}
                        />
                        <div className="mod-reg-option-body">
                          <div className="mod-reg-option-title">{reg.category_name}</div>
                          <p className="mod-reg-rule-text">{reg.rule_text}</p>
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>

            <label className="mod-report-field">
              <span className="mod-report-label">
                Additional context {hasRegulations ? '(optional)' : '(required)'}
              </span>
              <textarea
                value={details}
                onChange={(e) => {
                  setDetails(e.target.value)
                  if (error) setError('')
                }}
                placeholder={
                  hasRegulations
                    ? 'Add any helpful context for the community moderator...'
                    : 'Explain why this breaks platform rules (5–500 characters)...'
                }
                maxLength={500}
                rows={2}
              />
              <span className="mod-report-char-count">
                {trimmedDetails.length} / 500 characters
              </span>
            </label>

            {error && <p className="mod-report-error">{error}</p>}

            <div className="mod-report-actions">
              <span className="mod-report-privacy">
                Reports are private to community moderators.
              </span>
              <div className="mod-report-action-btns">
                <button type="button" className="btn btn-grey" onClick={onClose}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!canSubmit}
                >
                  {submitting ? 'Submitting…' : 'Submit Report'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
