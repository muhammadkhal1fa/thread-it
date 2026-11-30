const communityService = require('./community.service');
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
      const { community_id, name, description, category, visibility } = community;
      return res.status(200).json({ community_id, name, description, category, visibility });
    }

    return res.status(200).json(community);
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

    return res.status(200).json(updated);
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

    if (community.visibility === 'private') {
      return res.status(403).json({ error: 'This community is private' });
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
    const updated = await communityService.setMemberRole(userId, community.community_id, 'member');
    if (!updated) {
      return res.status(404).json({ error: 'That user is not a member of this community' });
    }
    return res.status(200).json({ message: 'Moderator removed' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};


module.exports = {
  create,
  getById,
  update,
  remove,
  join,
  leave,
  listModerators,
  addModerator,
  removeModerator,
};