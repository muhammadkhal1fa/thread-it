const { randomBytes } = require('crypto');
const objectStorage = require('../config/objectStorage');

// the image and banner_image columns hold the bucket key for files uploaded here
// (communities/12/image-<32 hex>.png) or a full URL for older / hand-written ones
const MANAGED_KEY = /^communities\/[1-9]\d*\/(image|banner)-[a-f0-9]{32}\.(png|jpg|gif|webp)$/;

const isManagedKey = (key) => typeof key === 'string' && MANAGED_KEY.test(key);

// kind is 'image' or 'banner', format comes from getImageFormat
const uploadCommunityImage = async (communityId, kind, buffer, format) => {
  const key = `communities/${communityId}/${kind}-${randomBytes(16).toString('hex')}.${format.extension}`;
  await objectStorage.upload(key, buffer, format.contentType);
  return key;
};

// only deletes files this app uploaded, never an outside URL
const deleteCommunityImage = async (key) => {
  if (!isManagedKey(key)) {
    return;
  }
  await objectStorage.remove(key);
};

// a URL the browser can load for either kind of value (null when there is none)
const toImageUrl = (value) => {
  if (!isManagedKey(value)) {
    return value ?? null;
  }
  try {
    return objectStorage.getPublicUrl(value);
  } catch (err) {
    // the bucket settings are missing from .env: show no picture instead of failing the request
    console.error('Could not build the community image URL:', err.message);
    return null;
  }
};

// copies a community (or a list row) with its image / banner_image turned into URLs
const withImageUrls = (community) => {
  if (!community) return community;
  const result = { ...community };
  if ('image' in result) result.image = toImageUrl(result.image);
  if ('banner_image' in result) result.banner_image = toImageUrl(result.banner_image);
  return result;
};

module.exports = {
  uploadCommunityImage,
  deleteCommunityImage,
  toImageUrl,
  withImageUrls,
};
