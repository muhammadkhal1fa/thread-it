const pool = require('../config/db');
const { toPfpUrl } = require('../user/user.storage');

const findOrCreateChat = async (userId, otherUserId) => {
  const a = Math.min(userId, otherUserId);
  const b = Math.max(userId, otherUserId);

  await pool.query(
    `INSERT INTO chats (user_a, user_b) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [a, b],
  );
  const result = await pool.query(
    `SELECT chat_id, created_at FROM chats WHERE user_a = $1 AND user_b = $2`,
    [a, b],
  );
  return result.rows[0];
};

const listChats = async (userId) => {
  const result = await pool.query(
    `SELECT c.chat_id, u.user_id AS other_user_id, u.username, u.displayname, u.pfp
     FROM chats c
     JOIN users u ON u.user_id IN (c.user_a, c.user_b) AND u.user_id <> $1
     WHERE $1 IN (c.user_a, c.user_b)
     ORDER BY (SELECT MAX(message_id) FROM chat_messages WHERE chat_id = c.chat_id) DESC NULLS LAST`,
    [userId],
  );
  // the stored key of an uploaded avatar becomes its URL
  return result.rows.map((row) => ({ ...row, pfp: toPfpUrl(row.pfp) }));
};

const isParticipant = async (userId, chatId) => {
  const result = await pool.query(
    `SELECT 1 FROM chats WHERE chat_id = $1 AND $2 IN (user_a, user_b)`,
    [chatId, userId],
  );
  return result.rows.length > 0;
};

// the two people in a chat
const getChatUsers = async (chatId) => {
  const result = await pool.query(
    `SELECT user_a, user_b FROM chats WHERE chat_id = $1`,
    [chatId],
  );
  return result.rows[0];
};

const getMessages = async (chatId, after = 0) => {
  const result = await pool.query(
    `SELECT message_id, sender_id, body, created_at FROM chat_messages
     WHERE chat_id = $1 AND message_id > $2
     ORDER BY message_id`,
    [chatId, after],
  );
  return result.rows;
};

const sendMessage = async (chatId, senderId, body) => {
  const result = await pool.query(
    `INSERT INTO chat_messages (chat_id, sender_id, body) VALUES ($1, $2, $3)
     RETURNING message_id, sender_id, body, created_at`,
    [chatId, senderId, body],
  );
  return result.rows[0];
};

const deleteMessage = async (chatId, messageId, userId) => {
  const result = await pool.query(
    `DELETE FROM chat_messages WHERE chat_id = $1 AND message_id = $2 AND sender_id = $3`,
    [chatId, messageId, userId],
  );
  return result;
}

module.exports = {
  findOrCreateChat,
  listChats,
  isParticipant,
  getChatUsers,
  getMessages,
  sendMessage,
  deleteMessage,
};
