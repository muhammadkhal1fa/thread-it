import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { getUserIcon, showDefaultUserIcon } from '../utils/format.js'
import './SearchBar.css'

// wait this long after the last keystroke before asking the backend
const DEBOUNCE_MS = 250

const MAX_QUERY_LENGTH = 100

// turns the /search/suggest response into one flat list,
// so the arrow keys can move through communities and users as one list
function toItems(data) {
  const items = []

  for (const community of data.communities) {
    items.push({
      key: 'c' + community.community_id,
      href: '/t/' + encodeURIComponent(community.name),
      icon: '/logo.png',
      title: 't/' + community.name,
      subtitle: community.member_count + (community.member_count === 1 ? ' member' : ' members'),
    })
  }

  for (const user of data.users) {
    items.push({
      key: 'u' + user.user_id,
      href: '/u/' + encodeURIComponent(user.username),
      icon: getUserIcon(user.pfp),
      title: 'u/' + user.username,
      subtitle: user.karma + ' karma',
    })
  }

  return items
}

export default function SearchBar() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [items, setItems] = useState([])
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const wrapperRef = useRef(null)

  // fetch suggestions whenever the text changes 
  useEffect(() => {
    const trimmed = query.trim()

    // if query is empty we don't show anything
    if (trimmed.length === 0) return

    // cancels the request if the user keeps typing, so an old answer can't replace a newer one
    const controller = new AbortController()

    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/search/suggest?q=' + encodeURIComponent(trimmed), {
          signal: controller.signal, // so that we can abort the request at any time
        })
        if (!response.ok) {
          throw new Error('suggest failed with status ' + response.status)
        }
        const data = await response.json()
        setItems(toItems(data))
        setHasError(false)
        setActiveIndex(-1)
      } catch (err) {
        if (err.name === 'AbortError') {
          return // if abort error then we ignore it because it's pretty much intended
        }
        console.error('Error fetching search suggestions:', err)
        setItems([])
        setHasError(true)
      }
      setIsLoading(false)
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  // close the dropdown when clicking anywhere else
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
      return
    }

    if (items.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIsOpen(true)
      if (activeIndex >= items.length - 1) {
        setActiveIndex(0)
      } else {
        setActiveIndex(activeIndex + 1)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (activeIndex <= 0) {
        setActiveIndex(items.length - 1)
      } else {
        setActiveIndex(activeIndex - 1)
      }
    }
  }

  // empty the search bar after a suggestion is opened
  const clearSearch = () => {
    setQuery('')
    setItems([])
    setActiveIndex(-1)
    setIsLoading(false)
    setIsOpen(false)
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    // enter on a highlighted suggestion opens it, otherwise enter opens the search results page
    if (isOpen && activeIndex >= 0 && activeIndex < items.length) {
      navigate(items[activeIndex].href)
      clearSearch()
      return
    }

    const trimmed = query.trim()
    if (trimmed.length > 0) {
      setIsOpen(false)
      navigate('/search?q=' + encodeURIComponent(trimmed))
    }
  }

  const trimmed = query.trim()
  const showDropdown = isOpen && trimmed.length > 0
  const communityCount = items.filter((item) => item.key.startsWith('c')).length

  return (
    <form className="navbar-search" ref={wrapperRef} onSubmit={handleSubmit}>
      <img className="navbar-search-icon" src="/logo.png" alt="" />
      <input
        type="search"
        placeholder="Explore thread-it"
        autoComplete="off"
        maxLength={MAX_QUERY_LENGTH}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setIsOpen(true)
          if (e.target.value.trim().length === 0) {
            setItems([])
            setIsLoading(false)
          } else {
            setIsLoading(true)
          }
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
      />

      {showDropdown && (
        <div className="search-suggest">
          {isLoading && items.length === 0 && (
            <p className="search-suggest-message">Searching...</p>
          )}

          {!isLoading && hasError && (
            <p className="search-suggest-message">Couldn't load suggestions</p>
          )}

          {!isLoading && !hasError && items.length === 0 && (
            <p className="search-suggest-message">No communities or users match "{trimmed}"</p>
          )}

          {items.map((item, index) => {
            let className = 'search-suggest-item'
            if (index === activeIndex) {
              className = 'search-suggest-item active'
            }

            return (
              <div key={item.key}>
                {index === 0 && communityCount > 0 && (
                  <p className="search-suggest-heading">Communities</p>
                )}
                {index === communityCount && (
                  <p className="search-suggest-heading">People</p>
                )}
                <Link
                  className={className}
                  to={item.href}
                  onClick={clearSearch}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <img className="search-suggest-icon" src={item.icon} alt="" onError={showDefaultUserIcon} />
                  <span className="search-suggest-text">
                    <span className="search-suggest-title">{item.title}</span>
                    <span className="search-suggest-subtitle">{item.subtitle}</span>
                  </span>
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </form>
  )
}
