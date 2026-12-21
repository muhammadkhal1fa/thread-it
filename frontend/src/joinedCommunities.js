import { createContext, useContext } from 'react'

// one list of the communities the logged in user is a member of, shared by the whole app
// App loads it and puts it here. Pages read it with useJoinedCommunities() instead of each loading their own copy,
// so joining in one place (a post card) shows up everywhere (the left nav, the community page)
//
// the value is { joinedCommunities, isJoined(communityId), reloadJoined() }
//   joinedCommunities: [{ community_id, name, image, visibility }], [] when logged out
//   reloadJoined: call it after joining / leaving so everything shows the new list
export const JoinedCommunitiesContext = createContext(null)

export function useJoinedCommunities() {
  return useContext(JoinedCommunitiesContext)
}
