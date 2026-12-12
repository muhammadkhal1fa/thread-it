import { countLabel, getUserIcon } from '../utils/format.js'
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
    <a className="result-row" href={'/t/' + community.name}>
      <span className="result-row-letter">{community.name[0]}</span>
      <span className="result-row-text">
        <span className="result-row-title">t/{community.name}</span>
        {community.description && (
          <span className="result-row-description">{community.description}</span>
        )}
        <span className="result-row-stats">{stats}</span>
      </span>
    </a>
  )
}

// same thing but for users
export function UserRow({ user }) {
  return (
    <a className="result-row" href={'/u/' + user.username}>
      <img className="result-row-avatar" src={getUserIcon(user.pfp)} alt="" />
      <span className="result-row-text">
        <span className="result-row-title">u/{user.username}</span>
        <span className="result-row-stats">{countLabel(user.karma, 'karma', 'karma')}</span>
      </span>
    </a>
  )
}
