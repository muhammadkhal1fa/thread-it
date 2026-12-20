import { NOT_LOGGED_IN } from './community.js'

// each tag and the number the backend stores for it.
// a post's tag is the sum of its chosen tags, e.g. Spoiler + NSFW = 5
export const TAG_VALUES = {
  'Spoiler': 1,
  'Brand affiliate': 2,
  'NSFW': 4,
}

// creates a post and returns it. image and video are URLs, or '' for none.
// throws an Error with code NOT_LOGGED_IN on 401, otherwise with the backend's message.
export async function createPost({ communityId, title, body, tag, image, video }) {
  const response = await fetch('/api/post', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      communityId,
      title,
      body: body || null,
      tag,
      image: image || null,
      video: video || null,
    }),
  })

  if (response.status === 401) {
    const error = new Error('You need to log in first')
    error.code = NOT_LOGGED_IN
    throw error
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    let message = 'Could not create post, try again'
    if (data && data.error) message = data.error
    throw new Error(message)
  }

  return data
}
