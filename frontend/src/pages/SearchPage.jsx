import { useEffect, useState } from 'react'
import { fetchSearch, SEARCH_TABS } from '../api/search.js'
import SearchTabs from '../components/SearchTabs.jsx'
import CompactPostCard from '../components/CompactPostCard.jsx'
import SearchSidePanel from '../components/SearchSidePanel.jsx'
import { CommunityRow, UserRow } from '../components/SearchResultRows.jsx'
import './SearchPage.css'

const PAGE_SIZE = 25

function getApiType(tabId) {
  const tab = SEARCH_TABS.find((t) => t.id === tabId)
  return tab.apiType
}

export default function SearchPage({ query }) {
  const [tab, setTab] = useState('posts')
  const [results, setResults] = useState([])
  const [hasMore, setHasMore] = useState(false)
  // 'loading', 'done', 'error' or 'unavailable' (the backend's 503 when the embedding service is down)
  const [status, setStatus] = useState('loading')
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  const apiType = getApiType(tab)

  // load the first page whenever the tab changes
  useEffect(() => {
    if (query === '') return

    const controller = new AbortController()

    const load = async () => {
      try {
        const data = await fetchSearch(query, apiType, PAGE_SIZE, 0, controller.signal)
        setResults(data.results)
        setHasMore(data.has_more)
        setStatus('done')
      } catch (err) {
        if (err.name === 'AbortError') {
          return
        }
        console.error('Error searching:', err)
        if (err.status === 503) {
          setStatus('unavailable')
        } else {
          setStatus('error')
        }
      }
    }

    load()

    return () => controller.abort()
  }, [query, apiType])

  const selectTab = (tabId) => {
    if (tabId === tab) return
    setTab(tabId)
    setResults([])
    setHasMore(false)
    setStatus('loading')
    window.scrollTo(0, 0)
  }

  const loadMore = async () => {
    setIsLoadingMore(true)
    try {
      const data = await fetchSearch(query, apiType, PAGE_SIZE, results.length)
      setResults(results.concat(data.results))
      setHasMore(data.has_more)
    } catch (err) {
      // the button stays, so the user can try again
      console.error('Error loading more search results:', err)
    }
    setIsLoadingMore(false)
  }

  if (query === '') {
    return (
      <div className="search-page">
        <p className="search-message">Type something in the search bar to search thread-it.</p>
      </div>
    )
  }

  return (
    <div className="search-page">
      <SearchTabs selected={tab} onSelect={selectTab} />

      <div className={tab === 'posts' ? 'search-body with-panel' : 'search-body'}>
        <main className="search-results">
          {renderResults()}

          {hasMore && (
            <button type="button" className="btn search-load-more" onClick={loadMore} disabled={isLoadingMore}>
              {isLoadingMore ? 'Loading...' : 'Load more'}
            </button>
          )}
        </main>

        {tab === 'posts' && (
          <SearchSidePanel query={query} onSeeMoreCommunities={() => selectTab('communities')} />
        )}
      </div>
    </div>
  )

  function renderResults() {
    if (status === 'loading') {
      return <p className="search-message">Searching...</p>
    }
    if (status === 'unavailable') {
      return <p className="search-message">Post search is temporarily unavailable. Try again in a bit.</p>
    }
    if (status === 'error') {
      return <p className="search-message">Something went wrong while searching. Try again.</p>
    }
    if (results.length === 0) {
      return <p className="search-message">No results for "{query}".</p>
    }

    if (tab === 'posts') {
      return results.map((post) => (
        <CompactPostCard key={post.post_id} post={post} highlight={query} />
      ))
    }
    if (tab === 'communities') {
      return results.map((community) => (
        <CommunityRow key={community.community_id} community={community} />
      ))
    }
    return results.map((user) => (
      <UserRow key={user.user_id} user={user} />
    ))
  }
}
