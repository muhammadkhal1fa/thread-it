// thrown when the backend answers 401, so pages can open the log in pop up
export const NOT_LOGGED_IN = 'NOT_LOGGED_IN'

function notLoggedInError() {
  const error = new Error('You need to log in first')
  error.code = NOT_LOGGED_IN
  return error
}

async function responseError(response, fallback) {
  if (response.status === 401) return notLoggedInError()
  const data = await response.json().catch(() => null)
  return new Error(data?.error || fallback)
}

// returns { chat_id, created_at } or existing chat 
export async function startChat(otherUserId) {
  const response = await fetch('/api/chats', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: otherUserId }),
  })
  if (!response.ok) throw await responseError(response, 'Could not start chat')
  const data = await response.json()
  return data.chat
}

// returns [{ chat_id, other_user_id, username, displayname }]
export async function fetchChats() {
  const response = await fetch('/api/chats')
  if (!response.ok) throw await responseError(response, 'Could not load chats')
  const data = await response.json()
  return data.chats
}

// pass afterMessageId to get only the messages newer than that one
// returns [{ message_id, sender_id, body, created_at }]
export async function fetchMessages(chatId, afterMessageId) {
  const params = new URLSearchParams()
  if (afterMessageId !== undefined) params.set('after', String(afterMessageId))
  const query = params.size ? '?' + params.toString() : ''

  const response = await fetch(`/api/chats/${chatId}/messages${query}`)
  if (!response.ok) throw await responseError(response, 'Could not load messages')
  const data = await response.json()
  return data.messages
}

// returns the saved message: { message_id, sender_id, body, created_at }
export async function sendMessage(chatId, body) {
  const response = await fetch(`/api/chats/${chatId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  })
  if (!response.ok) throw await responseError(response, 'Could not send message')
  const data = await response.json()
  return data.message
}


export async function deleteMessage(chatId, messageId) {
  const response = await fetch(`/api/chats/${chatId}/messages/${messageId}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw await responseError(response, 'Could not delete message')
}
