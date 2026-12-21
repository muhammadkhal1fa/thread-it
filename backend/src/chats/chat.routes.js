const express = require('express');
const requireAuth = require('../auth/requireAuth');
const chatController = require('./chat.controller');
const { notSuspendedFromPlatform } = require('../suspensions/requireNotSuspended');
const router = express.Router();

// users suspended platform-wide can still read their chats but can't start one or send messages
router.post('/',requireAuth, notSuspendedFromPlatform, chatController.startChat);
router.get('/', requireAuth, chatController.listChats);
router.get('/:chatId/messages', requireAuth, chatController.getMessages);
router.post('/:chatId/messages', requireAuth, notSuspendedFromPlatform, chatController.sendMessage);
router.delete('/:chatId/messages/:messageId', requireAuth, chatController.deleteMessage);
module.exports = router;
