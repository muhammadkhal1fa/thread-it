import { useEffect, useState } from 'react'
import { login, register } from '../api/auth.js'
import './AuthPopUp.css'


export default function AuthPopUp({ mode, onClose, onSwitchMode, onLoggedIn }) {
  const [identifier, setIdentifier] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // close on Escape
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const isSignup = mode === 'signup'

  let canSubmit = false
  if (isSignup) {
    canSubmit = email.trim() !== '' && username.trim() !== '' && password !== ''
  } else {
    canSubmit = identifier.trim() !== '' && password !== ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canSubmit || isSubmitting) return

    setIsSubmitting(true)
    setError('')
    try {
      let user = null
      if (isSignup) {
        user = await register(email.trim(), username.trim(), password)
      } else {
        user = await login(identifier.trim(), password)
      }
      onLoggedIn(user)
    } catch (err) {
      setError(err.message)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-backdrop" onMouseDown={onClose}>
      {/* stop clicks inside the box from reaching the backdrop */}
      <div className="auth-modal" onMouseDown={(e) => e.stopPropagation()}>
        <button type="button" className="auth-close" onClick={onClose}>
          <CloseIcon />
        </button>

        <form className="auth-form" onSubmit={handleSubmit}>
          <h2 className="auth-title">{isSignup ? 'Sign Up' : 'Log In'}</h2>
          <p className="auth-terms">
            By continuing, you agree to enjoying the dopest of all websites.
          </p>

          {isSignup ? (
            <>
              <AuthInput label="Email" type="email" value={email} onChange={setEmail} />
              <AuthInput label="Username" value={username} onChange={setUsername} />
              <AuthInput label="Password" type="password" value={password} onChange={setPassword} />
            </>
          ) : (
            <>
              <AuthInput label="Email" type="email" value={identifier} onChange={setIdentifier} />
              <AuthInput label="Password" type="password" value={password} onChange={setPassword} />
            </>
          )}

          {error && <p className="auth-error">{error}</p>}

          <p className="auth-switch">
            {isSignup ? 'Already a threadditor? ' : 'New to thread-it? '}
            <button
              type="button"
              className="auth-link"
              onClick={() => onSwitchMode(isSignup ? 'login' : 'signup')}
            >
              {isSignup ? 'Log In' : 'Sign Up'}
            </button>
          </p>

          <button type="submit" className="auth-submit" disabled={!canSubmit || isSubmitting}>
            {isSignup ? 'Continue' : 'Log In'}
          </button>
        </form>
      </div>
    </div>
  )
}

// grey pill input, the label sits inside it and moves up when you type
function AuthInput({ label, type = 'text', value, onChange }) {
  return (
    <label className="auth-input">
      <input
        type={type}
        value={value}
        placeholder=" "
        required
        onChange={(e) => onChange(e.target.value)}
      />
      <span className="auth-input-label">
        {label}<span className="auth-required">*</span>
      </span>
    </label>
  )
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  )
}
