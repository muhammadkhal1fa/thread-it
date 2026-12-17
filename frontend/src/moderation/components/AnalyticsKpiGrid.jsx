export default function AnalyticsKpiGrid({ overview, dayCount }) {
  const totalPosts = overview?.totalPosts ?? 0
  const totalComments = overview?.totalComments ?? 0
  const totalUpvotes = overview?.totalUpvotes ?? 0
  const totalDownvotes = overview?.totalDownvotes ?? 0
  const totalVotes = overview?.totalVotes ?? totalUpvotes + totalDownvotes
  const classifiedPosts = overview?.classifiedPosts ?? 0
  const totalMembers = overview?.totalMembers ?? 0

  const safeDays = Math.max(dayCount || 1, 1)
  const postsPerDay = (totalPosts / safeDays).toFixed(2)
  const commentsPerPost = totalPosts > 0 ? (totalComments / totalPosts).toFixed(2) : '0.00'
  const voteRatio = totalVotes > 0 ? Math.round((totalUpvotes / totalVotes) * 100) : 0
  const classifiedPct = totalPosts > 0 ? Math.round((classifiedPosts / totalPosts) * 100) : 0

  return (
    <section className="mod-kpi-grid" aria-label="Community KPIs">
      <article className="mod-card mod-kpi-card">
        <div className="mod-kpi-head">
          <span>Posts</span>
          <span className="mod-dot mod-dot-orange" />
        </div>
        <div className="mod-kpi-value">{totalPosts.toLocaleString()}</div>
        <div className="mod-kpi-sub">
          {postsPerDay} / day over {safeDays}d
        </div>
      </article>

      <article className="mod-card mod-kpi-card">
        <div className="mod-kpi-head">
          <span>Comments</span>
          <span className="mod-dot mod-dot-blue" />
        </div>
        <div className="mod-kpi-value">{totalComments.toLocaleString()}</div>
        <div className="mod-kpi-sub">{commentsPerPost} comments / post</div>
      </article>

      <article className="mod-card mod-kpi-card">
        <div className="mod-kpi-head">
          <span>Total Votes</span>
          <span className="mod-kpi-badge-green">{voteRatio}% up</span>
        </div>
        <div className="mod-kpi-value">{totalVotes.toLocaleString()}</div>
        <div className="mod-kpi-votes-row">
          <span className="mod-vote-up">&#9650; {totalUpvotes.toLocaleString()}</span>
          <span className="mod-sep">&middot;</span>
          <span className="mod-vote-down">&#9660; {totalDownvotes.toLocaleString()}</span>
        </div>
      </article>

      <article className="mod-card mod-kpi-card">
        <div className="mod-kpi-head">
          <span>Posts Classified</span>
          <span className="mod-dot mod-dot-green" />
        </div>
        <div className="mod-kpi-value">
          {classifiedPosts} / {totalPosts}
        </div>
        <div className="mod-kpi-sub">
          {classifiedPct}% classified &middot; {totalMembers} members
        </div>
      </article>
    </section>
  )
}
