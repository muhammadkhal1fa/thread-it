const express = require('express');
const requireAuth = require('../auth/requireAuth');
const commentController = require('./comment.controller');

const router = express.Router({ mergeParams: true });

router.get('/', commentController.list);
router.post('/', requireAuth, commentController.create);


module.exports = router;
