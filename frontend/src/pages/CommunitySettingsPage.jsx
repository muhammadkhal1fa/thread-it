import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import LeftNav from '../components/LeftNav.jsx'
import {
  AppearanceSection,
  JoinRequestsSection,
  MembersSection,
  ModeratorsSection,
  RulesSection,
} from '../components/CommunitySettingsSections.jsx'
import { fetchCommunity, findCommunityByName, NOT_LOGGED_IN, updateCommunity } from '../api/community.js'
import { useCommunityRole } from '../communityRole.js'
import './CreateCommunityPage.css' // same form look as "Create a community"
import './CommunitySettingsPage.css'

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

// the tabs of the page; join requests only exist for private communities,
// moderators don't get the owner-only tabs (the backend refuses those requests from them anyway)
const TABS = [
  { id: 'general', label: 'General' },
  { id: 'appearance', label: 'Appearance', ownerOnly: true },
  { id: 'rules', label: 'Rules' },
  { id: 'members', label: 'Members' },
  { id: 'moderators', label: 'Moderators', ownerOnly: true },
  { id: 'requests', label: 'Join requests', privateOnly: true },
]

// the form values for a community from the backend (null fields become empty text boxes)
function toForm(community) {
  return {
    name: community.name,
    description: community.description || '',
    category: community.category || '',
    visibility: community.visibility || 'public',
  }
}

// only the fields that actually changed, in the shape the backend wants (empty text becomes null)
// a moderator may not change the name or visibility, so those are never sent for them
function changedFields(saved, form, isOwner) {
  const changes = {}
  if (isOwner && form.name.trim() !== saved.name) changes.name = form.name.trim()
  if (form.description.trim() !== saved.description) changes.description = form.description.trim() || null
  if (form.category.trim() !== saved.category) changes.category = form.category.trim() || null
  if (isOwner && form.visibility !== saved.visibility) changes.visibility = form.visibility
  return changes
}

export default function CommunitySettingsPage({ communityName, currentUser, onOpenAuth }) {
  const navigate = useNavigate()
  // 'loading', 'ready', 'not-found' or 'error'
  const [status, setStatus] = useState('loading')
  const [community, setCommunity] = useState(null)
  // saved = what the backend has now, form = what is in the inputs
  const [saved, setSaved] = useState(null)
  const [form, setForm] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [activeTab, setActiveTab] = useState('general')
  // 'owner', 'moderator' or null; roleLoading while the moderator list is still being fetched
  const [role, roleLoading] = useCommunityRole(community, currentUser)
  const isOwner = role === 'owner'

  // find the community by its name in the URL, then load all of its fields
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const found = await findCommunityByName(communityName)
        if (cancelled) return
        if (!found) {
          setStatus('not-found')
          return
        }
        const full = await fetchCommunity(found.community_id)
        if (cancelled) return
        setCommunity(full)
        setSaved(toForm(full))
        setForm(toForm(full))
        setStatus('ready')
      } catch (err) {
        if (cancelled) return
        console.error(err)
        setStatus('error')
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [communityName])

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setError('')
    setMessage('')
  }

  // puts the saved values back in the form
  const handleReset = () => {
    setForm(saved)
    setError('')
    setMessage('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault() // a <form> reloads the page by default, this stops it

    const changes = changedFields(saved, form, isOwner)
    if (Object.keys(changes).length === 0) {
      setMessage('Nothing to save')
      return
    }

    setIsSaving(true)
    setError('')
    setMessage('')
    try {
      const updated = await updateCommunity(community.community_id, changes)
      setCommunity(updated)
      setSaved(toForm(updated))
      setForm(toForm(updated))
      setMessage('Saved')
      // the page is found by name, so after a rename the URL has to follow
      if (changes.name !== undefined) {
        navigate('/t/' + encodeURIComponent(updated.name) + '/settings', { replace: true })
      }
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setError(err.message) // keeps what the owner typed
      }
    } finally {
      setIsSaving(false)
    }
  }

  // everything except the form: loading, missing, logged out, not the owner or a moderator
  let notice = null
  if (status === 'loading') {
    notice = <p className="create-community-intro">Loading…</p>
  } else if (status === 'not-found') {
    notice = <p className="create-community-intro">Community not found.</p>
  } else if (status === 'error') {
    notice = <p className="create-community-error">Could not load this community. Try again later.</p>
  } else if (!currentUser) {
    notice = (
      <p className="create-community-notice">
        You need to{' '}
        <button type="button" className="create-community-link" onClick={() => onOpenAuth('login')}>
          log in
        </button>{' '}
        to edit this community.
      </p>
    )
  } else if (roleLoading) {
    notice = <p className="create-community-intro">Loading…</p>
  } else if (role === null) {
    notice = (
      <p className="create-community-notice">Only the owner and moderators of this community can change its settings.</p>
    )
  }

  const visibleTabs = TABS.filter(
    (tab) => (!tab.privateOnly || saved?.visibility === 'private') && (!tab.ownerOnly || isOwner),
  )
  // a tab that isn't allowed (e.g. after a role change) falls back to General
  const currentTab = visibleTabs.some((tab) => tab.id === activeTab) ? activeTab : 'general'

  const backName = community ? community.name : communityName
  const hasChanges = form !== null && Object.keys(changedFields(saved, form, isOwner)).length > 0
  const canSave = form !== null && form.name.trim() !== '' && hasChanges && !isSaving

  return (
    <div className="create-community-layout">
      <div className="create-community-left">
        {currentUser && <LeftNav />}
      </div>

      <main className="create-community">
        <Link className="community-settings-back" to={'/t/' + encodeURIComponent(backName)}>
          ← Back to t/{backName}
        </Link>
        <h1 className="create-community-heading">Community settings</h1>

        {notice}

        {notice === null && (
          <div className="settings-tabs" role="tablist">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={currentTab === tab.id}
                className={currentTab === tab.id ? 'settings-tab active' : 'settings-tab'}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {notice === null && currentTab === 'appearance' && (
          <AppearanceSection community={community} onCommunityChange={setCommunity} onOpenAuth={onOpenAuth} />
        )}
        {notice === null && currentTab === 'rules' && <RulesSection community={community} onOpenAuth={onOpenAuth} />}
        {notice === null && currentTab === 'members' && <MembersSection community={community} />}
        {notice === null && currentTab === 'moderators' && (
          <ModeratorsSection community={community} onOpenAuth={onOpenAuth} />
        )}
        {notice === null && currentTab === 'requests' && (
          <JoinRequestsSection community={community} onOpenAuth={onOpenAuth} />
        )}

        {notice === null && currentTab === 'general' && (
          <form onSubmit={handleSubmit}>
            <label className="create-community-field">
              <span className="create-community-label">
                Name<span className="create-community-required">*</span>
              </span>
              <span className="create-community-name">
                <span className="create-community-prefix">t/</span>
                <input
                  type="text"
                  value={form.name}
                  maxLength={NAME_MAX_LENGTH}
                  onChange={(e) => updateField('name', e.target.value)}
                  disabled={!isOwner}
                />
              </span>
            </label>
            <div className="create-community-count">
              {form.name.length}/{NAME_MAX_LENGTH}
            </div>

            <label className="create-community-field">
              <span className="create-community-label">Description</span>
              <textarea
                className="create-community-description"
                placeholder="What is this community about? (optional)"
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
              />
            </label>

            <label className="create-community-field">
              <span className="create-community-label">Category</span>
              <input
                type="text"
                placeholder="e.g. Gaming, Technology (optional)"
                value={form.category}
                maxLength={CATEGORY_MAX_LENGTH}
                onChange={(e) => updateField('category', e.target.value)}
              />
            </label>

            {/* radio buttons with the same name: only one can be picked at a time */}
            {!isOwner && (
              <p className="community-settings-locked">Only the owner can change the name and who can see the community.</p>
            )}

            <fieldset className="create-community-visibility" disabled={!isOwner}>
              <legend className="create-community-legend">Who can see it?</legend>
              {VISIBILITY_OPTIONS.map((option) => {
                const isChosen = form.visibility === option.value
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
                      onChange={(e) => updateField('visibility', e.target.value)}
                    />
                    <span>
                      <span className="create-community-option-label">{option.label}</span>
                      <span className="create-community-option-description">{option.description}</span>
                    </span>
                  </label>
                )
              })}
            </fieldset>

            {/* message from the backend when saving fails, e.g. the name is taken */}
            {error && <p className="create-community-error">{error}</p>}
            {message && <p className="community-settings-message">{message}</p>}

            <div className="create-community-actions">
              <button
                type="button"
                className="btn btn-grey"
                onClick={handleReset}
                disabled={!hasChanges || isSaving}
              >
                Reset
              </button>
              <button type="submit" className="btn btn-primary" disabled={!canSave}>
                {isSaving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  )
}
