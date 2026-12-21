import { useState } from 'react'
import { summarizePost } from '../services/assistant.service.js'

export const MIN_SUMMARY_BODY_CHARS = 250

export function getPostBodyLength(post) {
  if (!post) return 0
  if (typeof post.body === 'string') return post.body.trim().length
  if (typeof post.body_length === 'number') return post.body_length
  return 0
}

export function canSummarizePost(post) {
  return getPostBodyLength(post) >= MIN_SUMMARY_BODY_CHARS
}

export function usePostSummary(postId) {
  const [state, setState] = useState({
    postId: null,
    open: false,
    loading: false,
    data: null,
    error: '',
  })

  const matchesCurrent = state.postId === postId
  const open = matchesCurrent ? state.open : false
  const loading = matchesCurrent ? state.loading : false
  const data = matchesCurrent ? state.data : null
  const error = matchesCurrent ? state.error : ''

  const runFetch = async () => {
    if (!postId) return
    setState({
      postId,
      open: true,
      loading: true,
      data: null,
      error: '',
    })
    try {
      const result = await summarizePost(postId)
      setState({
        postId,
        open: true,
        loading: false,
        data: result,
        error: '',
      })
    } catch (err) {
      setState({
        postId,
        open: true,
        loading: false,
        data: null,
        error: err.message || 'Could not generate summary right now.',
      })
    }
  }

  const toggle = () => {
    if (!postId) return
    if (open) {
      setState((prev) => ({ ...prev, postId, open: false }))
      return
    }
    if (data && !error) {
      setState((prev) => ({ ...prev, postId, open: true }))
      return
    }
    runFetch()
  }

  const close = () => {
    setState((prev) => ({ ...prev, postId, open: false }))
  }

  return {
    open,
    loading,
    data,
    error,
    toggle,
    close,
    retry: runFetch,
  }
}
