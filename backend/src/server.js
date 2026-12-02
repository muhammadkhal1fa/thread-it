const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const express = require('express');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const db = require('./config/db');
const authRoutes = require('./auth/auth');
const communityRoutes = require('./communities/community.routes');
const voteRoutes = require('./votes/vote.routes');
const userRoutes = require('./user/user.routes');
const postRoutes = require('./posts/post.routes');
//const chatRoutes = require('./chats/chat.routes');
const commentRoutes = require('./comments/comment.routes');

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET must be set in the project root .env file');
}

const app = express();
app.use(express.json());

app.use(session({
  store: new PgSession({ pool: db }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
}));

app.use('/auth', authRoutes);
app.use('/communities', communityRoutes);
app.use('/posts', voteRoutes);
app.use('/users', userRoutes);
app.use('/post', postRoutes);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`server running on port ${port}`));
