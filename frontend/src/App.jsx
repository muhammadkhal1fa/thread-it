import { useEffect, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import HomePage from './pages/HomePage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import SearchPage from './pages/SearchPage.jsx'
import CommunityPage from './pages/CommunityPage.jsx'
import AuthPopUp from './components/AuthPopUp.jsx'
import ModAnalyticsPage from './moderation/pages/ModAnalyticsPage.jsx'
import CreatePostPage from './pages/CreatePostPage.jsx'
import { logout } from './api/auth.js'

function getCommunityNameFromPath(pathname) {
  const match = pathname.match(/^\/t\/([^/]+)\/?$/) 
  //community names must follow a certain "/t/Expedition33" or like "/t/Expedition33/"
  //.match returns null if the community path is written incorrectly 
  if (!match) return ''
  return decodeURIComponent(match[1]) //because match [1] conatins the community name "Expedition33"
}

function getPageFromPath(pathname) {
  if (pathname === '/settings') return 'settings'
  if (pathname === '/search') return 'search'
  if (pathname === '/submit') return 'create-post'
  if (pathname.startsWith('/mod/analytics')) return 'mod-analytics'
  if (getCommunityNameFromPath(pathname)) return 'community'
  return 'home'
}

// the q in /search?q=...
function getSearchQueryFromUrl() {
  const q = new URLSearchParams(window.location.search).get('q')
  if (q === null) return ''
  return q.trim()
}

export default function App() {
  const [page, setPage] = useState(() => getPageFromPath(window.location.pathname))
  const [searchQuery, setSearchQuery] = useState(getSearchQueryFromUrl)
  const [communityName, setCommunityName] = useState(() => getCommunityNameFromPath(window.location.pathname))
  // which auth pop up is open: '' (none), 'login' or 'signup'
  const [authMode, setAuthMode] = useState('')
  // the logged in user, or null when nobody is logged in
  const [currentUser, setCurrentUser] = useState(null)

  // ask the backend who is logged in (the session cookie decides)
  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const res = await fetch('/api/auth/me')
        if (!res.ok) return
        const data = await res.json()
        setCurrentUser(data.user)
      } catch (err) {
        console.error(err)
      }
    }
    loadCurrentUser()
  }, [])

  useEffect(() => {
    const handlePopState = () => {
      setPage(getPageFromPath(window.location.pathname))
      setSearchQuery(getSearchQueryFromUrl())
      setCommunityName(getCommunityNameFromPath(window.location.pathname))
    }

    const handleCommunityLinkClick = (event) => {
      const link = event.target.closest('a[href^="/t/"]') 
      //checks that whatever the element clicked on is for a community
      // that its surrounded by an a href element containing the link to the community
      if (!link) return

      const nextCommunity = getCommunityNameFromPath(new URL(link.href).pathname)
      if (!nextCommunity) return

      event.preventDefault() //stops the browser from following the link normally
      const targetPath = '/t/' + encodeURIComponent(nextCommunity)
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath) //pushing into the history of the browser (to be able to get back and forward buttons to work)
      }
      setCommunityName(nextCommunity)
      setPage('community')
      window.scrollTo(0, 0) //scroll page to top
    }

    window.addEventListener('popstate', handlePopState)
    document.addEventListener('click', handleCommunityLinkClick)
    return () => {
      window.removeEventListener('popstate', handlePopState)
      document.removeEventListener('click', handleCommunityLinkClick)
    }
  }, [])

  const navigate = (nextPage) => {
    let targetPath = '/'
    if (nextPage === 'settings') targetPath = '/settings'
    if (nextPage === 'mod-analytics') targetPath = '/mod/analytics'
    if (nextPage === 'create-post') targetPath = '/submit'
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath)
    }
    setPage(nextPage)
  }

  const openSearch = (query) => {
    const targetUrl = '/search?q=' + encodeURIComponent(query)
    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.pushState({}, '', targetUrl)
    }
    setSearchQuery(query)
    setPage('search')
  }

  // go to a community's page, e.g. after posting in it
  const openCommunity = (name) => {
    window.history.pushState({}, '', '/t/' + encodeURIComponent(name))
    setCommunityName(name)
    setPage('community')
    window.scrollTo(0, 0)
  }

  // end the session on the backend, then forget the user here too
  const handleLogOut = async () => {
    try {
      await logout()
      setCurrentUser(null)
    } catch (err) {
      console.error(err)
    }
  }

  let content = <HomePage currentUser={currentUser} onOpenAuth={setAuthMode} />
  if (page === 'settings') {
    content = <SettingsPage />
  } else if (page === 'search') {
    content = <SearchPage key={searchQuery} query={searchQuery} />
  } else if (page === 'community') {
    content = <CommunityPage key={communityName} communityName={communityName} currentUser={currentUser} onOpenAuth={setAuthMode} />
  } else if (page === 'create-post') {
    content = <CreatePostPage currentUser={currentUser} onOpenAuth={setAuthMode} onPosted={openCommunity} />
  } else if (page === 'mod-analytics') {
    content = <ModAnalyticsPage onBackHome={() => navigate('home')} />
  }

  return (
    <>
      <Navbar
        currentUser={currentUser}
        onGoHome={() => navigate('home')}
        onOpenSettings={() => navigate('settings')}
        onOpenCreatePost={() => navigate('create-post')}
        onSearch={openSearch}
        onOpenAuth={setAuthMode}
        onLogOut={handleLogOut}
        isModAnalyticsActive={page === 'mod-analytics'}
        onOpenModAnalytics={() => navigate('mod-analytics')}
      />
      {content}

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
    </>
  )
}
