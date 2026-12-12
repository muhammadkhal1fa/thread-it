import { useState } from "react";
import PostCard from "./PostCard.jsx";

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const mockPosts = [
  {
    // 1. plain text post, neutral vote, big numbers
    post_id: 1,
    title: "Text-only post: checks the 3-line body clamp",
    body: "This sentence repeats to fill more than three lines. ".repeat(12),
    image: null,
    video: null,
    score: 6000,
    comment_count: 367,
    user_vote: 0,
    tags: 0,
    flair: null,
    date_of_publish: hoursAgo(0.2),
    community: { community_id: 1, name: "webdev" },
  },
  {
    // 2. image + flair, upvoted
    post_id: 2,
    title: "Image post with flair, upvoted",
    body: "Hidden because the post has media",
    image: "https://picsum.photos/seed/thread1/800/500",
    video: null,
    score: 1280,
    comment_count: 7,
    user_vote: 1,
    tags: 0,
    flair: "DISCUSSION",
    date_of_publish: hoursAgo(5),
    community: { community_id: 2, name: "pics" },
  },
  {
    // 3. Arabic text, downvoted, negative score
    post_id: 3,
    title: "عنوان عربي لاختبار الاتجاه",
    body: "نص عربي قصير للتأكد من أن dir=auto يعمل بشكل صحيح.",
    image: null,
    video: null,
    score: -3,
    comment_count: 0,
    user_vote: -1,
    tags: 0,
    flair: "نقاش",
    date_of_publish: hoursAgo(30),
    community: { community_id: 3, name: "egypt" },
  },
  {
    // 4. spoiler text post
    post_id: 4,
    title: "Spoiler text post: body should be blurred",
    body: "The ending reveal: everyone was the same person all along.",
    image: null,
    video: null,
    score: 42,
    comment_count: 12,
    user_vote: 0,
    tags: 1,
    flair: null,
    date_of_publish: hoursAgo(72),
    community: { community_id: 4, name: "movies" },
  },
  {
    // 5. spoiler image + flair (both badges in one row)
    post_id: 5,
    title: "Spoiler image with flair",
    body: null,
    image: "https://picsum.photos/seed/thread2/800/600",
    video: null,
    score: 2100000,
    comment_count: 15400,
    user_vote: 0,
    tags: 1,
    flair: "Episode 9",
    date_of_publish: hoursAgo(24 * 40),
    community: { community_id: 5, name: "television" },
  },
  {
    // 6. video post
    post_id: 6,
    title: "Video post",
    body: null,
    image: null,
    video:
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    score: 999,
    comment_count: 1,
    user_vote: 0,
    tags: 0,
    flair: null,
    date_of_publish: hoursAgo(24 * 400),
    community: { community_id: 6, name: "videos" },
  },
  {
    // 7. title only (no body, no media, no tags)
    post_id: 7,
    title: "Title-only post: no body, no media, no tags row should appear",
    body: null,
    image: null,
    video: null,
    score: 1,
    comment_count: 1,
    user_vote: 0,
    tags: 0,
    flair: null,
    date_of_publish: hoursAgo(2),
    community: { community_id: 7, name: "askthreadit" },
  },
];

export default function Playground() {
  const [posts, setPosts] = useState(mockPosts);

  // fake onVote: same as the real one later, minus the fetch
  const handleVote = (postId, value) => {
    setPosts(
      posts.map((p) => (p.post_id === postId ? { ...p, user_vote: value } : p)),
    );
  };

  return (
    <div style={{ padding: 24, maxWidth: 780 }}>
      {posts.map((p) => (
        <PostCard key={p.post_id} post={p} onVote={handleVote} />
      ))}
    </div>
  );
}
