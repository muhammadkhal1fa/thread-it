const userService = require('./user.service');

const PROFILE_FIELDS = ['displayname', 'dob', 'pfp'];

const parseUserId = (id) => {
  const userId = Number(id);
  return Number.isInteger(userId) && userId > 0 ? userId : null;
};

const getById = async (req, res) => {
  const userId = parseUserId(req.params.id);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  try {
    const isOwnProfile = req.session.userId === userId;
    const profile = isOwnProfile? await userService.getOwnProfile(userId): await userService.getPublicProfile(userId);

    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(200).json({ user: profile });
  } catch (err) {
    console.error('Error fetching user profile:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const update = async (req, res) => {
  const userId = parseUserId(req.params.id);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }
  if (req.session.userId !== userId) {
    return res.status(403).json({ error: 'You can only update your own profile' });
  }
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'A profile update is required' });
  }

  const fields = Object.keys(req.body);
  const unsupportedFields = fields.filter((field) => !PROFILE_FIELDS.includes(field));
  if (unsupportedFields.length > 0) {
    return res.status(400).json({ error: `Unsupported profile fields: ${unsupportedFields.join(', ')}` });
  }
  if (fields.length === 0) {
    return res.status(400).json({ error: 'Provide at least one profile field to update' });
  }

  const updates = {};
  if (req.body.displayname !== undefined) {
    if (typeof req.body.displayname !== 'string' || !req.body.displayname.trim() || req.body.displayname.trim().length > 100) {
      return res.status(400).json({ error: 'Display name must be between 1 and 100 characters' });
    }
    updates.displayname = req.body.displayname.trim();
  }

  if (req.body.dob !== undefined) {
    if (req.body.dob !== null && (typeof req.body.dob !== 'string' || !req.body.dob.trim() || Number.isNaN(Date.parse(req.body.dob)))) {
      return res.status(400).json({ error: 'Date of birth must be a valid date or null' });
    }
    updates.dob = req.body.dob;
  }

  if (req.body.pfp !== undefined) {
    if (req.body.pfp !== null) {
      if (typeof req.body.pfp !== 'string' || !req.body.pfp.trim() || req.body.pfp.trim().length > 2048) {
        return res.status(400).json({ error: 'Avatar must be a valid HTTP(S) URL or null' });
      }

      try {
        const avatarUrl = new URL(req.body.pfp.trim());
        if (!['http:', 'https:'].includes(avatarUrl.protocol) || !avatarUrl.hostname) {
          return res.status(400).json({ error: 'Avatar must be a valid HTTP(S) URL or null' });
        }
        updates.pfp = avatarUrl.toString();
      } catch {
        return res.status(400).json({ error: 'Avatar must be a valid HTTP(S) URL or null' });
      }
    } else {
      updates.pfp = null;
    }
  }

  try {
    const profile = await userService.updateProfile(userId, updates);
    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(200).json({ user: profile });
  } catch (err) {
    console.error('Error updating user profile:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getById,
  update,
};