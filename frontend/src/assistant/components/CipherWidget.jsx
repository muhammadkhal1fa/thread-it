import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { sendCipherMessage } from '../services/assistant.service.js'
import './CipherWidget.css'

const STARTER_PROMPTS = [
  'How do I create a community?',
  'How do I report a post or comment?',
  'What can moderators do in Mod Insights?',
  'How do direct chats work on Thread-it?',
]

const INLINE_TOKEN_REGEX =
  /(\*\*[^*]+\*\*|`[^`]+`|\/(?:mod\/analytics(?:\?tab=reports)?|communities\/new|submit|settings|search|chat)(?![\w/-]))/g

function CipherMark({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="12 2.5 20.5 7.25 20.5 16.75 12 21.5 3.5 16.75 3.5 7.25" />
      <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
    </svg>
  )
}

function renderInline(text, onNavigate) {
  const parts = String(text).split(INLINE_TOKEN_REGEX)
  return parts.map((part, idx) => {
    if (!part) return null
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      const inner = part.slice(1, -1)
      if (/^\/(mod\/analytics|communities\/new|submit|settings|search|chat)/.test(inner)) {
        return (
          <Link
            key={idx}
            to={inner}
            className="cipher-route-link"
            onClick={onNavigate}
          >
            {inner}
          </Link>
        )
      }
      return <code key={idx} className="cipher-inline-code">{inner}</code>
    }
    if (part.startsWith('/')) {
      return (
        <Link
          key={idx}
          to={part}
          className="cipher-route-link"
          onClick={onNavigate}
        >
          {part}
        </Link>
      )
    }
    return <Fragment key={idx}>{part}</Fragment>
  })
}

function FormattedReply({ text, onNavigate }) {
  const lines = String(text || '').split('\n')
  const blocks = []
  let bulletBuffer = []

  const flushBullets = (keyBase) => {
    if (bulletBuffer.length === 0) return
    blocks.push(
      <ul key={`ul-${keyBase}`} className="cipher-reply-list">
        {bulletBuffer.map((item, i) => (
          <li key={i}>{renderInline(item, onNavigate)}</li>
        ))}
      </ul>,
    )
    bulletBuffer = []
  }

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim()
    if (!line) {
      flushBullets(idx)
      return
    }
    if (/^[-*•]\s+/.test(line)) {
      bulletBuffer.push(line.replace(/^[-*•]\s+/, ''))
      return
    }
    flushBullets(idx)
    blocks.push(
      <p key={`p-${idx}`} className="cipher-reply-p">
        {renderInline(line, onNavigate)}
      </p>,
    )
  })
  flushBullets('end')

  return <div className="cipher-reply-body">{blocks}</div>
}

export default function CipherWidget({ currentUser }) {
  const location = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const listEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen])

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isOpen, messages, sending])

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus()
    }
  }, [isOpen])

  const sendMessage = async (rawText) => {
    const text = String(rawText ?? input).trim()
    if (!text || sending) return

    const history = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }))

    setInput('')
    setError('')
    setMessages((prev) => [...prev, { role: 'user', content: text }])
    setSending(true)

    try {
      const data = await sendCipherMessage({
        message: text,
        history,
        context: {
          currentPath: location.pathname + location.search,
          isLoggedIn: Boolean(currentUser),
        },
      })
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data?.reply || 'No response available.' },
      ])
    } catch (err) {
      setError(err.message || 'Cipher could not respond right now.')
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    sendMessage(input)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage(input)
    }
  }

  const resetChat = () => {
    setMessages([])
    setError('')
    setInput('')
    inputRef.current?.focus()
  }

  return (
    <div className="cipher-root">
      {isOpen && (
        <section
          className="cipher-panel"
          role="dialog"
          aria-label="Cipher — Thread-it Guide"
        >
          <header className="cipher-header">
            <div className="cipher-header-brand">
              <span className="cipher-avatar" aria-hidden="true">
                <CipherMark size={16} />
              </span>
              <div className="cipher-header-text">
                <span className="cipher-title">Cipher</span>
                <span className="cipher-subtitle">Thread-it Guide</span>
              </div>
            </div>

            <div className="cipher-header-actions">
              {messages.length > 0 && (
                <button
                  type="button"
                  className="cipher-icon-btn"
                  title="New chat"
                  aria-label="Start new chat"
                  onClick={resetChat}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <polyline points="3 3 3 8 8 8" />
                  </svg>
                </button>
              )}
              <button
                type="button"
                className="cipher-icon-btn"
                title="Close Cipher"
                aria-label="Close Cipher"
                onClick={() => setIsOpen(false)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </header>

          <div className="cipher-messages">
            {messages.length === 0 ? (
              <div className="cipher-empty">
                <span className="cipher-empty-mark" aria-hidden="true">
                  <CipherMark size={22} />
                </span>
                <h3>Ask Cipher about Thread-it</h3>
                <p>
                  Quick help with posting, t/ communities, direct chats, reporting, and
                  Mod Insights.
                </p>
                <div className="cipher-starters">
                  {STARTER_PROMPTS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      className="cipher-starter-btn"
                      onClick={() => sendMessage(starter)}
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={
                    msg.role === 'user' ? 'cipher-msg user' : 'cipher-msg assistant'
                  }
                >
                  {msg.role === 'assistant' ? (
                    <FormattedReply
                      text={msg.content}
                      onNavigate={() => setIsOpen(false)}
                    />
                  ) : (
                    <span className="cipher-user-text">{msg.content}</span>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="cipher-msg assistant cipher-thinking" aria-live="polite">
                <span className="cipher-dot" />
                <span className="cipher-dot" />
                <span className="cipher-dot" />
              </div>
            )}

            {error && <p className="cipher-error">{error}</p>}
            <div ref={listEndRef} />
          </div>

          <form className="cipher-composer" onSubmit={handleSubmit}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask how to use Thread-it..."
              maxLength={1500}
              rows={1}
            />
            <button
              type="submit"
              className="cipher-send-btn"
              aria-label="Send message"
              disabled={sending || input.trim().length === 0}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={isOpen ? 'cipher-launcher open' : 'cipher-launcher'}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close Cipher assistant' : 'Ask Cipher'}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="cipher-launcher-badge" aria-hidden="true">
          <CipherMark size={15} />
        </span>
        <span className="cipher-launcher-label">Ask Cipher</span>
      </button>
    </div>
  )
}
