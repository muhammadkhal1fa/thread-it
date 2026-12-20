import { useEffect, useRef, useState } from 'react'
import SearchBar from './SearchBar.jsx'
import './Navbar.css'

export default function Navbar({
  currentUser,
  onGoHome,
  onOpenSettings,
  onOpenCreatePost,
  onSearch,
  onOpenAuth,
  onLogOut,
  isModAnalyticsActive = false,
  onOpenModAnalytics,
}) {
  // menu here is the more options button (the three beeg dots)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(false)
  const menuRef = useRef(null)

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

  return (
    // main logo
    <header className="navbar"> 
      <a
        className="navbar-logo"
        href="/"
        onClick={(e) => {
          if (onGoHome) {
            e.preventDefault()
            onGoHome()
          }
        }}
      >
        thread-it
      </a>
      
      <SearchBar onSearch={onSearch} />
      
      <nav className="navbar-actions">
        <a
          href="/mod/analytics"
          className={isModAnalyticsActive ? 'btn btn-mod active' : 'btn btn-mod'}
          onClick={(e) => {
            if (onOpenModAnalytics) {
              e.preventDefault()
              onOpenModAnalytics()
            }
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
          </svg>
          <span>Mod Insights</span>
        </a>
        {/* only logged in users can create posts */}
        {currentUser && (
          <a
            href="/submit"
            className="btn navbar-create"
            onClick={(e) => {
              if (onOpenCreatePost) {
                e.preventDefault()
                onOpenCreatePost()
              }
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <line x1="12" y1="8" x2="12" y2="16" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
            <span>Create</span>
          </a>
        )}

        {/* only logged out users need these */}
        {!currentUser && (
          <>
            <button type="button" className="btn btn-grey" onClick={() => onOpenAuth('signup')}>Sign Up</button>
            <button type="button" className="btn btn-primary" onClick={() => onOpenAuth('login')}>Log In</button>
          </>
        )}

        <div className="navbar-more-wrapper" ref={menuRef}>
          <button
            type="button"
            className={isMenuOpen ? 'navbar-more open' : 'navbar-more'}
            onClick={() => setIsMenuOpen((prev) => !prev)}
          >
            •••
          </button>

          {/* drop down menu is shown only when menu is open*/}
          {isMenuOpen && (
            <div className="navbar-more-menu" role="menu">
              <button
                type="button"
                className="navbar-more-item"
                role="menuitem"
                onClick={() => {
                  setIsMenuOpen(false)
                  onOpenSettings?.()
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
      </nav>
    </header>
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
