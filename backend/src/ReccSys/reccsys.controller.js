const reccService = require("./reccsys.service");
const postService = require("../posts/post.service");

// python sends at most this many recommendations (see Recommender/embed_service.py)
const MAX_RECOMMENDATIONS = 100;

//GET /recommendations/feed?limit=25&exclude=4,8,15
//exclude = posts the page already shows, so the next page only has new ones
const feed = async (req, res) => {
  try {
    const userId = req.session.userId ?? null; //logged out then null
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);

    let shownIds = [];
    if (req.query.exclude) {
      shownIds = req.query.exclude
        .split(",")
        .map(Number)
        .filter((id) => Number.isInteger(id));
    }

    //personalized posts from python (hot as backup)
    //ask for as many as python allows, then skip the ones already shown
    const recs = await reccService
      .getFeed(userId, MAX_RECOMMENDATIONS)
      .catch((err) => {
        console.error("Recommender unavailable:", err.message);
        return [];
      });
    const newRecIds = recs
      .map((r) => r.post_id) //only keep ids
      .filter((id) => !shownIds.includes(id))
      .slice(0, limit);
    let posts = await postService.getPostsByIds(newRecIds, userId);

    //hot posts from the users joined communities
    if (userId && posts.length < limit) {
      const have = shownIds.concat(posts.map((p) => p.post_id));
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
      const have = shownIds.concat(posts.map((p) => p.post_id));
      const extra = await postService.getHotPosts(
        userId,
        limit - posts.length,
        have,
        false,
      );
      posts = posts.concat(extra);
    }

    //a full page means there may be more, a short one means we ran out
    return res.status(200).json({ posts, has_more: posts.length === limit });
  } catch (err) {
    console.error("Error loading feed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { feed };
