const express = require('express');
const multer = require('multer');
const requireAuth = require('../auth/requireAuth');
const communityController = require('./community.controller');
const { notSuspendedFromCommunityParam, notSuspendedFromPlatform } = require('../suspensions/requireNotSuspended');

const router = express.Router();

// community image / banner uploads: one file in the "image" field, kept in memory until it goes to the bucket
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // banners can be bigger photos than profile pictures
    files: 1,
    fields: 0,
    parts: 1,
  },
});

const parseImageUpload = (req, res, next) => {
  imageUpload.single('image')(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'The image is too big (max 8 MB)' });
      }
      return res.status(400).json({ error: 'Invalid image upload' });
    }
    return next(err);
  });
};

// suspended users can't create communities (platform-wide only) or join (see suspensions/requireNotSuspended.js)
router.post('/', requireAuth, notSuspendedFromPlatform, communityController.create);
router.get('/joined', requireAuth, communityController.listJoinedCommunities);
router.get('/popular', communityController.listPopularCommunities); // has to come before /:id
router.get('/:id', communityController.getById);
router.patch('/:id', requireAuth, communityController.update);
router.put('/:id', requireAuth, communityController.update);
router.delete('/:id', requireAuth, communityController.remove);
router.put('/:id/image', requireAuth, parseImageUpload, communityController.uploadImage('image'));
router.delete('/:id/image', requireAuth, communityController.removeImage('image'));
router.put('/:id/banner', requireAuth, parseImageUpload, communityController.uploadImage('banner'));
router.delete('/:id/banner', requireAuth, communityController.removeImage('banner'));
router.post('/:id/join', requireAuth, notSuspendedFromCommunityParam('id'), communityController.join);
router.delete('/:id/leave', requireAuth, communityController.leave);
router.get('/:id/rules', communityController.listRules);
router.post('/:id/rules', requireAuth, communityController.createRule);
router.patch('/:id/rules/:ruleId', requireAuth, communityController.updateRule);
router.put('/:id/rules/:ruleId', requireAuth, communityController.updateRule);
router.delete('/:id/rules/:ruleId', requireAuth, communityController.removeRule);
router.get('/:id/moderators', communityController.listModerators);
router.post('/:id/moderators/:userId', requireAuth, communityController.addModerator);
router.delete('/:id/moderators/:userId', requireAuth, communityController.removeModerator);
router.get('/:id/members', requireAuth, communityController.listMembers); // owner/moderators
router.get('/:id/requests', requireAuth, communityController.listJoinRequests);
router.post('/:id/requests/:userId/approve', requireAuth, communityController.approveJoinRequest);
router.delete('/:id/requests/:userId', requireAuth, communityController.rejectJoinRequest); //for mmod
router.delete('/:id/request', requireAuth, communityController.cancelJoinRequest); //for user

module.exports = router;