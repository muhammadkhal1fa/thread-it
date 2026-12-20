import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { fetchUserByUsername } from '../api/user.js'
import { countLabel, formatCount, getUserIcon, timeAgo } from '../utils/format.js'
import './ProfilePage.css'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'posts', label: 'Posts' },
  { id: 'comments', label: 'Comments' },
]

// '5y ago' -> '5y', used for how old the account is
function accountAge(createdAt) {
  const ago = timeAgo(createdAt)
  if (ago === 'just now') return 'New'
  return ago.replace(' ago', '')
}

// 'Jan 5, 2024'
function formatDate(dateText) {
  return new Date(dateText).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function ProfilePage({ username, currentUser }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  // '' when fine, otherwise the message to show instead of the profile
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('overview')

  // runs once when the page opens (App gives every username its own page)
  useEffect(() => {
    const loadUser = async () => {
      try {
        const found = await fetchUserByUsername(username)
        if (found === null) {
          setError('Sorry, nobody on thread-it goes by that name.')
        } else {
          setUser(found)
        }
      } catch (err) {
        console.error(err)
        setError("Couldn't load this profile.")
      } finally {
        setLoading(false)
      }
    }
    loadUser()
  }, [username])

  if (loading) {
    return <main className="profile-page"><p className="profile-message">Loading…</p></main>
  }

  if (error !== '') {
    return (
      <main className="profile-page">
        <div className="profile-message">
          <h1>u/{username}</h1>
          <p>{error}</p>
          <Link to="/">Go home</Link>
        </div>
      </main>
    )
  }

  let isOwnProfile = false
  if (currentUser && currentUser.user_id === user.user_id) {
    isOwnProfile = true
  }

  // what each tab says until the backend can list a user's posts and comments
  let emptyText = 'u/' + user.username + "'s posts and comments will show up here."
  if (activeTab === 'posts') {
    emptyText = 'u/' + user.username + ' has ' + countLabel(user.posts, 'post', 'posts') + '. They will show up here.'
  } else if (activeTab === 'comments') {
    emptyText = 'u/' + user.username + ' has ' + countLabel(user.comments, 'comment', 'comments') + '. They will show up here.'
  }
  if (user.posts === 0 && user.comments === 0) {
    emptyText = 'u/' + user.username + " hasn't posted or commented yet."
  }

  return (
    <main className="profile-page">
      <div className="profile-main">
        <header className="profile-header">
          <img
            className="profile-avatar"
            src={getUserIcon(user.pfp)}
            alt=""
            onError={(e) => {
              // the stored picture is missing or broken: use the default icon
              if (!e.target.src.endsWith('/user-icon.png')) e.target.src = '/user-icon.png'
            }}
          />
          <div>
            <h1 className="profile-name">{user.displayname}</h1>
            <p className="profile-username">u/{user.username}</p>
          </div>
        </header>

        <div className="profile-tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={tab.id === activeTab ? 'profile-tab active' : 'profile-tab'}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="profile-feed">
          <p className="profile-empty">{emptyText}</p>
        </div>
      </div>

      <aside className="profile-card">
        <div className="profile-card-banner" />

        <div className="profile-card-body">
          <div className="profile-card-top">
            <h2 className="profile-card-name">{user.displayname}</h2>
            {isOwnProfile && (
              <Link className="btn btn-grey profile-card-edit" to="/settings">Edit profile</Link>
            )}
          </div>

          <div className="profile-stats">
            <Stat value={formatCount(user.karma)} label="Karma" />
            <Stat value={formatCount(user.contributions)} label="Contributions" />
            <Stat value={formatCount(user.posts)} label="Posts" />
            <Stat value={formatCount(user.comments)} label="Comments" />
            <Stat value={accountAge(user.created_at)} label="thread-it Age" />
            <Stat value={formatDate(user.created_at)} label="Joined" />
          </div>
        </div>
      </aside>
    </main>
  )
}

function Stat({ value, label }) {
  return (
    <div className="profile-stat">
      <span className="profile-stat-value">{value}</span>
      <span className="profile-stat-label">{label}</span>
    </div>
  )
}
