import { useEffect, useState } from 'react'
import './SettingsPage.css'

const TABS = [
  { id: 'account', label: 'Account' },
  { id: 'profile', label: 'Profile' },
]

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

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('account')

  // Account state
  const [email, setEmail] = useState('user@thread-it.com')
  const [birthday, setBirthday] = useState('')
  const [accountDeleted, setAccountDeleted] = useState(false)

  // Profile state
  const [displayName, setDisplayName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('/user-icon.png')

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
  const [draftAvatarUrl, setDraftAvatarUrl] = useState('')
  const [modalError, setModalError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(() => {
    if (!activeModal) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setActiveModal(null)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [activeModal])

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
    }

    setActiveModal(modalName)
  }

  const closeModal = () => {
    setActiveModal(null)
    setModalError('')
  }

  const handleSaveEmail = (event) => {
    event.preventDefault()
    const trimmed = draftEmail.trim()
    if (!trimmed || !trimmed.includes('@')) {
      setModalError('Please enter a valid email address.')
      return
    }
    setEmail(trimmed)
    setStatusMessage('Email address updated.')
    closeModal()
  }

  const handleSavePassword = (event) => {
    event.preventDefault()
    if (!draftCurrentPassword || !draftNewPassword) {
      setModalError('Please fill in all password fields.')
      return
    }
    if (draftNewPassword.length < 8) {
      setModalError('New password must be at least 8 characters.')
      return
    }
    if (draftNewPassword !== draftConfirmPassword) {
      setModalError('New passwords do not match.')
      return
    }
    setStatusMessage('Password updated.')
    closeModal()
  }

  const handleSaveBirthday = (event) => {
    event.preventDefault()
    setBirthday(draftBirthday)
    setStatusMessage('Birthday updated.')
    closeModal()
  }

  const handleDeleteAccount = (event) => {
    event.preventDefault()
    if (draftDeleteConfirm.trim().toUpperCase() !== 'DELETE') {
      setModalError('Type DELETE to confirm account deletion.')
      return
    }
    setAccountDeleted(true)
    setStatusMessage('Account deletion requested.')
    closeModal()
  }

  const handleSaveDisplayName = (event) => {
    event.preventDefault()
    setDisplayName(draftDisplayName.trim())
    setStatusMessage('Display name updated.')
    closeModal()
  }

  const handleAvatarFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftAvatarUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSaveAvatar = (event) => {
    event.preventDefault()
    setAvatarUrl(draftAvatarUrl || '/user-icon.png')
    setStatusMessage('Profile picture updated.')
    closeModal()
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
                  <span className="settings-row-value">{email}</span>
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
                    Password must be at least 8 characters long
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
                disabled={accountDeleted}
              >
                <div className="settings-row-info">
                  <span className="settings-row-label">Delete account</span>
                  <span className="settings-row-description">
                    {accountDeleted
                      ? 'Your account is scheduled for deletion'
                      : 'Permanently delete your account and remove your profile'}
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
                    Edit your avatar or upload an image
                  </span>
                </div>
                <div className="settings-row-action">
                  <img
                    className="settings-avatar-thumb"
                    src={avatarUrl}
                    alt="Profile picture preview"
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
                  <button type="button" className="btn btn-grey" onClick={closeModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save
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
                  <button type="button" className="btn btn-grey" onClick={closeModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save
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
                  <button type="button" className="btn btn-grey" onClick={closeModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save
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
                  <button type="button" className="btn btn-grey" onClick={closeModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-danger">
                    Delete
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
                    maxLength={30}
                    value={draftDisplayName}
                    onChange={(e) => setDraftDisplayName(e.target.value)}
                    placeholder="Display name"
                    autoFocus
                  />
                  <span className="settings-field-counter">
                    {30 - draftDisplayName.length} characters remaining
                  </span>
                </label>
                <div className="settings-modal-actions">
                  <button type="button" className="btn btn-grey" onClick={closeModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'avatar' && (
              <form className="settings-modal-form" onSubmit={handleSaveAvatar}>
                <div className="settings-avatar-editor">
                  <img
                    className="settings-avatar-preview"
                    src={draftAvatarUrl || '/user-icon.png'}
                    alt="New profile picture preview"
                  />
                  <div className="settings-avatar-controls">
                    <label className="btn btn-grey settings-upload-btn">
                      Upload Image
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFileChange}
                        hidden
                      />
                    </label>
                    <button
                      type="button"
                      className="settings-reset-link"
                      onClick={() => setDraftAvatarUrl('/user-icon.png')}
                    >
                      Reset to default
                    </button>
                  </div>
                </div>
                <div className="settings-modal-actions">
                  <button type="button" className="btn btn-grey" onClick={closeModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save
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
