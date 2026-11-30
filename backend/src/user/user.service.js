const db = require('../config/db');

const getPublicProfile = async (userId) => {
  const { rows } = await db.query(
    `SELECT user_id, username, displayname, pfp, karma, contributions,
            posts, comments, created_at
     FROM users
     WHERE user_id = $1`,
    [userId],
  );
  return rows[0] || null;
};

const getOwnProfile = async (userId) => {
  const { rows } = await db.query(
    `SELECT user_id, email, username, displayname, dob, pfp, karma,
            contributions, posts, comments, role, created_at
     FROM users
     WHERE user_id = $1`,
    [userId],
  );
  return rows[0] || null;
};

const updateProfile = async (userId, updates) => {
  const allowedFields = ['displayname', 'dob', 'pfp'];
  const setClauses = [];
  const values = [];

  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) {
      values.push(updates[field]);
      setClauses.push(`${field} = $${values.length}`);
    }
  });

  if (setClauses.length === 0) {
    return getOwnProfile(userId);
  }

  values.push(userId);
  const {rows} = await db.query(
    `UPDATE users
     SET ${setClauses.join(', ')}
     WHERE user_id = $${values.length}
     RETURNING user_id, email, username, displayname, dob, pfp, karma,
               contributions, posts, comments, role, created_at`,
    values,
  );
  return rows[0] || null;
};

module.exports = {
  getPublicProfile,
  getOwnProfile,
  updateProfile,
};