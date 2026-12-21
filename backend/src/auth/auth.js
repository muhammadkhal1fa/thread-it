const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { getPasswordError } = require('./passwordRules');

const router = express.Router();

// The user columns that are safe to send to the client.
const USER_FIELDS = 'user_id, email, username, displayname, dob, role';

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
  const passwordError = getPasswordError(password);
  if (passwordError) {
    return res.status(400).json({ error: passwordError });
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

// POST /auth/login  { email, username?, password }
router.post('/login', async (req, res) => {
  const { email, username, password } = req.body;
  const identifier = String(email || username || '').trim();
  const { rows } = await db.query(
    `SELECT ${USER_FIELDS}, password_hash
     FROM users
     WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($1)
     LIMIT 1`,
    [identifier],
  ); //for security

  const row = rows[0];
  const passwordOk = row && (await bcrypt.compare(password || '', row.password_hash));
  if (!passwordOk) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }

  const { password_hash, ...user } = row;
  await startSession(req, user.user_id);
  res.json({ user });
});

// GET /auth/me  -> the logged in user, or 401 if nobody is logged in
router.get('/me', async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  const { rows } = await db.query(`SELECT ${USER_FIELDS} FROM users WHERE user_id = $1`, [req.session.userId]);
  if (rows.length === 0) {
    return res.status(401).json({ error: 'Not logged in' });
  }
  res.json({ user: rows[0] });
});

// POST /auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Could not log out' });
    }

    res.clearCookie('connect.sid', { path: '/' });
    return res.status(200).json({ message: 'Logged out' });
  });
});

module.exports = router;
