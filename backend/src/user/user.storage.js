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

module.exports = {
  deleteAvatar,
  getPublicUrl,
  isManagedAvatarKey,
  uploadAvatar,
};
