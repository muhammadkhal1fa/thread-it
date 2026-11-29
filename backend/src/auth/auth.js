const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const requireAuth = require('./requireAuth');

const router = express.Router();

// The user columns that are safe to send to the client.
const USER_FIELDS = 'user_id, email, username, displayname, dob';

// Logs the user in: swaps in a fresh session ID (so an old one can't be reused) and stores the userId in it
async function startSession(req, userId) {
  await new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));
  req.session.userId = userId;
}

// POST /auth/register  { email, username, password, displayname? }
router.post('/register', async (req, res) => {
  const { email, username, password, displayname } = req.body;
  if (!email || !username || !password) {
    return res.status(400).json({ error: 'email, username and password are required' });
  }

  try {
    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, username, displayname)
       VALUES ($1, $2, $3, $4) RETURNING ${USER_FIELDS}`,
      [email, await bcrypt.hash(password, 10), username, displayname || username],
    );
    await startSession(req, rows[0].user_id);
    res.status(201).json({ user: rows[0] });
  } catch (err) {
    if (err.code !== '23505') throw err; // 23505 = UNIQUE constraint broken
    res.status(409).json({ error: 'Email or username already taken' });
  }
});

// POST /auth/login  { email, password }
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await db.query(`SELECT ${USER_FIELDS}, password_hash FROM users WHERE email = $1`, [email]); //for security

  const row = rows[0];
  const passwordOk = row && (await bcrypt.compare(password || '', row.password_hash));
  if (!passwordOk) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }

  const { password_hash, ...user } = row;
  await startSession(req, user.user_id);
  res.json({ user });
});

// GET /auth/me  -> the logged-in user, so the frontend knows who is logged in after a page refresh
router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await db.query(`SELECT ${USER_FIELDS} FROM users WHERE user_id = $1`, [req.session.userId]);
  if (!rows[0]) {
    // the session points at a user that no longer exists, so throw the session away
    await new Promise((resolve) => req.session.destroy(resolve));
    return res.status(401).json({ error: 'Not logged in' });
  }
  res.json({ user: rows[0] });
});

// POST /auth/logout  -> deletes the session from the database and clears the cookie
router.post('/logout', async (req, res) => {
  await new Promise((resolve, reject) => req.session.destroy((err) => (err ? reject(err) : resolve())));
  res.clearCookie('connect.sid');
  res.json({ message: 'Logged out' });
});

module.exports = router;
