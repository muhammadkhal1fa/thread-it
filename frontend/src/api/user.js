// a user's profile: { user_id, username, displayname, pfp, ... }
// pfp is a full image URL when the user uploaded one
export async function fetchUser(userId) {
  const response = await fetch('/api/users/' + userId)
  if (!response.ok) throw new Error('Could not load user')
  const data = await response.json()
  return data.user
}

// finds a user by their exact username (case doesn't matter) and returns their profile, or null.
// there is no /users/by-username endpoint, so the search endpoint gives us the user_id first
export async function fetchUserByUsername(username) {
  const params = new URLSearchParams({ q: username, type: 'users', limit: '50', offset: '0' })
  const response = await fetch('/api/search?' + params.toString())
  if (!response.ok) throw new Error('Could not look up user')
  const data = await response.json()

  let match = null
  for (const user of data.results) {
    if (user.username.toLowerCase() === username.toLowerCase()) {
      match = user
    }
  }
  if (match === null) return null

  return fetchUser(match.user_id)
}

// one page (25) of the posts a user wrote: { page, sort, posts, hasMore }
// posts have the same shape as the home feed, so PostCard can show them
export async function fetchUserPosts(userId, page) {
  const params = new URLSearchParams({ sort: 'new', page: String(page) })
  const response = await fetch('/api/users/' + userId + '/posts?' + params.toString())
  if (!response.ok) throw new Error('Could not load posts')
  return response.json()
}

// one page (25) of the comments a user wrote, newest first: { page, comments, hasMore }
export async function fetchUserComments(userId, page) {
  const params = new URLSearchParams({ page: String(page) })
  const response = await fetch('/api/users/' + userId + '/comments?' + params.toString())
  if (!response.ok) throw new Error('Could not load comments')
  return response.json()
}

async function readJsonError(response, fallback) {
  try {
    const data = await response.json()
    if (data && data.error) return data.error
  } catch {
    // keep fallback
  }
  return fallback
}

// updates any subset of { displayname, dob, email } and returns the updated user
export async function updateUserProfile(userId, updates) {
  const response = await fetch('/api/users/' + userId, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  if (!response.ok) {
    throw new Error(await readJsonError(response, 'Could not update settings'))
  }
  const data = await response.json()
  return data.user
}

export async function changePassword(userId, currentPassword, newPassword) {
  const response = await fetch('/api/users/' + userId + '/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
  })
  if (!response.ok) {
    throw new Error(await readJsonError(response, 'Could not update password'))
  }
  return response.json()
}

// uploads a new profile picture file (multipart field "pfp") and returns the updated user
export async function uploadUserAvatar(userId, file) {
  const formData = new FormData()
  formData.append('pfp', file)

  const response = await fetch('/api/users/' + userId + '/pfp', {
    method: 'PUT',
    body: formData,
  })
  if (!response.ok) {
    throw new Error(await readJsonError(response, 'Could not upload profile picture'))
  }
  const data = await response.json()
  return data.user
}

// removes the user's profile picture and returns the updated user
export async function deleteUserAvatar(userId) {
  const response = await fetch('/api/users/' + userId + '/pfp', {
    method: 'DELETE',
  })
  if (!response.ok) {
    throw new Error(await readJsonError(response, 'Could not reset profile picture'))
  }
  const data = await response.json()
  return data.user
}

export async function deleteUserAccount(userId) {
  const response = await fetch('/api/users/' + userId, {
    method: 'DELETE',
  })
  if (!response.ok) {
    throw new Error(await readJsonError(response, 'Could not delete account'))
  }
  return response.json()
}
