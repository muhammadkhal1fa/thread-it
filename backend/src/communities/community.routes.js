const express = require('express');
const requireAuth = require('../auth/requireAuth');
const communityController = require('./community.controller');

const router = express.Router();

router.post('/', requireAuth, communityController.create);
router.get('/:id', communityController.getById);
router.patch('/:id', requireAuth, communityController.update);
router.put('/:id', requireAuth, communityController.update);
router.delete('/:id', requireAuth, communityController.remove);
router.post('/:id/join', requireAuth, communityController.join);
router.delete('/:id/leave', requireAuth, communityController.leave);
router.get('/:id/moderators', communityController.listModerators);
router.post('/:id/moderators/:userId', requireAuth, communityController.addModerator);
router.delete('/:id/moderators/:userId', requireAuth, communityController.removeModerator);

module.exports = router;