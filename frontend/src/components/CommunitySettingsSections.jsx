import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  addCommunityModerator,
  approveJoinRequest,
  createCommunityRule,
  deleteCommunityRule,
  fetchCommunityMembers,
  fetchCommunityModerators,
  fetchCommunityRules,
  fetchJoinRequests,
  NOT_LOGGED_IN,
  rejectJoinRequest,
  removeCommunityImage,
  removeCommunityModerator,
  updateCommunityRule,
  uploadCommunityImage,
} from '../api/community.js'
import { timeAgo } from '../utils/format.js'
import './CommunitySettingsSections.css'

const RULE_TITLE_MAX_LENGTH = 200 // same as the database column
const MAX_IMAGE_BYTES = 8 * 1024 * 1024 // same limit as the backend
const IMAGE_TYPES = 'image/png,image/jpeg,image/gif,image/webp'

// shows a failed request: a 401 opens the log in pop up, anything else becomes the message
function useErrorHandler(onOpenAuth, setError) {
  return (err) => {
    if (err.code === NOT_LOGGED_IN) onOpenAuth('login')
    else setError(err.message)
  }
}

// ---------- Appearance: the round icon and the cover banner ----------

export function AppearanceSection({ community, onCommunityChange, onOpenAuth }) {
  return (
    <div className="settings-section">
      <ImagePicker
        kind="image"
        title="Community icon"
        hint="Square works best. PNG, JPEG, GIF or WebP, up to 8 MB."
        current={community.image}
        community={community}
        onCommunityChange={onCommunityChange}
        onOpenAuth={onOpenAuth}
      />
      <ImagePicker
        kind="banner"
        title="Cover banner"
        hint="A wide image, shown at the top of the community. PNG, JPEG, GIF or WebP, up to 8 MB."
        current={community.banner_image}
        community={community}
        onCommunityChange={onCommunityChange}
        onOpenAuth={onOpenAuth}
      />
    </div>
  )
}

function ImagePicker({ kind, title, hint, current, community, onCommunityChange, onOpenAuth }) {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')
  const handleError = useErrorHandler(onOpenAuth, setError)
  const previewRef = useRef('') // the current preview URL, so it can be freed later

  // a local URL that shows the picked file before it is uploaded ('' clears it)
  const choose = (picked) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = picked ? URL.createObjectURL(picked) : ''
    setPreviewUrl(previewRef.current)
    setFile(picked)
  }

  // free the preview URL when the page closes
  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
  }, [])

  const pick = (event) => {
    const picked = event.target.files[0] || null
    event.target.value = '' // lets the same file be picked again after a cancel
    setError('')
    if (picked && picked.size > MAX_IMAGE_BYTES) {
      choose(null)
      setError('The image is too big (max 8 MB)')
      return
    }
    choose(picked)
  }

  const upload = async () => {
    setIsBusy(true)
    setError('')
    try {
      const updated = await uploadCommunityImage(community.community_id, kind, file)
      onCommunityChange(updated)
      choose(null)
    } catch (err) {
      handleError(err)
    } finally {
      setIsBusy(false)
    }
  }

  const remove = async () => {
    setIsBusy(true)
    setError('')
    try {
      const updated = await removeCommunityImage(community.community_id, kind)
      onCommunityChange(updated)
    } catch (err) {
      handleError(err)
    } finally {
      setIsBusy(false)
    }
  }

  const shown = previewUrl || current
  const previewClass = kind === 'banner' ? 'settings-banner-preview' : 'settings-icon-preview'

  return (
    <div className="settings-image">
      <h2 className="settings-section-title">{title}</h2>
      <p className="settings-hint">{hint}</p>

      <div className={previewClass}>
        {shown ? <img src={shown} alt="" /> : <span className="settings-empty-image">No image yet</span>}
      </div>

      <div className="settings-row">
        <label className="btn btn-grey settings-file-button">
          {current || file ? 'Choose another' : 'Choose image'}
          <input type="file" accept={IMAGE_TYPES} onChange={pick} disabled={isBusy} hidden />
        </label>
        {file && (
          <>
            <button type="button" className="btn btn-primary" onClick={upload} disabled={isBusy}>
              {isBusy ? 'Uploading…' : 'Upload'}
            </button>
            <button type="button" className="btn btn-grey" onClick={() => choose(null)} disabled={isBusy}>
              Cancel
            </button>
          </>
        )}
        {!file && current && (
          <button type="button" className="btn btn-grey" onClick={remove} disabled={isBusy}>
            {isBusy ? 'Removing…' : 'Remove'}
          </button>
        )}
      </div>
      {error && <p className="create-community-error">{error}</p>}
    </div>
  )
}

// ---------- Rules ----------

export function RulesSection({ community, onOpenAuth }) {
  const [rules, setRules] = useState([])
  const [status, setStatus] = useState('loading') // 'loading', 'ready' or 'error'
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const handleError = useErrorHandler(onOpenAuth, setError)

  // first load
  useEffect(() => {
    let cancelled = false
    fetchCommunityRules(community.community_id)
      .then((list) => {
        if (cancelled) return
        setRules(list)
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        console.error(err)
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [community.community_id])

  // after a change: fetch again so the order and ids are the backend's
  const load = async () => {
    setRules(await fetchCommunityRules(community.community_id))
  }

  // runs a change, then reloads the list so the order and ids are the backend's
  const run = async (action) => {
    setIsBusy(true)
    setError('')
    try {
      await action()
      await load()
      return true
    } catch (err) {
      handleError(err)
      return false
    } finally {
      setIsBusy(false)
    }
  }

  const add = async (event) => {
    event.preventDefault()
    const nextPosition = rules.length === 0 ? 0 : Math.max(...rules.map((r) => r.position)) + 1
    const worked = await run(() =>
      createCommunityRule(community.community_id, {
        title: newTitle.trim(),
        description: newDescription.trim() || null,
        position: nextPosition,
      }),
    )
    if (worked) {
      setNewTitle('')
      setNewDescription('')
    }
  }

  const startEdit = (rule) => {
    setEditingId(rule.rule_id)
    setEditTitle(rule.title)
    setEditDescription(rule.description || '')
    setError('')
  }

  const saveEdit = async () => {
    const worked = await run(() =>
      updateCommunityRule(community.community_id, editingId, {
        title: editTitle.trim(),
        description: editDescription.trim() || null,
      }),
    )
    if (worked) setEditingId(null)
  }

  // swaps the positions of two neighbouring rules; every rule gets its list index as its position,
  // so rules that shared a position (or had gaps) end up cleanly numbered too
  const move = (index, direction) => {
    const other = index + direction
    if (other < 0 || other >= rules.length) return
    const reordered = [...rules]
    ;[reordered[index], reordered[other]] = [reordered[other], reordered[index]]
    run(async () => {
      for (let i = 0; i < reordered.length; i++) {
        if (reordered[i].position !== i) {
          await updateCommunityRule(community.community_id, reordered[i].rule_id, { position: i })
        }
      }
    })
  }

  const remove = (rule) => {
    run(() => deleteCommunityRule(community.community_id, rule.rule_id))
  }

  return (
    <div className="settings-section">
      <h2 className="settings-section-title">Rules</h2>
      <p className="settings-hint">Shown on the community page in this order.</p>

      {status === 'loading' && <p className="settings-hint">Loading…</p>}
      {status === 'error' && <p className="create-community-error">Could not load the rules.</p>}

      {status === 'ready' && rules.length === 0 && <p className="settings-hint">No rules yet.</p>}

      {status === 'ready' && rules.length > 0 && (
        <ol className="settings-list">
          {rules.map((rule, index) => (
            <li key={rule.rule_id} className="settings-list-item">
              {editingId === rule.rule_id ? (
                <div className="settings-rule-edit">
                  <input
                    type="text"
                    value={editTitle}
                    maxLength={RULE_TITLE_MAX_LENGTH}
                    onChange={(e) => setEditTitle(e.target.value)}
                    aria-label="Rule title"
                  />
                  <textarea
                    value={editDescription}
                    placeholder="Description (optional)"
                    onChange={(e) => setEditDescription(e.target.value)}
                    aria-label="Rule description"
                  />
                  <div className="settings-row">
                    <button type="button" className="btn btn-grey" onClick={() => setEditingId(null)} disabled={isBusy}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={saveEdit}
                      disabled={isBusy || editTitle.trim() === ''}
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="settings-list-text">
                    <span className="settings-list-name">
                      {index + 1}. {rule.title}
                    </span>
                    {rule.description && <span className="settings-list-sub">{rule.description}</span>}
                  </div>
                  <div className="settings-row">
                    <button
                      type="button"
                      className="btn btn-grey settings-small"
                      title="Move up"
                      onClick={() => move(index, -1)}
                      disabled={isBusy || index === 0}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-grey settings-small"
                      title="Move down"
                      onClick={() => move(index, 1)}
                      disabled={isBusy || index === rules.length - 1}
                    >
                      ↓
                    </button>
                    <button type="button" className="btn btn-grey settings-small" onClick={() => startEdit(rule)} disabled={isBusy}>
                      Edit
                    </button>
                    <button type="button" className="btn btn-grey settings-small" onClick={() => remove(rule)} disabled={isBusy}>
                      Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      <form className="settings-add" onSubmit={add}>
        <h3 className="settings-subtitle">Add a rule</h3>
        <input
          type="text"
          placeholder="Title"
          value={newTitle}
          maxLength={RULE_TITLE_MAX_LENGTH}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <textarea
          placeholder="Description (optional)"
          value={newDescription}
          onChange={(e) => setNewDescription(e.target.value)}
        />
        <div className="settings-row">
          <button type="submit" className="btn btn-primary" disabled={isBusy || newTitle.trim() === ''}>
            Add rule
          </button>
        </div>
      </form>

      {error && <p className="create-community-error">{error}</p>}
    </div>
  )
}

// ---------- Moderators ----------

export function ModeratorsSection({ community, onOpenAuth }) {
  const [moderators, setModerators] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  // the members who can be promoted are picked from this list (the backend only promotes members)
  const [members, setMembers] = useState([])
  const [search, setSearch] = useState('')
  const handleError = useErrorHandler(onOpenAuth, setError)

  // first load: the moderators and the members
  useEffect(() => {
    let cancelled = false
    Promise.all([fetchCommunityModerators(community.community_id), fetchCommunityMembers(community.community_id)])
      .then(([moderatorData, memberData]) => {
        if (cancelled) return
        setModerators(moderatorData.moderators)
        setMembers(memberData.members)
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        console.error(err)
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [community.community_id])

  // after adding or removing one
  const load = async () => {
    const [moderatorData, memberData] = await Promise.all([
      fetchCommunityModerators(community.community_id),
      fetchCommunityMembers(community.community_id),
    ])
    setModerators(moderatorData.moderators)
    setMembers(memberData.members)
  }

  const add = async (userId) => {
    setIsBusy(true)
    setError('')
    try {
      await addCommunityModerator(community.community_id, userId)
      await load()
    } catch (err) {
      handleError(err)
    } finally {
      setIsBusy(false)
    }
  }

  const remove = async (userId) => {
    setIsBusy(true)
    setError('')
    try {
      await removeCommunityModerator(community.community_id, userId)
      await load()
    } catch (err) {
      handleError(err)
    } finally {
      setIsBusy(false)
    }
  }

  // members who aren't moderators yet (and not the owner, who already has every permission),
  // narrowed down by the search box
  const promotable = members.filter(
    (member) => member.role !== 'moderator' && member.user_id !== community.creator_id && matchesSearch(member, search),
  )

  return (
    <div className="settings-section">
      <h2 className="settings-section-title">Moderators</h2>
      <p className="settings-hint">
        Moderators help run the community: they can remove comments, edit the description, category and rules, and
        handle join requests. You stay the owner.
      </p>

      {status === 'loading' && <p className="settings-hint">Loading…</p>}
      {status === 'error' && <p className="create-community-error">Could not load the moderators.</p>}
      {status === 'ready' && moderators.length === 0 && <p className="settings-hint">No moderators yet.</p>}

      {status === 'ready' && moderators.length > 0 && (
        <ul className="settings-list">
          {moderators.map((mod) => (
            <li key={mod.user_id} className="settings-list-item">
              <div className="settings-list-text">
                <span className="settings-list-name">{mod.displayname || mod.username}</span>
                <Link className="settings-list-sub" to={'/u/' + encodeURIComponent(mod.username)}>
                  u/{mod.username}
                </Link>
              </div>
              <button type="button" className="btn btn-grey settings-small" onClick={() => remove(mod.user_id)} disabled={isBusy}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="settings-add">
        <h3 className="settings-subtitle">Add a moderator</h3>
        <p className="settings-hint">Pick one of the community's members.</p>
        <input
          type="text"
          placeholder="Search members"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setError('')
          }}
        />
        {status === 'ready' && promotable.length === 0 && (
          <p className="settings-hint">
            {search.trim() === '' ? 'Every member is already a moderator.' : 'No member matches that search.'}
          </p>
        )}
        {promotable.length > 0 && (
          <ul className="settings-list settings-member-list">
            {promotable.map((member) => (
              <li key={member.user_id} className="settings-list-item">
                <MemberText member={member} />
                <button
                  type="button"
                  className="btn btn-primary settings-small"
                  onClick={() => add(member.user_id)}
                  disabled={isBusy}
                >
                  Make moderator
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="create-community-error">{error}</p>}
    </div>
  )
}

// ---------- Members ----------

// true when the search text is in the member's username or display name (empty search matches everyone)
function matchesSearch(member, search) {
  const text = search.trim().toLowerCase()
  if (text === '') {
    return true
  }
  if (member.username.toLowerCase().includes(text)) {
    return true
  }
  if (member.displayname && member.displayname.toLowerCase().includes(text)) {
    return true
  }
  return false
}

// a member's name with a link to their profile
function MemberText({ member, label }) {
  return (
    <div className="settings-list-text">
      <span className="settings-list-name">
        {member.displayname || member.username}
        {label && <span className="settings-member-role">{label}</span>}
      </span>
      <Link className="settings-list-sub" to={'/u/' + encodeURIComponent(member.username)}>
        u/{member.username}
      </Link>
    </div>
  )
}

// everyone in the community, for the owner and moderators: owner first, then moderators, then members
export function MembersSection({ community }) {
  const [members, setMembers] = useState([])
  const [ownerId, setOwnerId] = useState(null)
  const [status, setStatus] = useState('loading')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let cancelled = false
    fetchCommunityMembers(community.community_id)
      .then((data) => {
        if (cancelled) return
        setMembers(data.members)
        setOwnerId(data.owner_id)
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        console.error(err)
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [community.community_id])

  // the owner goes to the top, the backend already sorts moderators before members
  const owner = members.filter((member) => member.user_id === ownerId)
  const others = members.filter((member) => member.user_id !== ownerId)
  const shown = owner.concat(others).filter((member) => matchesSearch(member, search))

  let countText = members.length + ' members'
  if (members.length === 1) {
    countText = '1 member'
  }

  return (
    <div className="settings-section">
      <h2 className="settings-section-title">Members</h2>
      {status === 'ready' && <p className="settings-hint">{countText}</p>}

      {status === 'loading' && <p className="settings-hint">Loading…</p>}
      {status === 'error' && <p className="create-community-error">Could not load the members.</p>}

      {status === 'ready' && (
        <input
          type="text"
          className="settings-member-search"
          placeholder="Search members"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      {status === 'ready' && shown.length === 0 && <p className="settings-hint">No member matches that search.</p>}

      {status === 'ready' && shown.length > 0 && (
        <ul className="settings-list">
          {shown.map((member) => {
            let label = ''
            if (member.user_id === ownerId) {
              label = 'Owner'
            } else if (member.role === 'moderator') {
              label = 'Moderator'
            }
            return (
              <li key={member.user_id} className="settings-list-item">
                <MemberText member={member} label={label} />
                <span className="settings-list-sub">joined {timeAgo(member.joined_at)}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// ---------- Join requests (private communities) ----------

export function JoinRequestsSection({ community, onOpenAuth }) {
  const [requests, setRequests] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [busyUserId, setBusyUserId] = useState(null)
  const handleError = useErrorHandler(onOpenAuth, setError)

  useEffect(() => {
    let cancelled = false
    fetchJoinRequests(community.community_id)
      .then((list) => {
        if (cancelled) return
        setRequests(list)
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        console.error(err)
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [community.community_id])

  // approve or reject, then drop the request from the list
  const answer = async (userId, approve) => {
    setBusyUserId(userId)
    setError('')
    try {
      if (approve) await approveJoinRequest(community.community_id, userId)
      else await rejectJoinRequest(community.community_id, userId)
      setRequests((list) => list.filter((r) => r.user_id !== userId))
    } catch (err) {
      handleError(err)
    } finally {
      setBusyUserId(null)
    }
  }

  return (
    <div className="settings-section">
      <h2 className="settings-section-title">Join requests</h2>
      <p className="settings-hint">People who asked to join this private community.</p>

      {status === 'loading' && <p className="settings-hint">Loading…</p>}
      {status === 'error' && <p className="create-community-error">Could not load the join requests.</p>}
      {status === 'ready' && requests.length === 0 && <p className="settings-hint">No pending requests.</p>}

      {status === 'ready' && requests.length > 0 && (
        <ul className="settings-list">
          {requests.map((request) => (
            <li key={request.user_id} className="settings-list-item">
              <div className="settings-list-text">
                <span className="settings-list-name">{request.displayname || request.username}</span>
                <Link className="settings-list-sub" to={'/u/' + encodeURIComponent(request.username)}>
                  u/{request.username}
                </Link>
              </div>
              <div className="settings-row">
                <button
                  type="button"
                  className="btn btn-primary settings-small"
                  onClick={() => answer(request.user_id, true)}
                  disabled={busyUserId !== null}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn btn-grey settings-small"
                  onClick={() => answer(request.user_id, false)}
                  disabled={busyUserId !== null}
                >
                  Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="create-community-error">{error}</p>}
    </div>
  )
}
