import { useEffect, useRef, useState } from 'react'
import LeftNav from '../components/LeftNav.jsx'
import './CreatePostPage.css'

const TITLE_MAX_LENGTH = 300

// placeholders until the page is linked to the backend
const PLACEHOLDER_COMMUNITIES = ['Expedition33', 'webdev', 'gaming', 'cairo']

export default function CreatePostPage({ currentUser }) {
  const [community, setCommunity] = useState('')
  const [isCommunityMenuOpen, setIsCommunityMenuOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const communityMenuRef = useRef(null)

  // while the community menu is open, close it when the user clicks anywhere outside it
  useEffect(() => {
    if (!isCommunityMenuOpen) return

    const handleClickOutside = (event) => {
      if (communityMenuRef.current && !communityMenuRef.current.contains(event.target)) {
        setIsCommunityMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isCommunityMenuOpen])

  // you can't post without a community and a title
  let canPost = false
  if (community !== '' && title.trim() !== '') {
    canPost = true
  }

  let communityLabel = 'Select Community'
  if (community !== '') {
    communityLabel = 't/' + community
  }

  return (
    <div className="create-post-layout">
      <div className="create-post-left">
        {currentUser && <LeftNav />}
      </div>

      <main className="create-post">
        <div className="create-post-top">
          <div className="create-post-community" ref={communityMenuRef}>
            <button
              type="button"
              className="create-post-community-button"
              onClick={() => setIsCommunityMenuOpen((prev) => !prev)}
            >
              <span>{communityLabel}</span>
              <ChevronUpDownIcon />
            </button>

            {isCommunityMenuOpen && (
              <div className="create-post-community-menu">
                {PLACEHOLDER_COMMUNITIES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={name === community ? 'create-post-community-item selected' : 'create-post-community-item'}
                    onClick={() => {
                      setCommunity(name)
                      setIsCommunityMenuOpen(false)
                    }}
                  >
                    t/{name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <label className="create-post-title">
          <span className="create-post-title-label">
            Title<span className="create-post-required">*</span>
          </span>
          <input
            type="text"
            value={title}
            maxLength={TITLE_MAX_LENGTH}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <div className="create-post-title-count">
          {title.length}/{TITLE_MAX_LENGTH}
        </div>

        <button type="button" className="create-post-tags">
          <TagIcon />
          <span>Add tags</span>
        </button>

        <div className="create-post-media">
          <span className="create-post-media-label">Media and links (optional)</span>
          <div className="create-post-media-buttons">
            <button type="button" className="create-post-media-button">
              <UploadIcon />
              <span>Add images or video</span>
            </button>
            <button type="button" className="create-post-media-button">
              <LinkIcon />
              <span>Add link</span>
            </button>
          </div>
        </div>

        <div className="create-post-editor">
          <textarea
            className="create-post-body"
            placeholder="Body text (optional, Markdown supported)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>

        <div className="create-post-actions">
          <button type="button" className="btn btn-primary" disabled={!canPost}>Post</button>
        </div>
      </main>
    </div>
  )
}


// AI generated SVGs :mending_heart:

function ChevronUpDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="7 9 12 4 17 9" />
      <polyline points="7 15 12 20 17 15" />
    </svg>
  )
}

function TagIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <circle cx="7" cy="7" r="1.5" />
    </svg>
  )
}

function UploadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 16.6A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25" />
      <polyline points="16 16 12 12 8 16" />
      <line x1="12" y1="12" x2="12" y2="21" />
    </svg>
  )
}

function LinkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  )
}
