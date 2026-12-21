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

export default function PostCard({ post, onVote, onJoin, onReport, currentUserId }) {
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  const postAuthorId = post.author_id ?? post.author?.user_id;
  const canReport =
    Boolean(onReport) &&
    !(currentUserId && postAuthorId && Number(currentUserId) === Number(postAuthorId));

  const postUrl = `/post/${post.post_id}`;
  const communityUrl = `/t/${encodeURIComponent(post.community?.name)}`;
  const userVote = post.user_vote ?? 0;
  const voteClass =
    userVote === 1 ? "upvoted" : userVote === -1 ? "downvoted" : "";

  const isSpoiler = (post.tags & 1) !== 0; // bit 1 = spoiler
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
    if (event.target.closest('a, button, video, .postOptionsWrapper')) return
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
          <button
            type="button"
            className="joinBtn"
            onClick={() => {
              if (onJoin) onJoin(post.community.community_id);
            }}
          >
            Join
          </button>
          {canReport && (
            <div className="postOptionsWrapper" ref={menuRef}>
              <button
                type="button"
                className={isMenuOpen ? "options open" : "options"}
                aria-label="More options"
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                onClick={() => setIsMenuOpen((prev) => !prev)}
              >
                <DotsIcon />
              </button>

              {isMenuOpen && (
                <div className="postOptionsMenu" role="menu">
                  <button
                    type="button"
                    className="postOptionsItem report"
                    role="menuitem"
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
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Link className="title" to={postUrl} dir="auto">
        {post.title}
      </Link>

      {(isSpoiler || post.flair) && (
        <div className="tags">
          {isSpoiler && <span className="spoilerTag">Spoiler</span>}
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
