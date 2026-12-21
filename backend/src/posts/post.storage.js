const { randomBytes } = require("crypto");
const objectStorage = require("../config/objectStorage");

// works out the real file type from the first bytes of the file (not from the file name)
const getMediaFormat = (buffer) => {
  const start = buffer.subarray(0, 12);

  if (start.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { kind: "image", extension: "png", contentType: "image/png" };
  }
  if (start.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return { kind: "image", extension: "jpg", contentType: "image/jpeg" };
  }
  if (start.subarray(0, 6).toString("ascii") === "GIF87a" || start.subarray(0, 6).toString("ascii") === "GIF89a") {
    return { kind: "image", extension: "gif", contentType: "image/gif" };
  }
  if (start.subarray(0, 4).toString("ascii") === "RIFF" && start.subarray(8, 12).toString("ascii") === "WEBP") {
    return { kind: "image", extension: "webp", contentType: "image/webp" };
  }
  if (start.subarray(4, 8).toString("ascii") === "ftyp") {
    return { kind: "video", extension: "mp4", contentType: "video/mp4" };
  }
  if (start.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) {
    return { kind: "video", extension: "webm", contentType: "video/webm" };
  }
  return null;
};

// saves the file under posts/<userId>/ and returns the url to store on the post
const uploadPostMedia = async (userId, buffer, format) => {
  const key = `posts/${userId}/${randomBytes(16).toString("hex")}.${format.extension}`;
  await objectStorage.upload(key, buffer, format.contentType);
  return objectStorage.getPublicUrl(key);
};

module.exports = {
  getMediaFormat,
  uploadPostMedia,
};
