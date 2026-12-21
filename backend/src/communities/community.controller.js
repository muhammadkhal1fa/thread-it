const communityService = require('./community.service');
const communityStorage = require('./community.storage');
const { getImageFormat } = require('../config/imageFormat');
const { isAdmin } = require('../auth/requireAdmin');

const VALID_VISIBILITIES = ['public', 'private'];

const create = async (req, res) => {
  try {
    const { name, description, category, visibility = 'public', rules } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Community name is required' });
    }

    if (!VALID_VISIBILITIES.includes(visibility)) {
      return res.status(400).json({ error: 'Visibility must be "public" or "private"' });
    }

    const community = await communityService.createCommunity({
      creatorId: req.session.userId,
      name: name.trim(),
      description,
      category,
      visibility,
      rules,
    });

    return res.status(201).json(community);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A community with this name already exists' });
    }
    if (err.code === '23503') {
      return res.status(400).json({ error: 'Creator user was not found' });
    }
    console.error('Error creating community:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const getById = async (req, res) => {
  try {
    const communityId = Number(req.params.id);
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: 'Invalid community ID' });
    }

    const community = await communityService.getCommunityById(communityId);
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }

    // for private communities: outsiders only see the basic card, not rules or stats
    if (community.visibility === 'private' && !(await communityService.isMember(req.session.userId, communityId))) {
      const { community_id, name, description, category, visibility, image, banner_image } = community;
      const join_requested = await communityService.hasJoinRequest(req.session.userId, communityId);
      return res.status(200).json(communityStorage.withImageUrls({ community_id, name, description, category, visibility, image, banner_image, join_requested }));
    }

    // the weekly_visitors / weekly_contributions columns are never updated, so count them from the last 7 days instead
    const weeklyStats = await communityService.getWeeklyStats(communityId);
    return res.status(200).json(communityStorage.withImageUrls({ ...community, ...weeklyStats }));
  } catch (err) {
    console.error('Error fetching community:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const update = async (req, res) => {
  try {
    const communityId = Number(req.params.id);
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: 'Invalid community ID' });
    }

    const existing = await communityService.getCommunityById(communityId);
    if (!existing) {
      return res.status(404).json({ error: 'Community not found' });
    }

    const { name, description, category, visibility, rules } = req.body;

    // owner can change everything but mods can change description, category and rules
    const isOwner = existing.creator_id === req.session.userId;
    if (!isOwner) {
      if (!(await communityService.isModerator(req.session.userId, communityId))) {
        return res.status(403).json({ error: 'Forbidden: Only the owner or a moderator can update settings' });
      }
      if (name !== undefined || visibility !== undefined) {
        return res.status(403).json({ error: 'Forbidden: Only the owner can change the name or visibility' });
      }
    }

    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
      return res.status(400).json({ error: 'Community name cannot be empty' });
    }
    if (visibility !== undefined && !VALID_VISIBILITIES.includes(visibility)) {
      return res.status(400).json({ error: 'Visibility must be "public" or "private"' });
    }

    const updated = await communityService.updateCommunity(communityId, {
      name: name?.trim(),
      description,
      category,
      visibility,
      rules,
    });

    return res.status(200).json(communityStorage.withImageUrls(updated));
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A community with this name already exists' });
    }
    console.error('Error updating community:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const remove = async (req, res) => {
  try {
    const communityId = Number(req.params.id);
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: 'Invalid community ID' });
    }

    const existing = await communityService.getCommunityById(communityId);
    if (!existing) {
      return res.status(404).json({ error: 'Community not found' });
    }

    if (existing.creator_id !== req.session.userId && !(await isAdmin(req.session.userId))) {
      return res.status(403).json({ error: 'Forbidden: Only the community owner or an admin can delete this community' });
    }

    await communityService.deleteCommunity(communityId);
    // the uploaded image and banner are not needed anymore
    for (const key of [existing.image, existing.banner_image]) {
      try {
        await communityStorage.deleteCommunityImage(key);
      } catch (err) {
        console.error('Error deleting community image after deleting the community:', err);
      }
    }
    return res.status(204).send();
  } catch (err) {
    console.error('Error deleting community:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const join = async (req, res) => {
  try {
    const communityId = Number(req.params.id);
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: 'Invalid community ID' });
    }

    const community = await communityService.getCommunityById(communityId);
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }

    //leave a request for the owner/moderators to approve
    if (community.visibility === 'private') {
      if (await communityService.isMember(req.session.userId, communityId)) {
        return res.status(200).json({ message: 'Already a member' });
      }
      await communityService.requestToJoin(req.session.userId, communityId);
      return res.status(202).json({ message: 'Join request sent' });
    }

    await communityService.joinCommunity(req.session.userId, communityId);
    return res.status(200).json({ message: 'Joined community' });
  } catch (err) {
    console.error('Error joining community:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const leave = async (req, res) => {
  try {
    const communityId = Number(req.params.id);
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: 'Invalid community ID' });
    }

    const community = await communityService.getCommunityById(communityId);
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }

    // the owner cant leave
    if (community.creator_id === req.session.userId) {
      return res.status(403).json({ error: 'The owner cannot leave their own community' });
    }

    const left = await communityService.leaveCommunity(req.session.userId, communityId);
    if (!left) {
      return res.status(404).json({ error: 'You are not a member of this community' });
    }

    return res.status(200).json({ message: 'Left community' });
  } catch (err) {
    console.error('Error leaving community:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const validateRulePosition = (position) => {
  return position === undefined || (Number.isInteger(position) && position >= 0);
};

const canReadRules = async (req, community) => {
  if (community.visibility !== 'private') return true;
  return communityService.isMember(req.session?.userId, community.community_id);
};

const parseCommunityAndRuleIds = (req, res) => {
  const communityId = Number(req.params.id);
  const ruleId = req.params.ruleId === undefined ? null : Number(req.params.ruleId);

  if (!Number.isInteger(communityId)) {
    res.status(400).json({ error: 'Invalid community ID' });
    return null;
  }
  if (req.params.ruleId !== undefined && !Number.isInteger(ruleId)) {
    res.status(400).json({ error: 'Invalid rule ID' });
    return null;
  }
  return { communityId, ruleId };
};

const listRules = async (req, res) => {
  try {
    const ids = parseCommunityAndRuleIds(req, res);
    if (!ids) return;

    const community = await communityService.getCommunityById(ids.communityId);
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }
    if (!(await canReadRules(req, community))) {
      return res.status(403).json({ error: 'Only community members can view these rules' });
    }

    const rules = await communityService.listCommunityRules(ids.communityId);
    return res.status(200).json(rules);
  } catch (err) {
    console.error('Error listing community rules:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const createRule = async (req, res) => {
  try {
    const ids = parseCommunityAndRuleIds(req, res);
    if (!ids) return;

    const community = await communityService.getCommunityById(ids.communityId);
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }
    if (!(await communityService.isModerator(req.session.userId, ids.communityId))) {
      return res.status(403).json({ error: 'Only the community owner or moderators can create rules' });
    }

    const { title, description, position } = req.body;
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Rule title is required' });
    }
    if (description !== undefined && description !== null && typeof description !== 'string') {
      return res.status(400).json({ error: 'Rule description must be a string' });
    }
    if (!validateRulePosition(position)) {
      return res.status(400).json({ error: 'Rule position must be a non-negative integer' });
    }

    const rule = await communityService.createCommunityRule(ids.communityId, {
      title: title.trim(),
      description,
      position,
    });
    return res.status(201).json(rule);
  } catch (err) {
    console.error('Error creating community rule:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const updateRule = async (req, res) => {
  try {
    const ids = parseCommunityAndRuleIds(req, res);
    if (!ids) return;

    const community = await communityService.getCommunityById(ids.communityId);
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }
    if (!(await communityService.isModerator(req.session.userId, ids.communityId))) {
      return res.status(403).json({ error: 'Only the community owner or moderators can update rules' });
    }

    const { title, description, position } = req.body;
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
      return res.status(400).json({ error: 'Rule title cannot be empty' });
    }
    if (description !== undefined && description !== null && typeof description !== 'string') {
      return res.status(400).json({ error: 'Rule description must be a string' });
    }
    if (!validateRulePosition(position)) {
      return res.status(400).json({ error: 'Rule position must be a non-negative integer' });
    }

    const updated = await communityService.updateCommunityRule(ids.communityId, ids.ruleId, {
      title: title?.trim(),
      description,
      position,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Community rule not found' });
    }
    return res.status(200).json(updated);
  } catch (err) {
    console.error('Error updating community rule:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const removeRule = async (req, res) => {
  try {
    const ids = parseCommunityAndRuleIds(req, res);
    if (!ids) return;

    const community = await communityService.getCommunityById(ids.communityId);
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }
    if (!(await communityService.isModerator(req.session.userId, ids.communityId))) {
      return res.status(403).json({ error: 'Only the community owner or moderators can delete rules' });
    }

    const deleted = await communityService.deleteCommunityRule(ids.communityId, ids.ruleId);
    if (!deleted) {
      return res.status(404).json({ error: 'Community rule not found' });
    }
    return res.status(204).send();
  } catch (err) {
    console.error('Error deleting community rule:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};


const getOwnedCommunity = async (req, res) => {
  const communityId = Number(req.params.id);
  if (!Number.isInteger(communityId)) {
    res.status(400).json({ error: 'Invalid community ID' });
    return null;
  }
  const community = await communityService.getCommunityById(communityId);
  if (!community) {
    res.status(404).json({ error: 'Community not found' });
    return null;
  }
  if (community.creator_id !== req.session.userId) {
    res.status(403).json({ error: 'Forbidden: Only the community owner can do this' });
    return null;
  }
  return community;
};

// GET communities/:id/moderators
const listModerators = async (req, res) => {
  try {
    const communityId = Number(req.params.id);
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: 'Invalid community ID' });
    }
    const community = await communityService.getCommunityById(communityId);
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }
    if (community.visibility === 'private' && !(await communityService.isMember(req.session.userId, communityId))) {
      return res.status(403).json({ error: 'This community is private' });
    }

    const moderators = await communityService.listModerators(communityId);
    return res.status(200).json({ owner_id: community.creator_id, moderators });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /communities/:id/moderators/:userId   (owner only and user must be a member)
const addModerator = async (req, res) => {
  try {
    const community = await getOwnedCommunity(req, res);
    if (!community) return;

    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    if (userId === community.creator_id) {
      return res.status(400).json({ error: 'The owner already has full permissions' });
    }

    const updated = await communityService.setMemberRole(userId, community.community_id, 'moderator');
    if (!updated) {
      return res.status(404).json({ error: 'That user is not a member of this community' });
    }
    return res.status(200).json({ message: 'Moderator added' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /communities/:id/moderators/:userId   
const removeModerator = async (req, res) => {
  try {
    const community = await getOwnedCommunity(req, res);
    if (!community) return;
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    if (userId === community.creator_id) {
      return res.status(400).json({ error: 'The community owner cannot be removed as a moderator' });
    }
    const updated = await communityService.setMemberRole(userId, community.community_id, 'member');
    if (!updated) {
      return res.status(404).json({ error: 'That user is not a member of this community' });
    }
    return res.status(200).json({ message: 'Moderator removed' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};


//checks the user is its owner or a moderator and loads community
const getModeratedCommunity = async (req, res) => {
  const communityId = Number(req.params.id);
  if (!Number.isInteger(communityId)) {
    res.status(400).json({ error: 'Invalid community ID' });
    return null;
  }
  const community = await communityService.getCommunityById(communityId);
  if (!community) {
    res.status(404).json({ error: 'Community not found' });
    return null;
  }
  if (!(await communityService.isModerator(req.session.userId, communityId))) {
    res.status(403).json({ error: 'Forbidden: Only the owner or a moderator can do this' });
    return null;
  }
  return community;
};

// GET /communities/:id/members   (owner/moderators)
// -> { owner_id, members: [{ user_id, username, displayname, role, joined_at }] }
const listMembers = async (req, res) => {
  try {
    const community = await getModeratedCommunity(req, res);
    if (!community) return;

    const members = await communityService.listMembers(community.community_id);
    return res.status(200).json({ owner_id: community.creator_id, members });
  } catch (err) {
    console.error('Error listing members:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /communities/:id/requests   (owner/moderators)
const listJoinRequests = async (req, res) => {
  try {
    const community = await getModeratedCommunity(req, res);
    if (!community) return;

    const requests = await communityService.listJoinRequests(community.community_id);
    return res.status(200).json({ requests });
  } catch (err) {
    console.error('Error listing join requests:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /communities/:id/requests/:userId/approve   (owner/moderators)
const approveJoinRequest = async (req, res) => {
  try {
    const community = await getModeratedCommunity(req, res);
    if (!community) return;

    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    if (!(await communityService.approveJoinRequest(userId, community.community_id))) {
      return res.status(404).json({ error: 'No pending request from that user' });
    }
    return res.status(200).json({ message: 'Request approved' });
  } catch (err) {
    console.error('Error approving join request:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /communities/:id/requests/:userId   (owner/moderators reject a request)
const rejectJoinRequest = async (req, res) => {
  try {
    const community = await getModeratedCommunity(req, res);
    if (!community) return;

    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    if (!(await communityService.deleteJoinRequest(userId, community.community_id))) {
      return res.status(404).json({ error: 'No pending request from that user' });
    }
    return res.status(200).json({ message: 'Request rejected' });
  } catch (err) {
    console.error('Error rejecting join request:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /communities/:id/request   (user cancels their own request)
const cancelJoinRequest = async (req, res) => {
  try {
    const communityId = Number(req.params.id);
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: 'Invalid community ID' });
    }
    if (!(await communityService.deleteJoinRequest(req.session.userId, communityId))) {
      return res.status(404).json({ error: 'You have no pending request for this community' });
    }
    return res.status(200).json({ message: 'Request cancelled' });
  } catch (err) {
    console.error('Error cancelling join request:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const listJoinedCommunities = async (req, res) => {
  try {
    const communities = await communityService.listJoinedCommunities(req.session.userId);
    return res.status(200).json(communities.map(communityStorage.withImageUrls));
  } catch (err) {
    console.error('Error listing joined communities:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /communities/popular?limit=5   public communities with the most members
const listPopularCommunities = async (req, res) => {
  try {
    let limit = 5;
    if (req.query.limit !== undefined) {
      limit = Number(req.query.limit);
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 25) {
      return res.status(400).json({ error: 'Limit must be a whole number from 1 to 25' });
    }

    const communities = await communityService.listPopularCommunities(limit);
    return res.status(200).json(communities.map(communityStorage.withImageUrls));
  } catch (err) {
    console.error('Error listing popular communities:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// ---------- community image (icon) and banner ----------
// kind is 'image' or 'banner'; the column for each one
const IMAGE_COLUMNS = { image: 'image', banner: 'banner_image' };

// PUT /communities/:id/image  and  PUT /communities/:id/banner   (owner only, multipart field "image")
const uploadImage = (kind) => async (req, res) => {
  try {
    const community = await getOwnedCommunity(req, res);
    if (!community) return;

    if (!req.file) {
      return res.status(400).json({ error: 'Provide an image in the "image" field' });
    }
    const format = getImageFormat(req.file.buffer);
    if (!format) {
      return res.status(400).json({ error: 'The image must be a PNG, JPEG, GIF, or WebP file' });
    }

    const column = IMAGE_COLUMNS[kind];
    const key = await communityStorage.uploadCommunityImage(community.community_id, kind, req.file.buffer, format);

    let updated;
    try {
      updated = await communityService.setCommunityImage(community.community_id, column, key);
    } catch (err) {
      // saving failed: don't leave the new file behind in the bucket
      try {
        await communityStorage.deleteCommunityImage(key);
      } catch (cleanupErr) {
        console.error('Error cleaning up uploaded community image:', cleanupErr);
      }
      throw err;
    }
    if (!updated) {
      await communityStorage.deleteCommunityImage(key);
      return res.status(404).json({ error: 'Community not found' });
    }

    // the old file is replaced, remove it from the bucket
    if (community[column] && community[column] !== key) {
      try {
        await communityStorage.deleteCommunityImage(community[column]);
      } catch (err) {
        console.error('Error deleting the previous community image:', err);
      }
    }

    return res.status(200).json(communityStorage.withImageUrls(updated));
  } catch (err) {
    console.error(`Error uploading community ${kind}:`, err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /communities/:id/image  and  DELETE /communities/:id/banner   (owner only)
const removeImage = (kind) => async (req, res) => {
  try {
    const community = await getOwnedCommunity(req, res);
    if (!community) return;

    const column = IMAGE_COLUMNS[kind];
    const updated = await communityService.setCommunityImage(community.community_id, column, null);
    if (!updated) {
      return res.status(404).json({ error: 'Community not found' });
    }
    try {
      await communityStorage.deleteCommunityImage(community[column]);
    } catch (err) {
      console.error('Error deleting the community image file:', err);
    }
    return res.status(200).json(communityStorage.withImageUrls(updated));
  } catch (err) {
    console.error(`Error removing community ${kind}:`, err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  uploadImage,
  removeImage,
  create,
  listPopularCommunities,
  getById,
  update,
  remove,
  join,
  leave,
  listRules,
  createRule,
  updateRule,
  removeRule,
  listModerators,
  addModerator,
  removeModerator,
  listMembers,
  listJoinRequests,
  approveJoinRequest,
  rejectJoinRequest,
  cancelJoinRequest,
  listJoinedCommunities,
};
