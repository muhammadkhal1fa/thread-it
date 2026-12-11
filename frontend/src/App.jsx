import { useEffect, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import HomePage from './pages/HomePage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import SearchPage from './pages/SearchPage.jsx'

function getPageFromPath(pathname) {
  if (pathname === '/settings') return 'settings'
  if (pathname === '/search') return 'search'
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

  useEffect(() => {
    const handlePopState = () => {
      setPage(getPageFromPath(window.location.pathname))
      setSearchQuery(getSearchQueryFromUrl())
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = (nextPage) => {
    const targetPath = nextPage === 'settings' ? '/settings' : '/'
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

  let content = <HomePage />
  if (page === 'settings') {
    content = <SettingsPage />
  } else if (page === 'search') {
    content = <SearchPage key={searchQuery} query={searchQuery} />
  }

  return (
    <>
      <Navbar
        onGoHome={() => navigate('home')}
        onOpenSettings={() => navigate('settings')}
        onSearch={openSearch}
      />
      {content}
    </>
  )
}
