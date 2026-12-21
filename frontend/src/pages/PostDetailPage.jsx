import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import LoginPanel from '../components/LoginPanel.jsx'
import LeftNav from '../components/LeftNav.jsx'
import CommunitySidebar from '../components/CommunitySidebar.jsx'
import CommentTree, { CommentBox } from '../components/CommentTree.jsx'
import ReportCommentModal from '../moderation/components/ReportCommentModal.jsx'
import { UpArrow, DownArrow, CommentIcon, ShareIcon, DotsIcon } from '../components/postCardIcons.jsx'
import { fetchCommunity, fetchCommunityRules, NOT_LOGGED_IN } from '../api/community.js'
import { createComment, fetchComments, fetchPost, POST_NOT_FOUND, voteComment, votePost } from '../api/post.js'
import { formatCount, timeAgo } from '../utils/format.js'
import '../components/PostCard.css' // the vote / comment / share pills and the media look the same as in the feed
import './PostDetailPage.css'

// adds a comment to a list in the same order the backend uses: newest first for 'new', last for 'old'
function addInOrder(list, newComment, sort) {
  if (sort === 'new') {
    return [newComment, ...list]
  }
  return [...list, newComment]
}

// puts a new comment into the tree: at the top level, or under its parent comment
function addToTree(comments, newComment, sort) {
  if (newComment.parent_comment_id === null) {
    return addInOrder(comments, newComment, sort)
  }

  return comments.map((comment) => {
    if (comment.comment_id === newComment.parent_comment_id) {
      return { ...comment, replies: addInOrder(comment.replies, newComment, sort) }
    }
    // not this one: look in its replies
    return { ...comment, replies: addToTree(comment.replies, newComment, sort) }
  })
}

// copies the changes into one comment of the tree (wherever it is), e.g. its new score after a vote
function updateInTree(comments, commentId, changes) {
  return comments.map((comment) => {
    if (comment.comment_id === commentId) {
      return { ...comment, ...changes }
    }
    // not this one: look in its replies
    return { ...comment, replies: updateInTree(comment.replies, commentId, changes) }
  })
}

// the full page of one post (/post/:id), with its comments under it
export default function PostDetailPage({ postId, currentUser, onOpenAuth }) {
  const navigate = useNavigate()
  const { hash } = useLocation()

  const [post, setPost] = useState(null)
  // 'loading', 'ready', 'not-found' or 'error'
  const [status, setStatus] = useState('loading')
  const [community, setCommunity] = useState(null)

  const [comments, setComments] = useState([])
  const [commentSort, setCommentSort] = useState('old')
  const [commentsError, setCommentsError] = useState('')

  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [actionError, setActionError] = useState('')
  const [reportingTarget, setReportingTarget] = useState(null)
  const [isPostMenuOpen, setIsPostMenuOpen] = useState(false)
  const postMenuRef = useRef(null)

  useEffect(() => {
    if (!isPostMenuOpen) return

    const handleClickOutside = (event) => {
      if (postMenuRef.current && !postMenuRef.current.contains(event.target)) {
        setIsPostMenuOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsPostMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isPostMenuOpen])

  // load the post, then its community for the sidebar
  useEffect(() => {
    let cancelled = false

    const load = async () => {
      let loadedPost
      try {
        loadedPost = await fetchPost(postId)
      } catch (err) {
        if (cancelled) return
        console.error(err)
        if (err.code === POST_NOT_FOUND) {
          setStatus('not-found')
        } else {
          setStatus('error')
        }
        return
      }
      if (cancelled) return
      setPost(loadedPost)
      setStatus('ready')

      // the sidebar is extra: if it fails, the page still works without it
      try {
        const communityId = loadedPost.community.community_id
        const backendCommunity = await fetchCommunity(communityId)
        const rules = await fetchCommunityRules(communityId)
        if (cancelled) return

        let visibility = 'Public'
        if (backendCommunity.visibility === 'private') {
          visibility = 'Private'
        }

        setCommunity({
          name: backendCommunity.name,
          created_at: backendCommunity.created_at,
          visibility: visibility,
          weekly_visitors: backendCommunity.weekly_visitors,
          weekly_contributions: backendCommunity.weekly_contributions,
          description: backendCommunity.description,
          rules: rules,
        })
      } catch (err) {
        console.error(err)
      }
    }
    load()

    return () => {
      cancelled = true
    }
  }, [postId])

  // load the comments again whenever the sort changes
  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const data = await fetchComments(postId, commentSort)
        if (cancelled) return
        setComments(data.comments)
        setCommentsError('')
      } catch (err) {
        if (cancelled) return
        console.error(err)
        setCommentsError(err.message)
      }
    }
    load()

    return () => {
      cancelled = true
    }
  }, [postId, commentSort])

  // the comment button in the feed links to /post/5#comments: scroll down once the post is there
  useEffect(() => {
    if (status !== 'ready' || hash !== '#comments') return
    const section = document.getElementById('comments')
    if (section) {
      section.scrollIntoView()
    }
  }, [status, hash])

  // back to wherever the user came from, or home if they opened this link directly
  // (the router keeps the position in the history in window.history.state.idx)
  const goBack = () => {
    const historyState = window.history.state
    if (historyState && historyState.idx > 0) {
      navigate(-1)
    } else {
      navigate('/')
    }
  }

  const handleVote = async (value) => {
    // clicking the active arrow again removes the vote
    let newVote = value
    if (post.user_vote === value) {
      newVote = 0
    }

    try {
      // the backend sends back the post's new numbers
      const result = await votePost(post.post_id, newVote)
      setPost((current) => ({
        ...current,
        user_vote: result.user_vote,
        score: result.score,
        upvotes: result.upvotes,
        downvotes: result.downvotes,
      }))
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        console.error(err)
      }
    }
  }

  // value is 1, -1 or 0 (remove the vote), the comment shows the numbers the backend sends back
  const handleCommentVote = async (commentId, value) => {
    try {
      const result = await voteComment(post.post_id, commentId, value)
      setComments((current) =>
        updateInTree(current, commentId, {
          user_vote: result.user_vote,
          score: result.score,
          upvotes: result.upvotes,
          downvotes: result.downvotes,
        }),
      )
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        console.error(err)
      }
    }
  }

  // posts a comment (parentId null) or a reply, returns true when it worked
  const handleAddComment = async (text, parentId) => {
    try {
      const newComment = await createComment(post.post_id, text, parentId)
      setComments((current) => addToTree(current, newComment, commentSort))
      // the backend adds 1 to comment_count too, so this matches it
      setPost((current) => ({ ...current, comment_count: current.comment_count + 1 }))
      setActionError('')
      return true
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setActionError(err.message)
      }
      return false
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/post/' + post.post_id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      console.error("Couldn't copy link")
    }
  }

  let leftColumn = <LoginPanel onOpenAuth={onOpenAuth} />
  if (currentUser) {
    leftColumn = <LeftNav />
  }

  if (status !== 'ready') {
    let message = 'Loading post…'
    if (status === 'not-found') message = "This post doesn't exist, or it was removed."
    if (status === 'error') message = "Couldn't load this post. Try again in a bit."

    return (
      <div className="post-detail-page">
        <div className="post-detail-left">{leftColumn}</div>
        <main className="post-detail-main">
          <div className="post-detail-body">
            <p className="post-detail-message">{message}</p>
            {status !== 'loading' && <Link to="/">Go home</Link>}
          </div>
        </main>
      </div>
    )
  }

  const communityUrl = '/t/' + encodeURIComponent(post.community.name)

  // tag is a bit mask, the spoiler bit is 1
  const isSpoiler = (post.tag & 1) !== 0
  const hideSpoiler = isSpoiler && !revealed

  let voteClass = ''
  if (post.user_vote === 1) voteClass = 'upvoted'
  if (post.user_vote === -1) voteClass = 'downvoted'

  let mediaClass = 'image'
  let textClass = 'post-detail-text'
  if (hideSpoiler) {
    mediaClass = 'image blurred'
    textClass = 'post-detail-text blurred'
  }

  return (
    <div className="post-detail-page">
      <div className="post-detail-left">{leftColumn}</div>

      <main className="post-detail-main">
        <div className="post-detail-body">
          <article className="post-detail">
            <div className="post-detail-top">
              <button type="button" className="post-detail-back" onClick={goBack} title="Go back">
                <BackIcon />
              </button>
              <span className="post-detail-community-icon">{post.community.name[0]}</span>
              <div className="post-detail-meta">
                <div>
                  <Link className="post-detail-community" to={communityUrl}>t/{post.community.name}</Link>
                  <span className="post-detail-dot">•</span>
                  <time className="post-detail-time" dateTime={post.date_of_publish}>
                    {timeAgo(post.date_of_publish)}
                  </time>
                </div>
                <Link className="post-detail-author" to={'/u/' + encodeURIComponent(post.author.username)}>
                  u/{post.author.username}
                </Link>
              </div>

              {(!currentUser || Number(currentUser.user_id) !== Number(post.author?.user_id)) && (
                <div className="post-detail-more-wrapper" ref={postMenuRef}>
                  <button
                    type="button"
                    className={isPostMenuOpen ? 'post-detail-more open' : 'post-detail-more'}
                    aria-label="More post options"
                    aria-haspopup="menu"
                    aria-expanded={isPostMenuOpen}
                    onClick={() => setIsPostMenuOpen((prev) => !prev)}
                  >
                    <DotsIcon />
                  </button>

                  {isPostMenuOpen && (
                    <div className="post-detail-more-menu" role="menu">
                      <button
                        type="button"
                        className="post-detail-more-item report"
                        role="menuitem"
                        onClick={() => {
                          setIsPostMenuOpen(false)
                          if (!currentUser) {
                            onOpenAuth('login')
                            return
                          }
                          setReportingTarget({ type: 'post', post })
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                          <line x1="4" y1="22" x2="4" y2="15" />
                        </svg>
                        <span>Report</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <h1 className="post-detail-title" dir="auto">{post.title}</h1>

            {(isSpoiler || post.flair) && (
              <div className="tags">
                {isSpoiler && <span className="spoilerTag">Spoiler</span>}
                {post.flair && <span className="flair" dir="auto">{post.flair}</span>}
              </div>
            )}

            <div className="content">
              {post.image && (
                <div className={mediaClass}>
                  <div className="backdrop" style={{ backgroundImage: `url(${post.image})` }} />
                  <img src={post.image} alt={post.title} />
                </div>
              )}

              {post.video && (
                <div className={mediaClass}>
                  <video src={post.video} controls preload="metadata" />
                </div>
              )}

              {/* the full text, not cut after 3 lines like in the feed */}
              {post.body && <p className={textClass} dir="auto">{post.body}</p>}

              {hideSpoiler && (post.body || post.image || post.video) && (
                <button type="button" className="revealBtn" onClick={() => setRevealed(true)}>
                  View spoiler
                </button>
              )}
            </div>

            <div className="interactions">
              <div className={'voting ' + voteClass}>
                <button type="button" className="upvote" title="Upvote" onClick={() => handleVote(1)}>
                  <UpArrow />
                </button>
                <span className="score">{formatCount(post.score)}</span>
                <button type="button" className="downvote" title="Downvote" onClick={() => handleVote(-1)}>
                  <DownArrow />
                </button>
              </div>

              <a className="comments" href="#comments">
                <span className="bubble"><CommentIcon /></span>
                <span>{formatCount(post.comment_count)}</span>
              </a>

              <button type="button" className="sharing" onClick={copyLink}>
                <span className="arrow"><ShareIcon /></span>
                <span>{copied ? 'Copied!' : 'Share'}</span>
              </button>
            </div>
          </article>

          <section className="post-detail-comments" id="comments">
            {currentUser ? (
              <CommentBox
                placeholder="Join the conversation"
                submitLabel="Comment"
                onSubmit={(text) => handleAddComment(text, null)}
              />
            ) : (
              // logged out: looks like the box, but opens the log in pop up
              <button type="button" className="post-detail-fake-box" onClick={() => onOpenAuth('login')}>
                Join the conversation
              </button>
            )}

            {actionError && <p className="post-detail-error">{actionError}</p>}

            <label className="post-detail-sort">
              <span>Sort by:</span>
              <select value={commentSort} onChange={(e) => setCommentSort(e.target.value)}>
                <option value="old">Old</option>
                <option value="new">New</option>
              </select>
            </label>

            {commentsError && <p className="post-detail-message">{commentsError}</p>}
            {!commentsError && comments.length === 0 && (
              <p className="post-detail-message">No comments yet. Be the first to comment!</p>
            )}

            <CommentTree
              comments={comments}
              onReply={handleAddComment}
              onVote={handleCommentVote}
              onReport={(comment) => {
                if (!currentUser) {
                  onOpenAuth('login')
                  return
                }
                setReportingTarget({ type: 'comment', comment })
              }}
            />
          </section>
        </div>

        {community && <CommunitySidebar community={community} />}
      </main>

      {reportingTarget && (
        <ReportCommentModal
          targetType={reportingTarget.type}
          postId={post.post_id}
          comment={reportingTarget.comment || null}
          post={reportingTarget.post || null}
          onClose={() => setReportingTarget(null)}
          onAuthRequired={onOpenAuth}
        />
      )}
    </div>
  )
}

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  )
}
