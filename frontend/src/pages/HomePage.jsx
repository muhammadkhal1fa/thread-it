import { useEffect, useState } from "react";
import LoginPanel from "../components/LoginPanel.jsx";
import LeftNav from "../components/LeftNav.jsx";
import SortTabs from "../components/SortTabs.jsx";
import Sidebar from "../components/Sidebar.jsx";
import PostCard from "../components/PostCard.jsx";
import { joinCommunity, NOT_LOGGED_IN } from "../api/community.js";
import { useJoinedCommunities } from "../joinedCommunities.js";
import { deletePost } from "../api/post.js";
import "./HomePage.css";

export default function HomePage({ currentUser, onOpenAuth }) {
  const [posts, setPosts] = useState([]); //either contains posts or doenst
  const [loading, setLoading] = useState(true); //start in waiting state
  const [error, setError] = useState(false); //start with no error
  const { isJoined, reloadJoined } = useJoinedCommunities(); // shared list of joined communities

  // runs once when the page opens
  useEffect(() => {
    const loadFeed = async () => {
      try {
        const res = await fetch("/api/recommendations/feed");
        if (!res.ok) throw new Error("Feed request failed");
        const data = await res.json();
        setPosts(data.posts);
      } catch (err) {
        console.error(err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    loadFeed();
  }, []); //run once when the page opens

  const handleVote = async (postId, value) => {
    const res = await fetch(`/api/posts/${postId}/vote`, {
      method: value === 0 ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: value === 0 ? undefined : JSON.stringify({ value }),
    });

    if (res.status === 401) {
      onOpenAuth("login");
      return;
    }
    if (!res.ok) return;

    // update only the voted post: new vote + new score
    setPosts(
      posts.map((p) => {
        if (p.post_id !== postId) return p;
        const oldVote = p.user_vote ?? 0;
        return { ...p, user_vote: value, score: p.score - oldVote + value };
      }),
    );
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

  // the author deleted their post from its ... menu (PostCard already asked to confirm)
  const handleDelete = async (postId) => {
    try {
      await deletePost(postId);
      setPosts(posts.filter((p) => p.post_id !== postId));
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth("login");
        return;
      }
      window.alert(err.message);
    }
  };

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
          <SortTabs />

          {loading && <p>Loading…</p>}
          {error && <p>Couldn't load the feed.</p>}
          {!loading && !error && posts.length === 0 && <p>No posts yet.</p>}

          {posts.map((p) => (
            <PostCard
              key={p.post_id}
              post={p}
              onVote={handleVote}
              onJoin={handleJoin}
              onDelete={handleDelete}
              isJoined={isJoined(p.community.community_id)}
            />
          ))}
        </div>
        <Sidebar />
      </main>
    </div>
  );
}
