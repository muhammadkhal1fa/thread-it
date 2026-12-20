import { useEffect, useRef, useState } from 'react'
import LeftNav from '../components/LeftNav.jsx'
import { fetchJoinedCommunities, NOT_LOGGED_IN } from '../api/community.js'
import { createPost, TAG_VALUES } from '../api/post.js'
import './CreatePostPage.css'

const TITLE_MAX_LENGTH = 300

export default function CreatePostPage({ currentUser, onOpenAuth, onPosted }) {
  // the communities the user is a member of
  const [communities, setCommunities] = useState([])
  const [community, setCommunity] = useState(null)
  const [isCommunityMenuOpen, setIsCommunityMenuOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  // names of the chosen tags
  const [chosenTags, setChosenTags] = useState([])
  const [isTagListOpen, setIsTagListOpen] = useState(false)
  const [image, setImage] = useState('')
  const [isImageInputOpen, setIsImageInputOpen] = useState(false)
  const [video, setVideo] = useState('')
  const [isVideoInputOpen, setIsVideoInputOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const communityMenuRef = useRef(null)

  // load the communities the user joined (again whenever a different user logs in)
  useEffect(() => {
    if (!currentUser) return

    const loadCommunities = async () => {
      try {
        setCommunities(await fetchJoinedCommunities())
      } catch (err) {
        console.error(err)
      }
    }
    loadCommunities()
  }, [currentUser])

  // while the community menu is open, close it when the user clicks anywhere outside it
  useEffect(() => {
    if (!isCommunityMenuOpen) return

    // if the click happened outside the drop down list then we close it. 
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

  const toggleTag = (name) => {
    if (chosenTags.includes(name)) {
      setChosenTags(chosenTags.filter((chosen) => chosen !== name))
    } else {
      setChosenTags([...chosenTags, name])
    }
  }

  const handleSubmit = async () => {
    if (!currentUser) {
      onOpenAuth('login')
      return
    }

    let tag = 0
    for (const name of chosenTags) { // this is because we did the tags as a bitmask 
      tag = tag + TAG_VALUES[name]
    }

    setIsSubmitting(true)
    setError('')
    try {
      await createPost({
        communityId: community.community_id,
        title: title.trim(),
        body: body.trim(),
        tag,
        image: image.trim(),
        video: video.trim(),
      })
      onPosted(community.name)
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setError(err.message)
      }
      setIsSubmitting(false)
    }
  }

  // you can't post without a community and a title
  let canPost = false
  if (community !== null && title.trim() !== '' && !isSubmitting) {
    canPost = true
  }

  let communityLabel = 'Select Community'
  if (community !== null) {
    communityLabel = 't/' + community.name
  }

  let communityMenuContent = null
  if (communities.length === 0) { // user isn't in a community yet
    communityMenuContent = <p className="create-post-community-empty">Join a community to post in it</p>
  } else {
    communityMenuContent = communities.map((item) => {
      let className = 'create-post-community-item'
      if (community !== null && item.community_id === community.community_id) {
        className = 'create-post-community-item selected'
      }
      return (
        <button
          key={item.community_id}
          type="button"
          className={className}
          onClick={() => {
            setCommunity(item)
            setIsCommunityMenuOpen(false)
          }}
        >
          t/{item.name}
        </button>
      )
    })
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
                {communityMenuContent}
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

        <div className="create-post-tag-row">
          <button
            type="button"
            className="create-post-tags"
            onClick={() => setIsTagListOpen((prev) => !prev)}
          >
            <TagIcon />
            <span>Add tags</span>
          </button>

          {Object.keys(TAG_VALUES).map((name) => {
            const isChosen = chosenTags.includes(name) // check if the current tag is already selected
            if (!isTagListOpen && !isChosen) return null
            return (
              <button
                key={name}
                type="button"
                className={isChosen ? 'create-post-tag chosen' : 'create-post-tag'}
                onClick={() => toggleTag(name)}
              >
                {name}
              </button>
            )
          })}
        </div>

        <div className="create-post-media">
          <span className="create-post-media-label">Media (optional)</span>
          {/* disabled until uploads are supported by the backend */}
          <div className="create-post-media-buttons">
            <button
              type="button"
              className="create-post-media-button"
              disabled
              title="Uploads are coming soon"
              onClick={() => setIsImageInputOpen((prev) => !prev)}
            >
              <UploadIcon />
              <span>Add image</span>
            </button>
            <button
              type="button"
              className="create-post-media-button"
              disabled
              title="Uploads are coming soon"
              onClick={() => setIsVideoInputOpen((prev) => !prev)}
            >
              <LinkIcon />
              <span>Add video</span>
            </button>
          </div>

          {isImageInputOpen && (
            <input
              type="url"
              className="create-post-media-input"
              placeholder="Image URL"
              value={image}
              onChange={(e) => setImage(e.target.value)}
            />
          )}
          {isImageInputOpen && image.trim() !== '' && (
            <img className="create-post-media-preview" src={image.trim()} alt="" />
          )}

          {isVideoInputOpen && (
            <input
              type="url"
              className="create-post-media-input"
              placeholder="Video URL"
              value={video}
              onChange={(e) => setVideo(e.target.value)}
            />
          )}
        </div>

        <div className="create-post-editor">
          <textarea
            className="create-post-body"
            placeholder="Body text (optional, Markdown supported)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>

        {error && <p className="create-post-error">{error}</p>}

        <div className="create-post-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canPost}
            onClick={handleSubmit}
          >
            {isSubmitting ? 'Posting…' : 'Post'}
          </button>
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
