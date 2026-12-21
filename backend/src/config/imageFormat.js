// works out an uploaded image's real type from its first bytes (not from the file name, which anyone can fake)
// used for profile pictures and community images / banners

const IMAGE_FORMATS = [
  { extension: 'png', contentType: 'image/png', signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  { extension: 'jpg', contentType: 'image/jpeg', signature: Buffer.from([0xff, 0xd8, 0xff]) },
];

// returns { extension, contentType } for PNG, JPEG, GIF and WebP, or null for anything else
const getImageFormat = (buffer) => {
  const signatureFormat = IMAGE_FORMATS.find(({ signature }) => buffer.subarray(0, signature.length).equals(signature));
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

module.exports = { getImageFormat };
