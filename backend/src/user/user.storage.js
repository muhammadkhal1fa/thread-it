const { randomBytes } = require('crypto');
const objectStorage = require('../config/objectStorage');

const MANAGED_AVATAR_KEY = /^avatars\/[1-9]\d*\/[a-f0-9]{32}\.(png|jpg|gif|webp)$/;

const isManagedAvatarKey = (key) => typeof key === 'string' && MANAGED_AVATAR_KEY.test(key);

const uploadAvatar = async (userId, buffer, format) => {
  const key = `avatars/${userId}/${randomBytes(16).toString('hex')}.${format.extension}`;
  await objectStorage.upload(key, buffer, format.contentType);
  return key;
};

const deleteAvatar = async (key) => {
  if (!isManagedAvatarKey(key)) {
    return;
  }
  await objectStorage.remove(key);
};

const getPublicUrl = (key) => objectStorage.getPublicUrl(key);

// the pfp column holds the bucket key for avatars uploaded here (avatars/21/....webp)
// and a full URL for older ones. this gives a URL the browser can load either way (null when there is none)
// use it anywhere a user's pfp is sent to the frontend (comments, chats, search...)
const toPfpUrl = (pfp) => {
  if (!isManagedAvatarKey(pfp)) {
    return pfp;
  }
  try {
    return objectStorage.getPublicUrl(pfp);
  } catch (err) {
    // the bucket settings are missing from .env: show the default picture instead of failing the request
    console.error('Could not build the avatar URL:', err.message);
    return null;
  }
};

module.exports = {
  deleteAvatar,
  getPublicUrl,
  isManagedAvatarKey,
  toPfpUrl,
  uploadAvatar,
};
