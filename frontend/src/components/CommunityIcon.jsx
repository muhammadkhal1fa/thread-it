import { useState } from 'react'

// a community's picture, or its first letter (on orange, from the className's CSS) if it has none
// or if the picture can't load (broken or fake link)
// className sets the size and look, so the same icon works in the left nav, the sidebar, ...
export default function CommunityIcon({ community, className }) {
  const [failed, setFailed] = useState(false)

  if (community.image && !failed) {
    return <img className={className} src={community.image} alt="" onError={() => setFailed(true)} />
  }
  return <span className={className}>{community.name[0]}</span>
}
