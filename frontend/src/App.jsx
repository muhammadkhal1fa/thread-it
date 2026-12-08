import { useEffect, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import HomePage from './pages/HomePage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

function getPageFromPath(pathname) {
  return pathname === '/settings' ? 'settings' : 'home'
}

export default function App() {
  const [page, setPage] = useState(() => getPageFromPath(window.location.pathname))

  useEffect(() => {
    const handlePopState = () => {
      setPage(getPageFromPath(window.location.pathname))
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

  return (
    <>
      <Navbar
        onGoHome={() => navigate('home')}
        onOpenSettings={() => navigate('settings')}
      />
      {page === 'settings' ? <SettingsPage /> : <HomePage />}
    </>
  )
}
