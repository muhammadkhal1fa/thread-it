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
  if (!response.ok) {
    // the backend's message when it sent one, e.g. "You are suspended from t/gaming until ..."
    let message = 'Could not join community'
    try {
      const errorData = await response.json()
      if (errorData.error) message = errorData.error
    } catch {
      // no JSON body: keep the general message
    }
    throw new Error(message)
  }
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

export async function cancelJoinRequest(communityId) {
  const response = await fetch(`/api/communities/${communityId}/request`, {
    method: 'DELETE',
  })
  if (response.status === 401) throw notLoggedInError()
  if (!response.ok) throw new Error('Could not cancel join request')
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

// ---------- settings page: image, banner, rules, moderators, join requests ----------

// the error message from a failed response (401 becomes the NOT_LOGGED_IN error)
async function settingsError(response, fallback) {
  if (response.status === 401) return notLoggedInError()
  const data = await response.json().catch(() => null)
  return new Error(data?.error || fallback)
}

// kind is 'image' (the round icon) or 'banner' (the cover); returns the updated community
export async function uploadCommunityImage(communityId, kind, file) {
  const formData = new FormData()
  formData.append('image', file)
  const response = await fetch(`/api/communities/${communityId}/${kind}`, { method: 'PUT', body: formData })
  if (!response.ok) throw await settingsError(response, 'Could not upload the image')
  return response.json()
}

export async function removeCommunityImage(communityId, kind) {
  const response = await fetch(`/api/communities/${communityId}/${kind}`, { method: 'DELETE' })
  if (!response.ok) throw await settingsError(response, 'Could not remove the image')
  return response.json()
}

// { title, description, position } -> the new rule
export async function createCommunityRule(communityId, rule) {
  const response = await fetch(`/api/communities/${communityId}/rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rule),
  })
  if (!response.ok) throw await settingsError(response, 'Could not add the rule')
  return response.json()
}

// fields: any of { title, description, position }
export async function updateCommunityRule(communityId, ruleId, fields) {
  const response = await fetch(`/api/communities/${communityId}/rules/${ruleId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  })
  if (!response.ok) throw await settingsError(response, 'Could not save the rule')
  return response.json()
}

export async function deleteCommunityRule(communityId, ruleId) {
  const response = await fetch(`/api/communities/${communityId}/rules/${ruleId}`, { method: 'DELETE' })
  if (!response.ok) throw await settingsError(response, 'Could not delete the rule')
}

// { owner_id, moderators: [{ user_id, username, displayname }] }
export async function fetchCommunityModerators(communityId) {
  const response = await fetch(`/api/communities/${communityId}/moderators`)
  if (!response.ok) throw await settingsError(response, 'Could not load the moderators')
  return response.json()
}

// everyone in the community (owner and moderators only can load this)
// -> { owner_id, members: [{ user_id, username, displayname, role, joined_at }] }
export async function fetchCommunityMembers(communityId) {
  const response = await fetch(`/api/communities/${communityId}/members`)
  if (!response.ok) throw await settingsError(response, 'Could not load the members')
  return response.json()
}

export async function addCommunityModerator(communityId, userId) {
  const response = await fetch(`/api/communities/${communityId}/moderators/${userId}`, { method: 'POST' })
  if (!response.ok) throw await settingsError(response, 'Could not add the moderator')
}

export async function removeCommunityModerator(communityId, userId) {
  const response = await fetch(`/api/communities/${communityId}/moderators/${userId}`, { method: 'DELETE' })
  if (!response.ok) throw await settingsError(response, 'Could not remove the moderator')
}

// [{ user_id, username, displayname, requested_at }]
export async function fetchJoinRequests(communityId) {
  const response = await fetch(`/api/communities/${communityId}/requests`)
  if (!response.ok) throw await settingsError(response, 'Could not load the join requests')
  const data = await response.json()
  return data.requests
}

export async function approveJoinRequest(communityId, userId) {
  const response = await fetch(`/api/communities/${communityId}/requests/${userId}/approve`, { method: 'POST' })
  if (!response.ok) throw await settingsError(response, 'Could not approve the request')
}

export async function rejectJoinRequest(communityId, userId) {
  const response = await fetch(`/api/communities/${communityId}/requests/${userId}`, { method: 'DELETE' })
  if (!response.ok) throw await settingsError(response, 'Could not reject the request')
}
