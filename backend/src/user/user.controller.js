const userService = require('./user.service');
const userStorage = require('./user.storage');
const postService = require('../posts/post.service');
const commentService = require('../comments/comment.service');

const PAGE_SIZE = 25;

const PROFILE_FIELDS = ['displayname', 'dob'];

const AVATAR_FORMATS = [
  { extension: 'png', contentType: 'image/png', signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  { extension: 'jpg', contentType: 'image/jpeg', signature: Buffer.from([0xff, 0xd8, 0xff]) },
];

const getAvatarFormat = (buffer) => {
  const signatureFormat = AVATAR_FORMATS.find(({ signature }) => buffer.subarray(0, signature.length).equals(signature));
  if (signatureFormat) {
    return signatureFormat;
  }
  if (buffer.subarray(0, 6).toString('ascii') === 'GIF87a' || buffer.subarray(0, 6).toString('ascii') === 'GIF89a') {
    return { extension: 'gif', contentType: 'image/gif' };
  }
  if (buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { extension: 'webp', contentType: 'image/webp' };
  }
  return null;
};

const formatProfile = (profile) => {
  if (!profile || !profile.pfp || !userStorage.isManagedAvatarKey(profile.pfp)) {
    return profile;
  }
  return { ...profile, pfp: userStorage.getPublicUrl(profile.pfp) };
};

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
    const profile = isOwnProfile
      ? await userService.getOwnProfile(userId)
      : await userService.getPublicProfile(userId);

    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(200).json({ user: formatProfile(profile) });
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

  try {
    const profile = await userService.updateProfile(userId, updates);
    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(200).json({ user: formatProfile(profile) });
  } catch (err) {
    console.error('Error updating user profile:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const uploadAvatar = async (req, res) => {
  const userId = parseUserId(req.params.id);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }
  if (req.session.userId !== userId) {
    return res.status(403).json({ error: 'You can only update your own profile' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'Provide an image in the "pfp" field' });
  }

  const format = getAvatarFormat(req.file.buffer);
  if (!format) {
    return res.status(400).json({ error: 'Pfp must be a PNG, JPEG, GIF, or WebP image' });
  }

  try {
    const currentProfile = await userService.getOwnProfile(userId);
    if (!currentProfile) {
      return res.status(404).json({ error: 'User not found' });
    }

    const key = await userStorage.uploadAvatar(userId, req.file.buffer, format);
    let updatedProfile;
    try {
      updatedProfile = await userService.updateProfile(userId, { pfp: key });
    } catch (err) {
      try {
        await userStorage.deleteAvatar(key);
      } catch (cleanupErr) {
        console.error('Error cleaning up uploaded avatar after profile update failed:', cleanupErr);
      }
      throw err;
    }

    if (!updatedProfile) {
      await userStorage.deleteAvatar(key);
      return res.status(404).json({ error: 'User not found' });
    }

    if (currentProfile.pfp !== key) {
      try {
        await userStorage.deleteAvatar(currentProfile.pfp);
      } catch (err) {
        console.error('Error deleting previous avatar:', err);
      }
    }

    return res.status(200).json({ user: formatProfile(updatedProfile) });
  } catch (err) {
    console.error('Error uploading user avatar:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteAvatar = async (req, res) => {
  const userId = parseUserId(req.params.id);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }
  if (req.session.userId !== userId) {
    return res.status(403).json({ error: 'You can only update your own profile' });
  }

  try {
    const currentProfile = await userService.getOwnProfile(userId);
    if (!currentProfile) {
      return res.status(404).json({ error: 'User not found' });
    }

    await userStorage.deleteAvatar(currentProfile.pfp);
    const updatedProfile = await userService.updateProfile(userId, { pfp: null });
    if (!updatedProfile) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(200).json({ user: formatProfile(updatedProfile) });
  } catch (err) {
    console.error('Error deleting user avatar:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// page 1 by default, anything that isn't a whole number from 1 up counts as page 1
const parsePage = (value) => {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1) {
    return 1;
  }
  return page;
};

// GET /users/:id/posts?sort=new&page=1
const listPosts = async (req, res) => {
  const userId = parseUserId(req.params.id);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  const sort = req.query.sort || 'new';
  if (!postService.SORT_OPTIONS[sort]) {
    return res.status(400).json({ error: 'Sort must be one of: new, old, top, hot' });
  }

  const page = parsePage(req.query.page);
  const offset = (page - 1) * PAGE_SIZE;

  try {
    const profile = await userService.getPublicProfile(userId);
    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }

    const posts = await postService.getPostsByAuthor(userId, req.session.userId, sort, PAGE_SIZE, offset);
    // hasMore tells the frontend if there's another page
    return res.status(200).json({ page, sort, posts, hasMore: posts.length === PAGE_SIZE });
  } catch (err) {
    console.error('Error listing user posts:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /users/:id/comments?page=1 (newest first)
const listComments = async (req, res) => {
  const userId = parseUserId(req.params.id);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  const page = parsePage(req.query.page);
  const offset = (page - 1) * PAGE_SIZE;

  try {
    const profile = await userService.getPublicProfile(userId);
    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }

    const comments = await commentService.getCommentsByAuthor(userId, req.session.userId, PAGE_SIZE, offset);
    return res.status(200).json({ page, comments, hasMore: comments.length === PAGE_SIZE });
  } catch (err) {
    console.error('Error listing user comments:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  deleteAvatar,
  getById,
  listComments,
  listPosts,
  uploadAvatar,
  update,
};