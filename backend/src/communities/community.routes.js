const express = require('express');
const requireAuth = require('../auth/requireAuth');
const communityController = require('./community.controller');

const router = express.Router();

router.post('/', requireAuth, communityController.create);
router.get('/:id', communityController.getById);
router.patch('/:id', requireAuth, communityController.update);
router.put('/:id', requireAuth, communityController.update);
router.delete('/:id', requireAuth, communityController.remove);

module.exports = router;