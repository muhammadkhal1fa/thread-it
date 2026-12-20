import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { fetchJoinedCommunities } from '../api/community.js'
import './LeftNav.css'

// Left column for logged-in users (logged-out users get LoginPanel instead).
// active is the name of the highlighted link, e.g. 'home'.
export default function LeftNav({ active }) {
  const [communities, setCommunities] = useState([])

  // load the communities the user joined, once when the sidebar shows up
  useEffect(() => {
    const loadCommunities = async () => {
      try {
        setCommunities(await fetchJoinedCommunities())
      } catch (err) {
        console.error(err)
      }
    }
    loadCommunities()
  }, [])

  return (
    <aside className="left-nav">
      <nav className="left-nav-links">
        <NavLink href="/" icon={<HomeIcon />} label="Home" isActive={active === 'home'} />
        <NavLink href="#" icon={<PopularIcon />} label="Popular" isActive={active === 'popular'} />
        <NavLink href="/communities/new" icon={<PlusIcon />} label="Start a community" isActive={false} />
      </nav>

      <NavSection title="Communities">
        <NavLink href="/communities/new" icon={<PlusIcon />} label="Start a community" isActive={false} />
        {communities.map((community) => (
          <NavLink
            key={community.community_id}
            href={'/t/' + encodeURIComponent(community.name)}
            icon={<CommunityIcon community={community} />}
            label={'t/' + community.name}
            isActive={false}
          />
        ))}
      </NavSection>

      <NavSection title="Resources">
        <NavLink href="#" label="About thread-it" isActive={false} />
        <NavLink href="#" label="Help" isActive={false} />
        <NavLink href="#" label="Rules" isActive={false} />
        <NavLink href="#" label="Privacy Policy" isActive={false} />
        <NavLink href="#" label="User Agreement" isActive={false} />
      </NavSection>

      <p className="left-nav-footer">thread-it © 2026. All rights reserved.</p>
    </aside>
  )
}

function NavLink({ href, icon, label, isActive }) {
  const className = isActive ? 'left-nav-link active' : 'left-nav-link'
  const content = (
    <>
      {icon && <span className="left-nav-icon">{icon}</span>}
      <span>{label}</span>
    </>
  )

  // '#' marks links whose page doesn't exist yet
  if (href === '#') return <a className={className} href="#">{content}</a>
  return <Link className={className} to={href}>{content}</Link>
}

// a title with a chevron, click it to show / hide what's inside
function NavSection({ title, children }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <section className="left-nav-section">
      <button
        type="button"
        className={isOpen ? 'left-nav-section-title open' : 'left-nav-section-title'}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>{title}</span>
        <ChevronIcon />
      </button>

      {isOpen && <div className="left-nav-section-body">{children}</div>}
    </section>
  )
}

// the community's picture, or its first letter on orange if it has none
function CommunityIcon({ community }) {
  if (community.image) {
    return <img className="left-nav-community-icon" src={community.image} alt="" />
  }
  return <span className="left-nav-community-icon">{community.name[0]}</span>
}

function HomeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.5 3 10v10.5c0 .8.7 1.5 1.5 1.5H9v-6c0-1.7 1.3-3 3-3s3 1.3 3 3v6h4.5c.8 0 1.5-.7 1.5-1.5V10l-9-7.5z" />
    </svg>
  )
}

function PopularIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="10 8 16 8 16 14" />
      <line x1="16" y1="8" x2="8" y2="16" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="12" y1="4" x2="12" y2="20" />
      <line x1="4" y1="12" x2="20" y2="12" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg className="left-nav-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}
