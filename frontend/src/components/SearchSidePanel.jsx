import { useEffect, useState } from 'react'
import { fetchSearch } from '../api/search.js'
import { CommunityRow, UserRow } from './SearchResultRows.jsx'
import './SearchSidePanel.css'

const PANEL_SIZE = 5

// the panel next to the post results: the top communities and profiles for the same query.
// onSeeMoreCommunities is called by the "See more communities" link (the page switches to the Communities tab)
export default function SearchSidePanel({ query, onSeeMoreCommunities }) {
  const [communities, setCommunities] = useState([])
  const [moreCommunities, setMoreCommunities] = useState(false)
  const [users, setUsers] = useState([])

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      try {
        const [communityData, userData] = await Promise.all([
          fetchSearch(query, 'communities', PANEL_SIZE, 0, controller.signal),
          fetchSearch(query, 'users', PANEL_SIZE, 0, controller.signal),
        ])
        setCommunities(communityData.results)
        setMoreCommunities(communityData.has_more)
        setUsers(userData.results)
      } catch (err) {
        if (err.name === 'AbortError') {
          return
        }
        // the panel is extra, so on failure it just stays hidden
        console.error('Error loading the search side panel:', err)
      }
    }

    load()

    return () => controller.abort()
  }, [query])

  // nothing to show (still loading, failed, or no matches)
  if (communities.length === 0 && users.length === 0) {
    return null
  }

  return (
    <aside className="search-panel">
      {communities.length > 0 && (
        <section className="search-panel-section">
          <h3>Communities</h3>
          {communities.map((community) => (
            <CommunityRow key={community.community_id} community={community} />
          ))}
          {moreCommunities && (
            <button type="button" className="search-panel-more" onClick={onSeeMoreCommunities}>
              See more communities
            </button>
          )}
        </section>
      )}

      {users.length > 0 && (
        <section className="search-panel-section">
          <h3>Profiles</h3>
          {users.map((user) => (
            <UserRow key={user.user_id} user={user} />
          ))}
        </section>
      )}
    </aside>
  )
}
