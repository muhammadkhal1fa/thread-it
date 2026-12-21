import { useState } from 'react'
import './PasswordToggle.css'

// the eye button inside a password box: shows or hides what was typed
// its parent needs position: relative, the button sits on the right edge
export default function PasswordToggle({ isVisible, onToggle }) {
  let title = 'Show password'
  if (isVisible) {
    title = 'Hide password'
  }

  return (
    <button
      type="button"
      className="password-toggle"
      title={title}
      // keep the cursor in the box when the eye is clicked
      onMouseDown={(event) => event.preventDefault()}
      onClick={onToggle}
    >
      {isVisible ? <EyeOffIcon /> : <EyeIcon />}
    </button>
  )
}

// a plain password box with the eye button (used in Settings)
export function PasswordInput({ value, onChange, autoFocus }) {
  const [isVisible, setIsVisible] = useState(false)

  let type = 'password'
  if (isVisible) {
    type = 'text'
  }

  return (
    <div className="password-input">
      <input
        className="password-input-box"
        type={type}
        value={value}
        onChange={onChange}
        autoFocus={autoFocus}
      />
      <PasswordToggle isVisible={isVisible} onToggle={() => setIsVisible(!isVisible)} />
    </div>
  )
}

// open eye: the password is hidden, click to show it
function EyeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

// crossed-out eye: the password is showing, click to hide it
function EyeOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17.8 17.8 0 0 1-3.2 4.2" />
      <path d="M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  )
}
