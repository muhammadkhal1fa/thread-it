// apiType is the `type` the backend's /search expects
export const SEARCH_TABS = [
  { id: 'posts', label: 'Posts', apiType: 'posts' },
  { id: 'communities', label: 'Communities', apiType: 'communities' },
  { id: 'profiles', label: 'Profiles', apiType: 'users' },
]

// GET /search?q=&type=&limit=&offset= (see backend/src/search/search.controller.js)
// type is 'posts', 'communities' or 'users'.
// resolves to { query, type, results, limit, offset, has_more }.
// on failure it throws an Error with a `status` (the http status, 503 = post search is down)
export async function fetchSearch(query, type, limit, offset, signal) {
  const params = new URLSearchParams({ q: query, type: type, limit: limit, offset: offset })
  const response = await fetch('/api/search?' + params.toString(), { signal: signal })

  if (!response.ok) {
    const err = new Error('search failed with status ' + response.status)
    err.status = response.status
    throw err
  }

  return response.json()
}
