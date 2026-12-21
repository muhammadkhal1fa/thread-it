import { useState } from 'react'
import { Link } from 'react-router'
import { UpArrow, DownArrow } from './postCardIcons.jsx'
import { formatCount, getUserIcon, timeAgo } from '../utils/format.js'
import './CommentTree.css'

// a text box with a Comment / Reply button, used for new comments and for replies
// onSubmit(text) returns true when it worked, then the box is cleared
export function CommentBox({ placeholder, submitLabel, onSubmit, onCancel }) {
  const [text, setText] = useState('')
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
export default function CommentTree({ comments, onReply, onVote }) {
  return (
    <div className="comment-tree">
      {comments.map((comment) => (
        <Comment key={comment.comment_id} comment={comment} onReply={onReply} onVote={onVote} />
      ))}
    </div>
  )
}

// one comment and its replies under it (a reply is a comment too, so Comment shows itself again)
function Comment({ comment, onReply, onVote }) {
  const [isReplying, setIsReplying] = useState(false)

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

  return (
    <div className="comment">
      <div className="comment-header">
        {/* a deleted comment has no author, so there is no profile to open */}
        {comment.author === null && (
          <>
            <img className="comment-avatar" src={authorPic} alt="" />
            <span className="comment-author">{authorName}</span>
          </>
        )}
        {comment.author !== null && (
          <>
            <Link to={'/u/' + encodeURIComponent(authorName)}>
              <img className="comment-avatar" src={authorPic} alt="" />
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
          <p className={isGone ? 'comment-body gone' : 'comment-body'} dir="auto">{comment.body}</p>

          {/* the backend refuses votes and replies on deleted / removed comments */}
          {!isGone && (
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
                <Comment key={reply.comment_id} comment={reply} onReply={onReply} onVote={onVote} />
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
