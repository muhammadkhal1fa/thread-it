const pool = require("../../../config/db");
const withTransaction = require("../../../config/transaction");
const defaultCache = require("../../../config/cache");
const {
  createHttpError,
  FINAL_REPORT_STATUSES,
} = require("../validators/reports.validator");

function mapQueueRow(row) {
  const commentBody = row.comment_is_removed
    ? "[removed by moderator]"
    : row.comment_is_deleted
      ? "[deleted by user]"
      : row.comment_body;

  const postPreview = row.post_is_removed
    ? "[removed by moderator]"
    : row.post_body
      ? `${row.post_title} — ${row.post_body}`.slice(0, 240)
      : row.post_title;

  const commentAuthor =
    row.comment_author_id === null || row.comment_author_id === undefined
      ? null
      : {
          userId: Number(row.comment_author_id),
          username: row.comment_author_username,
          displayname: row.comment_author_displayname,
        };

  const postAuthor =
    row.post_author_id === null || row.post_author_id === undefined
      ? null
      : {
          userId: Number(row.post_author_id),
          username: row.post_author_username,
          displayname: row.post_author_displayname,
        };

  return {
    reportId: Number(row.report_id),
    communityId: Number(row.community_id),
    communityName: row.community_name || null,
    targetType: row.target_type,
    postId: Number(row.post_id),
    commentId: row.comment_id === null ? null : Number(row.comment_id),
    reason: row.reason,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    postTitle: row.post_title,
    postIsRemoved: Boolean(row.post_is_removed),
    commentPreview: commentBody ? commentBody.slice(0, 240) : null,
    targetPreview:
      row.target_type === "post"
        ? postPreview
        : commentBody
          ? commentBody.slice(0, 240)
          : null,
    commentIsRemoved: Boolean(row.comment_is_removed),
    commentIsDeleted: Boolean(row.comment_is_deleted),
    reporter: {
      userId: Number(row.reporter_id),
      username: row.reporter_username,
      displayname: row.reporter_displayname,
    },
    commentAuthor,
    postAuthor,
    targetAuthor: row.target_type === "post" ? postAuthor : commentAuthor,
    evaluation: row.evaluation_id
      ? {
          evaluationId: Number(row.evaluation_id),
          finding: row.evaluation_finding,
          confidence:
            row.evaluation_confidence === null
              ? null
              : Number(row.evaluation_confidence),
          modelName: row.evaluation_model_name,
          createdAt: row.evaluation_created_at,
        }
      : null,
    decision: row.action_id
      ? {
          actionId: Number(row.action_id),
          actionType: row.action_type,
          decisionReason: row.decision_reason,
          moderatorUsername: row.moderator_username,
          createdAt: row.action_created_at,
          suspensionType: row.suspension_type || null,
          suspensionStatus: row.suspension_status || null,
          suspensionEndDate: row.suspension_end_date || null,
          suspensionScope: row.suspension_scope || null,
        }
      : null,
  };
}

function createReportsRepository(options = {}) {
  const db = options.db || pool;
  const runTransaction = options.withTransaction || withTransaction;
  const cache = options.cache || defaultCache;

  async function getCommentTargetForReport(postId, commentId, viewerId) {
    const result = await db.query(
      `SELECT
         c.post_id,
         c.comment_id,
         c.author_id,
         c.body,
         c.is_deleted,
         c.is_removed,
         p.is_removed AS post_is_removed,
         cm.community_id,
         cm.name AS community_name,
         cm.visibility,
         (
           cm.visibility = 'public'
           OR EXISTS (
             SELECT 1
             FROM community_members m
             WHERE m.community_id = cm.community_id
               AND m.user_id = $3
           )
         ) AS can_view
       FROM comments c
       JOIN posts p ON p.post_id = c.post_id
       JOIN communities cm ON cm.community_id = p.community_id
       WHERE c.post_id = $1
         AND c.comment_id = $2`,
      [postId, commentId, viewerId ?? null]
    );
    return result.rows[0] || null;
  }

  async function getPostTargetForReport(postId, viewerId) {
    const result = await db.query(
      `SELECT
         p.post_id,
         p.author_id,
         p.title,
         p.body,
         p.is_removed,
         cm.community_id,
         cm.name AS community_name,
         cm.visibility,
         (
           cm.visibility = 'public'
           OR EXISTS (
             SELECT 1
             FROM community_members m
             WHERE m.community_id = cm.community_id
               AND m.user_id = $2
           )
         ) AS can_view
       FROM posts p
       JOIN communities cm ON cm.community_id = p.community_id
       WHERE p.post_id = $1`,
      [postId, viewerId ?? null]
    );
    return result.rows[0] || null;
  }

  async function findOpenCommentReportByReporter(reporterId, postId, commentId) {
    const result = await db.query(
      `SELECT report_id, status
       FROM reports
       WHERE reporter_id = $1
         AND post_id = $2
         AND comment_id = $3
         AND target_type = 'comment'
         AND status IN ('submitted', 'investigating', 'violation_found')
       LIMIT 1`,
      [reporterId, postId, commentId]
    );
    return result.rows[0] || null;
  }

  async function findOpenPostReportByReporter(reporterId, postId) {
    const result = await db.query(
      `SELECT report_id, status
       FROM reports
       WHERE reporter_id = $1
         AND post_id = $2
         AND target_type = 'post'
         AND status IN ('submitted', 'investigating', 'violation_found')
       LIMIT 1`,
      [reporterId, postId]
    );
    return result.rows[0] || null;
  }

  async function createCommentReport({
    reporterId,
    communityId,
    postId,
    commentId,
    reason,
  }) {
    const result = await db.query(
      `INSERT INTO reports (
         reporter_id,
         community_id,
         post_id,
         comment_id,
         target_type,
         reason,
         status
       )
       VALUES ($1, $2, $3, $4, 'comment', $5, 'submitted')
       RETURNING
         report_id,
         reporter_id,
         community_id,
         post_id,
         comment_id,
         target_type,
         reason,
         status,
         created_at,
         updated_at`,
      [reporterId, communityId, postId, commentId, reason]
    );
    const row = result.rows[0];
    return {
      reportId: Number(row.report_id),
      reporterId: Number(row.reporter_id),
      communityId: Number(row.community_id),
      postId: Number(row.post_id),
      commentId: Number(row.comment_id),
      targetType: row.target_type,
      reason: row.reason,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async function createPostReport({ reporterId, communityId, postId, reason }) {
    const result = await db.query(
      `INSERT INTO reports (
         reporter_id,
         community_id,
         post_id,
         comment_id,
         target_type,
         reason,
         status
       )
       VALUES ($1, $2, $3, NULL, 'post', $4, 'submitted')
       RETURNING
         report_id,
         reporter_id,
         community_id,
         post_id,
         comment_id,
         target_type,
         reason,
         status,
         created_at,
         updated_at`,
      [reporterId, communityId, postId, reason]
    );
    const row = result.rows[0];
    return {
      reportId: Number(row.report_id),
      reporterId: Number(row.reporter_id),
      communityId: Number(row.community_id),
      postId: Number(row.post_id),
      commentId: null,
      targetType: row.target_type,
      reason: row.reason,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async function listReportsByReporter(reporterId, { targetType, limit, offset }) {
    const result = await db.query(
      `SELECT
         r.report_id,
         r.community_id,
         cm.name AS community_name,
         r.post_id,
         p.title AS post_title,
         r.comment_id,
         r.target_type,
         r.reason,
         r.status,
         r.created_at,
         r.updated_at,
         c.body AS comment_body,
         c.is_deleted AS comment_is_deleted,
         c.is_removed AS comment_is_removed,
         ma.action_type,
         ma.created_at AS resolved_at
       FROM reports r
       JOIN communities cm ON cm.community_id = r.community_id
       JOIN posts p ON p.post_id = r.post_id
       LEFT JOIN comments c
         ON c.post_id = r.post_id
        AND c.comment_id = r.comment_id
       LEFT JOIN moderation_actions ma
         ON ma.report_id = r.report_id
       WHERE r.reporter_id = $1
         AND ($2::text = 'all' OR r.target_type = $2)
       ORDER BY r.created_at DESC, r.report_id DESC
       LIMIT $3 OFFSET $4`,
      [reporterId, targetType, limit, offset]
    );

    return result.rows.map((row) => ({
      reportId: Number(row.report_id),
      communityId: Number(row.community_id),
      communityName: row.community_name,
      targetType: row.target_type,
      postId: Number(row.post_id),
      postTitle: row.post_title,
      commentId: row.comment_id === null ? null : Number(row.comment_id),
      commentPreview: row.comment_is_removed
        ? "[removed by moderator]"
        : row.comment_is_deleted
          ? "[deleted by user]"
          : row.comment_body
            ? row.comment_body.slice(0, 200)
            : null,
      reason: row.reason,
      status: row.status,
      actionType: row.action_type || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      resolvedAt: row.resolved_at || null,
    }));
  }

  async function listCommunityReports(
    communityId,
    { targetType, statusFilter, statuses, limit, offset }
  ) {
    const result = await db.query(
      `SELECT
         r.report_id,
         r.community_id,
         cm.name AS community_name,
         r.target_type,
         r.post_id,
         r.comment_id,
         r.reason,
         r.status,
         r.created_at,
         r.updated_at,
         p.title AS post_title,
         p.body AS post_body,
         p.is_removed AS post_is_removed,
         p.author_id AS post_author_id,
         pa.username AS post_author_username,
         pa.displayname AS post_author_displayname,
         rep.user_id AS reporter_id,
         rep.username AS reporter_username,
         rep.displayname AS reporter_displayname,
         c.body AS comment_body,
         c.is_deleted AS comment_is_deleted,
         c.is_removed AS comment_is_removed,
         c.author_id AS comment_author_id,
         ca.username AS comment_author_username,
         ca.displayname AS comment_author_displayname,
         re.evaluation_id,
         re.finding AS evaluation_finding,
         re.confidence AS evaluation_confidence,
         re.model_name AS evaluation_model_name,
         re.created_at AS evaluation_created_at,
         ma.action_id,
         ma.action_type,
         ma.decision_reason,
         ma.created_at AS action_created_at,
         mu.username AS moderator_username,
         us.suspension_type,
         us.status AS suspension_status,
         us.end_date AS suspension_end_date,
         us.scope AS suspension_scope
       FROM reports r
       JOIN communities cm ON cm.community_id = r.community_id
       JOIN users rep ON rep.user_id = r.reporter_id
       JOIN posts p ON p.post_id = r.post_id
       LEFT JOIN users pa ON pa.user_id = p.author_id
       LEFT JOIN comments c
         ON c.post_id = r.post_id
        AND c.comment_id = r.comment_id
       LEFT JOIN users ca ON ca.user_id = c.author_id
       LEFT JOIN report_evaluations re ON re.report_id = r.report_id
       LEFT JOIN moderation_actions ma ON ma.report_id = r.report_id
       LEFT JOIN users mu ON mu.user_id = ma.moderator_id
       LEFT JOIN user_suspensions us ON us.suspension_id = ma.suspension_id
       WHERE r.community_id = $1
         AND ($2::text = 'all' OR r.target_type = $2)
         AND (
           ($3::text = 'open' AND r.status NOT IN ('action_taken', 'dismissed') AND ma.action_id IS NULL)
           OR ($3::text = 'action_taken' AND (r.status = 'action_taken' OR (r.status = 'no_violation' AND ma.action_id IS NOT NULL)))
           OR ($3::text NOT IN ('open', 'action_taken') AND ($4::text[] IS NULL OR r.status = ANY($4::text[])))
         )
       ORDER BY
         CASE
           WHEN r.status NOT IN ('action_taken', 'dismissed') AND ma.action_id IS NULL THEN 0
           ELSE 1
         END ASC,
         r.created_at DESC,
         r.report_id DESC
       LIMIT $5 OFFSET $6`,
      [communityId, targetType, statusFilter || "all", statuses, limit, offset]
    );

    return result.rows.map(mapQueueRow);
  }

  async function listAllReports({
    targetType,
    statusFilter,
    statuses,
    limit,
    offset,
  }) {
    const result = await db.query(
      `SELECT
         r.report_id,
         r.community_id,
         cm.name AS community_name,
         r.target_type,
         r.post_id,
         r.comment_id,
         r.reason,
         r.status,
         r.created_at,
         r.updated_at,
         p.title AS post_title,
         p.body AS post_body,
         p.is_removed AS post_is_removed,
         p.author_id AS post_author_id,
         pa.username AS post_author_username,
         pa.displayname AS post_author_displayname,
         rep.user_id AS reporter_id,
         rep.username AS reporter_username,
         rep.displayname AS reporter_displayname,
         c.body AS comment_body,
         c.is_deleted AS comment_is_deleted,
         c.is_removed AS comment_is_removed,
         c.author_id AS comment_author_id,
         ca.username AS comment_author_username,
         ca.displayname AS comment_author_displayname,
         re.evaluation_id,
         re.finding AS evaluation_finding,
         re.confidence AS evaluation_confidence,
         re.model_name AS evaluation_model_name,
         re.created_at AS evaluation_created_at,
         ma.action_id,
         ma.action_type,
         ma.decision_reason,
         ma.created_at AS action_created_at,
         mu.username AS moderator_username,
         us.suspension_type,
         us.status AS suspension_status,
         us.end_date AS suspension_end_date,
         us.scope AS suspension_scope
       FROM reports r
       JOIN communities cm ON cm.community_id = r.community_id
       JOIN users rep ON rep.user_id = r.reporter_id
       JOIN posts p ON p.post_id = r.post_id
       LEFT JOIN users pa ON pa.user_id = p.author_id
       LEFT JOIN comments c
         ON c.post_id = r.post_id
        AND c.comment_id = r.comment_id
       LEFT JOIN users ca ON ca.user_id = c.author_id
       LEFT JOIN report_evaluations re ON re.report_id = r.report_id
       LEFT JOIN moderation_actions ma ON ma.report_id = r.report_id
       LEFT JOIN users mu ON mu.user_id = ma.moderator_id
       LEFT JOIN user_suspensions us ON us.suspension_id = ma.suspension_id
       WHERE ($1::text = 'all' OR r.target_type = $1)
         AND (
           ($2::text = 'open' AND r.status NOT IN ('action_taken', 'dismissed') AND ma.action_id IS NULL)
           OR ($2::text = 'action_taken' AND (r.status = 'action_taken' OR (r.status = 'no_violation' AND ma.action_id IS NOT NULL)))
           OR ($2::text NOT IN ('open', 'action_taken') AND ($3::text[] IS NULL OR r.status = ANY($3::text[])))
         )
       ORDER BY
         CASE
           WHEN r.status NOT IN ('action_taken', 'dismissed') AND ma.action_id IS NULL THEN 0
           ELSE 1
         END ASC,
         r.created_at DESC,
         r.report_id DESC
       LIMIT $4 OFFSET $5`,
      [targetType, statusFilter || "all", statuses, limit, offset]
    );

    return result.rows.map(mapQueueRow);
  }

  async function getAllReportCounts({ targetType }) {
    const result = await db.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE r.status = 'submitted')::int AS submitted,
         COUNT(*) FILTER (WHERE r.status = 'investigating')::int AS investigating,
         COUNT(*) FILTER (WHERE r.status = 'violation_found')::int AS violation_found,
         COUNT(*) FILTER (WHERE r.status = 'no_violation')::int AS no_violation,
         COUNT(*) FILTER (
           WHERE r.status = 'action_taken'
              OR (r.status = 'no_violation' AND ma.action_id IS NOT NULL)
         )::int AS action_taken,
         COUNT(*) FILTER (WHERE r.status = 'dismissed')::int AS dismissed,
         COUNT(*) FILTER (
           WHERE r.status NOT IN ('action_taken', 'dismissed')
             AND ma.action_id IS NULL
         )::int AS open
       FROM reports r
       LEFT JOIN moderation_actions ma ON ma.report_id = r.report_id
       WHERE ($1::text = 'all' OR r.target_type = $1)`,
      [targetType]
    );

    return result.rows[0] || {
      total: 0,
      submitted: 0,
      investigating: 0,
      violation_found: 0,
      no_violation: 0,
      action_taken: 0,
      dismissed: 0,
      open: 0,
    };
  }

  async function getCommunityReportCounts(communityId, { targetType }) {
    const result = await db.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE r.status = 'submitted')::int AS submitted,
         COUNT(*) FILTER (WHERE r.status = 'investigating')::int AS investigating,
         COUNT(*) FILTER (WHERE r.status = 'violation_found')::int AS violation_found,
         COUNT(*) FILTER (WHERE r.status = 'no_violation')::int AS no_violation,
         COUNT(*) FILTER (
           WHERE r.status = 'action_taken'
              OR (r.status = 'no_violation' AND ma.action_id IS NOT NULL)
         )::int AS action_taken,
         COUNT(*) FILTER (WHERE r.status = 'dismissed')::int AS dismissed,
         COUNT(*) FILTER (
           WHERE r.status NOT IN ('action_taken', 'dismissed')
             AND ma.action_id IS NULL
         )::int AS open
       FROM reports r
       LEFT JOIN moderation_actions ma ON ma.report_id = r.report_id
       WHERE r.community_id = $1
         AND ($2::text = 'all' OR r.target_type = $2)`,
      [communityId, targetType]
    );

    return result.rows[0] || {
      total: 0,
      submitted: 0,
      investigating: 0,
      violation_found: 0,
      no_violation: 0,
      action_taken: 0,
      dismissed: 0,
      open: 0,
    };
  }

  async function getReportDetail(communityId, reportId) {
    const result = await db.query(
      `SELECT
         r.report_id,
         r.community_id,
         cm.name AS community_name,
         r.target_type,
         r.post_id,
         r.comment_id,
         r.reason,
         r.status,
         r.created_at,
         r.updated_at,
         rep.user_id AS reporter_id,
         rep.username AS reporter_username,
         rep.displayname AS reporter_displayname,
         p.title AS post_title,
         p.body AS post_body,
         p.flair AS post_flair,
         p.tag AS post_tag,
         p.author_id AS post_author_id,
         p.is_removed AS post_is_removed,
         pa.username AS post_author_username,
         pa.displayname AS post_author_displayname,
         pa.pfp AS post_author_pfp,
         c.body AS comment_body,
         c.created_at AS comment_created_at,
         c.updated_at AS comment_updated_at,
         c.is_deleted AS comment_is_deleted,
         c.is_removed AS comment_is_removed,
         c.parent_comment_id,
         c.author_id AS comment_author_id,
         ca.username AS comment_author_username,
         ca.displayname AS comment_author_displayname,
         ca.pfp AS comment_author_pfp,
         pc.body AS parent_comment_body,
         pca.username AS parent_comment_author_username,
         (
           SELECT COUNT(*)::int
           FROM user_suspensions s
           WHERE s.user_id = COALESCE(c.author_id, p.author_id)
             AND s.community_id = r.community_id
         ) AS author_prior_suspensions,
         (
           SELECT COUNT(*)::int
           FROM reports rp
           LEFT JOIN comments rc
             ON rc.post_id = rp.post_id
            AND rc.comment_id = rp.comment_id
           LEFT JOIN posts rpost
             ON rpost.post_id = rp.post_id
           WHERE rp.community_id = r.community_id
             AND (
               (rp.target_type = 'comment' AND rc.author_id = COALESCE(c.author_id, p.author_id))
               OR (rp.target_type = 'post' AND rpost.author_id = COALESCE(c.author_id, p.author_id))
             )
             AND rp.report_id <> r.report_id
         ) AS author_prior_reports,
         re.evaluation_id,
         re.finding AS evaluation_finding,
         re.regulation_findings AS evaluation_regulation_findings,
         re.evidence AS evaluation_evidence,
         re.explanation AS evaluation_explanation,
         re.confidence AS evaluation_confidence,
         re.model_name AS evaluation_model_name,
         re.created_at AS evaluation_created_at,
         ma.action_id,
         ma.action_type,
         ma.decision_reason,
         ma.moderator_id,
         ma.created_at AS action_created_at,
         mu.username AS moderator_username,
         us.suspension_id,
         us.suspension_type,
         us.reason AS suspension_reason,
         us.start_date AS suspension_start_date,
         us.end_date AS suspension_end_date,
         us.status AS suspension_status,
         us.scope AS suspension_scope
       FROM reports r
       JOIN communities cm ON cm.community_id = r.community_id
       JOIN users rep ON rep.user_id = r.reporter_id
       JOIN posts p ON p.post_id = r.post_id
       LEFT JOIN users pa ON pa.user_id = p.author_id
       LEFT JOIN comments c
         ON c.post_id = r.post_id
        AND c.comment_id = r.comment_id
       LEFT JOIN users ca ON ca.user_id = c.author_id
       LEFT JOIN comments pc
         ON pc.post_id = c.post_id
        AND pc.comment_id = c.parent_comment_id
       LEFT JOIN users pca ON pca.user_id = pc.author_id
       LEFT JOIN report_evaluations re ON re.report_id = r.report_id
       LEFT JOIN moderation_actions ma ON ma.report_id = r.report_id
       LEFT JOIN users mu ON mu.user_id = ma.moderator_id
       LEFT JOIN user_suspensions us ON us.suspension_id = ma.suspension_id
       WHERE r.community_id = $1
         AND r.report_id = $2`,
      [communityId, reportId]
    );

    const row = result.rows[0];
    if (!row) return null;

    const priorSuspensions = Number(row.author_prior_suspensions || 0);
    const priorReports = Number(row.author_prior_reports || 0);

    const commentAuthor =
      row.comment_author_id === null || row.comment_author_id === undefined
        ? null
        : {
            userId: Number(row.comment_author_id),
            username: row.comment_author_username,
            displayname: row.comment_author_displayname,
            pfp: row.comment_author_pfp,
            priorSuspensionsInCommunity: priorSuspensions,
            priorCommentReportsInCommunity: priorReports,
            priorReportsInCommunity: priorReports,
          };

    const postAuthor =
      row.post_author_id === null || row.post_author_id === undefined
        ? null
        : {
            userId: Number(row.post_author_id),
            username: row.post_author_username,
            displayname: row.post_author_displayname,
            pfp: row.post_author_pfp,
            priorSuspensionsInCommunity: priorSuspensions,
            priorReportsInCommunity: priorReports,
          };

    return {
      reportId: Number(row.report_id),
      communityId: Number(row.community_id),
      communityName: row.community_name,
      targetType: row.target_type,
      postId: Number(row.post_id),
      postTitle: row.post_title,
      postBody: row.post_body,
      postFlair: row.post_flair || null,
      postTag: row.post_tag ?? 0,
      postIsRemoved: Boolean(row.post_is_removed),
      commentId: row.comment_id === null ? null : Number(row.comment_id),
      reason: row.reason,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      reporter: {
        userId: Number(row.reporter_id),
        username: row.reporter_username,
        displayname: row.reporter_displayname,
      },
      comment:
        row.comment_id === null
          ? null
          : {
              commentId: Number(row.comment_id),
              body: row.comment_body,
              isDeleted: Boolean(row.comment_is_deleted),
              isRemoved: Boolean(row.comment_is_removed),
              createdAt: row.comment_created_at,
              updatedAt: row.comment_updated_at,
              parentCommentId:
                row.parent_comment_id === null ? null : Number(row.parent_comment_id),
            },
      commentAuthor,
      postAuthor,
      targetAuthor: row.target_type === "post" ? postAuthor : commentAuthor,
      parentComment:
        row.parent_comment_id === null
          ? null
          : {
              commentId: Number(row.parent_comment_id),
              body: row.parent_comment_body,
              authorUsername: row.parent_comment_author_username,
            },
      evaluation: row.evaluation_id
        ? {
            evaluationId: Number(row.evaluation_id),
            finding: row.evaluation_finding,
            regulationFindings: row.evaluation_regulation_findings || [],
            evidence: row.evaluation_evidence || [],
            explanation: row.evaluation_explanation,
            confidence:
              row.evaluation_confidence === null
                ? null
                : Number(row.evaluation_confidence),
            modelName: row.evaluation_model_name,
            createdAt: row.evaluation_created_at,
          }
        : null,
      decision: row.action_id
        ? {
            actionId: Number(row.action_id),
            actionType: row.action_type,
            decisionReason: row.decision_reason,
            moderatorId: Number(row.moderator_id),
            moderatorUsername: row.moderator_username,
            createdAt: row.action_created_at,
          }
        : null,
      suspension: row.suspension_id
        ? {
            suspensionId: Number(row.suspension_id),
            suspensionType: row.suspension_type,
            reason: row.suspension_reason,
            startDate: row.suspension_start_date,
            endDate: row.suspension_end_date,
            status: row.suspension_status,
            scope: row.suspension_scope,
          }
        : null,
    };
  }

  async function getActiveRegulations() {
    const result = await db.query(
      `SELECT
         mr.regulation_id,
         mr.category_id,
         rc.name AS category_name,
         mr.title,
         mr.rule_text,
         mr.severity,
         mr.version
       FROM moderation_regulations mr
       JOIN regulation_categories rc ON rc.category_id = mr.category_id
       WHERE mr.is_active = TRUE
         AND rc.is_active = TRUE
       ORDER BY mr.category_id ASC, mr.version DESC`
    );
    return result.rows;
  }

  async function getCommunityRules(communityId) {
    const result = await db.query(
      `SELECT rule_id, title, description, position
       FROM community_rules
       WHERE community_id = $1
       ORDER BY position ASC, rule_id ASC`,
      [communityId]
    );
    return result.rows;
  }

  async function saveReportEvaluation({
    reportId,
    finding,
    regulationFindings,
    evidence,
    explanation,
    confidence,
    modelName,
    nextStatus,
  }) {
    return runTransaction(async (client) => {
      const evalResult = await client.query(
        `INSERT INTO report_evaluations (
           report_id,
           finding,
           regulation_findings,
           evidence,
           explanation,
           confidence,
           model_name
         )
         VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6, $7)
         ON CONFLICT (report_id) DO UPDATE
         SET finding = EXCLUDED.finding,
             regulation_findings = EXCLUDED.regulation_findings,
             evidence = EXCLUDED.evidence,
             explanation = EXCLUDED.explanation,
             confidence = EXCLUDED.confidence,
             model_name = EXCLUDED.model_name,
             created_at = NOW()
         RETURNING
           evaluation_id,
           report_id,
           finding,
           regulation_findings,
           evidence,
           explanation,
           confidence,
           model_name,
           created_at`,
        [
          reportId,
          finding,
          JSON.stringify(regulationFindings),
          JSON.stringify(evidence),
          explanation,
          confidence,
          modelName,
        ]
      );

      let reportRow = null;
      if (nextStatus) {
        const updateRes = await client.query(
          `UPDATE reports
           SET status = $2, updated_at = NOW()
           WHERE report_id = $1
             AND status NOT IN ('action_taken', 'dismissed')
           RETURNING report_id, status, updated_at`,
          [reportId, nextStatus]
        );
        reportRow = updateRes.rows[0] || null;
      }

      if (!reportRow) {
        const currentRes = await client.query(
          `SELECT report_id, status, updated_at
           FROM reports
           WHERE report_id = $1`,
          [reportId]
        );
        reportRow = currentRes.rows[0] || null;
      }

      const ev = evalResult.rows[0];
      return {
        report: reportRow
          ? {
              reportId: Number(reportRow.report_id),
              status: reportRow.status,
              updatedAt: reportRow.updated_at,
            }
          : null,
        evaluation: {
          evaluationId: Number(ev.evaluation_id),
          reportId: Number(ev.report_id),
          finding: ev.finding,
          regulationFindings: ev.regulation_findings || [],
          evidence: ev.evidence || [],
          explanation: ev.explanation,
          confidence: ev.confidence === null ? null : Number(ev.confidence),
          modelName: ev.model_name,
          createdAt: ev.created_at,
        },
      };
    });
  }

  async function updateReportStatus(communityId, reportId, status) {
    const result = await db.query(
      `UPDATE reports
       SET status = $3, updated_at = NOW()
       WHERE community_id = $1
         AND report_id = $2
         AND status NOT IN ('action_taken', 'dismissed')
       RETURNING report_id, community_id, status, updated_at`,
      [communityId, reportId, status]
    );

    const row = result.rows[0];
    if (!row) return null;
    return {
      reportId: Number(row.report_id),
      communityId: Number(row.community_id),
      status: row.status,
      updatedAt: row.updated_at,
    };
  }

  async function applyModerationDecision({
    communityId,
    reportId,
    moderatorId,
    actionType,
    decisionReason,
    removeContent,
    endDate,
  }) {
    const outcome = await runTransaction(async (client) => {
      const reportRes = await client.query(
        `SELECT report_id, community_id, post_id, comment_id, target_type, status
         FROM reports
         WHERE report_id = $1
           AND community_id = $2
         FOR UPDATE`,
        [reportId, communityId]
      );
      const report = reportRes.rows[0];
      if (!report) {
        throw createHttpError(404, "Report not found");
      }

      const existingActionRes = await client.query(
        `SELECT action_id FROM moderation_actions WHERE report_id = $1`,
        [reportId]
      );
      if (
        existingActionRes.rows.length > 0 ||
        FINAL_REPORT_STATUSES.includes(report.status)
      ) {
        throw createHttpError(409, "Report has already been decided");
      }

      let targetAuthorId = null;
      if (report.target_type === "comment") {
        const commentRes = await client.query(
          `SELECT author_id, is_deleted, is_removed
           FROM comments
           WHERE post_id = $1 AND comment_id = $2`,
          [report.post_id, report.comment_id]
        );
        const comment = commentRes.rows[0];
        if (comment) {
          targetAuthorId = comment.author_id;
        }
      } else {
        const postRes = await client.query(
          `SELECT author_id FROM posts WHERE post_id = $1`,
          [report.post_id]
        );
        const post = postRes.rows[0];
        if (post) {
          targetAuthorId = post.author_id;
        }
      }

      let suspension = null;
      if (
        actionType === "temporary_suspension" ||
        actionType === "permanent_suspension"
      ) {
        if (!targetAuthorId) {
          throw createHttpError(
            400,
            "Cannot suspend user because the content author account no longer exists"
          );
        }
        if (Number(targetAuthorId) === Number(moderatorId)) {
          throw createHttpError(400, "Moderators cannot suspend themselves");
        }

        const suspensionType =
          actionType === "temporary_suspension" ? "temporary" : "permanent";

        // a platform admin's suspension applies in every community,
        // a community moderator's only in this community
        const roleRes = await client.query(
          `SELECT role FROM users WHERE user_id = $1`,
          [moderatorId]
        );
        let scope = "community";
        if (roleRes.rows.length > 0 && roleRes.rows[0].role === "admin") {
          scope = "platform";
        }

        const suspRes = await client.query(
          `INSERT INTO user_suspensions (
             user_id,
             community_id,
             report_id,
             suspension_type,
             reason,
             end_date,
             status,
             scope,
             created_by
           )
           VALUES ($1, $2, $3, $4, $5, $6, 'active', $7, $8)
           RETURNING
             suspension_id,
             user_id,
             community_id,
             report_id,
             suspension_type,
             reason,
             start_date,
             end_date,
             status,
             scope,
             created_by,
             created_at`,
          [
            targetAuthorId,
            communityId,
            reportId,
            suspensionType,
            decisionReason,
            suspensionType === "temporary" ? endDate : null,
            scope,
            moderatorId,
          ]
        );
        const s = suspRes.rows[0];
        suspension = {
          suspensionId: Number(s.suspension_id),
          userId: Number(s.user_id),
          communityId: Number(s.community_id),
          reportId: Number(s.report_id),
          suspensionType: s.suspension_type,
          reason: s.reason,
          startDate: s.start_date,
          endDate: s.end_date,
          status: s.status,
          scope: s.scope,
          createdBy: Number(s.created_by),
          createdAt: s.created_at,
        };
      }

      const actionRes = await client.query(
        `INSERT INTO moderation_actions (
           report_id,
           appeal_id,
           moderator_id,
           suspension_id,
           action_type,
           decision_reason
         )
         VALUES ($1, NULL, $2, $3, $4, $5)
         RETURNING
           action_id,
           report_id,
           moderator_id,
           suspension_id,
           action_type,
           decision_reason,
           created_at`,
        [
          reportId,
          moderatorId,
          suspension ? suspension.suspensionId : null,
          actionType,
          decisionReason,
        ]
      );
      const a = actionRes.rows[0];

      let contentRemoved = false;
      let postIdForInvalidation = null;
      let communityIdForInvalidation = null;

      if (removeContent && report.target_type === "comment") {
        await client.query(`SELECT 1 FROM posts WHERE post_id = $1 FOR UPDATE`, [
          report.post_id,
        ]);
        const removeRes = await client.query(
          `UPDATE comments
           SET is_removed = TRUE
           WHERE post_id = $1
             AND comment_id = $2
             AND is_deleted = FALSE
             AND is_removed = FALSE
           RETURNING comment_id`,
          [report.post_id, report.comment_id]
        );
        if (removeRes.rows.length > 0) {
          contentRemoved = true;
          postIdForInvalidation = Number(report.post_id);
          await client.query(
            `UPDATE posts
             SET comment_count = GREATEST(comment_count - 1, 0)
             WHERE post_id = $1`,
            [report.post_id]
          );
        }
      } else if (removeContent && report.target_type === "post") {
        const removePostRes = await client.query(
          `UPDATE posts
           SET is_removed = TRUE
           WHERE post_id = $1
             AND is_removed = FALSE
           RETURNING post_id`,
          [report.post_id]
        );
        if (removePostRes.rows.length > 0) {
          contentRemoved = true;
          communityIdForInvalidation = Number(report.community_id);
        }
      }

      let finalStatus;
      if (actionType === "dismiss_report") {
        finalStatus = "dismissed";
      } else if (
        actionType === "temporary_suspension" ||
        actionType === "permanent_suspension"
      ) {
        finalStatus = "action_taken";
      } else {
        finalStatus = contentRemoved ? "action_taken" : "no_violation";
      }

      const updatedReportRes = await client.query(
        `UPDATE reports
         SET status = $2, updated_at = NOW()
         WHERE report_id = $1
         RETURNING report_id, community_id, post_id, comment_id, target_type, status, updated_at`,
        [reportId, finalStatus]
      );
      const ur = updatedReportRes.rows[0];

      return {
        postIdForInvalidation,
        communityIdForInvalidation,
        result: {
          report: {
            reportId: Number(ur.report_id),
            communityId: Number(ur.community_id),
            postId: Number(ur.post_id),
            commentId: ur.comment_id === null ? null : Number(ur.comment_id),
            targetType: ur.target_type,
            status: ur.status,
            updatedAt: ur.updated_at,
          },
          action: {
            actionId: Number(a.action_id),
            reportId: Number(a.report_id),
            moderatorId: Number(a.moderator_id),
            suspensionId: a.suspension_id === null ? null : Number(a.suspension_id),
            actionType: a.action_type,
            decisionReason: a.decision_reason,
            createdAt: a.created_at,
          },
          suspension,
          contentRemoved,
        },
      };
    });

    if (outcome.postIdForInvalidation && cache?.invalidate) {
      await Promise.resolve(
        cache.invalidate(`post_comments:${outcome.postIdForInvalidation}`)
      ).catch(() => {});
    }
    if (outcome.communityIdForInvalidation && cache?.invalidatePattern) {
      await Promise.resolve(
        cache.invalidatePattern(`community_posts:${outcome.communityIdForInvalidation}:*`)
      ).catch(() => {});
    }

    return outcome.result;
  }

  async function reopenDismissedReport(communityId, reportId) {
    return runTransaction(async (client) => {
      const reportRes = await client.query(
        `SELECT report_id, community_id, post_id, comment_id, target_type, status
         FROM reports
         WHERE report_id = $1
           AND community_id = $2
         FOR UPDATE`,
        [reportId, communityId]
      );
      const report = reportRes.rows[0];
      if (!report) {
        throw createHttpError(404, "Report not found");
      }

      if (report.status !== "dismissed") {
        throw createHttpError(409, "Only dismissed reports can be re-opened");
      }

      const suspRes = await client.query(
        `SELECT suspension_id FROM user_suspensions WHERE report_id = $1 LIMIT 1`,
        [reportId]
      );
      if (suspRes.rows.length > 0) {
        throw createHttpError(
          409,
          "Cannot re-open a report that has an associated suspension"
        );
      }

      await client.query(
        `DELETE FROM moderation_actions
         WHERE report_id = $1
           AND action_type = 'dismiss_report'`,
        [reportId]
      );

      const updatedRes = await client.query(
        `UPDATE reports
         SET status = 'submitted', updated_at = NOW()
         WHERE report_id = $1
         RETURNING report_id, community_id, post_id, comment_id, target_type, status, updated_at`,
        [reportId]
      );
      const ur = updatedRes.rows[0];
      return {
        report: {
          reportId: Number(ur.report_id),
          communityId: Number(ur.community_id),
          postId: Number(ur.post_id),
          commentId: ur.comment_id === null ? null : Number(ur.comment_id),
          targetType: ur.target_type,
          status: ur.status,
          updatedAt: ur.updated_at,
        },
      };
    });
  }

  return {
    getCommentTargetForReport,
    getPostTargetForReport,
    findOpenCommentReportByReporter,
    findOpenPostReportByReporter,
    createCommentReport,
    createPostReport,
    listReportsByReporter,
    listCommunityReports,
    getCommunityReportCounts,
    listAllReports,
    getAllReportCounts,
    getReportDetail,
    getActiveRegulations,
    getCommunityRules,
    saveReportEvaluation,
    updateReportStatus,
    applyModerationDecision,
    reopenDismissedReport,
  };
}

module.exports = createReportsRepository;
