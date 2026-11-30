const { DeleteObjectCommand, PutObjectCommand, S3Client } = require('@aws-sdk/client-s3');

let client;

const getSettings = () => {
  const names = [
    'AWS_ENDPOINT_URL_S3',
    'AWS_REGION',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'AVATAR_BUCKET',
  ];
  const missing = names.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing object storage environment variables: ${missing.join(', ')}`);
  }

  return {
    endpoint: process.env.AWS_ENDPOINT_URL_S3.replace(/\/+$/, ''),
    region: process.env.AWS_REGION,
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    bucket: process.env.AVATAR_BUCKET,
  };
};

const getClient = () => {
  if (!client) {
    const settings = getSettings();
    client = new S3Client({
      region: settings.region,
      endpoint: settings.endpoint,
      credentials: {
        accessKeyId: settings.accessKeyId,
        secretAccessKey: settings.secretAccessKey,
      },
      forcePathStyle: true,
      requestChecksumCalculation: 'WHEN_REQUIRED',
    });
  }
  return client;
};

const getPublicUrl = (key) => {
  const settings = getSettings();
  const encodedKey = key.split('/').map(encodeURIComponent).join('/');
  return `${settings.endpoint}/${encodeURIComponent(settings.bucket)}/${encodedKey}`;
};

const upload = async (key, body, contentType) => {
  const { bucket } = getSettings();
  await getClient().send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
    CacheControl: 'public, max-age=31536000, immutable',
  }));
};

const remove = async (key) => {
  const { bucket } = getSettings();
  await getClient().send(new DeleteObjectCommand({
    Bucket: bucket,
    Key: key,
  }));
};

module.exports = {
  getPublicUrl,
  upload,
  remove,
};
