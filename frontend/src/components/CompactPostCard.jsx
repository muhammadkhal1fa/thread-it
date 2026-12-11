import { countLabel, timeAgo } from '../utils/format.js'
import './CompactPostCard.css'

// this component is the compacted post view that appears when you search for a post
export default function CompactPostCard({ post, highlight }) {
  // posts without a community were posted on the author's profile
  let placeName = 'u/' + post.author
  let placeHref = '/u/' + post.author
  if (post.community) {
    placeName = 't/' + post.community
    placeHref = '/t/' + post.community
  }

  return (
    <article className="compact-post">
      <div className="compact-post-main">
        <div className="compact-post-meta">
          <span className="compact-post-icon">{placeName[2]}</span>
          <a className="compact-post-place" href={placeHref}>{placeName}</a>
          <span>·</span>
          <span>{timeAgo(post.date_of_publish)}</span>
        </div>

        <a className="compact-post-title" href={'/post/' + post.post_id}>
          {highlightWords(post.title, highlight)}
        </a>

        <div className="compact-post-stats">
          {countLabel(post.score, 'vote', 'votes')} · {countLabel(post.comment_count, 'comment', 'comments')}
        </div>
      </div>

      {post.image && (
        <a href={'/post/' + post.post_id}>
          <img className="compact-post-thumb" src={post.image} alt="" />
        </a>
      )}
    </article>
  )
}

// any word in the post that appeared in the query becomes bold
function highlightWords(text, query) {
  if (!query) {
    return text
  }

  const words = query.trim().split(/\s+/).filter((word) => word.length > 0)
  if (words.length === 0) {
    return text
  }

  // escape regex characters so a query like "c++" is matched literally
  const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const pattern = new RegExp('(' + escaped.join('|') + ')', 'gi')

  const parts = text.split(pattern)
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      return <strong key={index}>{part}</strong>
    }
    return part
  })
}
