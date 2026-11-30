const pool = require("../config/db");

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

    // Automatically add the creator as a member of the new community
    await client.query(
      `INSERT INTO community_members (user_id, community_id)
       VALUES ($1, $2)`,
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
  const result = await pool.query(
    `SELECT * FROM communities WHERE community_id = $1`,
    [communityId],
  );
  return result.rows[0] || null;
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
  return result.rowCount > 0;
};

const deleteCommunity = async (communityId) => {
  const result = await pool.query(
    `DELETE FROM communities WHERE community_id = $1 RETURNING community_id`,
    [communityId],
  );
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

// sets a member's role to 'member' or 'moderator' returns false if they aren't a member
const setMemberRole = async (userId, communityId, role) => {
  const result = await pool.query(
    `UPDATE community_members SET role = $1 WHERE user_id = $2 AND community_id = $3`,
    [role, userId, communityId],
  );
  return result.rowCount > 0;
};

const listModerators = async (communityId) => {
  const result = await pool.query(
    `SELECT u.user_id, u.username, u.displayname
     FROM community_members m JOIN users u ON u.user_id = m.user_id
     WHERE m.community_id = $1 AND m.role = 'moderator'
     ORDER BY m.joined_at`,
    [communityId],
  );
  return result.rows;
};


module.exports = {
  createCommunity,
  setMemberRole,
  listModerators,
  getCommunityById,
  isMember,
  isModerator,
  updateCommunity,
  joinCommunity,
  leaveCommunity,
  deleteCommunity,
};
