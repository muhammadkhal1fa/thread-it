const pool = require('../config/db');

const createCommunity = async ({ creatorId, name, description, visibility = 'public', rules }) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const communityRes = await client.query(
      `INSERT INTO communities (creator_id, name, description, visibility, rules)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [creatorId, name, description ?? null, visibility, rules ?? null]
    );
    const community = communityRes.rows[0];

    // Automatically add the creator as a member of the new community
    await client.query(
      `INSERT INTO community_members (user_id, community_id)
       VALUES ($1, $2)`,
      [creatorId, community.community_id]
    );

    await client.query('COMMIT');
    return community;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const getCommunityById = async (communityId) => {
  const result = await pool.query(
    `SELECT * FROM communities WHERE community_id = $1`,
    [communityId]
  );
  return result.rows[0] || null;
};

const updateCommunity = async (communityId, updates) => {
  const allowedFields = ['description', 'visibility', 'rules'];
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
     SET ${setClauses.join(', ')}
     WHERE community_id = $${values.length}
     RETURNING *`,
    values
  );
  return result.rows[0] || null;
};

const deleteCommunity = async (communityId) => {
  const result = await pool.query(
    `DELETE FROM communities WHERE community_id = $1 RETURNING community_id`,
    [communityId]
  );
  return result.rowCount > 0;
};

module.exports = {
  createCommunity,
  getCommunityById,
  updateCommunity,
  deleteCommunity,
};