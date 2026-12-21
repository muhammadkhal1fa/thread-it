// small display helpers shared by the search components

// 950 -> '950', 1280 -> '1.3K', 2100000 -> '2.1M'
export function formatCount(n) {
  if (n < 0) {
    return '-' + formatCount(-n)
  }
  if (n < 1000) {
    return String(n)
  }
  if (n < 1000000) {
    return trimZero((n / 1000).toFixed(1)) + 'K'
  }
  return trimZero((n / 1000000).toFixed(1)) + 'M'
}

// '2.0' -> '2'
function trimZero(text) {
  if (text.endsWith('.0')) {
    return text.slice(0, -2)
  }
  return text
}

// countLabel(1, 'vote', 'votes') -> '1 vote', countLabel(1280, 'vote', 'votes') -> '1.3K votes'
export function countLabel(n, singular, plural) {
  if (n === 1) {
    return '1 ' + singular
  }
  return formatCount(n) + ' ' + plural
}

// the score to show on a post: the backend keeps the real number (it can be negative),
// but a post with more downvotes than upvotes shows 0 instead of a negative number
export function scoreToShow(score) {
  if (score < 0) {
    return 0
  }
  return score
}

// turns a date into '5m ago', '3h ago', '2d ago', ...
export function timeAgo(dateText) {
  const seconds = Math.floor((Date.now() - new Date(dateText).getTime()) / 1000)

  if (seconds < 60) return 'just now'

  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return minutes + 'm ago'

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours + 'h ago'

  const days = Math.floor(hours / 24)
  if (days < 30) return days + 'd ago'

  const months = Math.floor(days / 30)
  if (months < 12) return months + 'mo ago'

  return Math.floor(days / 365) + 'y ago'
}

export const DEFAULT_USER_ICON = '/user-icon.svg'

// the search endpoints return the stored pfp value, which is only usable as an image if it is already a full url
export function getUserIcon(pfp) {
  if (pfp && pfp.startsWith('http')) {
    return pfp
  }
  return DEFAULT_USER_ICON
}

// put on a user picture as onError={showDefaultUserIcon}:
// when the picture can't load (broken or fake link), the default icon shows instead of a broken image
export function showDefaultUserIcon(event) {
  // already the default: stop here, so a missing default can't loop forever
  if (event.target.src.endsWith(DEFAULT_USER_ICON)) return
  event.target.src = DEFAULT_USER_ICON
}
