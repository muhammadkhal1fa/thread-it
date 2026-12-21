import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import LoginPanel from '../components/LoginPanel.jsx'
import LeftNav from '../components/LeftNav.jsx'
import SortTabs from '../components/SortTabs.jsx'
import PostCard from '../components/PostCard.jsx'
import ReportCommentModal from '../moderation/components/ReportCommentModal.jsx'
import CommunityHeader from '../components/CommunityHeader.jsx'
import CommunitySidebar from '../components/CommunitySidebar.jsx'
import {
  cancelJoinRequest,
  fetchCommunity,
  fetchCommunityPosts,
  fetchCommunityRules,
  findCommunityByName,
  joinCommunity,
  leaveCommunity,
  NOT_LOGGED_IN,
} from '../api/community.js'
import { deletePost, votePost } from '../api/post.js'
import { useJoinedCommunities } from '../joinedCommunities.js'
import { useSuspensions } from '../suspensions.js'
import SuspensionNotice from '../components/SuspensionNotice.jsx'
import { useCommunityRole } from '../communityRole.js'
import './CommunityPage.css'

export default function CommunityPage({ communityName, currentUser, onOpenAuth }) {
  const { isJoined, reloadJoined } = useJoinedCommunities() // shared list of joined communities
  const { getSuspension } = useSuspensions() // the viewer's suspensions (see suspensions.js)
  const [sortBy, setSortBy] = useState('Hot')
  const [communityId, setCommunityId] = useState(null)
  const [community, setCommunity] = useState(null)
  const [communityStatus, setCommunityStatus] = useState('loading')
  const [communityError, setCommunityError] = useState('')
  // the owner and moderators see the Settings button
  const [viewerRole] = useCommunityRole(
    community ? { community_id: communityId, creator_id: community.creator_id } : null,
    currentUser,
  )
  const [rulesError, setRulesError] = useState('')
  const [apiPosts, setApiPosts] = useState([])
  const [postError, setPostError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [joinRequested, setJoinRequested] = useState(false)
  // the post whose Report pop up is open, null when none
  const [reportingPost, setReportingPost] = useState(null)
  const navigate = useNavigate()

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
      setJoinRequested(Boolean(backendCommunity.join_requested))
      setCommunity({
        name: backendCommunity.name,
        creator_id: backendCommunity.creator_id, // the owner (they and moderators see the Settings button)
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
  }, [communityName, currentUser?.user_id])

  useEffect(() => {
    if (!communityId) return

    let cancelled = false
    fetchCommunityPosts(communityId, sortBy.toLowerCase()).then((data) => {
        if (cancelled) return
        // the backend sends them in the same shape as the home feed, ready for PostCard
        setApiPosts(data.posts)
      })
      .catch((error) => {
        if (!cancelled) setPostError(error.message)
      })

    return () => {
      cancelled = true
    }
  }, [communityId, sortBy, communityName])

  // the normal create post page, with this community already picked
  const openCreatePost = () => {
    navigate('/submit', { state: { communityId: communityId } })
  }

  // value is 1, -1 or 0 (remove the vote), the card shows the numbers the backend sends back
  const handleVote = async (postId, value) => {
    try {
      const result = await votePost(postId, value)
      setApiPosts((current) =>
        current.map((post) => {
          if (post.post_id !== postId) return post
          return { ...post, user_vote: result.user_vote, score: result.score }
        }),
      )
    } catch (error) {
      if (error.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
        return
      }
      setPostError(error.message) // e.g. "You are suspended from t/gaming ..."
    }
  }

  // the author deleted their post from its ... menu (PostCard's dialog already asked to confirm)
  const handleDelete = async (postId) => {
    setDeleteError('')
    try {
      await deletePost(postId)
      setApiPosts((current) => current.filter((post) => post.post_id !== postId))
    } catch (error) {
      if (error.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
        return
      }
      setDeleteError(error.message)
    }
  }

  // Report on someone else's post opens the report pop up (logged out: the log in pop up)
  const handleReport = (post) => {
    if (!currentUser) {
      onOpenAuth('login')
      return
    }
    setReportingPost(post)
  }

  const handleToggleJoin = async () => {
    if (!communityId) return
    try {
      if (isJoined(communityId)) {
        await leaveCommunity(communityId)
        setJoinRequested(false)
        setPostError('')
        await reloadJoined() // updates the left nav and the Join / Joined button
      } else if (joinRequested) {
        await cancelJoinRequest(communityId)
        setJoinRequested(false)
        setPostError('')
      } else {
        const result = await joinCommunity(communityId)
        // a private community only gets a request, the owner has to accept it first
        if (result.requested) {
          setJoinRequested(true)
          setPostError('')
        } else {
          setJoinRequested(false)
          setPostError('')
          await reloadJoined()
        }
      }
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

  // suspended from this community (or platform-wide): no Create Post / Join, and a notice
  const suspension = getSuspension(communityId)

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
            isRequested={joinRequested}
            onToggleJoin={handleToggleJoin}
            onCreatePost={openCreatePost}
            canManage={viewerRole !== null}
            onOpenSettings={() => navigate('/t/' + encodeURIComponent(community.name) + '/settings')}
            isSuspended={suspension !== null}
          />

          {/* a platform-wide suspension already has its notice at the top of every page (App) */}
          {suspension && suspension.scope === 'community' && <SuspensionNotice suspension={suspension} />}

          <div className="community-page-body">
            <section className="community-feed" aria-label={`Posts in t/${community.name}`}>
              <SortTabs selected={sortBy} onSelect={setSortBy} />

              {rulesError && <p className="community-feed-empty">{rulesError}</p>}
              {postError && <p className="community-feed-empty">{postError}</p>}
              {deleteError && <p className="feed-error" role="alert">{deleteError}</p>}

              {apiPosts.length > 0 ? (
                <div className="community-feed-list">
                  {apiPosts.map((post) => (
                    <PostCard
                      key={post.post_id}
                      post={post}
                      showAuthor
                      currentUserId={currentUser ? currentUser.user_id : null}
                      onVote={handleVote}
                      onDelete={handleDelete}
                      onReport={handleReport}
                    />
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

      {reportingPost && (
        <ReportCommentModal
          targetType="post"
          postId={reportingPost.post_id}
          post={reportingPost}
          onClose={() => setReportingPost(null)}
          onAuthRequired={onOpenAuth}
        />
      )}
    </div>
  )
}
