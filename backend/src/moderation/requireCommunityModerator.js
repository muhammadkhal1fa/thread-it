const db = require('../config/db');

function resolveModUserId(req) {
  if (req?.session?.userId) {
    return req.session.userId;
  }

  if (process.env.NODE_ENV !== 'production' && process.env.DEV_MOD_USER_ID) {
    const devUserId = Number(process.env.DEV_MOD_USER_ID);
    if (Number.isInteger(devUserId) && devUserId > 0) {
      return devUserId;
    }
  }

  return null;
}

function requireModSession(req, res, next) {
  const userId = resolveModUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Not logged in' });
  }
  req.modUserId = userId;
  next();
}

async function isCommunityModerator(userId, communityId) {
  if (!userId || !communityId) return false;

  const { rows } = await db.query(
    `SELECT 1 FROM communities WHERE community_id = $1 AND creator_id = $2
     UNION
     SELECT 1 FROM community_members WHERE community_id = $1 AND user_id = $2 AND role = 'moderator'
     UNION
     SELECT 1 FROM users WHERE user_id = $2 AND role = 'admin'`,
    [communityId, userId]
  );

  return rows.length > 0;
}

async function requireCommunityModerator(req, res, next) {
  try {
    const userId = resolveModUserId(req);
    const communityId = Number(req.params.communityId);

    if (!userId) {
      return res.status(401).json({ error: 'Not logged in' });
    }

    if (!Number.isInteger(communityId) || communityId <= 0) {
      return res.status(400).json({ error: 'Invalid community ID' });
    }

    if (!(await isCommunityModerator(userId, communityId))) {
      return res.status(403).json({
        error: 'Community moderators only'
      });
    }

    req.modUserId = userId;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  requireCommunityModerator,
  isCommunityModerator,
  requireModSession,
  resolveModUserId,
};
