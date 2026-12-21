import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { fetchPopularCommunities } from '../api/community.js'
import './Sidebar.css'

// how many communities show at first, See more shows the rest (up to MAX_SHOWN)
const FIRST_SHOWN = 5
const MAX_SHOWN = 10

const FOOTER_LINKS = ['Home', 'Popular', 'News', 'Explore', 'Rules', 'Privacy Policy', 'User Agreement', 'Accessibility']

export default function Sidebar() {
  // the public communities with the most members, from the backend
  const [communities, setCommunities] = useState([])
  const [error, setError] = useState(false)
  const [showAll, setShowAll] = useState(false)

  // runs once when the sidebar shows up
  useEffect(() => {
    const loadCommunities = async () => {
      try {
        setCommunities(await fetchPopularCommunities(MAX_SHOWN))
      } catch (err) {
        console.error(err)
        setError(true)
      }
    }
    loadCommunities()
  }, [])

  let shown = communities
  if (!showAll) {
    shown = communities.slice(0, FIRST_SHOWN)
  }

  return (
    <aside className="sidebar">
      <section className="sidebar-card">
        <h3>Popular communities</h3>
        {error && <p className="sidebar-message">Couldn't load communities.</p>}
        <ul className="community-list">
          {shown.map((community) => (
            <li key={community.community_id}>
              <Link to={'/t/' + encodeURIComponent(community.name)} className="community">
                <CommunityIcon community={community} />
                <span>
                  <span className="community-name">t/{community.name}</span>
                  <span className="community-members">{memberLabel(community.member_count)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {/* only when there are more than the first few */}
        {communities.length > FIRST_SHOWN && (
          <button type="button" className="sidebar-see-more" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'See less' : 'See more'}
          </button>
        )}
      </section>

      <footer className="sidebar-footer">
        <nav>
          {FOOTER_LINKS.map((link) => (
            <a key={link} href="#">{link}</a>
          ))}
        </nav>
        <p>thread-it © 2026. All rights reserved.</p>
      </footer>
    </aside>
  )
}

// '1 member', '1,234 members'
function memberLabel(count) {
  if (count === 1) return '1 member'
  return count.toLocaleString() + ' members'
}

// the community's picture, or its first letter on orange if it has none
function CommunityIcon({ community }) {
  if (community.image) {
    return <img className="community-icon" src={community.image} alt="" />
  }
  return <span className="community-icon">{community.name[0]}</span>
}
