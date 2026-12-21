import { useEffect, useState } from 'react'
import { login, register } from '../api/auth.js'
import { isPasswordValid, PASSWORD_RULES } from '../utils/passwordRules.js'
import PasswordToggle from './PasswordToggle.jsx'
import './AuthPopUp.css'


export default function AuthPopUp({ mode, onClose, onSwitchMode, onLoggedIn }) {
  const [identifier, setIdentifier] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('') // sign up only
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

  const passwordsMatch = password !== '' && password === confirmPassword

  // sign up needs a password that passes every rule, typed the same way twice
  // (log in has no rules, so accounts made before the rules can still log in)
  let canSubmit = false
  if (isSignup) {
    canSubmit = email.trim() !== '' && username.trim() !== '' && isPasswordValid(password) && passwordsMatch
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
              <AuthInput label="Confirm password" type="password" value={confirmPassword} onChange={setConfirmPassword} />

              {/* each rule gets a tick once the password passes it */}
              <ul className="auth-rules">
                {PASSWORD_RULES.map((rule) => (
                  <PasswordRule key={rule.label} label={rule.label} passed={rule.check(password)} />
                ))}
                <PasswordRule label="Passwords match" passed={passwordsMatch} />
              </ul>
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
// password boxes get an eye button that shows / hides what was typed
function AuthInput({ label, type = 'text', value, onChange }) {
  const [isVisible, setIsVisible] = useState(false)
  const isPassword = type === 'password'

  let inputType = type
  let className = 'auth-input'
  if (isPassword) {
    className = 'auth-input has-toggle'
    if (isVisible) {
      inputType = 'text'
    }
  }

  return (
    <label className={className}>
      <input
        type={inputType}
        value={value}
        placeholder=" "
        required
        onChange={(e) => onChange(e.target.value)}
      />
      <span className="auth-input-label">
        {label}<span className="auth-required">*</span>
      </span>
      {isPassword && (
        <PasswordToggle isVisible={isVisible} onToggle={() => setIsVisible(!isVisible)} />
      )}
    </label>
  )
}

// one line of the password checklist under the sign up fields
function PasswordRule({ label, passed }) {
  let className = 'auth-rule'
  let mark = '•'
  if (passed) {
    className = 'auth-rule passed'
    mark = '✓'
  }
  return (
    <li className={className}>
      <span className="auth-rule-mark">{mark}</span>
      {label}
    </li>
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
