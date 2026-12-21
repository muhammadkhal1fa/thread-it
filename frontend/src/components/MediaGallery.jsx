import { useState } from 'react'
import './MediaGallery.css'

// a post's images and videos, shown one at a time with ‹ › buttons when there is more than one
// media: [{ media_id, kind, url }] from the backend (kind is 'image' or 'video')
// blurred: the post is a spoiler that wasn't revealed yet
// alt: text for the images (the post title)
// it uses the .image / .backdrop / .blurred styles from PostCard.css, like the feed always did
export default function MediaGallery({ media, blurred, alt }) {
  const [index, setIndex] = useState(0)

  if (media.length === 0) return null

  const item = media[index]

  let className = 'image media-gallery'
  if (blurred) {
    className = 'image media-gallery blurred'
  }

  return (
    <div className={className}>
      {item.kind === 'image' && (
        <>
          <div className="backdrop" style={{ backgroundImage: `url(${item.url})` }} />
          <img src={item.url} alt={alt} loading="lazy" />
        </>
      )}

      {/* the key makes React load the new video when moving to another item */}
      {item.kind === 'video' && <video key={item.url} src={item.url} controls preload="metadata" />}

      {media.length > 1 && (
        <>
          {index > 0 && (
            <button type="button" className="media-gallery-prev" title="Previous" onClick={() => setIndex(index - 1)}>
              ‹
            </button>
          )}
          {index < media.length - 1 && (
            <button type="button" className="media-gallery-next" title="Next" onClick={() => setIndex(index + 1)}>
              ›
            </button>
          )}
          <span className="media-gallery-count">
            {index + 1}/{media.length}
          </span>
        </>
      )}
    </div>
  )
}
