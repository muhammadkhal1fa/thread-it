const express = require('express');
const requireAuth = require('../auth/requireAuth');
const chatController = require('./chat.controller');
const router = express.Router();

router.post('/',requireAuth, chatController.startChat);
router.get('/', requireAuth, chatController.listChats);
router.get('/:chatId/messages', requireAuth, chatController.getMessages);
router.post('/:chatId/messages', requireAuth, chatController.sendMessage);

module.exports = router;
