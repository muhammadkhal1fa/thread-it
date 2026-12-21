// the logged in user's suspensions that are still running:
// [{ suspension_id, scope, community_id, community_name, suspension_type, end_date }]
// scope 'community' = suspended from that community only, 'platform' = suspended everywhere
export async function fetchMySuspensions() {
  const response = await fetch('/api/suspensions/me')
  if (!response.ok) {
    throw new Error('Could not load suspensions (HTTP ' + response.status + ')')
  }
  const data = await response.json()
  return data.suspensions
}
