const express = require('express');
const requireAuth = require('../auth/requireAuth');
const commentController = require('./comment.controller');
const { notSuspendedFromPostParam } = require('../suspensions/requireNotSuspended');

const router = express.Router({ mergeParams: true });

// suspended users can't comment in the post's community (see suspensions/requireNotSuspended.js)
const notSuspended = notSuspendedFromPostParam('postId');

router.get('/', commentController.list);
router.post('/', requireAuth, notSuspended, commentController.create);
router.patch('/:commentId', requireAuth, notSuspended, commentController.update); //author only
router.delete('/:commentId', requireAuth, commentController.remove); //author or mod

module.exports = router;
