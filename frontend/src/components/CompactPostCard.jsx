import { Link } from 'react-router'
import { countLabel, timeAgo } from '../utils/format.js'
import './CompactPostCard.css'

// this component is the compacted post view that appears when you search for a post
export default function CompactPostCard({ post, highlight }) {
  // posts without a community were posted on the author's profile
  let placeName = 'u/' + post.author
  let placeHref = '/u/' + encodeURIComponent(post.author)
  if (post.community) {
    placeName = 't/' + post.community
    placeHref = '/t/' + encodeURIComponent(post.community)
  }

  // thumbnail only appears on posts that have images (duh)
  let thumbnail = null
  if (post.image) {
    thumbnail = (
      <Link to={'/post/' + post.post_id}>
        <img className="compact-post-thumb" src={post.image} alt="" />
      </Link>
    )
  }

  return (
    <article className="compact-post">
      <div className="compact-post-main">
        <div className="compact-post-meta">
          <span className="compact-post-icon">{placeName[2]}</span>
          <Link className="compact-post-place" to={placeHref}>{placeName}</Link>
          <span>·</span>
          <span>{timeAgo(post.date_of_publish)}</span>
        </div>

        <Link className="compact-post-title" to={'/post/' + post.post_id}>
          {highlightWords(post.title, highlight)}
        </Link>

        <div className="compact-post-stats">
          {countLabel(post.score, 'vote', 'votes')} · {countLabel(post.comment_count, 'comment', 'comments')}
        </div>
      </div>

      {thumbnail}
    </article>
  )
}

// any word in the post that appeared in the query becomes bold
function highlightWords(text, query) {
  if (!query) {
    return text
  }

  // split words by any lenght of whitespace characters (\s+)
  const words = query.trim().split(/\s+/).filter((word) => word.length > 0)
  if (words.length === 0) { // if no words then nothing to match with
    return text
  }

  // escape regex characters so a query like "c++" is matched literally
  const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

  // gi means global and case-insensitive (global meaning dont stop at the first match)
  // here we are searching for a pattern of /word1 | word2 | word3 / over a string
  const pattern = new RegExp('(' + escaped.join('|') + ')', 'gi')

  const parts = text.split(pattern)

  return parts.map((part, index) => {
    const isMatch = index % 2 === 1

    return isMatch ? <strong key={index}>{part}</strong> : part
  })
}
