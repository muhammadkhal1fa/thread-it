const { createClient } = require('redis');

const redis = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379', disableOfflineQueue: true });
redis.on('error', (err) => console.error('redis error', err));
redis.connect();

module.exports = redis;