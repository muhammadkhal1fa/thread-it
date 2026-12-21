const express = require('express');
const requireAuth = require('../auth/requireAuth');
const communityController = require('./community.controller');

const router = express.Router();

router.post('/', requireAuth, communityController.create);
router.get('/joined', requireAuth, communityController.listJoinedCommunities);
router.get('/popular', communityController.listPopularCommunities); // has to come before /:id
router.get('/:id', communityController.getById);
router.patch('/:id', requireAuth, communityController.update);
router.put('/:id', requireAuth, communityController.update);
router.delete('/:id', requireAuth, communityController.remove);
router.post('/:id/join', requireAuth, communityController.join);
router.delete('/:id/leave', requireAuth, communityController.leave);
router.get('/:id/rules', communityController.listRules);
router.post('/:id/rules', requireAuth, communityController.createRule);
router.patch('/:id/rules/:ruleId', requireAuth, communityController.updateRule);
router.put('/:id/rules/:ruleId', requireAuth, communityController.updateRule);
router.delete('/:id/rules/:ruleId', requireAuth, communityController.removeRule);
router.get('/:id/moderators', communityController.listModerators);
router.post('/:id/moderators/:userId', requireAuth, communityController.addModerator);
router.delete('/:id/moderators/:userId', requireAuth, communityController.removeModerator);
router.get('/:id/requests', requireAuth, communityController.listJoinRequests);
router.post('/:id/requests/:userId/approve', requireAuth, communityController.approveJoinRequest);
router.delete('/:id/requests/:userId', requireAuth, communityController.rejectJoinRequest); //for mmod
router.delete('/:id/request', requireAuth, communityController.cancelJoinRequest); //for user

module.exports = router;