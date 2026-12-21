import { Link } from 'react-router'
import { countLabel, getUserIcon, showDefaultUserIcon } from '../utils/format.js'
import './SearchResultRows.css'

// component rows for search results constructed from the community result from the /search
// endpoint
export function CommunityRow({ community }) {
  let stats = countLabel(community.member_count, 'member', 'members')
  if (community.weekly_visitors !== undefined) {
    stats = countLabel(community.weekly_visitors, 'weekly visitor', 'weekly visitors')
      + ' · '
      + countLabel(community.weekly_contributions, 'weekly contribution', 'weekly contributions')
  }

  return (
    <Link className="result-row" to={'/t/' + encodeURIComponent(community.name)}>
      <span className="result-row-letter">{community.name[0]}</span>
      <span className="result-row-text">
        <span className="result-row-title">t/{community.name}</span>
        {community.description && (
          <span className="result-row-description">{community.description}</span>
        )}
        <span className="result-row-stats">{stats}</span>
      </span>
    </Link>
  )
}

// same thing but for users
export function UserRow({ user }) {
  return (
    <Link className="result-row" to={'/u/' + encodeURIComponent(user.username)}>
      <img className="result-row-avatar" src={getUserIcon(user.pfp)} alt="" onError={showDefaultUserIcon} />
      <span className="result-row-text">
        <span className="result-row-title">u/{user.username}</span>
        <span className="result-row-stats">{countLabel(user.karma, 'karma', 'karma')}</span>
      </span>
    </Link>
  )
}
