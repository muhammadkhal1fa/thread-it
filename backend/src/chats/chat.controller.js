const chatService = require('./chat.service');

const MAX_MESSAGE_LENGTH = 10000;

// POST /chats  { userId }  
const startChat = async (req, res) => {
  try {
    const otherUserId = Number(req.body.userId);
    if (!Number.isInteger(otherUserId)) {
      return res.status(400).json({ error: 'userId is required' });
    }
    if (otherUserId === req.session.userId) {
      return res.status(400).json({ error: 'You cannot chat with yourself' });
    }

    const chat = await chatService.findOrCreateChat(req.session.userId, otherUserId);
    // the other person's chat list shows the new chat without a refresh
    req.app.get('io').to(`user_${otherUserId}`).emit('chats changed');
    return res.status(200).json({ chat });
  } catch (err) {
    if (err.code === '23503') {
      return res.status(404).json({ error: 'User not found' });
    }
    console.error('Error starting chat:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /chats  
const listChats = async (req, res) => {
  try {
    const chats = await chatService.listChats(req.session.userId);
    return res.status(200).json({ chats });
  } catch (err) {
    console.error('Error listing chats:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /chats/:chatId/messages  or  ?after=<messageId> 
const getMessages = async (req, res) => {
  try {
    const chatId = Number(req.params.chatId);
    if (!Number.isInteger(chatId)) {
      return res.status(400).json({ error: 'Invalid chat ID' });
    }
    if (!(await chatService.isParticipant(req.session.userId, chatId))) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    const after = req.query.after === undefined ? 0 : Number(req.query.after);
    if (!Number.isInteger(after)) {
      return res.status(400).json({ error: 'after must be a message ID' });
    }

    const messages = await chatService.getMessages(chatId, after);
    return res.status(200).json({ messages });
  } catch (err) {
    console.error('Error fetching messages:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /chats/:chatId/messages  { body }
const sendMessage = async (req, res) => {
  try {
    const chatId = Number(req.params.chatId);
    if (!Number.isInteger(chatId)) {
      return res.status(400).json({ error: 'Invalid chat ID' });
    }
    const body = req.body.body ;
    if (!body || body.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ error: `Message must be between 1 and ${MAX_MESSAGE_LENGTH} characters` });
    }
    if (!(await chatService.isParticipant(req.session.userId, chatId))) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    const message = await chatService.sendMessage(chatId, req.session.userId, body);
    req.app.get('io').to(`chat_${chatId}`).emit('new message', message);
    // both chat lists reload, so this chat moves to the top for both people
    const users = await chatService.getChatUsers(chatId);
    req.app.get('io').to(`user_${users.user_a}`).to(`user_${users.user_b}`).emit('chats changed');
    return res.status(201).json({ message });
  } catch (err) {
    console.error('Error sending message:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteMessage = async (req, res) => {
  try {
    const chatId = Number(req.params.chatId);
    const messageId = Number(req.params.messageId);
    if (!Number.isInteger(chatId) || !Number.isInteger(messageId)) {
      return res.status(400).json({ error: 'Invalid chat ID or message ID' });
    }
    if (!(await chatService.isParticipant(req.session.userId, chatId))) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    const result = await chatService.deleteMessage(chatId, messageId, req.session.userId);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Message not found or you are not the sender' });
    }
    req.app.get('io').to(`chat_${chatId}`).emit('deleted message', { messageId });
    return res.status(200).json({ message: 'Message deleted successfully' });
  } catch (err) {
    console.error('Error deleting message:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  startChat,
  listChats,
  getMessages,
  sendMessage,
  deleteMessage,
};
