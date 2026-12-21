import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import ConfirmDialog from "./ConfirmDialog.jsx";
import { formatCount, getUserIcon, scoreToShow, showDefaultUserIcon, timeAgo } from "../utils/format.js";
import {
  UpArrow,
  DownArrow,
  CommentIcon,
  ShareIcon,
  DotsIcon,
} from "./postCardIcons.jsx";

import MediaGallery from "./MediaGallery.jsx";
import CommunityIcon from "./CommunityIcon.jsx";
import { useSuspensions } from "../suspensions.js";
import {
  PostSummaryDrawer,
  SummarizeButton,
} from "../assistant/components/PostSummaryBox.jsx";
import {
  canSummarizePost,
  MIN_SUMMARY_BODY_CHARS,
  usePostSummary,
} from "../assistant/hooks/usePostSummary.js";

import "./PostCard.css";

// isJoined: the user is already a member of the post's community, so there is no Join button
// onDelete(postId): called after the author confirms deleting their post from the ... menu
// onReport(post): called when a non-author clicks Report from the ... menu
// showAuthor: in a community's own feed, show who posted (u/name) instead of the community, and no Join button
export default function PostCard({
  post,
  onVote,
  onJoin,
  isJoined,
  onDelete,
  onReport,
  currentUserId,
  showAuthor,
}) {
  const navigate = useNavigate()
  const { getSuspension } = useSuspensions()
  // suspended users can't join the community (no Join button)
  const isSuspended = getSuspension(post.community.community_id) !== null
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);
  // the ... menu with Edit / Delete (author) or Report (non-author)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  // the "Delete this post?" dialog, and true while the delete runs
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const menuRef = useRef(null)
  const summary = usePostSummary(post.post_id)
  const summarizable = canSummarizePost(post)
  const summarizeDisabledReason = `Post must be at least ${MIN_SUMMARY_BODY_CHARS} characters to summarize`

  // while the menu is open, close it when the user clicks anywhere outside it or presses Escape
  useEffect(() => {
    if (!isMenuOpen) return

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isMenuOpen])

  const postAuthorId = post.author_id ?? post.author?.user_id
  const canReport =
    Boolean(onReport) &&
    !post.can_edit &&
    !(currentUserId && postAuthorId && Number(currentUserId) === Number(postAuthorId))
  const hasMenuActions = Boolean(post.can_edit || canReport)

  const toggleMenu = () => {
    if (hasMenuActions) {
      setIsMenuOpen((prev) => !prev)
    }
  }

  // editing happens on the post page, this opens it with the editor already open
  const editPost = () => {
    setIsMenuOpen(false)
    navigate(postUrl, { state: { edit: true } })
  }

  // the ... menu's Delete opens the dialog, the dialog's Delete runs onDelete
  const deletePost = () => {
    setIsMenuOpen(false)
    setIsConfirmingDelete(true)
  }

  const confirmDelete = async () => {
    setIsDeleting(true)
    try {
      // the page removes the card when it worked, and shows its own error when it didn't
      if (onDelete) await onDelete(post.post_id)
    } finally {
      setIsDeleting(false)
      setIsConfirmingDelete(false)
    }
  }

  const postUrl = `/post/${post.post_id}`;
  const communityUrl = `/t/${encodeURIComponent(post.community?.name)}`;
  const userVote = post.user_vote ?? 0;
  const voteClass =
    userVote === 1 ? "upvoted" : userVote === -1 ? "downvoted" : "";

  const isSpoiler = (post.tag & 1) !== 0; // bit 1 = spoiler
  const isBrandAffiliate = (post.tag & 2) !== 0 // bit 2 = brand affiliate
  const isNsfw = (post.tag & 4) !== 0 // bit 4 = NSFW
  const hideSpoiler = isSpoiler && !revealed;

  // the post's images and videos (the backend sends [] when there are none)
  let media = []
  if (post.media) {
    media = post.media
  }

  // clicking the active arrow again removes the vote
  const vote = (value) =>
    onVote?.(post.post_id, userVote === value ? 0 : value);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + postUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      console.error("Couldn't copy link");
    }
  };

  // clicking anywhere on the card opens the post, like reddit
  // but not when the click was on a link / button / video, or the user was selecting text
  const openPost = (event) => {
    if (event.target.closest('a, button, video, .optionsWrap, .optionsMenu, .post-summary-btn-wrap, .post-summary-drawer')) return
    if (window.getSelection().toString() !== '') return
    navigate(postUrl)
  }

  return (
    <article className="postCard" onClick={openPost}>
      {isConfirmingDelete && (
        <ConfirmDialog
          title="Delete this post?"
          message="This can't be undone."
          busy={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setIsConfirmingDelete(false)}
        />
      )}
      <div className="postCardTop">
        <div className="postCardTopLeft">
          {/* the community's picture next to t/name, or the author's picture next to u/name in a community's feed */}
          {!showAuthor && <CommunityIcon community={post.community} className="userPic" />}
          {showAuthor && (
            <img className="userPic" src={getUserIcon(post.author.pfp)} alt="" onError={showDefaultUserIcon} />
          )}
          {!showAuthor && (
            <Link className="communityName" to={communityUrl}>
              t/{post.community?.name}
            </Link>
          )}
          {showAuthor && (
            <Link className="communityName" to={'/u/' + encodeURIComponent(post.author.username)}>
              u/{post.author.username}
            </Link>
          )}
          <span className="dot" aria-hidden="true">
            •
          </span>
          <time className="daysAgo" dateTime={post.date_of_publish}>
            {timeAgo(post.date_of_publish)}
          </time>
        </div>

        <div className="postCardTopRight">
          {/* in the community's own feed the header already has the Join button */}
          {!isJoined && !showAuthor && !isSuspended && (
            <button
              type="button"
              className="joinBtn"
              onClick={() => {
                if (onJoin) onJoin(post.community.community_id);
              }}
            >
              Join
            </button>
          )}
          <div className="optionsWrap" ref={menuRef}>
            <button
              type="button"
              className="options"
              aria-label="More options"
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              onClick={toggleMenu}
            >
              <DotsIcon />
            </button>
            {isMenuOpen && (
              <div className="optionsMenu" role="menu">
                {post.can_edit && (
                  <>
                    <button type="button" role="menuitem" onClick={editPost}>Edit</button>
                    <button type="button" role="menuitem" onClick={deletePost}>Delete</button>
                  </>
                )}
                {canReport && (
                  <button
                    type="button"
                    role="menuitem"
                    className="report"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onReport(post);
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                      <line x1="4" y1="22" x2="4" y2="15" />
                    </svg>
                    <span>Report</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <Link className="title" to={postUrl} dir="auto">
        {post.title}
      </Link>

      {(isSpoiler || isBrandAffiliate || isNsfw || post.flair) && (
        <div className="tags">
          {isSpoiler && <span className="spoilerTag">Spoiler</span>}
          {isNsfw && <span className="nsfwTag">NSFW</span>}
          {isBrandAffiliate && <span className="brandTag">Brand affiliate</span>}
          {post.flair && (
            <span className="flair" dir="auto">
              {post.flair}
            </span>
          )}
        </div>
      )}

      <div className="content">
        {/* text preview only for posts without media */}
        {post.body && media.length === 0 && (
          <p className={hideSpoiler ? "body blurred" : "body"} dir="auto">
            {post.body}
          </p>
        )}

        <MediaGallery media={media} blurred={hideSpoiler} alt={post.title} />

        {hideSpoiler && (post.body || media.length > 0) && (
          <button
            type="button"
            className="revealBtn"
            onClick={() => setRevealed(true)}
          >
            View spoiler
          </button>
        )}
      </div>

      <div className="interactions">
        <div className={`voting ${voteClass}`}>
          <button
            type="button"
            className="upvote"
            aria-label="Upvote"
            aria-pressed={userVote === 1}
            onClick={() => vote(1)}
          >
            <UpArrow />
          </button>
          <span className="score">{formatCount(scoreToShow(post.score))}</span>
          <button
            type="button"
            className="downvote"
            aria-label="Downvote"
            aria-pressed={userVote === -1}
            onClick={() => vote(-1)}
          >
            <DownArrow />
          </button>
        </div>

        <Link className="comments" to={`${postUrl}#comments`}>
          <span className="bubble">
            <CommentIcon />
          </span>
          <span className="commentCount">
            {formatCount(post.comment_count)}
          </span>
        </Link>

        <button type="button" className="sharing" onClick={copyLink}>
          <span className="arrow">
            <ShareIcon />
          </span>
          <span className="sharetxt">{copied ? "Copied!" : "Share"}</span>
        </button>

        <SummarizeButton
          open={summary.open}
          loading={summary.loading}
          disabled={!summarizable}
          disabledReason={summarizeDisabledReason}
          onClick={summary.toggle}
        />
      </div>

      <PostSummaryDrawer
        open={summarizable && summary.open}
        loading={summary.loading}
        data={summary.data}
        error={summary.error}
        onClose={summary.close}
        onRetry={summary.retry}
      />
    </article>
  );
}
