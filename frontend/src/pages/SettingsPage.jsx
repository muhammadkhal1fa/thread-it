import { useEffect, useState } from 'react'
import {
  changePassword,
  deleteUserAccount,
  deleteUserAvatar,
  fetchUser,
  updateUserProfile,
  uploadUserAvatar,
} from '../api/user.js'
import { DEFAULT_USER_ICON, getUserIcon, showDefaultUserIcon } from '../utils/format.js'
import { isPasswordValid } from '../utils/passwordRules.js'
import './SettingsPage.css'

const TABS = [
  { id: 'account', label: 'Account' },
  { id: 'profile', label: 'Profile' },
]

function toDateInputValue(dob) {
  if (!dob) return ''
  if (typeof dob === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dob)) {
    return dob.slice(0, 10)
  }
  const parsed = new Date(dob)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toISOString().slice(0, 10)
}

function formatBirthday(dateStr) {
  if (!dateStr) return 'Not set'
  const [year, month, day] = dateStr.split('-').map(Number)
  if (!year || !month || !day) return dateStr
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function SettingsPage({
  currentUser,
  authLoaded = true,
  onOpenAuth,
  onUserUpdated,
  onAccountDeleted,
}) {
  const [activeTab, setActiveTab] = useState('account')

  // Profile & account state loaded from backend
  const [email, setEmail] = useState('')
  const [birthday, setBirthday] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState(DEFAULT_USER_ICON)
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [loadError, setLoadError] = useState('')

  // Active edit modal: null | 'email' | 'password' | 'birthday' | 'delete' | 'displayName' | 'avatar'
  const [activeModal, setActiveModal] = useState(null)

  // Draft values for modals
  const [draftEmail, setDraftEmail] = useState('')
  const [draftCurrentPassword, setDraftCurrentPassword] = useState('')
  const [draftNewPassword, setDraftNewPassword] = useState('')
  const [draftConfirmPassword, setDraftConfirmPassword] = useState('')
  const [draftBirthday, setDraftBirthday] = useState('')
  const [draftDeleteConfirm, setDraftDeleteConfirm] = useState('')
  const [draftDisplayName, setDraftDisplayName] = useState('')
  const [draftAvatarUrl, setDraftAvatarUrl] = useState(DEFAULT_USER_ICON)
  const [draftAvatarFile, setDraftAvatarFile] = useState(null)
  const [resetAvatar, setResetAvatar] = useState(false)

  const [modalError, setModalError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const userId = currentUser?.user_id ?? null
  const loadingProfile = Boolean(userId) && loadedUserId !== userId

  useEffect(() => {
    if (!userId) return

    let cancelled = false

    const loadProfile = async () => {
      try {
        const profile = await fetchUser(userId)
        if (cancelled) return
        setEmail(profile.email || '')
        setBirthday(toDateInputValue(profile.dob))
        setDisplayName(profile.displayname || '')
        setAvatarUrl(getUserIcon(profile.pfp))
        setLoadError('')
      } catch (err) {
        if (cancelled) return
        console.error(err)
        setLoadError('Could not load your settings. Please try refreshing.')
      } finally {
        if (!cancelled) setLoadedUserId(userId)
      }
    }

    loadProfile()
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    if (!activeModal) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSaving) {
        setActiveModal(null)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [activeModal, isSaving])

  const openModal = (modalName) => {
    setModalError('')
    setStatusMessage('')

    if (modalName === 'email') {
      setDraftEmail(email)
    } else if (modalName === 'password') {
      setDraftCurrentPassword('')
      setDraftNewPassword('')
      setDraftConfirmPassword('')
    } else if (modalName === 'birthday') {
      setDraftBirthday(birthday)
    } else if (modalName === 'delete') {
      setDraftDeleteConfirm('')
    } else if (modalName === 'displayName') {
      setDraftDisplayName(displayName)
    } else if (modalName === 'avatar') {
      setDraftAvatarUrl(avatarUrl)
      setDraftAvatarFile(null)
      setResetAvatar(false)
    }

    setActiveModal(modalName)
  }

  const closeModal = () => {
    if (isSaving) return
    setActiveModal(null)
    setModalError('')
  }

  const syncUpdatedUser = (updatedUser) => {
    setEmail(updatedUser.email || '')
    setBirthday(toDateInputValue(updatedUser.dob))
    setDisplayName(updatedUser.displayname || '')
    setAvatarUrl(getUserIcon(updatedUser.pfp))
    if (onUserUpdated) onUserUpdated(updatedUser)
  }

  const handleSaveEmail = async (event) => {
    event.preventDefault()
    if (!userId || isSaving) return

    const trimmed = draftEmail.trim()
    if (!trimmed || !trimmed.includes('@')) {
      setModalError('Please enter a valid email address.')
      return
    }

    setIsSaving(true)
    setModalError('')
    try {
      const updated = await updateUserProfile(userId, { email: trimmed })
      syncUpdatedUser(updated)
      setStatusMessage('Email address updated.')
      setActiveModal(null)
    } catch (err) {
      setModalError(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleSavePassword = async (event) => {
    event.preventDefault()
    if (!userId || isSaving) return

    if (!draftCurrentPassword || !draftNewPassword) {
      setModalError('Please fill in all password fields.')
      return
    }
    if (!isPasswordValid(draftNewPassword)) {
      setModalError('New password must be 8 to 72 characters, with at least one letter and one number.')
      return
    }
    if (draftNewPassword !== draftConfirmPassword) {
      setModalError('New passwords do not match.')
      return
    }

    setIsSaving(true)
    setModalError('')
    try {
      await changePassword(userId, draftCurrentPassword, draftNewPassword)
      setStatusMessage('Password updated.')
      setActiveModal(null)
    } catch (err) {
      setModalError(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveBirthday = async (event) => {
    event.preventDefault()
    if (!userId || isSaving) return

    setIsSaving(true)
    setModalError('')
    try {
      const updated = await updateUserProfile(userId, { dob: draftBirthday || null })
      syncUpdatedUser(updated)
      setStatusMessage('Birthday updated.')
      setActiveModal(null)
    } catch (err) {
      setModalError(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteAccount = async (event) => {
    event.preventDefault()
    if (!userId || isSaving) return

    if (draftDeleteConfirm.trim().toUpperCase() !== 'DELETE') {
      setModalError('Type DELETE to confirm account deletion.')
      return
    }

    setIsSaving(true)
    setModalError('')
    try {
      await deleteUserAccount(userId)
      setActiveModal(null)
      if (onAccountDeleted) onAccountDeleted()
    } catch (err) {
      setModalError(err.message)
      setIsSaving(false)
    }
  }

  const handleSaveDisplayName = async (event) => {
    event.preventDefault()
    if (!userId || isSaving) return

    const trimmed = draftDisplayName.trim()
    if (!trimmed) {
      setModalError('Display name cannot be empty.')
      return
    }

    setIsSaving(true)
    setModalError('')
    try {
      const updated = await updateUserProfile(userId, { displayname: trimmed })
      syncUpdatedUser(updated)
      setStatusMessage('Display name updated.')
      setActiveModal(null)
    } catch (err) {
      setModalError(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleAvatarFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setModalError('')
    setDraftAvatarFile(file)
    setResetAvatar(false)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftAvatarUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSaveAvatar = async (event) => {
    event.preventDefault()
    if (!userId || isSaving) return

    if (!draftAvatarFile && !resetAvatar) {
      setActiveModal(null)
      return
    }

    setIsSaving(true)
    setModalError('')
    try {
      const updated = draftAvatarFile
        ? await uploadUserAvatar(userId, draftAvatarFile)
        : await deleteUserAvatar(userId)
      syncUpdatedUser(updated)
      setStatusMessage(draftAvatarFile ? 'Profile picture updated.' : 'Profile picture reset to default.')
      setActiveModal(null)
    } catch (err) {
      setModalError(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  if (!authLoaded || (userId && loadingProfile && !email)) {
    return (
      <main className="settings-page">
        <div className="settings-container">
          <h1 className="settings-title">Settings</h1>
          <div className="settings-empty">
            <p>Loading your settings...</p>
          </div>
        </div>
      </main>
    )
  }

  if (!currentUser) {
    return (
      <main className="settings-page">
        <div className="settings-container">
          <h1 className="settings-title">Settings</h1>
          <div className="settings-empty">
            <p>Log in to manage your account and profile settings.</p>
            {onOpenAuth && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenAuth('login')}
              >
                Log In
              </button>
            )}
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="settings-page">
      <div className="settings-container">
        <h1 className="settings-title">Settings</h1>

        <div className="settings-tabs" role="tablist" aria-label="Settings sections">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={isActive ? 'settings-tab active' : 'settings-tab'}
                onClick={() => {
                  setActiveTab(tab.id)
                  setStatusMessage('')
                }}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {loadError && (
          <p className="settings-modal-error" role="alert">
            {loadError}
          </p>
        )}

        {statusMessage && (
          <div className="settings-toast" role="status">
            {statusMessage}
          </div>
        )}

        {activeTab === 'account' && (
          <div className="settings-panel" role="tabpanel">
            <section className="settings-section">
              <h2 className="settings-section-title">General</h2>

              <button
                type="button"
                className="settings-row"
                onClick={() => openModal('email')}
              >
                <div className="settings-row-info">
                  <span className="settings-row-label">Email address</span>
                  <span className="settings-row-description">
                    Update the email associated with your account
                  </span>
                </div>
                <div className="settings-row-action">
                  <span className="settings-row-value">{email || 'Not set'}</span>
                  <span className="settings-row-chevron" aria-hidden="true">
                    <ChevronRightIcon />
                  </span>
                </div>
              </button>

              <button
                type="button"
                className="settings-row"
                onClick={() => openModal('password')}
              >
                <div className="settings-row-info">
                  <span className="settings-row-label">Password</span>
                  <span className="settings-row-description">
                    8 to 72 characters, with at least one letter and one number
                  </span>
                </div>
                <div className="settings-row-action">
                  <span className="settings-row-value">••••••••</span>
                  <span className="settings-row-chevron" aria-hidden="true">
                    <ChevronRightIcon />
                  </span>
                </div>
              </button>

              <button
                type="button"
                className="settings-row"
                onClick={() => openModal('birthday')}
              >
                <div className="settings-row-info">
                  <span className="settings-row-label">Birthday</span>
                  <span className="settings-row-description">
                    Used to personalize your experience and verify eligibility
                  </span>
                </div>
                <div className="settings-row-action">
                  <span className="settings-row-value">{formatBirthday(birthday)}</span>
                  <span className="settings-row-chevron" aria-hidden="true">
                    <ChevronRightIcon />
                  </span>
                </div>
              </button>
            </section>

            <section className="settings-section">
              <h2 className="settings-section-title">Advanced</h2>

              <button
                type="button"
                className="settings-row settings-row-danger"
                onClick={() => openModal('delete')}
              >
                <div className="settings-row-info">
                  <span className="settings-row-label">Delete account</span>
                  <span className="settings-row-description">
                    Permanently delete your account and remove your profile
                  </span>
                </div>
                <div className="settings-row-action">
                  <span className="settings-row-chevron" aria-hidden="true">
                    <ChevronRightIcon />
                  </span>
                </div>
              </button>
            </section>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="settings-panel" role="tabpanel">
            <section className="settings-section">
              <h2 className="settings-section-title">General</h2>

              <button
                type="button"
                className="settings-row"
                onClick={() => openModal('displayName')}
              >
                <div className="settings-row-info">
                  <span className="settings-row-label">Display name</span>
                  <span className="settings-row-description">
                    Changing your display name won&apos;t change your username
                  </span>
                </div>
                <div className="settings-row-action">
                  <span className="settings-row-value">
                    {displayName || 'Not set'}
                  </span>
                  <span className="settings-row-chevron" aria-hidden="true">
                    <ChevronRightIcon />
                  </span>
                </div>
              </button>

              <button
                type="button"
                className="settings-row"
                onClick={() => openModal('avatar')}
              >
                <div className="settings-row-info">
                  <span className="settings-row-label">Change profile picture</span>
                  <span className="settings-row-description">
                    Upload a PNG, JPEG, GIF, or WebP image (up to 5 MB)
                  </span>
                </div>
                <div className="settings-row-action">
                  <img
                    className="settings-avatar-thumb"
                    src={avatarUrl}
                    alt="Profile picture preview"
                    onError={showDefaultUserIcon}
                  />
                  <span className="settings-row-chevron" aria-hidden="true">
                    <ChevronRightIcon />
                  </span>
                </div>
              </button>
            </section>
          </div>
        )}
      </div>

      {activeModal && (
        <div className="settings-modal-backdrop" onClick={closeModal}>
          <div
            className="settings-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="settings-modal-header">
              <h2 className="settings-modal-title">
                {activeModal === 'email' && 'Email address'}
                {activeModal === 'password' && 'Change password'}
                {activeModal === 'birthday' && 'Birthday'}
                {activeModal === 'delete' && 'Delete account'}
                {activeModal === 'displayName' && 'Display name'}
                {activeModal === 'avatar' && 'Change profile picture'}
              </h2>
              <button
                type="button"
                className="settings-modal-close"
                onClick={closeModal}
                disabled={isSaving}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {activeModal === 'email' && (
              <form className="settings-modal-form" onSubmit={handleSaveEmail}>
                <label className="settings-field">
                  <span>New email address</span>
                  <input
                    type="email"
                    value={draftEmail}
                    onChange={(e) => setDraftEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoFocus
                  />
                </label>
                {modalError && <p className="settings-modal-error">{modalError}</p>}
                <div className="settings-modal-actions">
                  <button type="button" className="btn btn-grey" onClick={closeModal} disabled={isSaving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'password' && (
              <form className="settings-modal-form" onSubmit={handleSavePassword}>
                <label className="settings-field">
                  <span>Current password</span>
                  <input
                    type="password"
                    value={draftCurrentPassword}
                    onChange={(e) => setDraftCurrentPassword(e.target.value)}
                    autoFocus
                  />
                </label>
                <label className="settings-field">
                  <span>New password</span>
                  <input
                    type="password"
                    value={draftNewPassword}
                    onChange={(e) => setDraftNewPassword(e.target.value)}
                  />
                </label>
                <label className="settings-field">
                  <span>Confirm new password</span>
                  <input
                    type="password"
                    value={draftConfirmPassword}
                    onChange={(e) => setDraftConfirmPassword(e.target.value)}
                  />
                </label>
                {modalError && <p className="settings-modal-error">{modalError}</p>}
                <div className="settings-modal-actions">
                  <button type="button" className="btn btn-grey" onClick={closeModal} disabled={isSaving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'birthday' && (
              <form className="settings-modal-form" onSubmit={handleSaveBirthday}>
                <label className="settings-field">
                  <span>Date of birth</span>
                  <input
                    type="date"
                    value={draftBirthday}
                    onChange={(e) => setDraftBirthday(e.target.value)}
                    autoFocus
                  />
                </label>
                {modalError && <p className="settings-modal-error">{modalError}</p>}
                <div className="settings-modal-actions">
                  <button type="button" className="btn btn-grey" onClick={closeModal} disabled={isSaving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'delete' && (
              <form className="settings-modal-form" onSubmit={handleDeleteAccount}>
                <p className="settings-modal-text">
                  Once you delete your account, there is no going back. Type{' '}
                  <strong>DELETE</strong> below to confirm.
                </p>
                <label className="settings-field">
                  <span>Confirmation</span>
                  <input
                    type="text"
                    value={draftDeleteConfirm}
                    onChange={(e) => setDraftDeleteConfirm(e.target.value)}
                    placeholder="Type DELETE"
                    autoFocus
                  />
                </label>
                {modalError && <p className="settings-modal-error">{modalError}</p>}
                <div className="settings-modal-actions">
                  <button type="button" className="btn btn-grey" onClick={closeModal} disabled={isSaving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-danger" disabled={isSaving}>
                    {isSaving ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'displayName' && (
              <form className="settings-modal-form" onSubmit={handleSaveDisplayName}>
                <p className="settings-modal-text">
                  Changing your display name won&apos;t change your username.
                </p>
                <label className="settings-field">
                  <span>Display name</span>
                  <input
                    type="text"
                    maxLength={100}
                    value={draftDisplayName}
                    onChange={(e) => setDraftDisplayName(e.target.value)}
                    placeholder="Display name"
                    autoFocus
                  />
                  <span className="settings-field-counter">
                    {100 - draftDisplayName.length} characters remaining
                  </span>
                </label>
                {modalError && <p className="settings-modal-error">{modalError}</p>}
                <div className="settings-modal-actions">
                  <button type="button" className="btn btn-grey" onClick={closeModal} disabled={isSaving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'avatar' && (
              <form className="settings-modal-form" onSubmit={handleSaveAvatar}>
                <div className="settings-avatar-editor">
                  <img
                    className="settings-avatar-preview"
                    src={draftAvatarUrl || DEFAULT_USER_ICON}
                    alt="New profile picture preview"
                    onError={showDefaultUserIcon}
                  />
                  <div className="settings-avatar-controls">
                    <label className="btn btn-grey settings-upload-btn">
                      Upload Image
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/gif,image/webp"
                        onChange={handleAvatarFileChange}
                        hidden
                      />
                    </label>
                    <button
                      type="button"
                      className="settings-reset-link"
                      onClick={() => {
                        setDraftAvatarFile(null)
                        setResetAvatar(true)
                        setDraftAvatarUrl(DEFAULT_USER_ICON)
                        setModalError('')
                      }}
                    >
                      Reset to default
                    </button>
                  </div>
                </div>
                {modalError && <p className="settings-modal-error">{modalError}</p>}
                <div className="settings-modal-actions">
                  <button type="button" className="btn btn-grey" onClick={closeModal} disabled={isSaving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  )
}

function ChevronRightIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}
