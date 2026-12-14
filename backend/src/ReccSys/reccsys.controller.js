const reccService = require("./reccsys.service");
const postService = require("../posts/post.service");

//GET /recommendations/feed?limit=25
const feed = async (req, res) => {
  try {
    const userId = req.session.userId ?? null; //logged out then null
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);

    //personalized posts from python (hot as backup)
    const recs = await reccService.getFeed(userId, limit).catch((err) => {
      console.error("Recommender unavailable:", err.message);
      return [];
    });
    let posts = await postService.getPostsByIds(
      recs.map((r) => r.post_id), //only keep ids
      userId,
    );

    //hot posts from the users joined communities
    if (userId && posts.length < limit) {
      const have = posts.map((p) => p.post_id);
      const extra = await postService.getHotPosts(
        userId,
        limit - posts.length,
        have,
        true,
      );
      posts = posts.concat(extra);
    }

    //hot posts from everywhere if still not full
    if (posts.length < limit) {
      const have = posts.map((p) => p.post_id);
      const extra = await postService.getHotPosts(
        userId,
        limit - posts.length,
        have,
        false,
      );
      posts = posts.concat(extra);
    }

    return res.status(200).json({ posts });
  } catch (err) {
    console.error("Error loading feed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { feed };
