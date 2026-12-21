const pool = require("../../config/db");

function createAssistantRepository(options = {}) {
  const db = options.db || pool;

  async function getPostForSummary(postId, viewerId = null) {
    const result = await db.query(
      `SELECT
         p.post_id,
         p.title,
         p.body,
         p.flair,
         p.tag,
         p.upvotes,
         p.downvotes,
         p.comment_count,
         p.date_of_publish,
         p.updated_at,
         p.is_removed,
         cm.community_id,
         cm.name AS community_name,
         cm.visibility,
         u.username AS author_username,
         (
           SELECT COUNT(*)::int
           FROM post_media pm
           WHERE pm.post_id = p.post_id AND pm.kind = 'image'
         ) AS image_count,
         (
           SELECT COUNT(*)::int
           FROM post_media pm
           WHERE pm.post_id = p.post_id AND pm.kind = 'video'
         ) AS video_count,
         (
           cm.visibility = 'public'
           OR EXISTS (
             SELECT 1
             FROM community_members m
             WHERE m.community_id = cm.community_id
               AND m.user_id = $2
           )
         ) AS can_view
       FROM posts p
       JOIN communities cm ON cm.community_id = p.community_id
       LEFT JOIN users u ON u.user_id = p.author_id
       WHERE p.post_id = $1`,
      [postId, viewerId ?? null]
    );

    const row = result.rows[0];
    if (!row) return null;

    return {
      postId: Number(row.post_id),
      title: row.title,
      body: row.body,
      flair: row.flair,
      tag: Number(row.tag || 0),
      upvotes: Number(row.upvotes || 0),
      downvotes: Number(row.downvotes || 0),
      score: Number(row.upvotes || 0) - Number(row.downvotes || 0),
      commentCount: Number(row.comment_count || 0),
      dateOfPublish: row.date_of_publish,
      updatedAt: row.updated_at,
      isRemoved: Boolean(row.is_removed),
      communityId: Number(row.community_id),
      communityName: row.community_name,
      visibility: row.visibility,
      authorUsername: row.author_username,
      imageCount: Number(row.image_count || 0),
      videoCount: Number(row.video_count || 0),
      canView: Boolean(row.can_view),
    };
  }

  async function getTopCommentsForSummary(postId, limit = 8) {
    const result = await db.query(
      `SELECT
         c.comment_id,
         c.body,
         u.username AS author_username,
         (
           SELECT COALESCE(SUM(v.vote_type), 0)::int
           FROM comment_votes v
           WHERE v.post_id = c.post_id AND v.comment_id = c.comment_id
         ) AS score
       FROM comments c
       LEFT JOIN users u ON u.user_id = c.author_id
       WHERE c.post_id = $1
         AND c.is_deleted = FALSE
         AND c.is_removed = FALSE
       ORDER BY score DESC, c.created_at ASC
       LIMIT $2`,
      [postId, limit]
    );

    return result.rows.map((row) => ({
      commentId: Number(row.comment_id),
      authorUsername: row.author_username,
      body: String(row.body || "").slice(0, 500),
      score: Number(row.score || 0),
    }));
  }

  return {
    getPostForSummary,
    getTopCommentsForSummary,
  };
}

module.exports = createAssistantRepository;
