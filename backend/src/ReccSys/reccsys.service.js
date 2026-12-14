// talks to the Python recommender service
const BASE_URL = process.env.RECOMMENDER_URL;

//call Python, fail fast, throw on errors
const callRecommender = async (path, options = {}) => {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options, // spread copies everything from options into the object
    signal: AbortSignal.timeout(5000), // give up after 5s if Python is slow or down
  });
  if (!res.ok) throw new Error(`Recommender ${res.status} on ${path}`);
  return res.json();
};

// personalized post ids in ranked order ([] for new or loggedout users)
const getFeed = (userId, limit = 25) => {
  const params = new URLSearchParams({ limit });
  if (userId) params.set("user_id", userId);
  return callRecommender(`/feed?${params}`);
};

// embed one post
const embedPost = (postId) => {
  callRecommender(`/posts/${postId}/embed`, { method: "POST" }).catch((err) =>
    console.error("embedPost failed:", err.message),
  );
};

module.exports = { getFeed, embedPost };
