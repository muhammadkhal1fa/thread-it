import { useCallback, useEffect, useMemo, useState } from 'react'
import ActivityLineChart from '../components/ActivityLineChart.jsx'
import AnalyticsKpiGrid from '../components/AnalyticsKpiGrid.jsx'
import ModReportsPanel from '../components/ModReportsPanel.jsx'
import TopicPieChart from '../components/TopicPieChart.jsx'
import {
  fetchCommunityActivity,
  fetchCommunityOverview,
  fetchModeratedCommunities,
  fetchTopicDistribution,
  loginModerator,
} from '../services/moderationAnalytics.service.js'
import './ModAnalyticsPage.css'

function shiftIsoDays(baseIso, deltaDays) {
  const dt = new Date(`${baseIso}T00:00:00.000Z`)
  dt.setUTCDate(dt.getUTCDate() + deltaDays)
  return dt.toISOString().slice(0, 10)
}

function getTodayUtcIso() {
  return new Date().toISOString().slice(0, 10)
}

function countInclusiveDays(startIso, endIso) {
  if (!startIso || !endIso) return 30
  const start = new Date(`${startIso}T00:00:00.000Z`)
  const end = new Date(`${endIso}T00:00:00.000Z`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return 1
  }
  return Math.round((end - start) / (24 * 60 * 60 * 1000)) + 1
}

export default function ModAnalyticsPage({ onBackHome, onAuthenticated }) {
  const initialEnd = useMemo(() => getTodayUtcIso(), [])
  const initialStart = useMemo(() => shiftIsoDays(initialEnd, -29), [initialEnd])

  const [activeSection, setActiveSection] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get('tab')
    return tab === 'reports' ? 'reports' : 'analytics'
  })

  const [authRequired, setAuthRequired] = useState(false)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [communities, setCommunities] = useState([])
  const [selectedCommunityId, setSelectedCommunityId] = useState('')
  const [moderatorUser, setModeratorUser] = useState(null)
  const [loadingCommunities, setLoadingCommunities] = useState(true)

  const [rangePreset, setRangePreset] = useState('30')
  const [startDate, setStartDate] = useState(initialStart)
  const [endDate, setEndDate] = useState(initialEnd)

  const [overview, setOverview] = useState(null)
  const [activityData, setActivityData] = useState({ activity: [], startDate: initialStart, endDate: initialEnd })
  const [topics, setTopics] = useState([])
  const [loadingAnalytics, setLoadingAnalytics] = useState(false)
  const [error, setError] = useState('')

  const loadCommunities = useCallback(async () => {
    try {
      const result = await fetchModeratedCommunities()
      const list = result?.communities || []
      const user = result?.user || null
      const adminMode = user?.role === 'admin'
      setModeratorUser(user)
      setCommunities(list)
      setAuthRequired(false)
      setError('')
      if (adminMode) {
        setSelectedCommunityId((prev) =>
          prev === 'all' || list.some((c) => String(c.communityId) === String(prev))
            ? prev
            : 'all',
        )
      } else if (list.length > 0) {
        setSelectedCommunityId((prev) =>
          list.some((c) => String(c.communityId) === String(prev))
            ? prev
            : String(list[0].communityId),
        )
      } else {
        setSelectedCommunityId('')
      }
    } catch (err) {
      if (err.status === 401) {
        setAuthRequired(true)
      } else {
        setError(err.message || 'Failed to load moderated communities.')
      }
    } finally {
      setLoadingCommunities(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchModeratedCommunities()
      .then((result) => {
        if (!active) return
        const list = result?.communities || []
        const user = result?.user || null
        const adminMode = user?.role === 'admin'
        setModeratorUser(user)
        setCommunities(list)
        setAuthRequired(false)
        setError('')
        if (adminMode) {
          setSelectedCommunityId((prev) =>
            prev === 'all' || list.some((c) => String(c.communityId) === String(prev))
              ? prev
              : 'all',
          )
        } else if (list.length > 0) {
          setSelectedCommunityId((prev) =>
            list.some((c) => String(c.communityId) === String(prev))
              ? prev
              : String(list[0].communityId),
          )
        } else {
          setSelectedCommunityId('')
        }
      })
      .catch((err) => {
        if (!active) return
        if (err.status === 401) {
          setAuthRequired(true)
        } else {
          setError(err.message || 'Failed to load moderated communities.')
        }
      })
      .finally(() => {
        if (active) setLoadingCommunities(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selectedCommunityId || authRequired) return
    if (startDate && endDate && startDate > endDate) {
      return
    }

    let active = true
    const queryParams =
      rangePreset === 'all'
        ? { range: 'all' }
        : { startDate, endDate }

    const activityParams =
      rangePreset === 'all'
        ? { startDate: '2020-01-01', endDate: getTodayUtcIso() }
        : { startDate, endDate }

    Promise.resolve()
      .then(() => {
        if (!active) return null
        setLoadingAnalytics(true)
        setError('')
        return Promise.all([
          fetchCommunityOverview(selectedCommunityId, queryParams),
          fetchCommunityActivity(selectedCommunityId, activityParams),
          fetchTopicDistribution(selectedCommunityId, queryParams),
        ])
      })
      .then((res) => {
        if (!active || !res) return
        const [ov, act, top] = res
        setOverview(ov)
        setActivityData(act)
        setTopics(top || [])
      })
      .catch((err) => {
        if (!active) return
        if (err.status === 401) {
          setAuthRequired(true)
        } else {
          setError(err.message || 'Failed to load community analytics.')
        }
      })
      .finally(() => {
        if (active) setLoadingAnalytics(false)
      })

    return () => {
      active = false
    }
  }, [selectedCommunityId, authRequired, rangePreset, startDate, endDate])

  const applyRangePreset = (preset) => {
    setRangePreset(preset)
    if (preset === 'all') {
      return
    }
    const end = getTodayUtcIso()
    const start = shiftIsoDays(end, -(Number(preset) - 1))
    setStartDate(start)
    setEndDate(end)
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    setLoginError('')
    setLoggingIn(true)
    try {
      const res = await loginModerator({ email: loginEmail, password: loginPassword })
      if (res?.user && onAuthenticated) {
        onAuthenticated(res.user)
      }
      setLoginPassword('')
      await loadCommunities()
    } catch (err) {
      setLoginError(err.message || 'Sign in failed.')
    } finally {
      setLoggingIn(false)
    }
  }

  const isPlatformAdmin = moderatorUser?.role === 'admin'
  const isAllCommunities = isPlatformAdmin && selectedCommunityId === 'all'
  const hasScopeAvailable = isPlatformAdmin || communities.length > 0

  const selectedCommunity = isAllCommunities
    ? null
    : communities.find(
        (c) => String(c.communityId) === String(selectedCommunityId),
      )

  const displayActivity = useMemo(() => {
    const raw = activityData?.activity || []
    if (rangePreset !== 'all') return raw
    const firstActive = raw.findIndex(
      (d) => (d.posts || 0) > 0 || (d.comments || 0) > 0,
    )
    return firstActive >= 0 ? raw.slice(firstActive) : raw.slice(-30)
  }, [activityData, rangePreset])

  const activeStart =
    rangePreset === 'all' && displayActivity.length > 0
      ? displayActivity[0].date
      : activityData?.startDate || startDate

  const activeEnd =
    rangePreset === 'all' && displayActivity.length > 0
      ? displayActivity[displayActivity.length - 1].date
      : activityData?.endDate || endDate

  const dateRangeError =
    rangePreset !== 'all' && startDate && endDate && startDate > endDate
      ? 'Start date cannot be after end date.'
      : ''

  const dayCount = countInclusiveDays(activeStart, activeEnd)

  return (
    <main className="mod-page">
      <div className="mod-topbar">
        <div className="mod-topbar-left">
          <button type="button" className="mod-back-btn" onClick={onBackHome}>
            &larr; Feed
          </button>

          <span className={isPlatformAdmin ? 'mod-shield-badge admin' : 'mod-shield-badge'}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
            </svg>
            {isPlatformAdmin ? 'Admin Console' : 'Mod Insights'}
          </span>

          {hasScopeAvailable && (
            <div className="mod-community-picker">
              <span className={isAllCommunities ? 'mod-community-t all' : 'mod-community-t'}>
                {isAllCommunities ? '*' : 't'}
              </span>
              <select
                aria-label="Select moderated community"
                value={selectedCommunityId}
                onChange={(e) => setSelectedCommunityId(e.target.value)}
              >
                {isPlatformAdmin && (
                  <option value="all">All Communities (Platform-wide)</option>
                )}
                {communities.map((c) => (
                  <option key={c.communityId} value={String(c.communityId)}>
                    t/{c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isAllCommunities ? (
            <span className="mod-vis-pill">All {communities.length} communities</span>
          ) : (
            selectedCommunity && (
              <span className="mod-vis-pill">{selectedCommunity.visibility}</span>
            )
          )}

          {moderatorUser && (
            <span className="mod-user-pill">
              u/{moderatorUser.username} ({moderatorUser.role})
            </span>
          )}

          {!authRequired && hasScopeAvailable && (
            <div className="mod-pill-group" role="tablist" aria-label="Moderation sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'analytics'}
                className={
                  activeSection === 'analytics' ? 'mod-pill-btn active-orange' : 'mod-pill-btn'
                }
                onClick={() => setActiveSection('analytics')}
              >
                Analytics
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'reports'}
                className={
                  activeSection === 'reports' ? 'mod-pill-btn active-orange' : 'mod-pill-btn'
                }
                onClick={() => setActiveSection('reports')}
              >
                Reports
              </button>
            </div>
          )}
        </div>

        {!authRequired && hasScopeAvailable && activeSection === 'analytics' && (
          <div className="mod-topbar-right">
            <div className="mod-pill-group" role="group" aria-label="Timeframe presets">
              {[
                { key: '7', label: '7D' },
                { key: '14', label: '14D' },
                { key: '30', label: '30D' },
                { key: 'all', label: 'All' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={
                    rangePreset === item.key ? 'mod-pill-btn active-orange' : 'mod-pill-btn'
                  }
                  onClick={() => applyRangePreset(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mod-date-inputs">
              <input
                type="date"
                aria-label="Start date"
                value={startDate}
                onChange={(e) => {
                  setRangePreset('custom')
                  setStartDate(e.target.value)
                }}
              />
              <span>to</span>
              <input
                type="date"
                aria-label="End date"
                value={endDate}
                onChange={(e) => {
                  setRangePreset('custom')
                  setEndDate(e.target.value)
                }}
              />
            </div>
          </div>
        )}
      </div>

      {authRequired ? (
        <section className="mod-card mod-auth-card">
          <h2>Sign in to access Mod Insights</h2>
          <p>
            Moderation analytics are restricted to community moderators and platform
            admins. Sign in with your Threadit account to load live community metrics.
          </p>
          <form className="mod-auth-form" onSubmit={handleLoginSubmit}>
            <label>
              <span>Email</span>
              <input
                type="email"
                required
                placeholder="admin@forum.dev"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </label>
            {loginError && <p className="mod-error-text">{loginError}</p>}
            <button type="submit" className="btn btn-primary" disabled={loggingIn}>
              {loggingIn ? 'Signing in…' : 'Sign In to Mod Tools'}
            </button>
          </form>
        </section>
      ) : loadingCommunities ? (
        <section className="mod-card mod-state-card">Loading moderated communities…</section>
      ) : !hasScopeAvailable ? (
        <section className="mod-card mod-state-card">
          <h2>No moderated communities found</h2>
          <p>Your account does not currently moderate any communities.</p>
        </section>
      ) : activeSection === 'reports' ? (
        <ModReportsPanel
          key={selectedCommunityId}
          communityId={selectedCommunityId}
          communityName={selectedCommunity?.name}
          isAllCommunities={isAllCommunities}
          isPlatformAdmin={isPlatformAdmin}
        />
      ) : (
        <>
          {(dateRangeError || error) && (
            <div className="mod-error-banner">{dateRangeError || error}</div>
          )}
          <div className={loadingAnalytics ? 'mod-content loading' : 'mod-content'}>
            <AnalyticsKpiGrid overview={overview} dayCount={dayCount} />
            <div className="mod-charts-grid">
              <ActivityLineChart
                activity={displayActivity}
                startDate={activeStart}
                endDate={activeEnd}
              />
              <TopicPieChart topics={topics} />
            </div>
          </div>
        </>
      )}
    </main>
  )
}
