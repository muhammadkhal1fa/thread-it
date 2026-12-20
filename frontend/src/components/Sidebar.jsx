import { Link } from 'react-router'
import './Sidebar.css'

// communities
// Placeholder data: the backend has no "list communities" endpoint yet.
// When it does, replace this with a fetch in useEffect.
const COMMUNITIES = [
  { name: 'programming', members: 60297405 },
  { name: 'webdev', members: 8523188 },
  { name: 'databases', members: 3755042 },
  { name: 'uni', members: 1551439 },
  { name: 'gaming', members: 2895702 },
]

const FOOTER_LINKS = ['Home', 'Popular', 'News', 'Explore', 'Rules', 'Privacy Policy', 'User Agreement', 'Accessibility']

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <section className="sidebar-card">
        <h3>Popular communities</h3>
        <ul className="community-list">
          {COMMUNITIES.map((c) => (
            <li key={c.name}>
              <Link to={`/t/${encodeURIComponent(c.name)}`} className="community">
                <span className="community-icon">{c.name[0]}</span>
                <span>
                  <span className="community-name">t/{c.name}</span>
                  <span className="community-members">{c.members.toLocaleString()} members</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <button className="sidebar-see-more">See more</button>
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
