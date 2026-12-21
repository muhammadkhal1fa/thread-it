import { useEffect, useState } from 'react'
import { fetchCommunityModerators } from './api/community.js'

// what the logged in user may do in a community:
//   'owner'     the creator: everything
//   'moderator' a moderator of this community, or a site admin: description, category, rules, join requests
//   null        nobody special (or logged out)
// the second value is true while the moderator list is still loading
export function useCommunityRole(community, currentUser) {
  const communityId = community ? community.community_id : null
  const creatorId = community ? community.creator_id : null
  const userId = currentUser ? currentUser.user_id : null
  const isAdmin = Boolean(currentUser) && currentUser.role === 'admin'
  const isOwner = userId !== null && creatorId !== null && userId === creatorId

  // the moderator ids of this community, and which community they belong to (so an old list is never used)
  const [moderators, setModerators] = useState({ communityId: null, ids: [] })

  useEffect(() => {
    // the owner and admins don't need the list, and logged out users can't be moderators
    if (communityId === null || userId === null || isOwner || isAdmin) return
    let cancelled = false
    fetchCommunityModerators(communityId)
      .then((data) => {
        if (!cancelled) setModerators({ communityId, ids: data.moderators.map((m) => m.user_id) })
      })
      .catch((err) => {
        // a private community answers 403 to non-members: they are not moderators either
        if (!cancelled) setModerators({ communityId, ids: [] })
        console.error(err)
      })
    return () => {
      cancelled = true
    }
  }, [communityId, userId, isOwner, isAdmin])

  if (communityId === null || userId === null) return [null, false]
  if (isOwner) return ['owner', false]
  if (isAdmin) return ['moderator', false]
  if (moderators.communityId !== communityId) return [null, true]
  return [moderators.ids.includes(userId) ? 'moderator' : null, false]
}
