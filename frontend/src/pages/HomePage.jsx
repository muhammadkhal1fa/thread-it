import { useEffect, useRef, useState } from "react";
import LoginPanel from "../components/LoginPanel.jsx";
import LeftNav from "../components/LeftNav.jsx";
import SortTabs from "../components/SortTabs.jsx";
import Sidebar from "../components/Sidebar.jsx";
import PostCard from "../components/PostCard.jsx";
import ReportCommentModal from "../moderation/components/ReportCommentModal.jsx";
import { joinCommunity, NOT_LOGGED_IN } from "../api/community.js";
import { useJoinedCommunities } from "../joinedCommunities.js";
import { deletePost, votePost } from "../api/post.js";
import "./HomePage.css";

export default function HomePage({ currentUser, onOpenAuth }) {
  const [posts, setPosts] = useState([]); //either contains posts or doenst
  const [loading, setLoading] = useState(true); //start in waiting state
  const [error, setError] = useState(false); //start with no error
  const [deleteError, setDeleteError] = useState("");
  const [sortBy, setSortBy] = useState("Hot"); // 'Hot', 'New' or 'Top'
  const { isJoined, reloadJoined } = useJoinedCommunities(); // shared list of joined communities
  const [reportingPost, setReportingPost] = useState(null);
  const [hasMore, setHasMore] = useState(false); // the backend has more posts after these
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const feedBottom = useRef(null); // an empty div under the last post

  // runs once when the page opens
  useEffect(() => {
    const loadFeed = async () => {
      try {
        const res = await fetch("/api/recommendations/feed");
        if (!res.ok) throw new Error("Feed request failed");
        const data = await res.json();
        setPosts(data.posts);
        setHasMore(data.has_more);
      } catch (err) {
        console.error(err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    loadFeed();
  }, []); //run once when the page opens

  // when the user scrolls near the bottom of the feed, load the next 25 posts
  useEffect(() => {
    const bottom = feedBottom.current;
    if (!bottom || !hasMore || loadingMore) return;

    const observer = new IntersectionObserver(
      async (entries) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect(); // only one request at a time
        setLoadingMore(true);
        try {
          // the posts we already have, so the backend only sends new ones
          const shownIds = posts.map((p) => p.post_id).join(",");
          const res = await fetch("/api/recommendations/feed?exclude=" + shownIds);
          if (!res.ok) throw new Error("Feed request failed");
          const data = await res.json();
          setPosts((current) => current.concat(data.posts));
          setHasMore(data.has_more);
        } catch (err) {
          console.error(err);
          setMoreError(true);
          setHasMore(false);
        } finally {
          setLoadingMore(false);
        }
      },
      { rootMargin: "600px" }, // start loading a bit before the bottom is on screen
    );
    observer.observe(bottom);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, posts]);

  // copies the changes into one post of the feed
  const updatePost = (postId, changes) => {
    setPosts((current) =>
      current.map((p) => {
        if (p.post_id !== postId) return p;
        return { ...p, ...changes };
      }),
    );
  };

  // the newest vote request of each post: { postId: requestNumber }
  // so an older answer from the backend doesn't overwrite a newer click
  const voteRequests = useRef({});

  const handleVote = async (postId, value) => {
    const oldPost = posts.find((p) => p.post_id === postId);
    const oldVote = oldPost.user_vote ?? 0;

    let requestNumber = 1;
    if (voteRequests.current[postId]) {
      requestNumber = voteRequests.current[postId] + 1;
    }
    voteRequests.current[postId] = requestNumber;

    // change the arrows and the score right away, the backend checks it after
    updatePost(postId, { user_vote: value, score: oldPost.score - oldVote + value });

    try {
      const result = await votePost(postId, value);
      // a newer click is on its way: its answer will be the right one
      if (voteRequests.current[postId] !== requestNumber) return;
      // show the backend's numbers (someone else may have voted meanwhile)
      updatePost(postId, { user_vote: result.user_vote, score: result.score });
    } catch (err) {
      if (voteRequests.current[postId] === requestNumber) {
        // the vote didn't go through: put the post back how it was
        updatePost(postId, { user_vote: oldPost.user_vote, score: oldPost.score });
      }
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth("login");
        return;
      }
      // shown in the same spot as delete errors, e.g. "You are suspended from t/gaming ..."
      setDeleteError(err.message);
    }
  };

  const handleJoin = async (communityId) => {
    try {
      await joinCommunity(communityId);
      await reloadJoined(); // updates the left nav and every post card of that community
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth("login");
        return;
      }
      console.error(err);
    }
  };

  // the author deleted their post from its ... menu (PostCard's dialog already asked to confirm)
  const handleDelete = async (postId) => {
    setDeleteError("");
    try {
      await deletePost(postId);
      setPosts((current) => current.filter((p) => p.post_id !== postId));
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth("login");
        return;
      }
      setDeleteError(err.message);
    }
  };

  // Hot keeps the feed's recommended order, New and Top re-order the loaded posts
  let sortedPosts = posts;
  if (sortBy === "New") {
    sortedPosts = [...posts].sort(
      (a, b) => new Date(b.date_of_publish) - new Date(a.date_of_publish),
    );
  }
  if (sortBy === "Top") {
    sortedPosts = [...posts].sort((a, b) => b.score - a.score);
  }

  return (
    <div className="home">
      <div className="home-left">
        {currentUser ? (
          <LeftNav active="home" />
        ) : (
          <LoginPanel onOpenAuth={onOpenAuth} />
        )}
      </div>
      <main className="home-center">
        <div className="home-feed">
          <SortTabs selected={sortBy} onSelect={setSortBy} />

          {loading && <p>Loading…</p>}
          {error && <p>Couldn't load the feed.</p>}
          {deleteError && <p className="feed-error" role="alert">{deleteError}</p>}
          {!loading && !error && posts.length === 0 && <p>No posts yet.</p>}

          {sortedPosts.map((p) => (
            <PostCard
              key={p.post_id}
              post={p}
              currentUserId={currentUser?.user_id}
              onVote={handleVote}
              onJoin={handleJoin}
              onDelete={handleDelete}
              isJoined={isJoined(p.community.community_id)}
              onReport={(targetPost) => {
                if (!currentUser) {
                  onOpenAuth("login");
                  return;
                }
                setReportingPost(targetPost);
              }}
            />
          ))}

          <div ref={feedBottom} />
          {loadingMore && <p>Loading more…</p>}
          {moreError && <p>Couldn't load more posts.</p>}
          {!loading && !error && !hasMore && posts.length > 0 && <p>You've reached the end.</p>}
        </div>
        <Sidebar />
      </main>

      {reportingPost && (
        <ReportCommentModal
          targetType="post"
          postId={reportingPost.post_id}
          post={reportingPost}
          onClose={() => setReportingPost(null)}
          onAuthRequired={onOpenAuth}
        />
      )}
    </div>
  );
}
