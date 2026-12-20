// a user's profile: { user_id, username, displayname, pfp, ... }
// pfp is a full image URL when the user uploaded one
export async function fetchUser(userId) {
  const response = await fetch('/api/users/' + userId)
  if (!response.ok) throw new Error('Could not load user')
  const data = await response.json()
  return data.user
}
