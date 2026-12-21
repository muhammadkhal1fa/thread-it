export const NOT_LOGGED_IN = 'NOT_LOGGED_IN'

const BASE_URL = '/api/moderation/reports'

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  })

  const payload = await response.json().catch(() => null)

  if (response.status === 401) {
    const error = new Error(payload?.error || 'Not logged in')
    error.status = 401
    error.code = NOT_LOGGED_IN
    throw error
  }

  if (!response.ok) {
    const error = new Error(
      payload?.error || `Request failed with status ${response.status}`,
    )
    error.status = response.status
    throw error
  }

  return payload?.data
}

export function fetchPlatformRegulations() {
  return requestJson(`${BASE_URL}/regulations`)
}

export function submitCommentReport({ postId, commentId, reason }) {
  return requestJson(`${BASE_URL}/comments`, {
    method: 'POST',
    body: JSON.stringify({ postId, commentId, reason }),
  })
}

export function submitPostReport({ postId, reason }) {
  return requestJson(`${BASE_URL}/posts`, {
    method: 'POST',
    body: JSON.stringify({ postId, reason }),
  })
}

export function fetchAllReports({
  targetType = 'all',
  status = 'open',
  limit = 25,
  offset = 0,
} = {}) {
  const params = new URLSearchParams({
    targetType,
    status,
    limit: String(limit),
    offset: String(offset),
  })
  return requestJson(`${BASE_URL}/all?${params.toString()}`)
}

export function fetchCommunityReports(
  communityId,
  { targetType = 'all', status = 'open', limit = 25, offset = 0 } = {},
) {
  const params = new URLSearchParams({
    targetType,
    status,
    limit: String(limit),
    offset: String(offset),
  })
  return requestJson(
    `${BASE_URL}/communities/${encodeURIComponent(communityId)}?${params.toString()}`,
  )
}

export function fetchReportDetail(communityId, reportId) {
  return requestJson(
    `${BASE_URL}/communities/${encodeURIComponent(communityId)}/${encodeURIComponent(reportId)}`,
  )
}

export function evaluateReport(communityId, reportId) {
  return requestJson(
    `${BASE_URL}/communities/${encodeURIComponent(communityId)}/${encodeURIComponent(reportId)}/evaluate`,
    { method: 'POST' },
  )
}

export function updateReportStatus(communityId, reportId, status) {
  return requestJson(
    `${BASE_URL}/communities/${encodeURIComponent(communityId)}/${encodeURIComponent(reportId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  )
}

export function submitModerationDecision(communityId, reportId, payload) {
  return requestJson(
    `${BASE_URL}/communities/${encodeURIComponent(communityId)}/${encodeURIComponent(reportId)}/decision`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  )
}

export function reopenReport(communityId, reportId) {
  return requestJson(
    `${BASE_URL}/communities/${encodeURIComponent(communityId)}/${encodeURIComponent(reportId)}/reopen`,
    {
      method: 'POST',
    },
  )
}
