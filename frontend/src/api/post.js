import { NOT_LOGGED_IN } from './community.js'

// each tag and the number the backend stores for it.
// a post's tag is the sum of its chosen tags, e.g. Spoiler + NSFW = 5
export const TAG_VALUES = {
  'Spoiler': 1,
  'Brand affiliate': 2,
  'NSFW': 4,
}

// thrown by fetchPost when the post doesn't exist (or is in a private community you can't see)
export const POST_NOT_FOUND = 'POST_NOT_FOUND'

function notLoggedInError() {
  const error = new Error('You need to log in first')
  error.code = NOT_LOGGED_IN
  return error
}

// one post with its author, community, score and the user's vote
export async function fetchPost(postId) {
  const response = await fetch(`/api/post/${postId}`)
  if (response.status === 404 || response.status === 400) {
    const error = new Error('Post not found')
    error.code = POST_NOT_FOUND
    throw error
  }
  if (!response.ok) throw new Error('Could not load the post')
  return response.json()
}

// the error for a vote that didn't go through: the backend's message when it sent one
// (e.g. "You are suspended from t/gaming until Dec 30, 2026"), otherwise "Could not vote"
async function voteError(response) {
  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }
  let message = 'Could not vote'
  if (data && data.error) message = data.error
  return new Error(message)
}

// value is 1 (upvote), -1 (downvote) or 0 (remove the vote)
// returns the post's new numbers from the backend: { score, upvotes, downvotes, user_vote }
export async function votePost(postId, value) {
  const response = await fetch(`/api/posts/${postId}/vote`, {
    method: value === 0 ? 'DELETE' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: value === 0 ? undefined : JSON.stringify({ value }),
  })
  if (response.status === 401) throw notLoggedInError()
  if (!response.ok) throw await voteError(response)
  return response.json()
}

// same as votePost but for one comment, returns { score, upvotes, downvotes, user_vote }
export async function voteComment(postId, commentId, value) {
  const response = await fetch(`/api/posts/${postId}/comments/${commentId}/vote`, {
    method: value === 0 ? 'DELETE' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: value === 0 ? undefined : JSON.stringify({ value }),
  })
  if (response.status === 401) throw notLoggedInError()
  if (!response.ok) throw await voteError(response)
  return response.json()
}

// changes the text and tags of your own post (the backend doesn't allow changing the title)
// body null removes the text, tag is the bit mask (see TAG_VALUES). returns the updated post row
export async function editPost(postId, { body, tag }) {
  const response = await fetch(`/api/post/${postId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body, tag }),
  })
  if (response.status === 401) throw notLoggedInError()

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    let message = 'Could not edit the post'
    if (data && data.error) message = data.error
    throw new Error(message)
  }
  return data
}

// deletes your own post for good (204, no body)
export async function deletePost(postId) {
  const response = await fetch(`/api/post/${postId}`, {
    method: 'DELETE',
  })
  if (response.status === 401) throw notLoggedInError()

  if (!response.ok) {
    let data = null
    try {
      data = await response.json()
    } catch {
      data = null
    }
    let message = 'Could not delete the post'
    if (data && data.error) message = data.error
    throw new Error(message)
  }
}

// the post's comments as a tree: every comment has a replies array. sort is 'old' or 'new'
export async function fetchComments(postId, sort) {
  const response = await fetch(`/api/posts/${postId}/comments?sort=${sort}`)
  if (!response.ok) throw new Error('Could not load comments')
  return response.json()
}

// adds a comment (parentId null) or a reply, and returns it in the same shape as the tree
export async function createComment(postId, body, parentId) {
  const response = await fetch(`/api/posts/${postId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body, parent_comment_id: parentId }),
  })
  if (response.status === 401) throw notLoggedInError()

  const data = await response.json()
  if (!response.ok) {
    let message = 'Could not post the comment'
    if (data && data.error) message = data.error
    throw new Error(message)
  }
  return data
}

// returns { post_id, comment_id, body, updated_at }
export async function editComment(postId, commentId, body) {
  const response = await fetch(`/api/posts/${postId}/comments/${commentId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  })
  if (response.status === 401) throw notLoggedInError()

  const data = await response.json()
  if (!response.ok) {
    let message = 'Could not edit the comment'
    if (data && data.error) message = data.error
    throw new Error(message)
  }
  return data
}

// 204
export async function deleteComment(postId, commentId) {
  const response = await fetch(`/api/posts/${postId}/comments/${commentId}`, {
    method: 'DELETE',
  })
  if (response.status === 401) throw notLoggedInError()

  if (!response.ok) {
    const data = await response.json().catch(() => null)
    let message = 'Could not delete the comment'
    if (data && data.error) message = data.error
    throw new Error(message)
  }
}

// creates a post and returns it. media is the list of uploaded files ([] for none).
// throws an Error with code NOT_LOGGED_IN on 401, otherwise with the backend's message.
export async function createPost({ communityId, title, body, tag, media }) {
  const response = await fetch('/api/post', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      communityId,
      title,
      body: body || null,
      tag,
      media, // [{ kind: 'image' | 'video', url }], up to 10, in the order they show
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

// sends an image or video file to the bucket, returns { url, type } (type is 'image' or 'video')
export async function uploadPostMedia(file) {
  const formData = new FormData()
  formData.append('file', file)

  // no Content-Type header here, the browser sets it for FormData
  const response = await fetch('/api/post/media', {
    method: 'POST',
    body: formData,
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
    let message = 'Could not upload the file, try again'
    if (data && data.error) message = data.error
    throw new Error(message)
  }

  return data
}
