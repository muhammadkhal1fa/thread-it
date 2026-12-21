import { useState } from 'react'
import { useNavigate } from 'react-router'
import LeftNav from '../components/LeftNav.jsx'
import { createCommunity, NOT_LOGGED_IN } from '../api/community.js'
import { useJoinedCommunities } from '../joinedCommunities.js'
import './CreateCommunityPage.css'

// the database allows up to 100 characters for a name and 50 for a category
const NAME_MAX_LENGTH = 100
const CATEGORY_MAX_LENGTH = 50

const VISIBILITY_OPTIONS = [
  {
    value: 'public',
    label: 'Public',
    description: 'Anyone can view, post and join',
  },
  {
    value: 'private',
    label: 'Private',
    description: 'Only approved members can see posts. Others ask to join',
  },
]

export default function CreateCommunityPage({ currentUser, onOpenAuth }) {
  const navigate = useNavigate()
  const { reloadJoined } = useJoinedCommunities() // shared list of joined communities (left nav, Join buttons)
  // every field keeps its text in state and its input shows that state (controlled inputs)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [visibility, setVisibility] = useState('public')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault() // a <form> reloads the page by default, this stops it

    if (!currentUser) {
      onOpenAuth('login')
      return
    }

    setIsSubmitting(true)
    setError('')
    try {
      const community = await createCommunity({
        name: name.trim(),
        description: description.trim() || null, // empty becomes null
        category: category.trim() || null,
        visibility,
      })
      // the backend makes the creator a member, so they can post there straight away
      // reload the joined list first, so the new community shows as Joined and appears in the left nav
      await reloadJoined()
      navigate('/t/' + encodeURIComponent(community.name))
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setError(err.message) 
      }
      setIsSubmitting(false) // only on failure, since on success we leave the page
    }
  }


  const canCreate = name.trim() !== '' && !isSubmitting

  return (
    <div className="create-community-layout">
      <div className="create-community-left">
        {currentUser && <LeftNav />}
      </div>

      <main className="create-community">
        <h1 className="create-community-heading">Create a community</h1>
        <p className="create-community-intro">
          Give it a name and tell people what it's about. You'll be its owner.
        </p>

        {!currentUser && (
          <p className="create-community-notice">
            You need to{' '}
            <button type="button" className="create-community-link" onClick={() => onOpenAuth('login')}>
              log in
            </button>{' '}
            to create a community.
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <label className="create-community-field">
            <span className="create-community-label">
              Name<span className="create-community-required">*</span>
            </span>
            <span className="create-community-name">
              <span className="create-community-prefix">t/</span>
              <input
                type="text"
                value={name}
                maxLength={NAME_MAX_LENGTH}
                onChange={(e) => {
                  setName(e.target.value)
                  setError('') 
                }}
                autoFocus
              />
            </span>
          </label>
          <div className="create-community-count">
            {name.length}/{NAME_MAX_LENGTH}
          </div>

          <label className="create-community-field">
            <span className="create-community-label">Description</span>
            <textarea
              className="create-community-description"
              placeholder="What is this community about? (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <label className="create-community-field">
            <span className="create-community-label">Category</span>
            <input
              type="text"
              placeholder="e.g. Gaming, Technology (optional)"
              value={category}
              maxLength={CATEGORY_MAX_LENGTH}
              onChange={(e) => setCategory(e.target.value)}
            />
          </label>

          {/* radio buttons with the same name: only one can be picked at a time */}
          <fieldset className="create-community-visibility">
            <legend className="create-community-legend">Who can see it?</legend>
            {VISIBILITY_OPTIONS.map((option) => {
              const isChosen = visibility === option.value
              return (
                <label
                  key={option.value}
                  className={isChosen ? 'create-community-option chosen' : 'create-community-option'}
                >
                  <input
                    type="radio"
                    name="visibility"
                    value={option.value}
                    checked={isChosen}
                    onChange={(e) => setVisibility(e.target.value)}
                  />
                  <span>
                    <span className="create-community-option-label">{option.label}</span>
                    <span className="create-community-option-description">{option.description}</span>
                  </span>
                </label>
              )
            })}
          </fieldset>

          {/* message from the backend when creating fails */}
          {error && <p className="create-community-error">{error}</p>}

          <div className="create-community-actions">
            <button type="button" className="btn btn-grey" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!canCreate}>
              {isSubmitting ? 'Creating…' : 'Create community'}
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
