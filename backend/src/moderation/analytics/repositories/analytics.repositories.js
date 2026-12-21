/**
 * Analytics Repository
 *
 * Responsible for retrieving community-specific
 * analytics data from PostgreSQL.
 *
 * Database access only. No statistical calculations
 * or HTTP handling belong here.
 */
const pool = require("../../../config/db");

function createAnalyticsRepository() {
  if (!pool || typeof pool.query !== "function") {
    throw new Error("A valid PostgreSQL connection pool is required.");
  }

  /**
   * 0. Retrieve user info and the communities they can moderate.
   *    Platform admins can inspect all communities; otherwise
   *    creators and community moderators are included.
   */
  async function getModeratedCommunities(userId) {
    const userResult = await pool.query(
      `
        SELECT
          user_id AS "userId",
          username,
          displayname,
          role
        FROM users
        WHERE user_id = $1;
      `,
      [userId]
    );

    const user = userResult.rows[0] || null;
    if (!user) {
      return { user: null, communities: [] };
    }

    const isPlatformAdmin = user.role === "admin";
    const communitiesQuery = isPlatformAdmin
      ? `
          SELECT
            c.community_id AS "communityId",
            c.name,
            c.visibility,
            (
              SELECT COUNT(*)::int
              FROM community_members cm
              WHERE cm.community_id = c.community_id
            ) AS "memberCount"
          FROM communities c
          ORDER BY c.community_id ASC;
        `
      : `
          SELECT DISTINCT
            c.community_id AS "communityId",
            c.name,
            c.visibility,
            (
              SELECT COUNT(*)::int
              FROM community_members cm_all
              WHERE cm_all.community_id = c.community_id
            ) AS "memberCount"
          FROM communities c
          LEFT JOIN community_members cm
            ON cm.community_id = c.community_id
           AND cm.user_id = $1
          WHERE c.creator_id = $1
             OR cm.role = 'moderator'
          ORDER BY c.community_id ASC;
        `;

    const communitiesResult = isPlatformAdmin
      ? await pool.query(communitiesQuery)
      : await pool.query(communitiesQuery, [userId]);

    return {
      user,
      communities: communitiesResult.rows
    };
  }

  /**
   * 1. Retrieve dashboard KPI counts (optionally filtered by date window).
   */
  async function getOverviewCounts(communityId, startDate = null, endDate = null) {
    const hasWindow = Boolean(startDate && endDate);

    const query = `
      SELECT
        (
          SELECT COUNT(*)::int
          FROM posts p
          WHERE ($1::int IS NULL OR p.community_id = $1)
            AND p.is_removed = FALSE
            AND (
              $2::date IS NULL
              OR (
                p.date_of_publish >= $2::date
                AND p.date_of_publish < ($3::date + INTERVAL '1 day')
              )
            )
        ) AS "totalPosts",

        (
          SELECT COUNT(*)::int
          FROM comments c
          JOIN posts p
            ON p.post_id = c.post_id
          WHERE ($1::int IS NULL OR p.community_id = $1)
            AND p.is_removed = FALSE
            AND c.is_deleted = FALSE
            AND c.is_removed = FALSE
            AND (
              $2::date IS NULL
              OR (
                c.created_at >= $2::date
                AND c.created_at < ($3::date + INTERVAL '1 day')
              )
            )
        ) AS "totalComments",

        (
          SELECT COALESCE(SUM(p.upvotes), 0)::int
          FROM posts p
          WHERE ($1::int IS NULL OR p.community_id = $1)
            AND p.is_removed = FALSE
            AND (
              $2::date IS NULL
              OR (
                p.date_of_publish >= $2::date
                AND p.date_of_publish < ($3::date + INTERVAL '1 day')
              )
            )
        ) AS "totalUpvotes",

        (
          SELECT COALESCE(SUM(p.downvotes), 0)::int
          FROM posts p
          WHERE ($1::int IS NULL OR p.community_id = $1)
            AND p.is_removed = FALSE
            AND (
              $2::date IS NULL
              OR (
                p.date_of_publish >= $2::date
                AND p.date_of_publish < ($3::date + INTERVAL '1 day')
              )
            )
        ) AS "totalDownvotes",

        (
          SELECT COUNT(*)::int
          FROM posts p
          JOIN post_topic_classifications ptc
            ON ptc.post_id = p.post_id
          WHERE ($1::int IS NULL OR p.community_id = $1)
            AND p.is_removed = FALSE
            AND ptc.classification_status = 'completed'
            AND (
              $2::date IS NULL
              OR (
                p.date_of_publish >= $2::date
                AND p.date_of_publish < ($3::date + INTERVAL '1 day')
              )
            )
        ) AS "classifiedPosts",

        CASE
          WHEN $1::int IS NULL THEN (SELECT COUNT(*)::int FROM users)
          ELSE (SELECT COUNT(*)::int FROM community_members cm WHERE cm.community_id = $1)
        END AS "totalMembers";
    `;

    const result = await pool.query(query, [
      communityId,
      hasWindow ? startDate : null,
      hasWindow ? endDate : null
    ]);

    return result.rows[0];
  }

  /**
   * 2. Retrieve post and comment activity (with post vote counts for tooltips).
   */
  async function getActivityEvents(communityId, startDate, endDate) {
    const query = `
      SELECT
        'post' AS type,
        p.date_of_publish AS "createdAt",
        p.upvotes,
        p.downvotes
      FROM posts p
      WHERE ($1::int IS NULL OR p.community_id = $1)
        AND p.is_removed = FALSE
        AND p.date_of_publish >= $2::date
        AND p.date_of_publish < ($3::date + INTERVAL '1 day')

      UNION ALL

      SELECT
        'comment' AS type,
        c.created_at AS "createdAt",
        0 AS upvotes,
        0 AS downvotes
      FROM comments c
      JOIN posts p
        ON p.post_id = c.post_id
      WHERE ($1::int IS NULL OR p.community_id = $1)
        AND p.is_removed = FALSE
        AND c.is_deleted = FALSE
        AND c.is_removed = FALSE
        AND c.created_at >= $2::date
        AND c.created_at < ($3::date + INTERVAL '1 day')

      ORDER BY "createdAt" ASC;
    `;

    const result = await pool.query(query, [communityId, startDate, endDate]);
    return result.rows;
  }

  /**
   * 3. Retrieve completed topic classifications (optionally filtered by date).
   */
  async function getTopicAssignments(communityId, startDate = null, endDate = null) {
    const hasWindow = Boolean(startDate && endDate);

    const query = `
      SELECT
        pt.post_id AS "postId",
        pt.topic_id AS "topicId",
        t.name AS "topicName",
        pt.confidence::float AS confidence
      FROM post_topics pt
      JOIN posts p
        ON p.post_id = pt.post_id
      JOIN post_topic_classifications ptc
        ON ptc.post_id = pt.post_id
      JOIN topics t
        ON t.topic_id = pt.topic_id
      WHERE ($1::int IS NULL OR p.community_id = $1)
        AND p.is_removed = FALSE
        AND ptc.classification_status = 'completed'
        AND t.is_active = TRUE
        AND (
          $2::date IS NULL
          OR (
            p.date_of_publish >= $2::date
            AND p.date_of_publish < ($3::date + INTERVAL '1 day')
          )
        )
      ORDER BY t.name ASC;
    `;

    const result = await pool.query(query, [
      communityId,
      hasWindow ? startDate : null,
      hasWindow ? endDate : null
    ]);

    return result.rows;
  }

  return {
    getModeratedCommunities,
    getOverviewCounts,
    getActivityEvents,
    getTopicAssignments
  };
}

module.exports = createAnalyticsRepository;
