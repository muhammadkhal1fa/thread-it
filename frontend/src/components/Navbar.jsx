import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import SearchBar from './SearchBar.jsx'
import { fetchUser } from '../api/user.js'
import { DEFAULT_USER_ICON, getUserIcon, showDefaultUserIcon } from '../utils/format.js'
import './Navbar.css'

export default function Navbar({ currentUser, onOpenAuth, onLogOut }) {
  const navigate = useNavigate()
  // menu here is the more options button (the three beeg dots)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem('theme') === 'dark'
    } catch {
      return false
    }
  })

  // apply theme to <html> and persist across reloads
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.dataset.theme = 'dark'
    } else {
      delete document.documentElement.dataset.theme
    }
    try {
      localStorage.setItem('theme', isDarkMode ? 'dark' : 'light')
    } catch {
      // ignore storage errors (e.g. private mode restrictions)
    }
  }, [isDarkMode])
  // the logged in user's profile picture, remembered with whose it is
  const [avatar, setAvatar] = useState({ userId: null, url: '' })
  const menuRef = useRef(null)

  // /auth/me doesn't include the profile picture, so load it from the user's profile
  useEffect(() => {
    if (!currentUser) return

    const loadAvatar = async () => {
      try {
        const user = await fetchUser(currentUser.user_id)
        setAvatar({ userId: currentUser.user_id, url: getUserIcon(user.pfp) })
      } catch (err) {
        console.error(err)
      }
    }
    loadAvatar()
  }, [currentUser])

  // while the dropdown is open, close it when the user clicks anywhere outside it
  useEffect(() => {
    if (!isMenuOpen) return

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isMenuOpen])

  // until this user's picture has loaded, show the default icon
  let avatarUrl = DEFAULT_USER_ICON
  if (currentUser && avatar.userId === currentUser.user_id) {
    avatarUrl = avatar.url
  }

  return (
    // main logo
    <header className="navbar"> 
      <Link className="navbar-logo" to="/">thread-it</Link>
      
      <SearchBar />
      
      <nav className="navbar-actions">
        {currentUser && (
          <NavLink
            to="/mod/analytics"
            className={({ isActive }) => (isActive ? 'btn btn-mod active' : 'btn btn-mod')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
            </svg>
            <span>{currentUser.role === 'admin' ? 'Admin Insights' : 'Mod Insights'}</span>
          </NavLink>
        )}
        {currentUser && (
          <NavLink
            to="/chat"
            className={({ isActive }) => (isActive ? 'navbar-chat active' : 'navbar-chat')}
            title="Chat"
          >
            <ChatIcon />
          </NavLink>
        )}
        {/* only logged in users can create posts */}
        {currentUser && (
          <Link to="/submit" className="btn navbar-create">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <line x1="12" y1="8" x2="12" y2="16" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
            <span>Create</span>
          </Link>
        )}

        {/* only logged out users need these */}
        {!currentUser && (
          <>
            <button type="button" className="btn btn-grey" onClick={() => onOpenAuth('signup')}>Sign Up</button>
            <button type="button" className="btn btn-primary" onClick={() => onOpenAuth('login')}>Log In</button>
          </>
        )}

        {/* only logged in users get the menu (every option in it needs an account), opened from their profile picture */}
        {currentUser && (
          <div className="navbar-more-wrapper" ref={menuRef}>
            <button
              type="button"
              className={isMenuOpen ? 'navbar-avatar open' : 'navbar-avatar'}
              onClick={() => setIsMenuOpen((prev) => !prev)}
            >
              <img src={avatarUrl} alt={currentUser.username} onError={showDefaultUserIcon} />
            </button>

            {/* drop down menu is shown only when menu is open*/}
            {isMenuOpen && (
              <div className="navbar-more-menu" role="menu">
                <button
                  type="button"
                  className="navbar-more-item"
                  onClick={() => {
                    setIsMenuOpen(false)
                    navigate('/u/' + encodeURIComponent(currentUser.username))
                  }}
                >
                  <span className="navbar-more-item-content">
                    <img className="navbar-more-avatar" src={avatarUrl} alt="" onError={showDefaultUserIcon} />
                    <span>
                      <span className="navbar-more-item-title">View Profile</span>
                      <span className="navbar-more-item-sub">u/{currentUser.username}</span>
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="navbar-more-item"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false)
                    navigate('/settings')
                  }}
                >
                  <span className="navbar-more-item-content">
                    <SettingsIcon />
                    <span>Settings</span>
                  </span>
                </button>

                <button
                  type="button"
                  className="navbar-more-item"
                  aria-pressed={isDarkMode}
                  onClick={() => setIsDarkMode((prev) => !prev)}
                >
                  <span className="navbar-more-item-content">
                    <MoonIcon />
                    <span>Display Mode</span>
                  </span>
                  <span
                    className={isDarkMode ? 'navbar-more-toggle on' : 'navbar-more-toggle'}
                  >
                    <span className="navbar-more-toggle-knob" />
                  </span>
                </button>

                <hr className="navbar-more-divider" />

                <button
                  type="button"
                  className="navbar-more-item"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false)
                    if (onLogOut) onLogOut()
                  }}
                >
                  <span className="navbar-more-item-content">
                    <LogOutIcon />
                    <span>Log Out</span>
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  )
}

function ChatIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.8L3 21l1.9-5A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4z" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 .99-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51.99H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function LogOutIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}
