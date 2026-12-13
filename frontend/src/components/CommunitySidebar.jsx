import { useState } from 'react'
import { formatCount } from '../utils/format.js'
import './CommunitySidebar.css'

function formatCreatedDate(dateStr) {
  if (!dateStr) return 'Unknown'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function CommunitySidebar({ community }) {
  const [openRules, setOpenRules] = useState({})

  const toggleRule = (index) => {
    setOpenRules((prev) => ({
      ...prev,
      [index]: !prev[index],
    }))
  }

  return (
    <aside className="community-sidebar">
      <section className="community-sidebar-card">
        {/* Community name */}
        <h2 className="community-sidebar-name">t/{community.name}</h2>

        {/* Created date & visibility */}
        <div className="community-meta-list">
          <div className="community-meta-item">
            <CalendarIcon />
            <span>Created {formatCreatedDate(community.created_at)}</span>
          </div>
          <div className="community-meta-item">
            <VisibilityIcon visibility={community.visibility} />
            <span>{community.visibility}</span>
          </div>
        </div>

        {typeof community.weekly_visitors === 'number' &&
          typeof community.weekly_contributions === 'number' && (
            <div className="community-stats-grid">
              <div className="community-stat">
                <span className="community-stat-value">{formatCount(community.weekly_visitors)}</span>
                <span className="community-stat-label">Weekly visitors</span>
              </div>
              <div className="community-stat">
                <span className="community-stat-value">{formatCount(community.weekly_contributions)}</span>
                <span className="community-stat-label">Weekly contributions</span>
              </div>
            </div>
          )}

        <hr className="community-sidebar-divider" />

        {/* Community description */}
        <div className="community-description-section">
          <h3 className="community-sidebar-heading">About community</h3>
          <p className="community-description">{community.description}</p>
        </div>

        <hr className="community-sidebar-divider" />

        {/* Community rules (Reddit-style numbered expandable list) */}
        <div className="community-rules-section">
          <h3 className="community-sidebar-heading">t/{community.name} Rules</h3>

          {community.rules && community.rules.length > 0 ? (
            <ol className="community-rules-list">
              {community.rules.map((rule, index) => {
                const isOpen = Boolean(openRules[index])
                return (
                  <li key={rule.title} className="community-rule-item">
                    <button
                      type="button"
                      className="community-rule-trigger"
                      onClick={() => toggleRule(index)}
                      aria-expanded={isOpen}
                    >
                      <span className="community-rule-number">{index + 1}</span>
                      <span className="community-rule-title">{rule.title}</span>
                      <ChevronIcon open={isOpen} />
                    </button>

                    {isOpen && rule.description && (
                      <p className="community-rule-desc">{rule.description}</p>
                    )}
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="community-description">No community rules have been added yet.</p>
          )}
        </div>
      </section>
    </aside>
  )
}

function CalendarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

function VisibilityIcon({ visibility }) {
  if (visibility === 'Private') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    )
  }

  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  )
}

function ChevronIcon({ open }) {
  return (
    <svg
      className={open ? 'community-rule-chevron open' : 'community-rule-chevron'}
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 8 5 5 5-5" />
    </svg>
  )
}
