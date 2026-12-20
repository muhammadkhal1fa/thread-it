// sends a POST with a JSON body and returns the user from the response.
// throws an Error with the backend's message when it fails.
async function postAuth(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    let message = 'Something went wrong, try again'
    if (data && data.error) message = data.error
    throw new Error(message)
  }

  return data.user
}

export function login(email, password) {
  return postAuth('/api/auth/login', { email, password })
}

export function register(email, username, password) {
  return postAuth('/api/auth/register', { email, username, password })
}

// ends the session on the backend. throws an Error when it fails.
export async function logout() {
  const response = await fetch('/api/auth/logout', { method: 'POST' })

  if (!response.ok) {
    let message = 'Could not log out, try again'
    try {
      const data = await response.json()
      if (data && data.error) message = data.error
    } catch {
      // keep the default message
    }
    throw new Error(message)
  }
}
