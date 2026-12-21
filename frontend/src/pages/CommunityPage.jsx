import { useEffect, useMemo, useState } from 'react'
import LoginPanel from '../components/LoginPanel.jsx'
import LeftNav from '../components/LeftNav.jsx'
import SortTabs from '../components/SortTabs.jsx'
import CompactPostCard from '../components/CompactPostCard.jsx'
import CommunityHeader from '../components/CommunityHeader.jsx'
import CommunitySidebar from '../components/CommunitySidebar.jsx'
import {
  createCommunityPost,
  fetchCommunity,
  fetchCommunityPosts,
  fetchCommunityRules,
  findCommunityByName,
  joinCommunity,
  leaveCommunity,
  NOT_LOGGED_IN,
} from '../api/community.js'
import { useJoinedCommunities } from '../joinedCommunities.js'
import './CommunityPage.css'

export default function CommunityPage({ communityName, currentUser, onOpenAuth }) {
  const { isJoined, reloadJoined } = useJoinedCommunities() // shared list of joined communities
  const [sortBy, setSortBy] = useState('Hot')
  const [communityId, setCommunityId] = useState(null)
  const [community, setCommunity] = useState(null)
  const [communityStatus, setCommunityStatus] = useState('loading')
  const [communityError, setCommunityError] = useState('')
  const [rulesError, setRulesError] = useState('')
  const [apiPosts, setApiPosts] = useState([])
  const [postError, setPostError] = useState('')
  const [createdPosts, setCreatedPosts] = useState([])
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftImage, setDraftImage] = useState('')

  useEffect(() => {
    let cancelled = false
    findCommunityByName(communityName).then(async (searchResult) => {
      if (cancelled) return
      if (!searchResult) {
        setCommunityStatus('not-found')
        return
      }

      const backendCommunity = await fetchCommunity(searchResult.community_id)
      if (cancelled) return

      setCommunityId(searchResult.community_id)
      setCommunity({
        name: backendCommunity.name,
        banner: backendCommunity.banner_image,
        pfp: backendCommunity.image,
        created_at: backendCommunity.created_at,
        visibility: backendCommunity.visibility
          ? backendCommunity.visibility[0].toUpperCase() + backendCommunity.visibility.slice(1)
          : 'Public',
        weekly_visitors: backendCommunity.weekly_visitors,
        weekly_contributions: backendCommunity.weekly_contributions,
        description: backendCommunity.description,
        rules: [],
      })
      setCommunityStatus('ready')

      try {
        const rules = await fetchCommunityRules(searchResult.community_id)
        if (!cancelled) setCommunity((current) => ({ ...current, rules }))
      } catch (error) {
        if (!cancelled) setRulesError(error.message)
      }
    }).catch((error) => {
      if (!cancelled) {
        setCommunityError(error.message)
        setCommunityStatus('error')
      }
    })

    return () => {
      cancelled = true
    }
  }, [communityName])

  useEffect(() => {
    if (!communityId) return

    let cancelled = false
    fetchCommunityPosts(communityId, sortBy.toLowerCase()).then((data) => {
        if (cancelled) return
        setApiPosts(data.posts.map((post) => ({
          ...post,
          author: post.author_username || post.author?.username || 'unknown',
          community: post.community_name || post.community?.name || communityName,
          score: post.score ?? (post.upvotes - post.downvotes),
        })))
      })
      .catch((error) => {
        if (!cancelled) setPostError(error.message)
      })

    return () => {
      cancelled = true
    }
  }, [communityId, sortBy, communityName])

  const allPosts = useMemo(
    () => [...createdPosts, ...apiPosts],
    [createdPosts, apiPosts]
  )

  const handleCreateSubmit = async (event) => {
    event.preventDefault()
    const trimmedTitle = draftTitle.trim()
    if (!trimmedTitle) return
    if (!communityId) {
      setPostError('Community data is still loading')
      return
    }

    try {
      const created = await createCommunityPost(
        communityId,
        trimmedTitle,
        '',
        draftImage.trim()
      )
      setCreatedPosts((prev) => [{
        ...created,
        author: 'you',
        community: community.name,
        score: created.score ?? 0,
        comment_count: created.comment_count ?? 0,
        date_of_publish: created.date_of_publish || new Date().toISOString(),
      }, ...prev])
      setDraftTitle('')
      setDraftImage('')
      setIsCreateOpen(false)
      setPostError('')
    } catch (error) {
      if (error.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
        return
      }
      setPostError(error.message)
    }
  }

  const handleToggleJoin = async () => {
    if (!communityId) return
    try {
      if (isJoined(communityId)) {
        await leaveCommunity(communityId)
        setPostError('')
      } else {
        const result = await joinCommunity(communityId)
        // a private community only gets a request, the owner has to accept it first
        if (result.requested) {
          setPostError('Join request sent')
        } else {
          setPostError('')
        }
      }
      await reloadJoined() // updates the left nav and the Join / Joined button
    } catch (error) {
      if (error.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
        return
      }
      setPostError(error.message)
    }
  }

  if (communityStatus !== 'ready') {
    const message = communityStatus === 'loading'
      ? 'Loading community...'
      : communityStatus === 'not-found'
        ? `Community t/${communityName} was not found.`
        : communityError

    return (
      <div className="community-page">
        <div className="community-page-left">
          {currentUser ? (
            <LeftNav />
          ) : (
            <LoginPanel onOpenAuth={onOpenAuth} />
          )}
        </div>
        <main className="community-page-main">
          <div className="community-page-inner">
            <p className="community-feed-empty">{message}</p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="community-page">
      <div className="community-page-left">
        {currentUser ? (
          <LeftNav />
        ) : (
          <LoginPanel onOpenAuth={onOpenAuth} />
        )}
      </div>

      <main className="community-page-main">
        <div className="community-page-inner">
          <CommunityHeader
            community={community}
            isJoined={isJoined(communityId)}
            onToggleJoin={handleToggleJoin}
            onCreatePost={() => setIsCreateOpen((prev) => !prev)}
          />

          <div className="community-page-body">
            <section className="community-feed" aria-label={`Posts in t/${community.name}`}>
              {isCreateOpen && (
                <form className="community-create-box" onSubmit={handleCreateSubmit}>
                  <h3>Create a post in t/{community.name}</h3>
                  <input
                    type="text"
                    className="community-create-input"
                    placeholder="Title"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    required
                  />
                  <input
                    type="url"
                    className="community-create-input"
                    placeholder="Image URL (optional)"
                    value={draftImage}
                    onChange={(e) => setDraftImage(e.target.value)}
                  />
                  <div className="community-create-actions">
                    <button
                      type="button"
                      className="btn btn-grey"
                      onClick={() => setIsCreateOpen(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Post
                    </button>
                  </div>
                </form>
              )}

              <SortTabs selected={sortBy} onSelect={setSortBy} />

              {rulesError && <p className="community-feed-empty">{rulesError}</p>}
              {postError && <p className="community-feed-empty">{postError}</p>}

              {allPosts.length > 0 ? (
                <div className="community-feed-list">
                  {allPosts.map((post) => (
                    <CompactPostCard key={post.post_id} post={post} />
                  ))}
                </div>
              ) : (
                <p className="community-feed-empty">
                  No posts in t/{community.name} yet. Be the first to create one!
                </p>
              )}
            </section>

            <CommunitySidebar community={community} />
          </div>
        </div>
      </main>
    </div>
  )
}
