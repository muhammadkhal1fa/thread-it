import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate, useParams } from 'react-router'
import { io } from 'socket.io-client'
import { NOT_LOGGED_IN, deleteMessage, fetchChats, fetchMessages, sendMessage, startChat } from '../api/chat.js'
import { fetchSearch } from '../api/search.js'
import { fetchUser } from '../api/user.js'
import { getUserIcon, showDefaultUserIcon } from '../utils/format.js'
import './ChatPage.css'

const MAX_MESSAGE_LENGTH = 10000 // same limit as the backend
const GROUP_GAP_MS = 5 * 60 * 1000 // messages closer than this from the same person share one header

// /chat shows the chat list, /chat/4 also opens chat 4
export default function ChatPage({ currentUser, onOpenAuth }) {
  const navigate = useNavigate()
  const { chatId: chatIdText } = useParams()
  const chatId = chatIdText === undefined ? null : Number(chatIdText)

  const [chats, setChats] = useState([])
  const [chatsStatus, setChatsStatus] = useState('loading') // 'loading', 'ready' or 'error'
  const [isNewChatOpen, setIsNewChatOpen] = useState(false)

  const loadChats = async () => {
    try {
      setChats(await fetchChats())
      setChatsStatus('ready')
    } catch (err) {
      console.error(err)
      setChatsStatus('error')
    }
  }

  // load the list once someone is logged in
  useEffect(() => {
    if (!currentUser) return
    let cancelled = false
    fetchChats()
      .then((list) => {
        if (cancelled) return
        setChats(list)
        setChatsStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        console.error(err)
        setChatsStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [currentUser])

  // after picking someone in "new chat": make (or find) the chat, refresh the list, open it
  const handleStartChat = async (userId) => {
    const chat = await startChat(userId)
    await loadChats()
    setIsNewChatOpen(false)
    navigate('/chat/' + chat.chat_id)
  }

  if (!currentUser) {
    return (
      <main className="chat-page">
        <div className="chat-empty chat-empty-full">
          <ChatBubbleIcon size={56} />
          <h1>Chat with other users</h1>
          <p>Log in to send and receive messages.</p>
          <button type="button" className="btn btn-primary" onClick={() => onOpenAuth('login')}>Log In</button>
        </div>
      </main>
    )
  }

  const openChat = chats.find((chat) => chat.chat_id === chatId)

  return (
    // has-open-chat lets small screens show only the open chat
    <main className={chatId === null ? 'chat-page' : 'chat-page has-open-chat'}>
      <aside className="chat-sidebar">
        <div className="chat-sidebar-header">
          <h1>Chats</h1>
          <button
            type="button"
            className={isNewChatOpen ? 'chat-icon-button active' : 'chat-icon-button'}
            title="Start new chat"
            onClick={() => setIsNewChatOpen((open) => !open)}
          >
            <PlusIcon />
          </button>
        </div>

        {isNewChatOpen && (
          <NewChatSearch
            currentUserId={currentUser.user_id}
            onPick={handleStartChat}
            onClose={() => setIsNewChatOpen(false)}
          />
        )}

        <ChatList chats={chats} status={chatsStatus} onRetry={loadChats} />
      </aside>

      <section className="chat-main">
        {chatId === null && (
          <div className="chat-empty">
            <ChatBubbleIcon size={56} />
            <h2>Welcome to chat!</h2>
            <p>Start a direct chat with another user.</p>
            <button type="button" className="btn btn-primary" onClick={() => setIsNewChatOpen(true)}>
              Start new chat
            </button>
          </div>
        )}

        {chatId !== null && chatsStatus === 'loading' && <p className="chat-status">Loading…</p>}

        {chatId !== null && chatsStatus !== 'loading' && !openChat && (
          <div className="chat-empty">
            <h2>Chat not found</h2>
            <p>It may not exist, or you are not part of it.</p>
          </div>
        )}

        {/* the key gives every chat a fresh conversation (new messages, draft, scroll) */}
        {openChat && (
          <Conversation
            key={openChat.chat_id}
            chat={openChat}
            currentUser={currentUser}
            onOpenAuth={onOpenAuth}
            onBack={() => navigate('/chat')}
          />
        )}
      </section>
    </main>
  )
}

function ChatList({ chats, status, onRetry }) {
  if (status === 'loading') return <p className="chat-status">Loading chats…</p>
  if (status === 'error') {
    return (
      <p className="chat-status">
        Could not load chats. <button type="button" className="chat-link-button" onClick={onRetry}>Try again</button>
      </p>
    )
  }
  if (chats.length === 0) return <p className="chat-status">No chats yet. Press + to start one.</p>

  return (
    <ul className="chat-list">
      {chats.map((chat) => (
        <li key={chat.chat_id}>
          <NavLink
            to={'/chat/' + chat.chat_id}
            className={({ isActive }) => (isActive ? 'chat-list-item active' : 'chat-list-item')}
          >
            <img className="chat-avatar" src={getUserIcon(chat.pfp)} alt="" onError={showDefaultUserIcon} />
            <span className="chat-list-text">
              <span className="chat-list-name">{chat.displayname || chat.username}</span>
              <span className="chat-list-sub">u/{chat.username}</span>
            </span>
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

// a small user search: type a name, click a result to start chatting
function NewChatSearch({ currentUserId, onPick, onClose }) {
  const [query, setQuery] = useState('')
  // the users found and the text they were found for, so old results are never shown for new text
  const [found, setFound] = useState({ query: '', users: [] })
  const [error, setError] = useState('')
  const [isStarting, setIsStarting] = useState(false)

  // wait until typing pauses, then search; the abort cancels a search that is no longer needed
  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed === '') return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const data = await fetchSearch(trimmed, 'users', '8', '0', controller.signal)
        setFound({ query: trimmed, users: data.results.filter((user) => user.user_id !== currentUserId) })
        setError('')
      } catch (err) {
        if (err.name !== 'AbortError') setError('Search failed')
      }
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, currentUserId])

  const trimmed = query.trim()
  const isFound = trimmed !== '' && found.query === trimmed
  const results = isFound ? found.users : []

  const handlePick = async (userId) => {
    setIsStarting(true)
    setError('')
    try {
      await onPick(userId)
    } catch (err) {
      setError(err.message)
      setIsStarting(false)
    }
  }

  return (
    <div className="chat-new">
      <input
        className="chat-new-input"
        type="text"
        placeholder="Search for a username"
        value={query}
        autoFocus
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
        }}
      />
      {error && <p className="chat-error">{error}</p>}
      {results.length > 0 && (
        <ul className="chat-new-results">
          {results.map((user) => (
            <li key={user.user_id}>
              <button
                type="button"
                className="chat-list-item"
                disabled={isStarting}
                onClick={() => handlePick(user.user_id)}
              >
                <img className="chat-avatar" src={getUserIcon(user.pfp)} alt="" onError={showDefaultUserIcon} />
                <span className="chat-list-text">
                  <span className="chat-list-name">{user.displayname || user.username}</span>
                  <span className="chat-list-sub">u/{user.username}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {isFound && results.length === 0 && !error && (
        <p className="chat-status">No users found</p>
      )}
    </div>
  )
}

function Conversation({ chat, currentUser, onOpenAuth, onBack }) {
  const [messages, setMessages] = useState([])
  const [status, setStatus] = useState('loading') // 'loading', 'ready' or 'error'
  const [loadError, setLoadError] = useState('')
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState('')
  // the logged in user's own picture for their messages (/auth/me doesn't include it, like in the Navbar)
  const [myPfp, setMyPfp] = useState(null)

  const listRef = useRef(null)
  const inputRef = useRef(null)

  // load the user's own picture once
  useEffect(() => {
    const loadMyPfp = async () => {
      try {
        const me = await fetchUser(currentUser.user_id)
        setMyPfp(me.pfp)
      } catch (err) {
        console.error(err)
      }
    }
    loadMyPfp()
  }, [currentUser.user_id])
  const stickToBottom = useRef(true) // false once the user scrolls up to read older messages

  // adds messages we don't have yet, kept in id order
  // (socket.io also sends us our own messages, which we already added after sending)
  const addMessages = (newOnes) => {
    if (newOnes.length === 0) return
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.message_id))
      const fresh = newOnes.filter((m) => !seen.has(m.message_id))
      if (fresh.length === 0) return prev
      return [...prev, ...fresh].sort((a, b) => a.message_id - b.message_id)
    })
  }

  // load the whole chat, then socket.io pushes new and deleted messages as they happen
  useEffect(() => {
    let cancelled = false
    let lastId = 0 // newest message we have, so catching up only asks for what is missing
    let loadedOnce = false

    const loadNewer = async () => {
      try {
        const newOnes = await fetchMessages(chat.chat_id, lastId)
        if (cancelled) return
        if (newOnes.length > 0) lastId = Math.max(lastId, newOnes[newOnes.length - 1].message_id)
        addMessages(newOnes)
        loadedOnce = true
        setStatus('ready')
      } catch (err) {
        // only the first load shows an error, a failed catch up just keeps what we have
        if (cancelled || loadedOnce) return
        setLoadError(err.message)
        setStatus('error')
      }
    }

    loadNewer()

    // io() connects to this same site, so the login cookie goes along
    // (vite sends /socket.io on to the backend, see vite.config.js)
    const socket = io()

    // runs on the first connect and after every reconnect: join this chat's room
    // and fetch anything sent while we were not connected
    socket.on('connect', () => {
      socket.emit('join chat', chat.chat_id)
      if (loadedOnce) loadNewer()
    })

    socket.on('new message', (message) => {
      lastId = Math.max(lastId, message.message_id)
      addMessages([message])
    })

    socket.on('deleted message', ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m.message_id !== messageId))
    })

    // leaving the chat (or switching to another one) closes this connection
    return () => {
      cancelled = true
      socket.disconnect()
    }
  }, [chat.chat_id])

  // jump to the newest message when one arrives, unless the user scrolled up
  useLayoutEffect(() => {
    const list = listRef.current
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight
  }, [messages, status])

  const handleScroll = () => {
    const list = listRef.current
    stickToBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80
  }

  // the textarea grows with its text, up to the max-height in the css
  useLayoutEffect(() => {
    const input = inputRef.current
    if (!input) return
    input.style.height = 'auto'
    input.style.height = input.scrollHeight + 'px'
  }, [draft])

  const trimmed = draft.trim()

  const handleSend = async () => {
    if (trimmed === '' || isSending) return
    setIsSending(true)
    setSendError('')
    try {
      const message = await sendMessage(chat.chat_id, trimmed)
      stickToBottom.current = true
      addMessages([message])
      setDraft('')
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) onOpenAuth('login')
      setSendError(err.message)
    } finally {
      setIsSending(false)
      if (inputRef.current) inputRef.current.focus()
    }
  }

  const handleDelete = async (messageId) => {
    try {
      await deleteMessage(chat.chat_id, messageId)
      setMessages((prev) => prev.filter((m) => m.message_id !== messageId))
    } catch (err) {
      setSendError(err.message)
    }
  }

  const otherName = chat.displayname || chat.username

  return (
    <div className="chat-conversation">
      <header className="chat-conversation-header">
        <button type="button" className="chat-icon-button chat-back" title="Back to chats" onClick={onBack}>
          <BackIcon />
        </button>
        {/* the other person's picture and name open their profile */}
        <Link className="chat-profile-link" to={'/u/' + encodeURIComponent(chat.username)}>
          <img className="chat-avatar" src={getUserIcon(chat.pfp)} alt="" onError={showDefaultUserIcon} />
          <div className="chat-list-text">
            <span className="chat-list-name">{otherName}</span>
            <span className="chat-list-sub">u/{chat.username}</span>
          </div>
        </Link>
      </header>

      <div className="chat-messages" ref={listRef} onScroll={handleScroll}>
        {status === 'loading' && <p className="chat-status">Loading messages…</p>}
        {status === 'error' && <p className="chat-status">{loadError}</p>}

        {status === 'ready' && messages.length === 0 && (
          <div className="chat-intro">
            <img className="chat-avatar chat-avatar-large" src={getUserIcon(chat.pfp)} alt="" onError={showDefaultUserIcon} />
            <h2>{otherName}</h2>
            <p>This is the start of your chat with u/{chat.username}. Say hi!</p>
          </div>
        )}

        {messages.map((message, index) => {
          const previous = messages[index - 1]
          const isMine = message.sender_id === currentUser.user_id
          const newDay = !previous || dayKey(previous.created_at) !== dayKey(message.created_at)
          // start a new group when the sender changes, a day starts, or after a long pause
          const startsGroup =
            newDay ||
            previous.sender_id !== message.sender_id ||
            new Date(message.created_at) - new Date(previous.created_at) > GROUP_GAP_MS

          return (
            <div key={message.message_id}>
              {newDay && (
                <div className="chat-day">
                  <span>{dayLabel(message.created_at)}</span>
                </div>
              )}
              <div className={startsGroup ? 'chat-message starts-group' : 'chat-message'}>
                <div className="chat-message-gutter">
                  {startsGroup ? (
                    <img className="chat-avatar" src={getUserIcon(isMine ? myPfp : chat.pfp)} alt="" onError={showDefaultUserIcon} />
                  ) : (
                    <span className="chat-message-hover-time">{timeLabel(message.created_at)}</span>
                  )}
                </div>
                <div className="chat-message-content">
                  {startsGroup && (
                    <div className="chat-message-meta">
                      <span className="chat-message-author">
                        {isMine ? currentUser.displayname || currentUser.username : otherName}
                      </span>
                      <span className="chat-message-time">{timeLabel(message.created_at)}</span>
                    </div>
                  )}
                  <p className="chat-message-body">{message.body}</p>
                </div>
                {/* only your own messages can be deleted */}
                {isMine && (
                  <button
                    type="button"
                    className="chat-message-delete"
                            title="Delete message"
                    onClick={() => handleDelete(message.message_id)}
                  >
                    <TrashIcon />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <form
        className="chat-composer"
        onSubmit={(event) => {
          event.preventDefault()
          handleSend()
        }}
      >
        {sendError && <p className="chat-error">{sendError}</p>}
        <div className="chat-composer-box">
          <textarea
            ref={inputRef}
            className="chat-composer-input"
            rows={1}
            placeholder={'Message ' + otherName}
            value={draft}
            maxLength={MAX_MESSAGE_LENGTH}
            autoFocus
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              // Enter sends, Shift+Enter makes a new line
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                handleSend()
              }
            }}
          />
          <button
            type="submit"
            className="chat-send"
            title="Send message"
            disabled={trimmed === '' || isSending}
          >
            <SendIcon />
          </button>
        </div>
      </form>
    </div>
  )
}

// '2026-12-21' style key in the user's own time zone, to tell days apart
function dayKey(dateText) {
  return new Date(dateText).toDateString()
}

// 'Today', 'Yesterday' or 'Mon, Dec 14, 2026'
function dayLabel(dateText) {
  const date = new Date(dateText)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

// '3:07 PM'
function timeLabel(dateText) {
  return new Date(dateText).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function ChatBubbleIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.8L3 21l1.9-5A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4z" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3.4 20.4 21 12 3.4 3.6l-.01 6.53L15 12 3.39 13.87z" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}
