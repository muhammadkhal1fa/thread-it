import { useState } from 'react'
import './CommunityHeader.css'

// isSuspended: the viewer is suspended from this community, so there is no Create Post or Join
// (they can still leave, or cancel a join request they sent before)
export default function CommunityHeader({ community, isJoined, isRequested, onToggleJoin, onCreatePost, canManage, onOpenSettings, isSuspended }) {
  const showJoinButton = !isSuspended || isJoined || isRequested

  // true when the banner / picture link can't load (broken or fake link): then the plain fallback shows instead
  const [bannerFailed, setBannerFailed] = useState(false)
  const [pfpFailed, setPfpFailed] = useState(false)

  return (
    <header className="community-header">
      <div className="community-banner">
        {community.banner && !bannerFailed ? (
          <img
            className="community-banner-img"
            src={community.banner}
            alt={`t/${community.name} banner`}
            onError={() => setBannerFailed(true)}
          />
        ) : (
          <div className="community-banner-fallback" />
        )}
      </div>

      <div className="community-header-bar">
        <div className="community-identity">
          <div className="community-avatar-wrap">
            {community.pfp && !pfpFailed ? (
              <img
                className="community-avatar-img"
                src={community.pfp}
                alt={`t/${community.name} icon`}
                onError={() => setPfpFailed(true)}
              />
            ) : (
              <span className="community-avatar-letter" aria-hidden="true">
                {community.name[0]}
              </span>
            )}
          </div>

          <h1 className="community-title">t/{community.name}</h1>
        </div>

        <div className="community-actions">
          {/* the owner and moderators see this */}
          {canManage && (
            <button type="button" className="btn btn-primary" onClick={onOpenSettings}>
              Settings
            </button>
          )}

          {!isSuspended && (
            <button
              type="button"
              className="btn community-create-btn"
              onClick={onCreatePost}
              // only members can post here (the backend checks it too), so it's greyed out until you join
              disabled={!isJoined}
              title={isJoined ? undefined : 'Join t/' + community.name + ' to post'}
            >
              <PlusIcon />
              <span>Create Post</span>
            </button>
          )}

          {showJoinButton && (
            <button
              type="button"
              className={
                isJoined
                  ? 'btn community-join-btn joined'
                  : isRequested
                    ? 'btn community-join-btn requested'
                    : 'btn btn-primary community-join-btn'
              }
              onClick={onToggleJoin}
              aria-pressed={isJoined || isRequested}
              title={isRequested ? 'Click to cancel join request' : undefined}
            >
              {isJoined ? 'Joined' : isRequested ? 'Request sent' : 'Join'}
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
//SVG's les goo
function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M10 4v12M4 10h12" />
    </svg>
  )
}
