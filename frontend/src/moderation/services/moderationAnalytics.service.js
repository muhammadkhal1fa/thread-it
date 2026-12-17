async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  const text = await response.text()
  let payload = null
  try {
    payload = text ? JSON.parse(text) : null
  } catch {
    payload = null
  }

  if (!response.ok) {
    const error = new Error(
      payload?.error || payload?.message || `Request failed (${response.status})`,
    )
    error.status = response.status
    throw error
  }

  return payload?.data !== undefined ? payload.data : payload
}

function buildQuery(params = {}) {
  const search = new URLSearchParams()
  if (params.startDate) search.set('startDate', params.startDate)
  if (params.endDate) search.set('endDate', params.endDate)
  if (params.range) search.set('range', params.range)
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export function loginModerator({ email, password }) {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function fetchModeratedCommunities() {
  return requestJson('/api/moderation/analytics/communities')
}

export function fetchCommunityOverview(communityId, params) {
  return requestJson(`/api/moderation/analytics/${communityId}/overview${buildQuery(params)}`)
}

export function fetchCommunityActivity(communityId, params) {
  return requestJson(`/api/moderation/analytics/${communityId}/activity${buildQuery(params)}`)
}

export function fetchTopicDistribution(communityId, params) {
  return requestJson(`/api/moderation/analytics/${communityId}/topics${buildQuery(params)}`)
}
