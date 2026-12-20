const pool = require('../config/db');
const withTransaction = require('../config/transaction');
const redis = require('../config/cache');

// error codes can be strings apparently (I played around with this a bit too much)
const POST_NOT_FOUND = 'POST_NOT_FOUND';
const POST_REMOVED = 'POST_REMOVED';
const COMMENT_NOT_FOUND = 'COMMENT_NOT_FOUND';
const COMMENT_DELETED = 'COMMENT_DELETED';

const scoreRow = (post, userVote) => ({
  // This format means that with any one of the requests, the ui has all the meaningful data needed relative
  // to the upvotes & downvotes 
  post_id: post.post_id,
  upvotes: post.upvotes,
  downvotes: post.downvotes,
  score: post.upvotes - post.downvotes,
  user_vote: userVote, // 1, -1 or 0 (no vote)
});


// I found this to be kinda fun, explicit locking in postgres for row updates
// docs for anyone who is interested: https://www.postgresql.org/docs/current/explicit-locking.html
const lockPost = async (client, postId) => {
  const { rows } = await client.query(
    `SELECT post_id, author_id, is_removed
     FROM posts 
     WHERE post_id = $1 FOR UPDATE`, // FOR UPDATE, means to lock this row until this transaction is done
    [postId]
  );
  const post = rows[0];
  if (!post) {
    const err = new Error('Post not found');
    err.code = POST_NOT_FOUND;
    throw err;
  }
  if (post.is_removed) {
    const err = new Error('Cannot vote on a removed post');
    err.code = POST_REMOVED;
    throw err;
  }
  return post;
};

// Applies the change from oldVote to newVote (each 1, -1 or 0) to the post counters and the author's karma
const applyDelta = async (client, post, oldVote, newVote) => {
  let upDelta = 0;
  let downDelta = 0;

  // take back the old vote
  if (oldVote === 1) upDelta -= 1;
  if (oldVote === -1) downDelta -= 1;

  // add the new vote
  if (newVote === 1) upDelta += 1;
  if (newVote === -1) downDelta += 1;

  // update the posts' upvotes & downvotes
  const { rows } = await client.query(
    `UPDATE posts
     SET upvotes = upvotes + $1, downvotes = downvotes + $2
     WHERE post_id = $3
     RETURNING post_id, upvotes, downvotes`,
    [upDelta, downDelta, post.post_id]
  );

  // now we update the poster's karma
  const karmaDelta = newVote - oldVote;
  if (karmaDelta !== 0) {
    await client.query(`UPDATE users 
      SET karma = karma + $1 
      WHERE user_id = $2`, [karmaDelta, post.author_id]);
  }

  return rows[0];
};

const getCurrentVote = async (client, userId, postId) => {
  const { rows } = await client.query(
    `SELECT vote_type 
     FROM post_votes 
     WHERE user_id = $1 AND post_id = $2`,
    [userId, postId]
  );
  return rows[0] ? rows[0].vote_type : 0;
};


// wrapper to make any queries to happen in a function be wrapped in a singular transaction
// this ensures that we mantain concurrency constraints (and it's a lot of fun to actually apply these design patterns)
// sorry omar i needed to steal your function to make it globally exported (../config/transaction.js) ~Yahia

const castVote = (userId, postId, value) =>
  withTransaction(async (client) => {
    const post = await lockPost(client, postId);
    const oldVote = await getCurrentVote(client, userId, postId);
    if (oldVote === 0) {
      // no vote yet: create one
      await client.query(
        `INSERT INTO post_votes (user_id, post_id, vote_type)
         VALUES ($1, $2, $3)`,
        [userId, postId, value]
      );
    } else if (oldVote !== value) {
      await client.query(
        `UPDATE post_votes
         SET vote_type = $3
         WHERE user_id = $1 AND post_id = $2`,
        [userId, postId, value]
      );
    }
    // if the new vote is the same as current vote: do nothing (user can't vote twice on the same post fel 2a5er)

    const counts = await applyDelta(client, post, oldVote, value);
    return scoreRow(counts, value);
  });

// remove user vote. Returns null if they had no vote on this post
const removeVote = (userId, postId) =>
  withTransaction(async (client) => {
    const post = await lockPost(client, postId);

    const { rows } = await client.query(
      `DELETE FROM post_votes 
       WHERE user_id = $1 AND post_id = $2 RETURNING vote_type`,
      [userId, postId]
    );

    // no vote to remove: nothing changed (withTransaction still commits and releases the connection)
    if (!rows[0]) return null;

    const counts = await applyDelta(client, post, rows[0].vote_type, 0);
    return scoreRow(counts, 0);
  });

// userId is optional: if given, the response also says how that user voted
const getScore = async (postId, userId) => {
  const { rows } = await pool.query(
    `SELECT posts.post_id, posts.upvotes, posts.downvotes, post_votes.vote_type
     FROM posts
     LEFT JOIN post_votes ON post_votes.post_id = posts.post_id AND post_votes.user_id = $2
     WHERE posts.post_id = $1`,
    [postId, userId ?? null]
  );
  const post = rows[0];
  if (!post) return null;

  // vote_type is null when the user hasn't voted (or isn't logged in)
  const userVote = post.vote_type === null ? 0 : post.vote_type;
  return scoreRow(post, userVote);
};

// ---------- comment votes ----------
// comments have no upvotes / downvotes columns, so their score is counted from comment_votes

// same idea as lockPost: lock the comment row until the transaction is done
const lockComment = async (client, postId, commentId) => {
  const { rows } = await client.query(
    `SELECT post_id, comment_id, author_id, is_deleted, is_removed
     FROM comments
     WHERE post_id = $1 AND comment_id = $2 FOR UPDATE`,
    [postId, commentId]
  );
  const comment = rows[0];
  if (!comment) {
    const err = new Error('Comment not found');
    err.code = COMMENT_NOT_FOUND;
    throw err;
  }
  if (comment.is_deleted || comment.is_removed) {
    const err = new Error('Cannot vote on a deleted or removed comment');
    err.code = COMMENT_DELETED;
    throw err;
  }
  return comment;
};

const getCurrentCommentVote = async (client, userId, postId, commentId) => {
  const { rows } = await client.query(
    `SELECT vote_type
     FROM comment_votes
     WHERE user_id = $1 AND post_id = $2 AND comment_id = $3`,
    [userId, postId, commentId]
  );
  return rows[0] ? rows[0].vote_type : 0;
};

// the comment author gets the karma, like with posts (a deleted user has author_id null)
const applyCommentKarma = async (client, comment, oldVote, newVote) => {
  const karmaDelta = newVote - oldVote;
  if (karmaDelta === 0) return;
  if (comment.author_id === null) return;

  await client.query(
    `UPDATE users
     SET karma = karma + $1
     WHERE user_id = $2`,
    [karmaDelta, comment.author_id]
  );
};

// counts the comment's votes, same response shape as scoreRow + comment_id
const commentScoreRow = async (client, postId, commentId, userVote) => {
  const { rows } = await client.query(
    `SELECT
       (SELECT COUNT(*) FROM comment_votes
        WHERE post_id = $1 AND comment_id = $2 AND vote_type = 1)::int AS upvotes,
       (SELECT COUNT(*) FROM comment_votes
        WHERE post_id = $1 AND comment_id = $2 AND vote_type = -1)::int AS downvotes`,
    [postId, commentId]
  );
  return {
    post_id: postId,
    comment_id: commentId,
    upvotes: rows[0].upvotes,
    downvotes: rows[0].downvotes,
    score: rows[0].upvotes - rows[0].downvotes,
    user_vote: userVote,
  };
};

const castCommentVote = async (userId, postId, commentId, value) => {
  const result = await withTransaction(async (client) => {
    const comment = await lockComment(client, postId, commentId);
    const oldVote = await getCurrentCommentVote(client, userId, postId, commentId);
    if (oldVote === 0) {
      await client.query(
        `INSERT INTO comment_votes (user_id, post_id, comment_id, vote_type)
         VALUES ($1, $2, $3, $4)`,
        [userId, postId, commentId, value]
      );
    } else if (oldVote !== value) {
      await client.query(
        `UPDATE comment_votes
         SET vote_type = $4
         WHERE user_id = $1 AND post_id = $2 AND comment_id = $3`,
        [userId, postId, commentId, value]
      );
    }
    // same vote again: nothing changes

    await applyCommentKarma(client, comment, oldVote, value);
    return commentScoreRow(client, postId, commentId, value);
  });

  // only after COMMIT: the cached comments of this post have the old scores
  await redis.invalidate(`post_comments:${postId}`);
  return result;
};

// returns null if the user had no vote on this comment
const removeCommentVote = async (userId, postId, commentId) => {
  const result = await withTransaction(async (client) => {
    const comment = await lockComment(client, postId, commentId);

    const { rows } = await client.query(
      `DELETE FROM comment_votes
       WHERE user_id = $1 AND post_id = $2 AND comment_id = $3 RETURNING vote_type`,
      [userId, postId, commentId]
    );
    if (!rows[0]) return null;

    await applyCommentKarma(client, comment, rows[0].vote_type, 0);
    return commentScoreRow(client, postId, commentId, 0);
  });

  if (result) {
    await redis.invalidate(`post_comments:${postId}`);
  }
  return result;
};

module.exports = {
  POST_NOT_FOUND,
  POST_REMOVED,
  COMMENT_NOT_FOUND,
  COMMENT_DELETED,
  castVote,
  removeVote,
  getScore,
  castCommentVote,
  removeCommentVote,
};
