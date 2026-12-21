// thrown when the backend answers 401, so pages can open the log in pop up
export const NOT_LOGGED_IN = 'NOT_LOGGED_IN'

function notLoggedInError() {
  const error = new Error('You need to log in first')
  error.code = NOT_LOGGED_IN
  return error
}

export async function findCommunityByName(name) {
  const params = new URLSearchParams({
    q: name,
    type: 'communities',
    limit: '100',
    offset: '0',
  })
  const response = await fetch('/api/search?' + params.toString())
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.error || `Community lookup failed (HTTP ${response.status})`)
  }

  const data = await response.json()
  return (data.results || []).find(
    (community) => community.name.toLowerCase() === name.toLowerCase()
  ) || null
}

export async function fetchCommunity(communityId) {
  const response = await fetch(`/api/communities/${communityId}`)
  if (!response.ok) throw new Error('Could not load community')
  return response.json()
}

export async function fetchCommunityRules(communityId) {
  const response = await fetch(`/api/communities/${communityId}/rules`)
  if (!response.ok) throw new Error('Could not load community rules')
  return response.json()
}

export async function fetchCommunityPosts(communityId, sort) {
  const params = new URLSearchParams({
    communityId: String(communityId),
    sort,
    page: '1',
  })
  const response = await fetch('/api/post?' + params.toString())
  if (!response.ok) throw new Error('Could not load community posts')
  return response.json()
}

// the logged in user's communities: [{ community_id, name, image }]
export async function fetchJoinedCommunities() {
  const response = await fetch('/api/communities/joined')
  if (response.status === 401) throw notLoggedInError()
  if (!response.ok) throw new Error('Could not load your communities')
  return response.json()
}

// the public communities with the most members: [{ community_id, name, image, member_count }]
export async function fetchPopularCommunities(limit) {
  const response = await fetch('/api/communities/popular?limit=' + limit)
  if (!response.ok) throw new Error('Could not load popular communities')
  return response.json()
}

export async function joinCommunity(communityId) {
  const response = await fetch(`/api/communities/${communityId}/join`, {
    method: 'POST',
  })
  if (response.status === 401) throw notLoggedInError()
  if (!response.ok) throw new Error('Could not join community')
  const data = await response.json()
  // a private community answers 202: a join request was sent, the user is not a member yet
  data.requested = response.status === 202
  return data
}

export async function leaveCommunity(communityId) {
  const response = await fetch(`/api/communities/${communityId}/leave`, {
    method: 'DELETE',
  })
  if (response.status === 401) throw notLoggedInError()
  if (!response.ok) throw new Error('Could not leave community')
  return response.json()
}

export async function createCommunityPost(communityId, title, body, image) {
  const response = await fetch('/api/post', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      communityId,
      title,
      body,
      image: image || null,
    }),
  })
  if (response.status === 401) throw notLoggedInError()
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.error || 'Could not create post')
  }
  return response.json()
}

// owner only: changes name, description, category and/or visibility, returns the updated community
export async function updateCommunity(communityId, fields) {
  const response = await fetch(`/api/communities/${communityId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  })
  if (response.status === 401) throw notLoggedInError()
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error || 'Could not save the community settings')
  return data
}

export async function createCommunity({ name, description, category, visibility }) {
  const response = await fetch('/api/communities', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description, category, visibility }),
  })
  if (response.status === 401) throw notLoggedInError()
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error || 'Could not create community')
  return data
}
