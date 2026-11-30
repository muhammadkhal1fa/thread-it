const db = require('../config/db');

async function isAdmin(userId) {
  if (!userId) return false;
  const { rows } = await db.query(`SELECT 1 FROM users WHERE user_id = $1 AND role = 'admin'`, [userId]);
  return rows.length > 0;
}

async function requireAdmin(req, res, next) {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: 'Not logged in' });
    }
    if (!(await isAdmin(req.session.userId))) {
      return res.status(403).json({ error: 'Admins only' });
    }
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireAdmin, isAdmin };
