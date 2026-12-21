const OPEN_STATUSES = [
  "submitted",
  "investigating",
  "violation_found",
  "no_violation",
];

const ALL_REPORT_STATUSES = [
  "submitted",
  "investigating",
  "no_violation",
  "violation_found",
  "action_taken",
  "dismissed",
];

const MANUAL_STATUS_TARGETS = ["submitted", "investigating"];

const FINAL_REPORT_STATUSES = ["action_taken", "dismissed"];

const DECISION_ACTION_TYPES = [
  "dismiss_report",
  "no_action",
  "temporary_suspension",
  "permanent_suspension",
];

const ALLOWED_TARGET_TYPES = ["comment", "post", "all"];

const ALLOWED_FINDINGS = ["violation", "no_violation", "uncertain"];

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function parsePositiveInt(value, fieldName = "ID") {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw createHttpError(400, `Invalid ${fieldName}`);
  }
  return num;
}

function validateReasonText(raw, fieldName = "Reason") {
  if (typeof raw !== "string") {
    throw createHttpError(400, `${fieldName} is required`);
  }
  const trimmed = raw.trim();
  if (trimmed.length < 5) {
    throw createHttpError(400, `${fieldName} must be at least 5 characters`);
  }
  if (trimmed.length > 1000) {
    throw createHttpError(400, `${fieldName} must be at most 1000 characters`);
  }
  return trimmed;
}

function validateCreateCommentReport(payload = {}) {
  const rawPostId = payload.postId ?? payload.post_id;
  const rawCommentId = payload.commentId ?? payload.comment_id;

  const postId = parsePositiveInt(rawPostId, "post ID");
  const commentId = parsePositiveInt(rawCommentId, "comment ID");
  const reason = validateReasonText(payload.reason, "Report reason");

  return { postId, commentId, reason };
}

function validateCreatePostReport(payload = {}) {
  const rawPostId = payload.postId ?? payload.post_id;

  const postId = parsePositiveInt(rawPostId, "post ID");
  const reason = validateReasonText(payload.reason, "Report reason");

  return { postId, reason };
}

function validateQueueFilters(query = {}) {
  const rawTargetType = query.targetType ?? query.target_type ?? "all";
  const targetType = String(rawTargetType).toLowerCase();
  if (!ALLOWED_TARGET_TYPES.includes(targetType)) {
    throw createHttpError(400, "Invalid target type filter (use comment, post, or all)");
  }

  const rawStatus = query.status ? String(query.status).toLowerCase() : "all";
  let statuses = null;
  if (rawStatus === "all") {
    statuses = null;
  } else if (rawStatus === "open") {
    statuses = [...OPEN_STATUSES];
  } else if (ALL_REPORT_STATUSES.includes(rawStatus)) {
    statuses = [rawStatus];
  } else {
    throw createHttpError(400, `Invalid report status filter: ${rawStatus}`);
  }

  const limit = query.limit === undefined ? 25 : Number(query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw createHttpError(400, "Invalid limit (must be an integer between 1 and 100)");
  }

  const offset = query.offset === undefined ? 0 : Number(query.offset);
  if (!Number.isInteger(offset) || offset < 0) {
    throw createHttpError(400, "Invalid offset (must be a non-negative integer)");
  }

  return {
    targetType,
    statusFilter: rawStatus,
    statuses,
    limit,
    offset,
  };
}

function validateStatusUpdate(payload = {}) {
  const rawStatus = typeof payload.status === "string" ? payload.status.trim().toLowerCase() : "";
  if (!MANUAL_STATUS_TARGETS.includes(rawStatus)) {
    throw createHttpError(
      400,
      "Invalid status transition (only 'submitted' or 'investigating' may be set directly; use /decision to resolve a report)"
    );
  }
  return { status: rawStatus };
}

function validateModerationDecision(payload = {}) {
  const rawAction = payload.actionType ?? payload.action_type;
  const actionType = typeof rawAction === "string" ? rawAction.trim().toLowerCase() : "";

  if (!DECISION_ACTION_TYPES.includes(actionType)) {
    throw createHttpError(
      400,
      `Invalid actionType (must be one of: ${DECISION_ACTION_TYPES.join(", ")})`
    );
  }

  const decisionReason = validateReasonText(
    payload.decisionReason ?? payload.decision_reason,
    "Decision reason"
  );

  const rawRemove = payload.removeContent ?? payload.remove_content;
  let removeContent;
  if (rawRemove === undefined) {
    removeContent =
      actionType === "temporary_suspension" || actionType === "permanent_suspension";
  } else if (typeof rawRemove === "boolean") {
    removeContent = rawRemove;
  } else {
    throw createHttpError(400, "removeContent must be a boolean");
  }

  if (actionType === "dismiss_report" && removeContent) {
    throw createHttpError(400, "Cannot remove content while dismissing a report");
  }

  let endDate = null;
  if (actionType === "temporary_suspension") {
    const rawDuration = payload.durationDays ?? payload.duration_days;
    const rawEndDate = payload.endDate ?? payload.end_date;

    if (rawDuration !== undefined && rawDuration !== null && rawDuration !== "") {
      const days = Number(rawDuration);
      if (!Number.isInteger(days) || days < 1 || days > 365) {
        throw createHttpError(400, "durationDays must be an integer between 1 and 365");
      }
      endDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    } else if (typeof rawEndDate === "string" && rawEndDate.trim().length > 0) {
      const parsed = new Date(rawEndDate);
      if (Number.isNaN(parsed.getTime())) {
        throw createHttpError(400, "Invalid endDate timestamp");
      }
      if (parsed.getTime() <= Date.now()) {
        throw createHttpError(400, "endDate must be in the future for a temporary suspension");
      }
      endDate = parsed.toISOString();
    } else {
      throw createHttpError(
        400,
        "Temporary suspension requires durationDays (1-365) or a future endDate"
      );
    }
  }

  return {
    actionType,
    decisionReason,
    removeContent,
    endDate,
  };
}

function clampConfidence(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  const clamped = Math.min(1, Math.max(0, num));
  return Math.round(clamped * 1000) / 1000;
}

function validateEvaluationResult(raw, activeRegulations = []) {
  if (!raw || typeof raw !== "object") {
    throw createHttpError(502, "Evaluation provider returned an invalid payload");
  }

  const normalizedFinding = typeof raw.finding === "string" ? raw.finding.trim().toLowerCase() : "";
  const finding = ALLOWED_FINDINGS.includes(normalizedFinding)
    ? normalizedFinding
    : "uncertain";

  const regMap = new Map();
  for (const reg of activeRegulations) {
    regMap.set(Number(reg.regulation_id), reg);
  }

  const rawRegFindings = Array.isArray(raw.regulation_findings)
    ? raw.regulation_findings
    : [];
  const seenRegIds = new Set();
  const regulationFindings = [];

  for (const item of rawRegFindings) {
    if (!item || typeof item !== "object") continue;
    const regId = Number(item.regulation_id);
    if (!Number.isInteger(regId) || !regMap.has(regId) || seenRegIds.has(regId)) {
      continue;
    }
    seenRegIds.add(regId);
    const meta = regMap.get(regId);
    regulationFindings.push({
      regulation_id: regId,
      version: Number(meta.version ?? item.version ?? 1),
      matched: Boolean(item.matched),
      severity: String(meta.severity ?? item.severity ?? "low"),
      title: meta.title || undefined,
    });
  }

  const rawEvidence = Array.isArray(raw.evidence) ? raw.evidence : [];
  const evidence = [];
  for (const item of rawEvidence) {
    if (evidence.length >= 5) break;
    if (!item || typeof item !== "object") continue;
    const excerpt = typeof item.excerpt === "string" ? item.excerpt.trim().slice(0, 300) : "";
    if (!excerpt) continue;
    const field =
      typeof item.field === "string" && item.field.trim().length > 0
        ? item.field.trim().slice(0, 50)
        : "body";
    evidence.push({ field, excerpt });
  }

  const rawExplanation =
    typeof raw.explanation === "string" ? raw.explanation.trim() : "";
  const explanation = (
    rawExplanation || "Advisory evaluation completed; human moderator review is required."
  ).slice(0, 2000);

  let normalizedFindingFinal = finding;
  let confidence = clampConfidence(raw.confidence);

  // Strict consistency guard: prevent hallucinated violations or contradictory outputs
  if (activeRegulations.length > 0) {
    const matchedCount = regulationFindings.filter((item) => item.matched).length;
    if (normalizedFindingFinal === "violation" && matchedCount === 0) {
      normalizedFindingFinal = "uncertain";
      confidence = confidence === null ? 0.5 : Math.min(confidence, 0.55);
    } else if (normalizedFindingFinal === "no_violation" && matchedCount > 0) {
      normalizedFindingFinal = "uncertain";
      confidence = confidence === null ? 0.5 : Math.min(confidence, 0.55);
    }
  }

  return {
    finding: normalizedFindingFinal,
    regulationFindings,
    evidence,
    explanation,
    confidence,
  };
}

module.exports = {
  OPEN_STATUSES,
  ALL_REPORT_STATUSES,
  MANUAL_STATUS_TARGETS,
  FINAL_REPORT_STATUSES,
  DECISION_ACTION_TYPES,
  createHttpError,
  parsePositiveInt,
  validateCreateCommentReport,
  validateCreatePostReport,
  validateQueueFilters,
  validateStatusUpdate,
  validateModerationDecision,
  validateEvaluationResult,
};
