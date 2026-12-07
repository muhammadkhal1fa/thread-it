const pool = require("../config/db");
const redis = require('../config/cache');

// all comments of one post with the author info
const getCommentsByPost = async (postId) => {
  return redis.cached(`post_comments:${postId}`, 60, async () => {
    const result = await pool.query(
      `SELECT c.comment_id, c.parent_comment_id, c.depth, c.body,
              c.reply_count, c.is_deleted, c.is_removed,
              c.created_at, c.updated_at,
              c.author_id, u.username, u.displayname, u.pfp
       FROM comments c
       LEFT JOIN users u ON u.user_id = c.author_id
       WHERE c.post_id = $1
       ORDER BY c.created_at, c.comment_id`,
      [postId],
    );
    return result.rows;
  });
};

// turns the flat list into a tree userId is used for can_edit
const buildCommentTree = (rows, userId) => {
  const byId = new Map();

  rows.forEach((row) => {
    byId.set(row.comment_id, {
      comment_id: row.comment_id,
      parent_comment_id: row.parent_comment_id,
      depth: row.depth,
      body: row.body,
      author: row.author_id === null ? null : {
        user_id: row.author_id,
        username: row.username,
        displayname: row.displayname,
        pfp: row.pfp,
      },
      created_at: row.created_at,
      updated_at: row.updated_at,
      is_deleted: row.is_deleted,
      is_removed: row.is_removed,
      reply_count: row.reply_count,
      can_edit: userId !== undefined && row.author_id === userId,
      replies: [],
    });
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


module.exports = {
  getCommentsByPost,
  buildCommentTree,
  maskTree,
  countTree,
};

