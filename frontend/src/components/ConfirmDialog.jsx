import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import './ConfirmDialog.css'

// the site's own "are you sure?" box, used instead of the browser's window.confirm
//   title        the question, e.g. "Delete this post?"
//   message      optional extra line under it
//   confirmLabel the confirm button's text (default "Delete"); busyLabel while onConfirm runs
//   danger       red confirm button (default true, most of these are deletes)
//   busy         true while the action is running: both buttons are disabled
//   onConfirm / onCancel
// Escape or a click outside the box cancels, the confirm button gets the focus when it opens
export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Delete',
  busyLabel = 'Deleting…',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}) {
  const confirmRef = useRef(null)

  useEffect(() => {
    confirmRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !busy) onCancel()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [busy, onCancel])

  // rendered into <body>, so it sits above everything even when opened from deep inside a comment or a card
  return createPortal(
    <div
      className="confirm-dialog-backdrop"
      // React passes clicks from a portal up to the component that opened it (e.g. a post card that opens
      // the post on click), so clicks inside the dialog stop here
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel()
      }}
    >
      <div className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
        <h2 id="confirm-dialog-title" className="confirm-dialog-title">{title}</h2>
        {message && <p className="confirm-dialog-message">{message}</p>}
        <div className="confirm-dialog-actions">
          <button type="button" className="btn btn-grey" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={danger ? 'btn confirm-dialog-danger' : 'btn btn-primary'}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
