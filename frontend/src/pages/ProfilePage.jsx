import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import PostCard from '../components/PostCard.jsx'
import { fetchUserByUsername, fetchUserComments, fetchUserPosts } from '../api/user.js'
import { deletePost, votePost } from '../api/post.js'
import { startChat } from '../api/chat.js'
import { joinCommunity, NOT_LOGGED_IN } from '../api/community.js'
import { useJoinedCommunities } from '../joinedCommunities.js'
import { formatCount, getUserIcon, showDefaultUserIcon, timeAgo } from '../utils/format.js'
import './ProfilePage.css'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'posts', label: 'Posts' },
  { id: 'comments', label: 'Comments' },
]

// '5y ago' -> '5y', used for how old the account is
function accountAge(createdAt) {
  const ago = timeAgo(createdAt)
  if (ago === 'just now') return 'New'
  return ago.replace(' ago', '')
}

// 'Jan 5, 2024'
function formatDate(dateText) {
  return new Date(dateText).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function ProfilePage({ username, currentUser, onOpenAuth }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  // '' when fine, otherwise the message to show instead of the profile
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('overview')

  // the pages of posts and comments loaded so far
  const [posts, setPosts] = useState([])
  const [postsPage, setPostsPage] = useState(1)
  const [hasMorePosts, setHasMorePosts] = useState(false)
  const [comments, setComments] = useState([])
  const [commentsPage, setCommentsPage] = useState(1)
  const [hasMoreComments, setHasMoreComments] = useState(false)
  const [listError, setListError] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  // the Message button: true while the chat is being opened, and the error to show under it
  const [isOpeningChat, setIsOpeningChat] = useState(false)
  const [chatError, setChatError] = useState('')
  const navigate = useNavigate()
  // shared list of the communities the viewer joined, their posts don't show a Join button
  const { isJoined, reloadJoined } = useJoinedCommunities()

  // runs once when the page opens (App gives every username its own page)
  useEffect(() => {
    const loadUser = async () => {
      try {
        const found = await fetchUserByUsername(username)
        if (found === null) {
          setError('Sorry, nobody on thread-it goes by that name.')
          return
        }
        setUser(found)

        // first page of both lists, the Overview tab mixes them
        try {
          const postData = await fetchUserPosts(found.user_id, 1)
          const commentData = await fetchUserComments(found.user_id, 1)
          setPosts(postData.posts)
          setHasMorePosts(postData.hasMore)
          setComments(commentData.comments)
          setHasMoreComments(commentData.hasMore)
        } catch (err) {
          console.error(err)
          setListError(true)
        }
      } catch (err) {
        console.error(err)
        setError("Couldn't load this profile.")
      } finally {
        setLoading(false)
      }
    }
    loadUser()
  }, [username])

  const loadMorePosts = async () => {
    try {
      const data = await fetchUserPosts(user.user_id, postsPage + 1)
      setPosts([...posts, ...data.posts])
      setPostsPage(postsPage + 1)
      setHasMorePosts(data.hasMore)
    } catch (err) {
      console.error(err)
    }
  }

  const loadMoreComments = async () => {
    try {
      const data = await fetchUserComments(user.user_id, commentsPage + 1)
      setComments([...comments, ...data.comments])
      setCommentsPage(commentsPage + 1)
      setHasMoreComments(data.hasMore)
    } catch (err) {
      console.error(err)
    }
  }

  // copies the changes into one post of the list
  const updatePost = (postId, changes) => {
    setPosts((current) =>
      current.map((post) => {
        if (post.post_id !== postId) return post
        return { ...post, ...changes }
      }),
    )
  }

  // the newest vote request of each post: { postId: requestNumber }
  // so an older answer from the backend doesn't overwrite a newer click
  const voteRequests = useRef({})

  const handleVote = async (postId, value) => {
    const oldPost = posts.find((post) => post.post_id === postId)

    let requestNumber = 1
    if (voteRequests.current[postId]) {
      requestNumber = voteRequests.current[postId] + 1
    }
    voteRequests.current[postId] = requestNumber

    // change the arrows and the score right away, the backend checks it after
    updatePost(postId, { user_vote: value, score: oldPost.score - oldPost.user_vote + value })

    try {
      const result = await votePost(postId, value)
      // a newer click is on its way: its answer will be the right one
      if (voteRequests.current[postId] !== requestNumber) return
      // show the backend's numbers (someone else may have voted meanwhile)
      updatePost(postId, { user_vote: result.user_vote, score: result.score })
    } catch (err) {
      if (voteRequests.current[postId] === requestNumber) {
        // the vote didn't go through: put the post back how it was
        updatePost(postId, { user_vote: oldPost.user_vote, score: oldPost.score })
      }
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        // shown in the same spot as delete errors, e.g. "You are suspended from t/gaming ..."
        setDeleteError(err.message)
      }
    }
  }

  const handleJoin = async (communityId) => {
    try {
      await joinCommunity(communityId)
      await reloadJoined() // updates the left nav and every post card of that community
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
        return
      }
      console.error(err)
    }
  }

  // the author deleted their post from its ... menu (PostCard's dialog already asked to confirm)
  const handleDelete = async (postId) => {
    setDeleteError('')
    try {
      await deletePost(postId)
      setPosts(posts.filter((post) => post.post_id !== postId))
      // only the author can delete, so this is their own profile: one post less
      setUser({ ...user, posts: user.posts - 1 })
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
        return
      }
      setDeleteError(err.message)
    }
  }

  if (loading) {
    return <main className="profile-page"><p className="profile-message">Loading…</p></main>
  }

  if (error !== '') {
    return (
      <main className="profile-page">
        <div className="profile-message">
          <h1>u/{username}</h1>
          <p>{error}</p>
          <Link to="/">Go home</Link>
        </div>
      </main>
    )
  }

  let isOwnProfile = false
  if (currentUser && currentUser.user_id === user.user_id) {
    isOwnProfile = true
  }

  // opens (or creates) the chat with this user, logged out users get the log in pop up
  const handleMessage = async () => {
    if (!currentUser) {
      onOpenAuth('login')
      return
    }
    setIsOpeningChat(true)
    setChatError('')
    try {
      const chat = await startChat(user.user_id)
      navigate('/chat/' + chat.chat_id)
    } catch (err) {
      if (err.code === NOT_LOGGED_IN) {
        onOpenAuth('login')
      } else {
        setChatError(err.message)
      }
    } finally {
      setIsOpeningChat(false)
    }
  }

  // the Overview tab: posts and comments together, newest first
  const overviewItems = []
  for (const post of posts) {
    overviewItems.push({ key: 'post-' + post.post_id, date: post.date_of_publish, post: post })
  }
  for (const comment of comments) {
    overviewItems.push({ key: 'comment-' + comment.post_id + '-' + comment.comment_id, date: comment.created_at, comment: comment })
  }
  overviewItems.sort((a, b) => new Date(b.date) - new Date(a.date))

  const renderComment = (comment) => (
    <ProfileComment
      key={comment.post_id + '-' + comment.comment_id}
      comment={comment}
      username={user.username}
    />
  )

  let feed = null
  if (listError) {
    feed = <p className="profile-empty">Couldn't load posts and comments.</p>
  } else if (activeTab === 'posts') {
    if (posts.length === 0) {
      feed = <p className="profile-empty">u/{user.username} hasn't posted yet.</p>
    } else {
      feed = (
        <>
          {posts.map((post) => (
            <PostCard
              key={post.post_id}
              post={post}
              onVote={handleVote}
              onJoin={handleJoin}
              onDelete={handleDelete}
              isJoined={isJoined(post.community.community_id)}
            />
          ))}
          {hasMorePosts && <ShowMoreButton onClick={loadMorePosts} />}
        </>
      )
    }
  } else if (activeTab === 'comments') {
    if (comments.length === 0) {
      feed = <p className="profile-empty">u/{user.username} hasn't commented yet.</p>
    } else {
      feed = (
        <>
          {comments.map(renderComment)}
          {hasMoreComments && <ShowMoreButton onClick={loadMoreComments} />}
        </>
      )
    }
  } else if (overviewItems.length === 0) {
    feed = <p className="profile-empty">u/{user.username} hasn't posted or commented yet.</p>
  } else {
    feed = overviewItems.map((item) => {
      if (item.post) {
        return (
          <PostCard
            key={item.key}
            post={item.post}
            onVote={handleVote}
            onJoin={handleJoin}
            onDelete={handleDelete}
            isJoined={isJoined(item.post.community.community_id)}
          />
        )
      }
      return renderComment(item.comment)
    })
  }

  return (
    <main className="profile-page">
      <div className="profile-main">
        <header className="profile-header">
          <img
            className="profile-avatar"
            src={getUserIcon(user.pfp)}
            alt=""
            onError={showDefaultUserIcon}
          />
          <div>
            <h1 className="profile-name">{user.displayname}</h1>
            <p className="profile-username">u/{user.username}</p>
          </div>
          {!isOwnProfile && (
            <div className="profile-message">
              <button type="button" className="btn btn-primary" onClick={handleMessage} disabled={isOpeningChat}>
                {isOpeningChat ? 'Opening…' : 'Message'}
              </button>
              {chatError !== '' && <p className="profile-message-error">{chatError}</p>}
            </div>
          )}
        </header>

        <div className="profile-tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={tab.id === activeTab ? 'profile-tab active' : 'profile-tab'}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="profile-feed">
          {deleteError && <p className="feed-error" role="alert">{deleteError}</p>}
          {feed}
        </div>
      </div>

      <aside className="profile-card">
        <div className="profile-card-banner" />

        <div className="profile-card-body">
          <div className="profile-card-top">
            <h2 className="profile-card-name">{user.displayname}</h2>
            {isOwnProfile && (
              <Link className="btn btn-grey profile-card-edit" to="/settings">Edit profile</Link>
            )}
          </div>

          <div className="profile-stats">
            <Stat value={formatCount(user.karma)} label="Karma" />
            <Stat value={formatCount(user.contributions)} label="Contributions" />
            <Stat value={formatCount(user.posts)} label="Posts" />
            <Stat value={formatCount(user.comments)} label="Comments" />
            <Stat value={accountAge(user.created_at)} label="thread-it Age" />
            <Stat value={formatDate(user.created_at)} label="Joined" />
          </div>
        </div>
      </aside>
    </main>
  )
}

// one comment in the list: where it was left, who it replied to, and the text
function ProfileComment({ comment, username }) {
  const communityUrl = '/t/' + encodeURIComponent(comment.community.name)
  const postUrl = '/post/' + comment.post.post_id

  return (
    <article className="profile-comment">
      <div className="profile-comment-place">
        <Link className="profile-comment-community" to={communityUrl}>t/{comment.community.name}</Link>
        <span className="profile-comment-dot">•</span>
        <Link className="profile-comment-post" to={postUrl}>{comment.post.title}</Link>
      </div>

      <div className="profile-comment-meta">
        <span className="profile-comment-author">{username}</span>
        {comment.replied_to ? (
          <>
            {' replied to '}
            <Link className="profile-comment-author" to={'/u/' + encodeURIComponent(comment.replied_to)}>
              {comment.replied_to}
            </Link>
          </>
        ) : (
          ' commented'
        )}
        {' '}{timeAgo(comment.created_at)}
      </div>

      <p className="profile-comment-body">{comment.body}</p>
    </article>
  )
}

function ShowMoreButton({ onClick }) {
  return (
    <div className="profile-more">
      <button type="button" className="btn btn-grey" onClick={onClick}>Show more</button>
    </div>
  )
}

function Stat({ value, label }) {
  return (
    <div className="profile-stat">
      <span className="profile-stat-value">{value}</span>
      <span className="profile-stat-label">{label}</span>
    </div>
  )
}
