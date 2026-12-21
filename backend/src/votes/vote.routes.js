const express = require('express');
const requireAuth = require('../auth/requireAuth');
const voteController = require('./vote.controller');
const { notSuspendedFromPostParam } = require('../suspensions/requireNotSuspended');

const router = express.Router();

// suspended users can't vote in the post's community (see suspensions/requireNotSuspended.js)
const notSuspended = notSuspendedFromPostParam('id');

// literally only 3 routes (what a role)
router.post('/:id/vote', requireAuth, notSuspended, voteController.vote);
router.delete('/:id/vote', requireAuth, notSuspended, voteController.unvote);
router.get('/:id/score', voteController.getScore);

// comment votes
router.post('/:id/comments/:commentId/vote', requireAuth, notSuspended, voteController.voteComment);
router.delete('/:id/comments/:commentId/vote', requireAuth, notSuspended, voteController.unvoteComment);

module.exports = router;
