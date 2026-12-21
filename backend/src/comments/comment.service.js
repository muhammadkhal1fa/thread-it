const pool = require("../config/db");
const redis = require('../config/cache');
const withTransaction = require('../config/transaction');
const { toPfpUrl } = require('../user/user.storage');

const POST_NOT_FOUND = 'POST_NOT_FOUND';
const PARENT_NOT_FOUND = 'PARENT_NOT_FOUND';
const PARENT_DELETED = 'PARENT_DELETED';
const COMMENT_NOT_FOUND = 'COMMENT_NOT_FOUND';

const fail = (code, message) => {
  const err = new Error(message);
  err.code = code;
  return err;
};


// all comments of one post with the author info
const getCommentsByPost = async (postId) => {
  return redis.cached(`post_comments:${postId}`, 60, async () => {
    const result = await pool.query(
      `SELECT c.comment_id, c.parent_comment_id, c.depth, c.body,
              c.reply_count, c.is_deleted, c.is_removed,
              c.created_at, c.updated_at,
              c.author_id, u.username, u.displayname, u.pfp,
              (SELECT COUNT(*) FROM comment_votes v
               WHERE v.post_id = c.post_id AND v.comment_id = c.comment_id AND v.vote_type = 1)::int AS upvotes,
              (SELECT COUNT(*) FROM comment_votes v
               WHERE v.post_id = c.post_id AND v.comment_id = c.comment_id AND v.vote_type = -1)::int AS downvotes
       FROM comments c
       LEFT JOIN users u ON u.user_id = c.author_id
       WHERE c.post_id = $1
       ORDER BY c.created_at, c.comment_id`,
      [postId],
    );
    return result.rows;
  });
};

// adds user_vote (1, -1 or 0) to every comment row: how the logged in user voted on it
// not inside getCommentsByPost because that one is cached for everyone
const addUserVotes = async (rows, postId, userId) => {
  const votes = new Map();
  if (userId) {
    const result = await pool.query(
      `SELECT comment_id, vote_type
       FROM comment_votes
       WHERE post_id = $1 AND user_id = $2`,
      [postId, userId],
    );
    result.rows.forEach((vote) => {
      votes.set(vote.comment_id, vote.vote_type);
    });
  }

  return rows.map((row) => {
    let userVote = 0;
    if (votes.has(row.comment_id)) {
      userVote = votes.get(row.comment_id);
    }
    return { ...row, user_vote: userVote };
  });
};

// turns the flat list into a tree userId is used for can_edit
const buildCommentTree = (rows, userId) => {
  const byId = new Map();

  rows.forEach((row) => {
    byId.set(row.comment_id, toNode(row, userId));
  });

  //attach every node to its parent
  const roots = [];
  byId.forEach((node) => {
    if (node.parent_comment_id === null) {
      roots.push(node);
    } else {
      byId.get(node.parent_comment_id).replies.push(node);
    }
  });

  return roots;
};


// keeps comments as "[deleted by user]"/"[removed by moderator]" if they still have replies, drops them otherwise
const maskTree = (nodes) => {
  const result = [];

  nodes.forEach((node) => {
    
    node.replies = maskTree(node.replies);
    node.reply_count = node.replies.length;   // trimmed reply count

    if (!node.is_deleted && !node.is_removed) {
      result.push(node);
      return;
    }

    if (node.replies.length === 0) {
      return;
    }

    node.body = node.is_removed ? '[removed by moderator]' : '[deleted by user]';
    node.author = null;
    node.can_edit = false;
    result.push(node);
  });

  return result;
};

const countTree = (nodes) => {
  let total = 0;
  nodes.forEach((node) => {
    total += 1 + countTree(node.replies);
  });
  return total;
};

// creates a comment or a reply in one transaction and returns it as a tree node
const createComment = async (postId, userId, text, parentId) => {
  const row = await withTransaction(async (client) => {
    // 1. lock the post and take the next comment id
    const postResult = await client.query(
      `UPDATE posts SET last_comment_id = last_comment_id + 1
       WHERE post_id = $1 AND is_removed = FALSE
       RETURNING last_comment_id`,
      [postId],
    );
    if (postResult.rows.length === 0) throw fail(POST_NOT_FOUND, 'Post not found');
    const commentId = postResult.rows[0].last_comment_id;

    // 2. top level by default, a reply takes depth and thread from its parent
    let depth = 0;
    let threadId = commentId;
    if (parentId !== null) {
      const parentResult = await client.query(
        `SELECT depth, thread_id, is_deleted, is_removed
         FROM comments
         WHERE post_id = $1 AND comment_id = $2
         FOR UPDATE`,
        [postId, parentId],
      );
      const parent = parentResult.rows[0];
      if (!parent) throw fail(PARENT_NOT_FOUND, 'Parent comment not found');
      if (parent.is_deleted || parent.is_removed) {
        throw fail(PARENT_DELETED, 'Cannot reply to a deleted or removed comment');
      }
      depth = parent.depth + 1;
      threadId = parent.thread_id;
    }

    // 3. insert the comment
    const insertResult = await client.query(
      `INSERT INTO comments
         (post_id, comment_id, parent_comment_id, thread_id, depth, author_id, body)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [postId, commentId, parentId, threadId, depth, userId, text],
    );

    // 4. counters
    await client.query(
      `UPDATE posts
       SET comment_count = comment_count + 1,
           thread_count = thread_count + $2
       WHERE post_id = $1`,
      [postId, parentId === null ? 1 : 0],
    );
    if (parentId !== null) {
      await client.query(
        `UPDATE comments SET reply_count = reply_count + 1
         WHERE post_id = $1 AND comment_id = $2`,
        [postId, parentId],
      );
    }
    const userResult = await client.query(
      `UPDATE users SET comments = comments + 1
       WHERE user_id = $1
       RETURNING username, displayname, pfp`,
      [userId],
    );

    // the comment row + its author's info, for toNode (a new comment has no votes yet)
    return { ...insertResult.rows[0], ...userResult.rows[0], upvotes: 0, downvotes: 0, user_vote: 0 };
  });

  // 5. only after COMMIT: clear the cached comments of this post
  await redis.invalidate(`post_comments:${postId}`);

  // 6. same shape as the tree
  return toNode(row, userId);
};

const toNode = (row, userId) => ({
  comment_id: row.comment_id,
  parent_comment_id: row.parent_comment_id,
  depth: row.depth,
  body: row.body,
  author: row.author_id === null ? null : {
    user_id: row.author_id,
    username: row.username,
    displayname: row.displayname,
    pfp: toPfpUrl(row.pfp), // the stored key of an uploaded avatar becomes its URL
  },
  created_at: row.created_at,
  updated_at: row.updated_at,
  is_deleted: row.is_deleted,
  is_removed: row.is_removed,
  reply_count: row.reply_count,
  upvotes: row.upvotes,
  downvotes: row.downvotes,
  score: row.upvotes - row.downvotes,
  user_vote: row.user_vote,
  can_edit: userId !== undefined && row.author_id === userId,
  replies: [],
});





// one comment, for checking who wrote it before an edit or delete (null if it does not exist)
const getComment = async (postId, commentId) => {
  const result = await pool.query(
    `SELECT post_id, comment_id, author_id, is_deleted, is_removed
     FROM comments
     WHERE post_id = $1 AND comment_id = $2`,
    [postId, commentId],
  );
  return result.rows[0] || null;
};

// the author changes the text of their comment
const updateComment = async (postId, commentId, text) => {
  const result = await pool.query(
    `UPDATE comments SET body = $3, updated_at = NOW()
     WHERE post_id = $1 AND comment_id = $2
       AND is_deleted = FALSE AND is_removed = FALSE
     RETURNING post_id, comment_id, body, updated_at`,
    [postId, commentId, text],
  );
  const comment = result.rows[0] || null;
  if (comment) await redis.invalidate(`post_comments:${postId}`);
  return comment;
};

// the author deletes their comment
const deleteComment = async (postId, commentId, authorId) => {
  await withTransaction(async (client) => {
    // lock order: post, then comment, then user
    await client.query(`SELECT 1 FROM posts WHERE post_id = $1 FOR UPDATE`, [postId]);

    const result = await client.query(
      `UPDATE comments SET is_deleted = TRUE
       WHERE post_id = $1 AND comment_id = $2
         AND is_deleted = FALSE AND is_removed = FALSE
       RETURNING comment_id`,
      [postId, commentId],
    );
    if (result.rows.length === 0) throw fail(COMMENT_NOT_FOUND, 'Comment not found');

    await client.query(
      `UPDATE posts SET comment_count = GREATEST(comment_count - 1, 0) WHERE post_id = $1`,
      [postId],
    );
    await client.query(
      `UPDATE users SET comments = GREATEST(comments - 1, 0) WHERE user_id = $1`,
      [authorId],
    );
  });

  await redis.invalidate(`post_comments:${postId}`);
};


const removeComment = async (postId, commentId) => {
  await withTransaction(async (client) => {
    await client.query(`SELECT 1 FROM posts WHERE post_id = $1 FOR UPDATE`, [postId]);

    const result = await client.query(
      `UPDATE comments SET is_removed = TRUE
       WHERE post_id = $1 AND comment_id = $2
         AND is_deleted = FALSE AND is_removed = FALSE
       RETURNING comment_id`,
      [postId, commentId],
    );
    if (result.rows.length === 0) throw fail(COMMENT_NOT_FOUND, 'Comment not found');

    await client.query(
      `UPDATE posts SET comment_count = GREATEST(comment_count - 1, 0) WHERE post_id = $1`,
      [postId],
    );
  });

  await redis.invalidate(`post_comments:${postId}`);
};

// all comments one user wrote, newest first, for their profile page ($2 = the viewer, null if logged out)
// skips deleted and removed comments, removed posts, and private communities the viewer isn't in
const getCommentsByAuthor = async (authorId, viewerId, limit, offset) => {
  const result = await pool.query(
    `SELECT c.post_id, c.comment_id, c.parent_comment_id, c.body,
            c.created_at, c.updated_at,
            p.title AS post_title,
            cm.community_id, cm.name AS community_name,
            parent_author.username AS parent_username
     FROM comments c
     JOIN posts p ON p.post_id = c.post_id
     JOIN communities cm ON cm.community_id = p.community_id
     LEFT JOIN comments parent
       ON parent.post_id = c.post_id AND parent.comment_id = c.parent_comment_id
     LEFT JOIN users parent_author ON parent_author.user_id = parent.author_id
     WHERE c.author_id = $1
       AND c.is_deleted = FALSE AND c.is_removed = FALSE
       AND p.is_removed = FALSE
       AND (cm.visibility = 'public'
            OR EXISTS (SELECT 1 FROM community_members m
                       WHERE m.community_id = cm.community_id AND m.user_id = $2))
     ORDER BY c.created_at DESC, c.post_id DESC, c.comment_id DESC
     LIMIT $3 OFFSET $4`,
    [authorId, viewerId ?? null, limit, offset],
  );

  return result.rows.map((row) => ({
    post_id: row.post_id,
    comment_id: row.comment_id,
    body: row.body,
    created_at: row.created_at,
    updated_at: row.updated_at,
    replied_to: row.parent_username, // null for a top level comment
    post: {
      post_id: row.post_id,
      title: row.post_title,
    },
    community: {
      community_id: row.community_id,
      name: row.community_name,
    },
  }));
};

module.exports = {
  getCommentsByPost,
  getCommentsByAuthor,
  addUserVotes,
  buildCommentTree,
  maskTree,
  countTree,
  createComment,
  getComment,
  updateComment,
  deleteComment,
  removeComment,
  POST_NOT_FOUND,
  PARENT_NOT_FOUND,
  PARENT_DELETED,
  COMMENT_NOT_FOUND,
};

