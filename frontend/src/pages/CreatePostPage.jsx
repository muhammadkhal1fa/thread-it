import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import LeftNav from '../components/LeftNav.jsx'
import { NOT_LOGGED_IN } from '../api/community.js'
import { useJoinedCommunities } from '../joinedCommunities.js'
import { useSuspensions } from '../suspensions.js'
import { createPost, uploadPostMedia, TAG_VALUES } from '../api/post.js'
import './CreatePostPage.css'

const TITLE_MAX_LENGTH = 300
// the backend allows up to 10 images and videos on one post (MAX_POST_MEDIA)
const MAX_MEDIA = 10

export default function CreatePostPage({ currentUser, onOpenAuth, onPosted }) {
  // the communities the user is a member of (shared list, see joinedCommunities.js),
  // without the ones they are suspended from (see suspensions.js)
  const { getSuspension } = useSuspensions()
  const communities = useJoinedCommunities().joinedCommunities.filter(
    (item) => getSuspension(item.community_id) === null,
  )
  // the community picked in the menu, null until the user picks one
  const [pickedCommunity, setPickedCommunity] = useState(null)
  // a community page's Create Post button opens this page with state { communityId }
  const { state } = useLocation()
  const [isCommunityMenuOpen, setIsCommunityMenuOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  // names of the chosen tags
  const [chosenTags, setChosenTags] = useState([])
  const [isTagListOpen, setIsTagListOpen] = useState(false)
  // the picked images / videos: [{ file, kind, preview }], in the order they will show
  // they are only uploaded to the bucket when the user presses Post
  const [attachments, setAttachments] = useState([])
  // shown when the user tries to go over MAX_MEDIA
  const [mediaError, setMediaError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const communityMenuRef = useRef(null)
  // the file inputs are hidden, the Add image / Add video buttons click them
  const imageInputRef = useRef(null)
  const videoInputRef = useRef(null)

  // the community to post in: the one picked in the menu,
  // otherwise the one whose page the user came from (if they are a member of it)
  let community = pickedCommunity
  if (community === null && state && state.communityId) {
    const fromPage = communities.find((item) => item.community_id === state.communityId)
    if (fromPage) {
      community = fromPage
    }
  }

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

  // kind is 'image' or 'video', depending on which button opened the file picker
  const pickFiles = (event, kind) => {
    const files = Array.from(event.target.files)
    event.target.value = '' // so picking the same files again still fires onChange
    if (files.length === 0) return

    // too many: add none of them and say how many are still allowed
    if (attachments.length + files.length > MAX_MEDIA) {
      const left = MAX_MEDIA - attachments.length
      setMediaError(
        'A post can have up to ' + MAX_MEDIA + ' images and videos. You can add ' + left + ' more.',
      )
      return
    }

    const added = files.map((file) => ({
      file: file,
      kind: kind,
      preview: URL.createObjectURL(file), // local preview, nothing is uploaded yet
    }))
    setAttachments([...attachments, ...added])
    setMediaError('')
  }

  const removeAttachment = (index) => {
    URL.revokeObjectURL(attachments[index].preview)
    setAttachments(attachments.filter((item, i) => i !== index))
    setMediaError('')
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
      // upload the files one by one, the post stores the urls the backend sends back
      // (the backend checks the real file type, so kind comes from its answer)
      const media = []
      for (const attachment of attachments) {
        const uploaded = await uploadPostMedia(attachment.file)
        media.push({ kind: uploaded.type, url: uploaded.url })
      }

      await createPost({
        communityId: community.community_id,
        title: title.trim(),
        body: body.trim(),
        tag,
        media: media,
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
            setPickedCommunity(item)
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
          <span className="create-post-media-label">
            Images and videos (optional, {attachments.length}/{MAX_MEDIA})
          </span>
          <div className="create-post-media-buttons">
            <button
              type="button"
              className="create-post-media-button"
              onClick={() => imageInputRef.current.click()}
            >
              <UploadIcon />
              <span>Add images</span>
            </button>
            <button
              type="button"
              className="create-post-media-button"
              onClick={() => videoInputRef.current.click()}
            >
              <LinkIcon />
              <span>Add videos</span>
            </button>
          </div>

          {/* multiple: the user can pick several files at once */}
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            multiple
            hidden
            onChange={(event) => pickFiles(event, 'image')}
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm"
            multiple
            hidden
            onChange={(event) => pickFiles(event, 'video')}
          />

          {mediaError && <p className="create-post-error">{mediaError}</p>}

          {attachments.length > 0 && (
            <div className="create-post-media-grid">
              {attachments.map((attachment, index) => (
                <div key={attachment.preview} className="create-post-media-item">
                  {attachment.kind === 'image' && <img src={attachment.preview} alt="" />}
                  {attachment.kind === 'video' && <video src={attachment.preview} muted />}
                  <button
                    type="button"
                    className="create-post-media-remove"
                    title="Remove"
                    onClick={() => removeAttachment(index)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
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
