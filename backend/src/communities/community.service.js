const pool = require("../config/db");
const redis = require('../config/cache');

const createCommunity = async ({
  creatorId,
  name,
  description,
  category,
  visibility = "public",
  rules,
}) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const communityRes = await client.query(
      `INSERT INTO communities (creator_id, name, description, category, visibility, rules)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        creatorId,
        name,
        description ?? null,
        category ?? null,
        visibility,
        rules ?? null,
      ],
    );
    const community = communityRes.rows[0];

    // Automatically add the creator as a moderator of the new community
    await client.query(
      `INSERT INTO community_members (user_id, community_id, role)
       VALUES ($1, $2, 'moderator')`,
      [creatorId, community.community_id],
    );

    await client.query("COMMIT");
    return community;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

const getCommunityById = async (communityId) => {
  return redis.cached(`community:${communityId}`, 60, async () => {
    const result = await pool.query(
      `SELECT * FROM communities WHERE community_id = $1`,
      [communityId],
    );
    return result.rows[0] || null;
  });
};

const isMember = async (userId, communityId) => {
  if (!userId) return false;
  const result = await pool.query(
    `SELECT 1 FROM community_members WHERE user_id = $1 AND community_id = $2`,
    [userId, communityId],
  );
  return result.rows.length > 0;
};

const updateCommunity = async (communityId, updates) => {
  const allowedFields = [
    "name",
    "description",
    "category",
    "visibility",
    "rules",
  ];
  const setClauses = [];
  const values = [];

  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) {
      values.push(updates[field]);
      setClauses.push(`${field} = $${values.length}`);
    }
  });

  if (setClauses.length === 0) {
    return getCommunityById(communityId);
  }

  values.push(communityId);
  const result = await pool.query(
    `UPDATE communities
     SET ${setClauses.join(", ")}
     WHERE community_id = $${values.length}
     RETURNING *`,
    values,
  );
  await redis.invalidate(`community:${communityId}`);
  return result.rows[0] || null;
};

// saves a new image / banner key (or null to remove it); column is 'image' or 'banner_image'
const setCommunityImage = async (communityId, column, key) => {
  if (column !== 'image' && column !== 'banner_image') {
    throw new Error(`Unknown community image column: ${column}`);
  }
  const result = await pool.query(
    `UPDATE communities SET ${column} = $1 WHERE community_id = $2 RETURNING *`,
    [key, communityId],
  );
  await redis.invalidate(`community:${communityId}`);
  // the popular box on the home page shows the image too
  await redis.invalidatePattern('popular_communities:*');
  return result.rows[0] || null;
};

const joinCommunity = async (userId, communityId) => {
  await pool.query(
    `INSERT INTO community_members (user_id, community_id)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, communityId],
  );
};

// returns false if the user wasnt a member
const leaveCommunity = async (userId, communityId) => {
  const result = await pool.query(
    `DELETE FROM community_members WHERE user_id = $1 AND community_id = $2`,
    [userId, communityId],
  );
  await redis.invalidate(`community_moderators:${communityId}`);
  return result.rowCount > 0;
};

const deleteCommunity = async (communityId) => {
  const result = await pool.query(
    `DELETE FROM communities WHERE community_id = $1 RETURNING community_id`,
    [communityId],
  );
  await redis.invalidatePattern(`community_posts:${communityId}:*`);
  await redis.invalidate(`community:${communityId}` );
  await redis.invalidate(`community_moderators:${communityId}`);
  await redis.invalidate(`community_rules:${communityId}`);
  return result.rowCount > 0;
};

const isModerator = async (userId, communityId) => {
  if (!userId) return false;
  const result = await pool.query(
    `SELECT 1 FROM communities WHERE community_id = $1 AND creator_id = $2
     UNION
     SELECT 1 FROM community_members WHERE community_id = $1 AND user_id = $2 AND role = 'moderator'
     UNION
     SELECT 1 FROM users WHERE user_id = $2 AND role = 'admin'`,
    [communityId, userId],
  );
  return result.rows.length > 0;
};

// the community's numbers for the last 7 days, counted from the real tables
// visitors: different logged in users who opened one of its posts
// contributions: new posts + new comments in it
const getWeeklyStats = async (communityId) => {
  return redis.cached(`community_weekly:${communityId}`, 300, async () => {
    const visitors = await pool.query(
      `SELECT COUNT(DISTINCT post_views.user_id)::int AS count
       FROM post_views
       JOIN posts ON posts.post_id = post_views.post_id
       WHERE posts.community_id = $1
         AND post_views.viewed_at > NOW() - INTERVAL '7 days'`,
      [communityId],
    );

    const posts = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM posts
       WHERE community_id = $1
         AND date_of_publish > NOW() - INTERVAL '7 days'`,
      [communityId],
    );

    const comments = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM comments
       JOIN posts ON posts.post_id = comments.post_id
       WHERE posts.community_id = $1
         AND comments.created_at > NOW() - INTERVAL '7 days'`,
      [communityId],
    );

    return {
      weekly_visitors: visitors.rows[0].count,
      weekly_contributions: posts.rows[0].count + comments.rows[0].count,
    };
  });
};

const listCommunityRules = async (communityId) => {
  return redis.cached(`community_rules:${communityId}`, 300, async () => {
    const result = await pool.query(
      `SELECT rule_id, community_id, title, description, position, created_at, updated_at
       FROM community_rules
       WHERE community_id = $1
       ORDER BY position ASC, rule_id ASC`,
      [communityId],
    );
    return result.rows;
  });
};

const createCommunityRule = async (communityId, { title, description, position }) => {
  const result = await pool.query(
    `INSERT INTO community_rules (community_id, title, description, position)
     VALUES ($1, $2, $3, $4)
     RETURNING rule_id, community_id, title, description, position, created_at, updated_at`,
    [communityId, title, description ?? null, position ?? 0],
  );
  await redis.invalidate(`community_rules:${communityId}`);
  return result.rows[0];
};

const updateCommunityRule = async (communityId, ruleId, updates) => {
  const allowedFields = ["title", "description", "position"];
  const setClauses = [];
  const values = [];

  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) {
      values.push(updates[field]);
      setClauses.push(`${field} = $${values.length}`);
    }
  });

  setClauses.push(`updated_at = NOW()`);
  values.push(communityId, ruleId);
  const result = await pool.query(
    `UPDATE community_rules
     SET ${setClauses.join(", ")}
     WHERE community_id = $${values.length - 1} AND rule_id = $${values.length}
     RETURNING rule_id, community_id, title, description, position, created_at, updated_at`,
    values,
  );
  await redis.invalidate(`community_rules:${communityId}`);
  return result.rows[0] || null;
};

const deleteCommunityRule = async (communityId, ruleId) => {
  const result = await pool.query(
    `DELETE FROM community_rules
     WHERE community_id = $1 AND rule_id = $2
     RETURNING rule_id`,
    [communityId, ruleId],
  );
  await redis.invalidate(`community_rules:${communityId}`);
  return result.rowCount > 0;
};


// sets a member's role to 'member' or 'moderator' returns false if they aren't a member
const setMemberRole = async (userId, communityId, role) => {
  const result = await pool.query(
    `UPDATE community_members SET role = $1 WHERE user_id = $2 AND community_id = $3`,
    [role, userId, communityId],
  );
  await redis.invalidate(`community_moderators:${communityId}`);
  return result.rowCount > 0;
};

const listModerators = async (communityId) => {
  return redis.cached(`community_moderators:${communityId}`, 300, async () => {
    const result = await pool.query(
      `SELECT u.user_id, u.username, u.displayname
       FROM community_members m JOIN users u ON u.user_id = m.user_id
       WHERE m.community_id = $1 AND m.role = 'moderator'
       ORDER BY m.joined_at`,
      [communityId],
    );
    return result.rows;
  });
};


// everyone in the community with their role ('member' or 'moderator'), moderators first, then by join date
// not cached: joining and leaving change it all the time
const listMembers = async (communityId) => {
  const result = await pool.query(
    `SELECT u.user_id, u.username, u.displayname, m.role, m.joined_at
     FROM community_members m JOIN users u ON u.user_id = m.user_id
     WHERE m.community_id = $1
     ORDER BY m.role = 'moderator' DESC, m.joined_at`,
    [communityId],
  );
  return result.rows;
};

const requestToJoin = async (userId, communityId) => {
  await pool.query(
    `INSERT INTO community_join_requests (user_id, community_id)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, communityId],
  );
};

const hasJoinRequest = async (userId, communityId) => {
  if (!userId) return false;
  const result = await pool.query(
    `SELECT 1 FROM community_join_requests WHERE user_id = $1 AND community_id = $2`,
    [userId, communityId],
  );
  return result.rows.length > 0;
};

const listJoinRequests = async (communityId) => {
  const result = await pool.query(
    `SELECT u.user_id, u.username, u.displayname, r.requested_at
     FROM community_join_requests r JOIN users u ON u.user_id = r.user_id
     WHERE r.community_id = $1
     ORDER BY r.requested_at`,
    [communityId],
  );
  return result.rows;
};

// moves the request into community_members. returns false if there was no request
const approveJoinRequest = async (userId, communityId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const deleted = await client.query(
      `DELETE FROM community_join_requests WHERE user_id = $1 AND community_id = $2`,
      [userId, communityId],
    );
    if (deleted.rowCount === 0) {
      await client.query("ROLLBACK");
      return false;
    }
    await client.query(
      `INSERT INTO community_members (user_id, community_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [userId, communityId],
    );
    await client.query("COMMIT");
    return true;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

// used for rejecting a request and for a user cancelling their own
const deleteJoinRequest = async (userId, communityId) => {
  const result = await pool.query(
    `DELETE FROM community_join_requests WHERE user_id = $1 AND community_id = $2`,
    [userId, communityId],
  );
  return result.rowCount > 0;
};


const listJoinedCommunities = async (userId) => {
  const result = await pool.query(
    `SELECT c.community_id, c.name, c.image, c.visibility
     FROM community_members m
     JOIN communities c ON c.community_id = m.community_id
     WHERE m.user_id = $1
     ORDER BY c.name`,
    [userId]
  );
  return result.rows;
};

// public communities with the most members, for the "Popular communities" box on the home page
// cached for 5 minutes, so a join / leave shows up in the counts within 5 minutes
const listPopularCommunities = async (limit) => {
  return redis.cached(`popular_communities:${limit}`, 300, async () => {
    const result = await pool.query(
      `SELECT c.community_id, c.name, c.image, COUNT(m.user_id)::int AS member_count
       FROM communities c
       LEFT JOIN community_members m ON m.community_id = c.community_id
       WHERE c.visibility = 'public'
       GROUP BY c.community_id
       ORDER BY member_count DESC, c.name
       LIMIT $1`,
      [limit],
    );
    return result.rows;
  });
};

module.exports = {
  createCommunity,
  listPopularCommunities,
  requestToJoin,
  hasJoinRequest,
  listJoinRequests,
  approveJoinRequest,
  deleteJoinRequest,
  setMemberRole,
  listModerators,
  listMembers,
  getCommunityById,
  getWeeklyStats,
  isMember,
  isModerator,
  updateCommunity,
  setCommunityImage,
  joinCommunity,
  leaveCommunity,
  deleteCommunity,
  listCommunityRules,
  createCommunityRule,
  updateCommunityRule,
  deleteCommunityRule,
  listJoinedCommunities,
};
