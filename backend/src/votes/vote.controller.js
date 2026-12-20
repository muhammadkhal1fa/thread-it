const voteService = require('./vote.service');

const isValidPostID = (id) => Number.isInteger(id) && id > 0;

// POST /posts/:id/vote  { value: 1 | -1 }
const vote = async (req, res) => {
  try {
    const postId = Number(req.params.id);
    if (!isValidPostID(postId)) {
      return res.status(400).json({ error: 'Invalid post ID' });
    }

    if(!req.body){
      return res.status(400).json({ error: 'request must contain a body with a vote value (1 or -1)' });
    }

    const value = Number(req.body.value);
    if (!(value == 1 || value == -1)) {
      return res.status(400).json({ error: 'value must be 1 (upvote) or -1 (downvote)' });
    }

    // valid request, so now we go to db
    const result = await voteService.castVote(req.session.userId, postId, value);
    return res.status(200).json(result);
  } catch (err) {
    if (err.code === voteService.POST_NOT_FOUND) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (err.code === voteService.POST_REMOVED) {
      return res.status(403).json({ error: 'Cannot vote on a removed post' });
    }
    console.error('Error voting on post:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /posts/:id/vote
const unvote = async (req, res) => {
  try {
    const postId = Number(req.params.id);
    if (!isValidPostID(postId)) {
      return res.status(400).json({ error: 'Invalid post ID' });
    }

    const result = await voteService.removeVote(req.session.userId, postId);
    if (!result) {
      return res.status(404).json({ error: 'You have not voted on this post' });
    }
    return res.status(200).json(result);
  } catch (err) {
    if (err.code === voteService.POST_NOT_FOUND) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (err.code === voteService.POST_REMOVED) {
      return res.status(403).json({ error: 'Cannot vote on a removed post' });
    }
    console.error('Error removing vote:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /posts/:id/score
const getScore = async (req, res) => {
  try {
    const postId = Number(req.params.id);
    if (!isValidPostID(postId)) {
      return res.status(400).json({ error: 'Invalid post ID' });
    }

    const result = await voteService.getScore(postId, req.session.userId);
    if (!result) {
      return res.status(404).json({ error: 'Post not found' });
    }
    return res.status(200).json(result);
  } catch (err) {
    console.error('Error fetching post score:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /posts/:id/comments/:commentId/vote  { value: 1 | -1 }
const voteComment = async (req, res) => {
  try {
    const postId = Number(req.params.id);
    const commentId = Number(req.params.commentId);
    if (!isValidPostID(postId) || !isValidPostID(commentId)) {
      return res.status(400).json({ error: 'Invalid post or comment ID' });
    }

    if (!req.body) {
      return res.status(400).json({ error: 'request must contain a body with a vote value (1 or -1)' });
    }

    const value = Number(req.body.value);
    if (!(value == 1 || value == -1)) {
      return res.status(400).json({ error: 'value must be 1 (upvote) or -1 (downvote)' });
    }

    const result = await voteService.castCommentVote(req.session.userId, postId, commentId, value);
    return res.status(200).json(result);
  } catch (err) {
    if (err.code === voteService.COMMENT_NOT_FOUND) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    if (err.code === voteService.COMMENT_DELETED) {
      return res.status(403).json({ error: 'Cannot vote on a deleted or removed comment' });
    }
    console.error('Error voting on comment:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /posts/:id/comments/:commentId/vote
const unvoteComment = async (req, res) => {
  try {
    const postId = Number(req.params.id);
    const commentId = Number(req.params.commentId);
    if (!isValidPostID(postId) || !isValidPostID(commentId)) {
      return res.status(400).json({ error: 'Invalid post or comment ID' });
    }

    const result = await voteService.removeCommentVote(req.session.userId, postId, commentId);
    if (!result) {
      return res.status(404).json({ error: 'You have not voted on this comment' });
    }
    return res.status(200).json(result);
  } catch (err) {
    if (err.code === voteService.COMMENT_NOT_FOUND) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    if (err.code === voteService.COMMENT_DELETED) {
      return res.status(403).json({ error: 'Cannot vote on a deleted or removed comment' });
    }
    console.error('Error removing comment vote:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  vote,
  unvote,
  getScore,
  voteComment,
  unvoteComment,
};
