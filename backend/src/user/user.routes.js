const express = require('express');
const multer = require('multer');
const requireAuth = require('../auth/requireAuth');
const userController = require('./user.controller');

const router = express.Router();
const pfpUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 0,
    parts: 1,
  },
});

const parsePfpUpload = (req, res, next) => {
  pfpUpload.single('pfp')(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return res.status(status).json({ error: 'Invalid pfp upload' });
    }
    return next(err);
  });
};

router.get('/:id', userController.getById);
router.get('/:id/posts', userController.listPosts); // posts the user wrote
router.get('/:id/comments', userController.listComments); // comments the user wrote
router.patch('/:id', requireAuth, userController.update);
router.put('/:id/password', requireAuth, userController.updatePassword);
router.put('/:id/pfp', requireAuth, parsePfpUpload, userController.uploadAvatar);
router.delete('/:id/pfp', requireAuth, userController.deleteAvatar);
router.delete('/:id', requireAuth, userController.deleteAccount);

module.exports = router;