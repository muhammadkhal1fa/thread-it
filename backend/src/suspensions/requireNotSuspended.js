const suspensionService = require('./suspension.service');

// Middleware that stops suspended users from taking part. Put them after requireAuth.
// Each one finds where the request happens in its own way, then answers 403 when a suspension applies:
//   { error: 'You are suspended from t/gaming until Dec 30, 2026', suspension: {...} }
// When the id in the request is not a valid number they let it through, so the controller
// can answer with its usual 400 / 404.

const toId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
};

const blockWith = (res, suspension) => {
  return res.status(403).json({
    error: suspensionService.describeSuspension(suspension),
    suspension,
  });
};

// the community id is in the URL, e.g. POST /communities/:id/join
const notSuspendedFromCommunityParam = (paramName) => async (req, res, next) => {
  try {
    const communityId = toId(req.params[paramName]);
    if (!communityId) {
      return next();
    }
    const suspension = await suspensionService.getBlockingSuspension(req.session.userId, communityId);
    if (suspension) {
      return blockWith(res, suspension);
    }
    next();
  } catch (err) {
    next(err);
  }
};

// the community id is in the body, e.g. POST /post { communityId, title, ... }
const notSuspendedFromBodyCommunity = (fieldName) => async (req, res, next) => {
  try {
    let communityId = null;
    if (req.body) {
      communityId = toId(req.body[fieldName]);
    }
    if (!communityId) {
      return next();
    }
    const suspension = await suspensionService.getBlockingSuspension(req.session.userId, communityId);
    if (suspension) {
      return blockWith(res, suspension);
    }
    next();
  } catch (err) {
    next(err);
  }
};

// a post id is in the URL (voting, commenting, editing): the post's community decides
const notSuspendedFromPostParam = (paramName) => async (req, res, next) => {
  try {
    const postId = toId(req.params[paramName]);
    if (!postId) {
      return next();
    }
    const suspension = await suspensionService.getBlockingSuspensionForPost(req.session.userId, postId);
    if (suspension) {
      return blockWith(res, suspension);
    }
    next();
  } catch (err) {
    next(err);
  }
};

// only a platform-wide suspension blocks this (creating a community, chatting, uploading files)
const notSuspendedFromPlatform = async (req, res, next) => {
  try {
    const suspension = await suspensionService.getPlatformSuspension(req.session.userId);
    if (suspension) {
      return blockWith(res, suspension);
    }
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  notSuspendedFromCommunityParam,
  notSuspendedFromBodyCommunity,
  notSuspendedFromPostParam,
  notSuspendedFromPlatform,
};
