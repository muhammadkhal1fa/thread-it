import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { formatCount, timeAgo } from "../utils/format.js";
import {
  UpArrow,
  DownArrow,
  CommentIcon,
  ShareIcon,
  DotsIcon,
} from "./postCardIcons.jsx";

import "./PostCard.css";

// isJoined: the user is already a member of the post's community, so there is no Join button
// onDelete(postId): called after the author confirms deleting their post from the ... menu
export default function PostCard({ post, onVote, onJoin, isJoined, onDelete }) {
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);
  // the ... menu with Edit / Delete, only on the user's own posts (the backend sends can_edit)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuRef = useRef(null)

  // while the menu is open, close it when the user clicks anywhere outside it
  useEffect(() => {
    if (!isMenuOpen) return

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isMenuOpen])

  const toggleMenu = () => {
    if (post.can_edit) {
      setIsMenuOpen(!isMenuOpen)
    }
  }

  // editing happens on the post page, this opens it with the editor already open
  const editPost = () => {
    setIsMenuOpen(false)
    navigate(postUrl, { state: { edit: true } })
  }

  const deletePost = () => {
    setIsMenuOpen(false)
    if (!window.confirm("Delete this post? This can't be undone.")) return
    if (onDelete) onDelete(post.post_id)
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
    if (event.target.closest('a, button, video, .optionsMenu')) return
    if (window.getSelection().toString() !== '') return
    navigate(postUrl)
  }

  return (
    <article className="postCard" onClick={openPost}>
      <div className="postCardTop">
        <div className="postCardTopLeft">
          <span className="userPic" aria-hidden="true"></span>
          <Link className="communityName" to={communityUrl}>
            t/{post.community?.name}
          </Link>
          <span className="dot" aria-hidden="true">
            •
          </span>
          <time className="daysAgo" dateTime={post.date_of_publish}>
            {timeAgo(post.date_of_publish)}
          </time>
        </div>

        <div className="postCardTopRight">
          {!isJoined && (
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
            <button type="button" className="options" aria-label="More options" onClick={toggleMenu}>
              <DotsIcon />
            </button>
            {isMenuOpen && (
              <div className="optionsMenu">
                <button type="button" onClick={editPost}>Edit</button>
                <button type="button" onClick={deletePost}>Delete</button>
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
        {post.body && !post.image && !post.video && (
          <p className={hideSpoiler ? "body blurred" : "body"} dir="auto">
            {post.body}
          </p>
        )}

        {post.image && (
          <div className={hideSpoiler ? "image blurred" : "image"}>
            <div
              className="backdrop"
              style={{ backgroundImage: `url(${post.image})` }}
              aria-hidden="true"
            />
            <img src={post.image} alt={post.title} loading="lazy" />
          </div>
        )}

        {post.video && !post.image && (
          <div className={hideSpoiler ? "image blurred" : "image"}>
            <video src={post.video} controls preload="metadata" />
          </div>
        )}

        {hideSpoiler && (post.body || post.image || post.video) && (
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
          <span className="score">{formatCount(post.score)}</span>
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
      </div>
    </article>
  );
}
