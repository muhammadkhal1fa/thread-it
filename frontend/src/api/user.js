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
