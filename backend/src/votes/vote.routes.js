const express = require('express');
const requireAuth = require('../auth/requireAuth');
const voteController = require('./vote.controller');

const router = express.Router();

// literally only 3 routes (what a role)
router.post('/:id/vote', requireAuth, voteController.vote);
router.delete('/:id/vote', requireAuth, voteController.unvote);
router.get('/:id/score', voteController.getScore);

// comment votes
router.post('/:id/comments/:commentId/vote', requireAuth, voteController.voteComment);
router.delete('/:id/comments/:commentId/vote', requireAuth, voteController.unvoteComment);

module.exports = router;
