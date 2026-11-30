const express = require('express');
const requireAuth = require('../auth/requireAuth');
const userController = require('./user.controller');

const router = express.Router();

router.get('/:id', userController.getById);
router.patch('/:id', requireAuth, userController.update);

module.exports = router;