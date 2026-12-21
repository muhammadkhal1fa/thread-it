import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import LoginPanel from '../components/LoginPanel.jsx'
import LeftNav from '../components/LeftNav.jsx'
import CommunitySidebar from '../components/CommunitySidebar.jsx'
import CommentTree, { CommentBox } from '../components/CommentTree.jsx'
import MediaGallery from '../components/MediaGallery.jsx'
import ReportCommentModal from '../moderation/components/ReportCommentModal.jsx'
import {
  PostSummaryDrawer,
  SummarizeButton,
} from '../assistant/components/PostSummaryBox.jsx'
import {
  canSummarizePost,
  MIN_SUMMARY_BODY_CHARS,
  usePostSummary,
} from '../assistant/hooks/usePostSummary.js'
import { UpArrow, DownArrow, CommentIcon, ShareIcon, DotsIcon } from '../components/postCardIcons.jsx'
import { fetchCommunity, fetchCommunityRules, NOT_LOGGED_IN } from '../api/community.js'
import { createComment, deleteComment, deletePost, editComment, editPost, fetchComments, fetchPost, POST_NOT_FOUND, TAG_VALUES, voteComment, votePost } from '../api/post.js'
import { formatCount, scoreToShow, timeAgo } from '../utils/format.js'
import '../components/PostCard.css' // the vote / comment / share pills and the media look the same as in the feed
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import SuspensionNotice from '../components/SuspensionNotice.jsx'
import { useSuspensions } from '../suspensions.js'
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

// finds one comment of the tree (wherever it is), or null
function findInTree(comments, commentId) {
  for (const comment of comments) {
    if (comment.comment_id === commentId) {
      return comment
    }
    const found = findInTree(comment.replies, commentId)
    if (found) {
      return found
    }
  }
  return null
}

// the numbers a post or comment will have after the user's vote changes to newVote,
// shown right away before the backend answers
function numbersAfterVote(item, newVote) {
  let upvotes = item.upvotes
  let downvotes = item.downvotes
  if (item.user_vote === 1) upvotes = upvotes - 1
  if (item.user_vote === -1) downvotes = downvotes - 1
  if (newVote === 1) upvotes = upvotes + 1
  if (newVote === -1) downvotes = downvotes + 1

  return {
    user_vote: newVote,
    score: item.score - item.user_vote + newVote,
    upvotes: upvotes,
    downvotes: downvotes,
  }
}

// the vote numbers of a post or comment, to put them back if a vote fails
function voteNumbers(item) {
  return {
    user_vote: item.user_vote,
    score: item.score,
    upvotes: item.upvotes,
    downvotes: item.downvotes,
  }
}

// the full page of one post (/post/:id), with its comments under it
export default function PostDetailPage({ postId, currentUser, onOpenAuth }) {
  const navigate = useNavigate()
  const { hash, state } = useLocation()
  // a post card's Edit button opens this page with state { edit: true }
  let openEditor = false
  if (state && state.edit === true) {
    openEditor = true
  }

  const [post, setPost] = useState(null)
  // 'loading', 'ready', 'not-found' or 'error'
  const [status, setStatus] = useState('loading')
  const [community, setCommunity] = useState(null)

  const [comments, setComments] = useState([])
  const [commentSort, setCommentSort] = useState('old')
  const [commentsError, setCommentsError] = useState('')
  // the backend says if the user moderates this community (then they can delete any comment)
  const [canModerate, setCanModerate] = useState(false)
  // a moderator removing someone else's post: the in-page "are you sure" box, and true while it is sent
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false)
  // the author's "Delete this post?" dialog, and true while the delete runs
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [isDeletingPost, setIsDeletingPost] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)

  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [actionError, setActionError] = useState('')
  const { getSuspension } = useSuspensions() // the viewer's suspensions (see suspensions.js)
  const [reportingTarget, setReportingTarget] = useState(null)
  const [isPostMenuOpen, setIsPostMenuOpen] = useState(false)
  const postMenuRef = useRef(null)
  const summary = usePostSummary(post?.post_id)
  const summarizable = canSummarizePost(post)
  const summarizeDisabledReason = `Post must be at least ${MIN_SUMMARY_BODY_CHARS} characters to summarize`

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

  // editing / deleting your own post (only the body can change, the backend keeps the title)
  const [isEditing, setIsEditing] = useState(openEditor)
  // null means the box still holds the post's own text (the post may not be loaded yet when the page opens)
  const [editText, setEditText] = useState(null)
  // the tags bit mask in the edit box, null means still the post's own tags
  const [editTag, setEditTag] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [postError, setPostError] = useState('')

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
        setCanModerate(data.can_moderate)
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

  // the newest vote request on the post, and on each comment ({ commentId: requestNumber }),
  // so an older answer from the backend doesn't overwrite a newer click
  const postVoteRequest = useRef(0)
  const commentVoteRequests = useRef({})

  const handleVote = async (value) => {
    // clicking the active arrow again removes the vote
    let newVote = value
    if (post.user_vote === value) {
      newVote = 0
    }

    const oldNumbers = voteNumbers(post)
    postVoteRequest.current = postVoteRequest.current + 1
    const requestNumber = postVoteRequest.current

    // change the arrows and the score right away, the backend checks it after
    setPost((current) => ({ ...current, ...numbersAfterVote(oldNumbers, newVote) }))

    try {
      // the backend sends back the post's new numbers
      const result = await votePost(post.post_id, newVote)
      // a newer click is on its way: its answer will be the right one
      if (postVoteRequest.current !== requestNumber) return
      setPost((current) => ({ ...current, ...voteNumbers(result) }))
    } catch (err) {
      if (postVoteRequest.current === requestNumber) {
        // the vote didn't go through: put the post back how it was
        setPost((current) => ({ ...current, ...oldNumbers }))
      }
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setPostError(err.message) // e.g. the user is suspended from this community
      }
    }
  }

  // value is 1, -1 or 0 (remove the vote), the comment shows the numbers the backend sends back
  const handleCommentVote = async (commentId, value) => {
    const comment = findInTree(comments, commentId)
    const oldNumbers = voteNumbers(comment)

    let requestNumber = 1
    if (commentVoteRequests.current[commentId]) {
      requestNumber = commentVoteRequests.current[commentId] + 1
    }
    commentVoteRequests.current[commentId] = requestNumber

    // change the arrows and the score right away, the backend checks it after
    setComments((current) => updateInTree(current, commentId, numbersAfterVote(oldNumbers, value)))

    try {
      const result = await voteComment(post.post_id, commentId, value)
      // a newer click is on its way: its answer will be the right one
      if (commentVoteRequests.current[commentId] !== requestNumber) return
      setComments((current) => updateInTree(current, commentId, voteNumbers(result)))
    } catch (err) {
      if (commentVoteRequests.current[commentId] === requestNumber) {
        // the vote didn't go through: put the comment back how it was
        setComments((current) => updateInTree(current, commentId, oldNumbers))
      }
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setActionError(err.message) // e.g. the user is suspended from this community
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

  const startEditing = () => {
    setEditText(null)
    setEditTag(null)
    setPostError('')
    setIsEditing(true)
  }

  // what the edit box shows: the typed text, or the post's text before anything was typed
  const getEditText = () => {
    if (editText !== null) return editText
    if (post.body) return post.body
    return ''
  }

  // the tags shown in the edit box: the changed ones, or the post's own before any click
  const getEditTag = () => {
    if (editTag !== null) return editTag
    return post.tag
  }

  // only one tag at a time: picking a tag replaces the old one, picking the chosen tag again removes it
  const toggleEditTag = (value) => {
    if (getEditTag() === value) {
      setEditTag(0)
    } else {
      setEditTag(value)
    }
  }

  const saveEdit = async () => {
    // an empty box removes the text
    let newBody = getEditText().trim()
    if (newBody === '') {
      newBody = null
    }

    setIsSaving(true)
    try {
      const updated = await editPost(post.post_id, { body: newBody, tag: getEditTag() })
      setPost((current) => ({ ...current, body: updated.body, tag: updated.tag }))
      setIsEditing(false)
      setPostError('')
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setPostError(err.message)
      }
    }
    setIsSaving(false)
  }

  // runs when the author confirms in the dialog
  const handleDeletePost = async () => {
    setIsDeletingPost(true)
    try {
      await deletePost(post.post_id)
      // the post is gone, so go to its community
      navigate('/t/' + encodeURIComponent(post.community.name))
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setPostError(err.message)
      }
      setIsDeletingPost(false)
      setIsConfirmingDelete(false)
    }
  }

  // a moderator removes someone else's post: the backend hides it (is_removed) instead of deleting it
  const handleRemovePost = async () => {
    setIsRemoving(true)
    try {
      await deletePost(post.post_id)
      navigate('/t/' + encodeURIComponent(post.community.name))
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setPostError(err.message)
      }
      setIsRemoving(false)
      setIsConfirmingRemove(false)
    }
  }

  // saves the new text of your own comment, returns true when it worked
  const handleEditComment = async (commentId, text) => {
    try {
      // the backend sends back { body, updated_at }
      const updated = await editComment(post.post_id, commentId, text)
      setComments((current) => updateInTree(current, commentId, { body: updated.body, updated_at: updated.updated_at }))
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

  // deletes a comment (yours, or anyone's if you moderate), the user already confirmed
  const handleDeleteComment = async (commentId) => {
    try {
      await deleteComment(post.post_id, commentId)
      // the backend lowers comment_count by 1 too, so this matches it
      setPost((current) => ({ ...current, comment_count: current.comment_count - 1 }))
      setActionError('')
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setActionError(err.message)
      }
      return
    }

    // load the comments again: the backend decides what stays
    // (a deleted comment with replies stays as [deleted by user], without replies it is gone)
    try {
      const data = await fetchComments(post.post_id, commentSort)
      setComments(data.comments)
    } catch (err) {
      console.error(err)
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
  const isBrandAffiliate = (post.tag & 2) !== 0
  const isNsfw = (post.tag & 4) !== 0
  const hideSpoiler = isSpoiler && !revealed

  let voteClass = ''
  if (post.user_vote === 1) voteClass = 'upvoted'
  if (post.user_vote === -1) voteClass = 'downvoted'

  // the post's images and videos (the backend sends [] when there are none)
  let media = []
  if (post.media) {
    media = post.media
  }

  // only the author can edit, even if the page was opened with { edit: true }
  const showEditor = isEditing && post.can_edit

  let textClass = 'post-detail-text'
  if (hideSpoiler) {
    textClass = 'post-detail-text blurred'
  }

  // suspended from this post's community (or platform-wide): no comment box
  const suspension = getSuspension(post.community.community_id)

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

              {!post.can_edit && (!currentUser || Number(currentUser.user_id) !== Number(post.author?.user_id)) && (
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

            {(isSpoiler || isBrandAffiliate || isNsfw || post.flair) && (
              <div className="tags">
                {isSpoiler && <span className="spoilerTag">Spoiler</span>}
                {isNsfw && <span className="nsfwTag">NSFW</span>}
                {isBrandAffiliate && <span className="brandTag">Brand affiliate</span>}
                {post.flair && <span className="flair" dir="auto">{post.flair}</span>}
              </div>
            )}

            <div className="content">
              <MediaGallery media={media} blurred={hideSpoiler} alt={post.title} />

              {/* the full text, not cut after 3 lines like in the feed */}
              {!showEditor && post.body && <p className={textClass} dir="auto">{post.body}</p>}

              {showEditor && (
                <div className="post-detail-edit">
                  <div className="post-detail-edit-tags">
                    {Object.keys(TAG_VALUES).map((name) => {
                      let className = 'post-detail-edit-tag'
                      if (getEditTag() === TAG_VALUES[name]) {
                        className = 'post-detail-edit-tag chosen'
                      }
                      return (
                        <button
                          key={name}
                          type="button"
                          className={className}
                          onClick={() => toggleEditTag(TAG_VALUES[name])}
                        >
                          {name}
                        </button>
                      )
                    })}
                  </div>
                  <textarea
                    value={getEditText()}
                    placeholder="Body text (optional)"
                    onChange={(e) => setEditText(e.target.value)}
                  />
                  <div className="post-detail-edit-buttons">
                    <button type="button" className="btn" onClick={() => setIsEditing(false)} disabled={isSaving}>
                      Cancel
                    </button>
                    <button type="button" className="btn btn-primary" onClick={saveEdit} disabled={isSaving}>
                      {isSaving ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </div>
              )}

              {hideSpoiler && (post.body || media.length > 0) && (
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
                <span className="score">{formatCount(scoreToShow(post.score))}</span>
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

              <SummarizeButton
                open={summary.open}
                loading={summary.loading}
                disabled={!summarizable}
                disabledReason={summarizeDisabledReason}
                onClick={summary.toggle}
              />

              {/* only the author gets these (the backend sends can_edit) */}
              {post.can_edit && !showEditor && (
                <>
                  <button type="button" className="post-detail-owner-button" onClick={startEditing}>
                    Edit
                  </button>
                  <button type="button" className="post-detail-owner-button" onClick={() => setIsConfirmingDelete(true)}>
                    Delete
                  </button>
                  {isConfirmingDelete && (
                    <ConfirmDialog
                      title="Delete this post?"
                      message="This can't be undone."
                      busy={isDeletingPost}
                      onConfirm={handleDeletePost}
                      onCancel={() => setIsConfirmingDelete(false)}
                    />
                  )}
                </>
              )}

              {/* moderators of this community can remove other people's posts (can_moderate comes with the comments) */}
              {canModerate && !post.can_edit && !isConfirmingRemove && (
                <button type="button" className="post-detail-owner-button" onClick={() => setIsConfirmingRemove(true)}>
                  Remove post
                </button>
              )}
            </div>

            {isConfirmingRemove && (
              <div className="post-detail-remove-confirm" role="alertdialog" aria-label="Remove this post?">
                <span>Remove this post? It will be hidden from the community.</span>
                <button
                  type="button"
                  className="btn btn-grey"
                  onClick={() => setIsConfirmingRemove(false)}
                  disabled={isRemoving}
                >
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleRemovePost} disabled={isRemoving}>
                  {isRemoving ? 'Removing…' : 'Remove'}
                </button>
              </div>
            )}

            <PostSummaryDrawer
              open={summarizable && summary.open}
              loading={summary.loading}
              data={summary.data}
              error={summary.error}
              onClose={summary.close}
              onRetry={summary.retry}
            />

            {postError && <p className="post-detail-error">{postError}</p>}
          </article>

          <section className="post-detail-comments" id="comments">
            {/* suspended from this community: a notice instead of the comment box
                (a platform-wide suspension already has its notice at the top of every page) */}
            {currentUser && suspension && suspension.scope === 'community' && (
              <SuspensionNotice suspension={suspension} />
            )}
            {currentUser && !suspension && (
              <CommentBox
                placeholder="Join the conversation"
                submitLabel="Comment"
                onSubmit={(text) => handleAddComment(text, null)}
              />
            )}
            {!currentUser && (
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
              onEdit={handleEditComment}
              onDelete={handleDeleteComment}
              canModerate={canModerate}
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
