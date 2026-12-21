import { createContext, useContext } from 'react'

// the logged in user's suspensions, shared by the whole app (same idea as joinedCommunities.js)
// App loads them and puts them here. Pages read them with useSuspensions()
//
// the value is { platformSuspension, getSuspension(communityId) }
//   platformSuspension: the suspension made by an admin that blocks the user everywhere, or null
//   getSuspension(communityId): the suspension stopping the user from taking part in that community
//     (a platform one counts too), or null when they can take part
// each suspension is { suspension_id, scope, community_id, community_name, suspension_type, end_date }
export const SuspensionsContext = createContext(null)

export function useSuspensions() {
  return useContext(SuspensionsContext)
}

// the sentence shown to the user, the same one the backend sends with a 403
// e.g. "You are suspended from t/gaming until Dec 30, 2026"
export function describeSuspension(suspension) {
  let where = 'from t/' + suspension.community_name
  if (suspension.scope === 'platform') {
    where = 'from thread-it'
  }

  let until = 'permanently'
  if (suspension.end_date) {
    const endDate = new Date(suspension.end_date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    until = 'until ' + endDate
  }

  return 'You are suspended ' + where + ' ' + until
}
