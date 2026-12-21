const BASE_URL = '/api/assistant'

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(
      payload?.error || `Request failed with status ${response.status}`,
    )
    error.status = response.status
    throw error
  }

  return payload?.data
}

export function sendCipherMessage({ message, history = [], context = {} }) {
  return requestJson(`${BASE_URL}/cipher/chat`, {
    method: 'POST',
    body: JSON.stringify({ message, history, context }),
  })
}

export function summarizePost(postId) {
  return requestJson(`${BASE_URL}/posts/${encodeURIComponent(postId)}/summarize`, {
    method: 'POST',
  })
}
