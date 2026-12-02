
const redis = require('./redis');

const cached = async (key, ttlSeconds, loader) => {
  try {
    const hit = await redis.get(key);
    if (hit) return JSON.parse(hit);
  } catch { // fall thorough to postgress if redis isnt working

  }

  const value = await loader();
  redis.set(key, JSON.stringify(value), { EX: ttlSeconds }).catch(() => {});
  return value;
};

const invalidate = async (...keys) => {
  const list = keys.flat().filter(Boolean);
  if (list.length === 0) return;
  try {
    await redis.del(list);
  } catch (err) {
    console.error('cache invalidate failed', list, err);
  }
};


const invalidatePattern = async (pattern) => {
  try {
    for await (const batch of redis.scanIterator({ MATCH: pattern, COUNT: 100 })) {
      const keys = Array.isArray(batch) ? batch : [batch];
      if (keys.length) await redis.del(keys);
    }
  } catch (err) {
    console.error('cache invalidatePattern failed', pattern, err);
  }
};

module.exports = { cached, invalidate, invalidatePattern, redis };