require('dotenv').config({ path: '../.env' });
const express = require('express');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const db = require('./db');
const authRoutes = require('./auth/auth');

const app = express();
app.use(express.json());

app.use(session({
  store: new PgSession({ pool: db}),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  //falls back to 1 day without activity or when browser is closed
}));

app.use('/auth', authRoutes);

const port = 4000;
app.listen(port, () => console.log(`server running on port ${port}`));
