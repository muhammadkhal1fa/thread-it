import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { UpArrow, DownArrow } from './postCardIcons.jsx'
import { formatCount, getUserIcon, showDefaultUserIcon, timeAgo } from '../utils/format.js'
import ConfirmDialog from './ConfirmDialog.jsx'
import './CommentTree.css'

// a text box with a Comment / Reply / Save button, used for new comments, replies and editing
// onSubmit(text) returns true when it worked, then the box is cleared
// initialText is what the box starts with (the comment's text when editing), empty otherwise
export function CommentBox({ placeholder, submitLabel, onSubmit, onCancel, initialText }) {
  const [text, setText] = useState(initialText || '')
  const [isSending, setIsSending] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (text.trim() === '') return

    setIsSending(true)
    const worked = await onSubmit(text.trim())
    setIsSending(false)
    if (worked) {
      setText('')
    }
  }

  let buttonText = submitLabel
  if (isSending) {
    buttonText = 'Sending…'
  }

  return (
    <form className="comment-box" onSubmit={handleSubmit}>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        maxLength={3000}
      />
      <div className="comment-box-actions">
        {onCancel && (
          <button type="button" className="btn btn-grey" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={text.trim() === '' || isSending}>
          {buttonText}
        </button>
      </div>
    </form>
  )
}

// the list of comments
// onReply(text, parentId) posts a reply and returns true when it worked
// onVote(commentId, value) votes on a comment (value 1, -1 or 0 to remove the vote)
// onEdit(commentId, text) saves the new text of your own comment and returns true when it worked
// onDelete(commentId) deletes a comment (after the user confirmed)
// canModerate: the user moderates this community, so they can delete every comment, not only their own
// onReport(comment) opens the comment report dialog (optional)
export default function CommentTree({
  comments,
  onReply,
  onVote,
  onEdit,
  onDelete,
  canModerate,
  onReport,
}) {
  return (
    <div className="comment-tree">
      {comments.map((comment) => (
        <Comment
          key={comment.comment_id}
          comment={comment}
          onReply={onReply}
          onVote={onVote}
          onEdit={onEdit}
          onDelete={onDelete}
          canModerate={canModerate}
          onReport={onReport}
        />
      ))}
    </div>
  )
}

// one comment and its replies under it (a reply is a comment too, so Comment shows itself again)
function Comment({ comment, onReply, onVote, onEdit, onDelete, canModerate, onReport }) {
  const [isReplying, setIsReplying] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  // the "Delete this comment?" dialog, and true while the delete runs
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!isMenuOpen) return

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMenuOpen])

  // the backend keeps deleted / removed comments only when they still have replies, with author = null
  const isGone = comment.is_deleted || comment.is_removed

  let authorName = '[deleted]'
  let authorPic = getUserIcon(null)
  if (comment.author !== null) {
    authorName = comment.author.username
    authorPic = getUserIcon(comment.author.pfp)
  }

  // clicking the active arrow again removes the vote
  const vote = (value) => {
    if (comment.user_vote === value) {
      onVote(comment.comment_id, 0)
    } else {
      onVote(comment.comment_id, value)
    }
  }

  let voteClass = 'comment-vote'
  if (comment.user_vote === 1) voteClass = 'comment-vote upvoted'
  if (comment.user_vote === -1) voteClass = 'comment-vote downvoted'

  const sendReply = async (text) => {
    const worked = await onReply(text, comment.comment_id)
    if (worked) {
      setIsReplying(false)
    }
    return worked
  }

  // the author deletes their comment, a moderator removes anyone's
  let canDelete = false
  if (comment.can_edit || canModerate) {
    canDelete = true
  }

  const confirmDelete = async () => {
    setIsDeleting(true)
    try {
      await onDelete(comment.comment_id)
    } finally {
      setIsDeleting(false)
      setIsConfirmingDelete(false)
    }
  }

  const saveEdit = async (text) => {
    const worked = await onEdit(comment.comment_id, text)
    if (worked) {
      setIsEditing(false)
    }
    return worked
  }

  return (
    <div className="comment">
      {isConfirmingDelete && (
        <ConfirmDialog
          title="Delete this comment?"
          message={comment.can_edit ? undefined : "You're removing someone else's comment as a moderator."}
          busy={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setIsConfirmingDelete(false)}
        />
      )}
      <div className="comment-header">
        {/* a deleted comment has no author, so there is no profile to open */}
        {comment.author === null && (
          <>
            <img className="comment-avatar" src={authorPic} alt="" onError={showDefaultUserIcon} />
            <span className="comment-author">{authorName}</span>
          </>
        )}
        {comment.author !== null && (
          <>
            <Link to={'/u/' + encodeURIComponent(authorName)}>
              <img className="comment-avatar" src={authorPic} alt="" onError={showDefaultUserIcon} />
            </Link>
            <Link className="comment-author" to={'/u/' + encodeURIComponent(authorName)}>{authorName}</Link>
          </>
        )}
        <span className="comment-dot">•</span>
        <time className="comment-time" dateTime={comment.created_at}>{timeAgo(comment.created_at)}</time>
      </div>

      <div className="comment-content">
        {/* the thread line under the avatar */}
        <div className="comment-thread-line" />

        <div className="comment-main">
          {!isEditing && (
            <p className={isGone ? 'comment-body gone' : 'comment-body'} dir="auto">{comment.body}</p>
          )}

          {/* editing your own comment: the same box as replies, starting with the comment's text */}
          {isEditing && (
            <CommentBox
              placeholder="Edit your comment"
              submitLabel="Save"
              initialText={comment.body}
              onCancel={() => setIsEditing(false)}
              onSubmit={saveEdit}
            />
          )}

          {/* the backend refuses votes and replies on deleted / removed comments */}
          {!isGone && !isEditing && (
            <div className="comment-actions">
              <div className={voteClass}>
                <button type="button" className="comment-upvote" title="Upvote" onClick={() => vote(1)}>
                  <UpArrow />
                </button>
                <span className="comment-score">{formatCount(comment.score)}</span>
                <button type="button" className="comment-downvote" title="Downvote" onClick={() => vote(-1)}>
                  <DownArrow />
                </button>
              </div>

              <button type="button" className="comment-reply" onClick={() => setIsReplying(!isReplying)}>
                <ReplyIcon />
                <span>Reply</span>
              </button>

              {/* only on your own comments (the backend sends can_edit) */}
              {comment.can_edit && (
                <button type="button" className="comment-reply" onClick={() => setIsEditing(true)}>
                  <span>Edit</span>
                </button>
              )}

              {canDelete && (
                <button type="button" className="comment-reply" onClick={() => setIsConfirmingDelete(true)}>
                  <span>Delete</span>
                </button>
              )}

              {onReport && !comment.can_edit && (
                <div className="comment-more-wrapper" ref={menuRef}>
                  <button
                    type="button"
                    className={isMenuOpen ? 'comment-more open' : 'comment-more'}
                    aria-haspopup="menu"
                    aria-expanded={isMenuOpen}
                    title="More options"
                    onClick={() => setIsMenuOpen((prev) => !prev)}
                  >
                    <MoreIcon />
                  </button>

                  {isMenuOpen && (
                    <div className="comment-more-menu" role="menu">
                      <button
                        type="button"
                        className="comment-more-item report"
                        role="menuitem"
                        onClick={() => {
                          setIsMenuOpen(false)
                          onReport(comment)
                        }}
                      >
                        <FlagIcon />
                        <span>Report</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {isReplying && (
            <CommentBox
              placeholder={'Reply to ' + authorName}
              submitLabel="Reply"
              onCancel={() => setIsReplying(false)}
              onSubmit={sendReply}
            />
          )}

          {comment.replies.length > 0 && (
            <div className="comment-replies">
              {comment.replies.map((reply) => (
                <Comment
                  key={reply.comment_id}
                  comment={reply}
                  onReply={onReply}
                  onVote={onVote}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  canModerate={canModerate}
                  onReport={onReport}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ReplyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.8A8 8 0 1 1 21 12z" />
    </svg>
  )
}

function FlagIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" y1="22" x2="4" y2="15" />
    </svg>
  )
}

function MoreIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  )
}
