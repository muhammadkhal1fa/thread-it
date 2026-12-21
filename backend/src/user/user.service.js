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
  const allowedFields = ['displayname', 'dob', 'pfp', 'email'];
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

const getPasswordHash = async (userId) => {
  const { rows } = await db.query(
    `SELECT password_hash
     FROM users
     WHERE user_id = $1`,
    [userId],
  );
  return rows[0]?.password_hash || null;
};

const updatePasswordHash = async (userId, passwordHash) => {
  const { rowCount } = await db.query(
    `UPDATE users
     SET password_hash = $1
     WHERE user_id = $2`,
    [passwordHash, userId],
  );
  return rowCount > 0;
};

const deleteUser = async (userId) => {
  const { rows } = await db.query(
    `DELETE FROM users
     WHERE user_id = $1
     RETURNING user_id, pfp`,
    [userId],
  );
  if (rows[0]) {
    await db.query(
      `DELETE FROM session
       WHERE sess->>'userId' = $1`,
      [String(userId)],
    );
  }
  return rows[0] || null;
};

module.exports = {
  deleteUser,
  getOwnProfile,
  getPasswordHash,
  getPublicProfile,
  updatePasswordHash,
  updateProfile,
};