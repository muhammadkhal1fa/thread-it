import { useEffect, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate, useNavigationType, useParams, useSearchParams } from 'react-router'
import Navbar from './components/Navbar.jsx'
import HomePage from './pages/HomePage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import SearchPage from './pages/SearchPage.jsx'
import CommunityPage from './pages/CommunityPage.jsx'
import CommunitySettingsPage from './pages/CommunitySettingsPage.jsx'
import AuthPopUp from './components/AuthPopUp.jsx'
import ModAnalyticsPage from './moderation/pages/ModAnalyticsPage.jsx'
import CreatePostPage from './pages/CreatePostPage.jsx'
import CreateCommunityPage from './pages/CreateCommunityPage.jsx'
import ChatPage from './pages/ChatPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import PostDetailPage from './pages/PostDetailPage.jsx'
import CipherWidget from './assistant/components/CipherWidget.jsx'
import { logout } from './api/auth.js'
import { fetchJoinedCommunities } from './api/community.js'
import { JoinedCommunitiesContext } from './joinedCommunities.js'
import { fetchMySuspensions } from './api/suspensions.js'
import { SuspensionsContext } from './suspensions.js'
import SuspensionNotice from './components/SuspensionNotice.jsx'


// the two components below read values from the URL and pass them to their page as props
// the key makes React start the page from scratch when the value changes
// without it, switching communities would keep the old community's state

// /search?q=cats gives query = 'cats'
function SearchRoute() {
  const [searchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? '').trim()
  return <SearchPage key={query} query={query} />
}

// /t/webdev gives name = 'webdev' (the router already decodes things like %20 and the hashtag thing)
function CommunityRoute({ currentUser, onOpenAuth }) {
  const { name } = useParams()
  return <CommunityPage key={name} communityName={name} currentUser={currentUser} onOpenAuth={onOpenAuth} />
}

// /t/webdev/settings: the owner's settings page (no key, so a rename keeps the "Saved" message)
function CommunitySettingsRoute({ currentUser, onOpenAuth }) {
  const { name } = useParams()
  return <CommunitySettingsPage communityName={name} currentUser={currentUser} onOpenAuth={onOpenAuth} />
}

// /u/SteamTrainDude gives username = 'SteamTrainDude'
function ProfileRoute({ currentUser, onOpenAuth }) {
  const { username } = useParams()
  return <ProfilePage key={username} username={username} currentUser={currentUser} onOpenAuth={onOpenAuth} />
}

// /post/42 gives id = '42'
function PostDetailRoute({ currentUser, onOpenAuth }) {
  const { id } = useParams()
  return <PostDetailPage key={id} postId={id} currentUser={currentUser} onOpenAuth={onOpenAuth} />
}

// shown when the URL matches none of the routes
function NotFoundPage() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>This page doesn't exist goodnight</p>
      <Link to="/">Go home</Link>
    </main>
  )
}

export default function App() {
  const navigate = useNavigate() // changes the page from code
  const { key, pathname } = useLocation() // key is different for every navigation, even to the same page
  const navigationType = useNavigationType() // 'PUSH' or 'REPLACE' for a new page, 'POP' for back / forward

  // which auth pop up is open: '' (none), 'login' or 'signup'
  const [authMode, setAuthMode] = useState('')
  // the logged in user, or null when nobody is logged in
  const [currentUser, setCurrentUser] = useState(null)
  const [authLoaded, setAuthLoaded] = useState(false)

  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const res = await fetch('/api/auth/me')
        if (!res.ok) return
        const data = await res.json()
        setCurrentUser(data.user)
      } catch (err) {
        console.error(err)
      } finally {
        setAuthLoaded(true)
      }
    }
    loadCurrentUser()
  }, [])

  // the communities the logged in user joined, shared with every page (see joinedCommunities.js)
  const [joinedCommunities, setJoinedCommunities] = useState([])

  // load them again whenever a different user logs in
  useEffect(() => {
    if (!currentUser) return
    const loadJoined = async () => {
      try {
        setJoinedCommunities(await fetchJoinedCommunities())
      } catch (err) {
        console.error(err)
      }
    }
    loadJoined()
  }, [currentUser])

  // pages call this after joining / leaving, so the left nav, post cards and community page all update
  const reloadJoined = async () => {
    try {
      setJoinedCommunities(await fetchJoinedCommunities())
    } catch (err) {
      console.error(err)
    }
  }

  // logged out: not a member of anything
  let visibleJoined = []
  if (currentUser) {
    visibleJoined = joinedCommunities
  }

  const isJoined = (communityId) => {
    return visibleJoined.some((community) => community.community_id === communityId)
  }

  // the logged in user's suspensions that are still running, shared with every page (see suspensions.js)
  const [suspensions, setSuspensions] = useState([])

  // load them when a user logs in, and again on every page change
  // so a new suspension (or one that just ran out) shows up without a refresh
  useEffect(() => {
    if (!currentUser) return
    const loadSuspensions = async () => {
      try {
        setSuspensions(await fetchMySuspensions())
      } catch (err) {
        console.error(err)
      }
    }
    loadSuspensions()
  }, [currentUser, pathname])

  // logged out: not suspended from anything
  let visibleSuspensions = []
  if (currentUser) {
    visibleSuspensions = suspensions
  }

  // an admin's suspension blocks the user everywhere
  let platformSuspension = null
  for (const suspension of visibleSuspensions) {
    if (suspension.scope === 'platform') {
      platformSuspension = suspension
      break
    }
  }

  // the suspension stopping the user from taking part in this community, or null
  const getSuspension = (communityId) => {
    if (platformSuspension) {
      return platformSuspension
    }
    for (const suspension of visibleSuspensions) {
      if (suspension.community_id === communityId) {
        return suspension
      }
    }
    return null
  }

  // start new pages at the top, but let back / forward keep their scroll position
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [key, navigationType])

  // end the session on the backend, forget the user here too, then go to the home page
  // (it shows the sign in panel when nobody is logged in)
  const handleLogOut = async () => {
    try {
      await logout()
      setCurrentUser(null)
      navigate('/')
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <JoinedCommunitiesContext.Provider value={{ joinedCommunities: visibleJoined, isJoined, reloadJoined }}>
    <SuspensionsContext.Provider value={{ platformSuspension, getSuspension }}>
      <Navbar
        currentUser={currentUser}
        onOpenAuth={setAuthMode}
        onLogOut={handleLogOut}
      />

      {/* suspended by an admin: shown at the top of every page */}
      {platformSuspension && (
        <SuspensionNotice suspension={platformSuspension} className="platform-notice" />
      )}

      <Routes>
        <Route path="/" element={<HomePage currentUser={currentUser} onOpenAuth={setAuthMode} />} />
        <Route path="/search" element={<SearchRoute />} />
        <Route path="/u/:username" element={<ProfileRoute currentUser={currentUser} onOpenAuth={setAuthMode} />} />
        <Route path="/t/:name" element={<CommunityRoute currentUser={currentUser} onOpenAuth={setAuthMode} />} />
        <Route path="/t/:name/settings" element={<CommunitySettingsRoute currentUser={currentUser} onOpenAuth={setAuthMode} />} />
        <Route path="/post/:id" element={<PostDetailRoute currentUser={currentUser} onOpenAuth={setAuthMode} />} />
        <Route
          path="/submit"
          element={
            <CreatePostPage
              currentUser={currentUser}
              onOpenAuth={setAuthMode}
              onPosted={(name) => navigate('/t/' + encodeURIComponent(name))}
            />
          }
        />
        <Route
          path="/settings"
          element={
            <SettingsPage
              currentUser={currentUser}
              authLoaded={authLoaded}
              onOpenAuth={setAuthMode}
              onUserUpdated={setCurrentUser}
              onAccountDeleted={() => {
                setCurrentUser(null)
                setJoinedCommunities([])
                navigate('/')
              }}
            />
          }
        />
        <Route
          path="/mod/analytics/*"
          element={
            <ModAnalyticsPage
              onBackHome={() => navigate('/')}
              onAuthenticated={(user) => setCurrentUser(user)}
            />
          }
        />
        <Route path="/communities/new" element={<CreateCommunityPage currentUser={currentUser} onOpenAuth={setAuthMode} />} />
        {/* the ? makes :chatId optional, so /chat and /chat/4 both open the chat page */}
        <Route path="/chat/:chatId?" element={<ChatPage currentUser={currentUser} onOpenAuth={setAuthMode} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      {/* sits on top of whichever page is open*/}
      {authMode !== '' && (
        <AuthPopUp
          key={authMode}
          mode={authMode}
          onClose={() => setAuthMode('')}
          onSwitchMode={setAuthMode}
          onLoggedIn={(user) => {
            setCurrentUser(user)
            setAuthMode('')
          }}
        />
      )}
      <CipherWidget currentUser={currentUser} />
    </SuspensionsContext.Provider>
    </JoinedCommunitiesContext.Provider>
  )
}
