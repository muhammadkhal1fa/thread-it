const pool = require('../config/db');

// A suspension blocks the user while its status is 'active' and it has not run out yet.
// Nothing marks temporary suspensions as 'expired' when their end_date passes,
// so every query checks end_date itself.
//
// scope 'community' (made by a moderator) blocks the user only in community_id.
// scope 'platform' (made by an admin) blocks the user in every community.

const SUSPENSION_FIELDS = `
  user_suspensions.suspension_id,
  user_suspensions.scope,
  user_suspensions.community_id,
  communities.name AS community_name,
  user_suspensions.suspension_type,
  user_suspensions.end_date`;

const STILL_RUNNING = `
  user_suspensions.status = 'active'
  AND (user_suspensions.end_date IS NULL OR user_suspensions.end_date > NOW())`;

// the suspension stopping this user from taking part in a community, or null when there is none.
// a platform suspension counts everywhere. When several apply, the one that lasts longest wins
// (permanent ones have no end_date, so NULLS FIRST puts them first)
const getBlockingSuspension = async (userId, communityId) => {
  const { rows } = await pool.query(
    `SELECT ${SUSPENSION_FIELDS}
     FROM user_suspensions
     JOIN communities ON communities.community_id = user_suspensions.community_id
     WHERE user_suspensions.user_id = $1
       AND ${STILL_RUNNING}
       AND (user_suspensions.scope = 'platform' OR user_suspensions.community_id = $2)
     ORDER BY user_suspensions.end_date DESC NULLS FIRST
     LIMIT 1`,
    [userId, communityId]
  );
  return rows[0] || null;
};

// the same, for something inside a post (voting, commenting, editing): the post's community decides
const getBlockingSuspensionForPost = async (userId, postId) => {
  const { rows } = await pool.query(
    `SELECT community_id FROM posts WHERE post_id = $1`,
    [postId]
  );
  if (rows.length === 0) {
    return null; // no such post, the controller answers 404 for it
  }
  return getBlockingSuspension(userId, rows[0].community_id);
};

// the platform-wide suspension of this user, or null. Used for things that aren't in one community
// (creating a community, chatting, uploading files)
const getPlatformSuspension = async (userId) => {
  const { rows } = await pool.query(
    `SELECT ${SUSPENSION_FIELDS}
     FROM user_suspensions
     JOIN communities ON communities.community_id = user_suspensions.community_id
     WHERE user_suspensions.user_id = $1
       AND ${STILL_RUNNING}
       AND user_suspensions.scope = 'platform'
     ORDER BY user_suspensions.end_date DESC NULLS FIRST
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
};

// every suspension of this user that is still running (for GET /suspensions/me)
const listActiveSuspensions = async (userId) => {
  const { rows } = await pool.query(
    `SELECT ${SUSPENSION_FIELDS}
     FROM user_suspensions
     JOIN communities ON communities.community_id = user_suspensions.community_id
     WHERE user_suspensions.user_id = $1
       AND ${STILL_RUNNING}
     ORDER BY user_suspensions.end_date DESC NULLS FIRST`,
    [userId]
  );
  return rows;
};

// the sentence sent back with a 403, e.g. "You are suspended from t/gaming until Dec 30, 2026"
const describeSuspension = (suspension) => {
  let where = 'from t/' + suspension.community_name;
  if (suspension.scope === 'platform') {
    where = 'from thread-it';
  }

  let until = 'permanently';
  if (suspension.end_date) {
    const endDate = new Date(suspension.end_date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    until = 'until ' + endDate;
  }

  return 'You are suspended ' + where + ' ' + until;
};

module.exports = {
  getBlockingSuspension,
  getBlockingSuspensionForPost,
  getPlatformSuspension,
  listActiveSuspensions,
  describeSuspension,
};
