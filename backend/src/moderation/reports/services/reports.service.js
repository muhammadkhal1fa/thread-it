const {
  createReportEvaluationProvider,
} = require("../providers/reportEvaluation.provider");
const {
  createHttpError,
  parsePositiveInt,
  validateCreateCommentReport,
  validateCreatePostReport,
  validateQueueFilters,
  validateStatusUpdate,
  validateModerationDecision,
  validateEvaluationResult,
  FINAL_REPORT_STATUSES,
} = require("../validators/reports.validator");

function mapFindingToNextStatus(finding) {
  if (finding === "violation") return "violation_found";
  if (finding === "no_violation") return "no_violation";
  return "investigating";
}

function createReportsService(reportsRepository, options = {}) {
  if (!reportsRepository) {
    throw new Error("Reports repository is required.");
  }

  let providerInstance = options.evaluationProvider || null;

  function getEvaluationProvider() {
    if (!providerInstance) {
      providerInstance = createReportEvaluationProvider();
    }
    return providerInstance;
  }

  async function submitCommentReport(reporterId, payload) {
    const userId = parsePositiveInt(reporterId, "user ID");
    const { postId, commentId, reason } = validateCreateCommentReport(payload);

    const target = await reportsRepository.getCommentTargetForReport(
      postId,
      commentId,
      userId
    );

    if (
      !target ||
      !target.can_view ||
      target.post_is_removed ||
      target.is_deleted ||
      target.is_removed
    ) {
      throw createHttpError(404, "Comment not found");
    }

    if (
      target.author_id !== null &&
      Number(target.author_id) === Number(userId)
    ) {
      throw createHttpError(400, "You cannot report your own comment");
    }

    const existing = await reportsRepository.findOpenCommentReportByReporter(
      userId,
      postId,
      commentId
    );
    if (existing) {
      throw createHttpError(
        409,
        "You already have an open report for this comment"
      );
    }

    return reportsRepository.createCommentReport({
      reporterId: userId,
      communityId: Number(target.community_id),
      postId,
      commentId,
      reason,
    });
  }

  async function submitPostReport(reporterId, payload) {
    const userId = parsePositiveInt(reporterId, "user ID");
    const { postId, reason } = validateCreatePostReport(payload);

    const target = await reportsRepository.getPostTargetForReport(postId, userId);
    if (!target || !target.can_view || target.is_removed) {
      throw createHttpError(404, "Post not found");
    }

    if (
      target.author_id !== null &&
      Number(target.author_id) === Number(userId)
    ) {
      throw createHttpError(400, "You cannot report your own post");
    }

    const existing = await reportsRepository.findOpenPostReportByReporter(
      userId,
      postId
    );
    if (existing) {
      throw createHttpError(409, "You already have an open report for this post");
    }

    return reportsRepository.createPostReport({
      reporterId: userId,
      communityId: Number(target.community_id),
      postId,
      reason,
    });
  }

  async function getMyReports(reporterId, query = {}) {
    const userId = parsePositiveInt(reporterId, "user ID");
    const filters = validateQueueFilters(query);
    const reports = await reportsRepository.listReportsByReporter(userId, {
      targetType: filters.targetType,
      limit: filters.limit,
      offset: filters.offset,
    });
    return {
      reports,
      pagination: {
        limit: filters.limit,
        offset: filters.offset,
        count: reports.length,
      },
    };
  }

  async function getCommunityReports(communityId, query = {}) {
    const commId = parsePositiveInt(communityId, "community ID");
    const filters = validateQueueFilters(query);

    const [reports, counts] = await Promise.all([
      reportsRepository.listCommunityReports(commId, {
        targetType: filters.targetType,
        statusFilter: filters.statusFilter,
        statuses: filters.statuses,
        limit: filters.limit,
        offset: filters.offset,
      }),
      reportsRepository.getCommunityReportCounts(commId, {
        targetType: filters.targetType,
      }),
    ]);

    return {
      communityId: commId,
      filters: {
        targetType: filters.targetType,
        status: filters.statusFilter,
      },
      counts,
      reports,
      pagination: {
        limit: filters.limit,
        offset: filters.offset,
        count: reports.length,
      },
    };
  }

  async function getAllReports(query = {}) {
    const filters = validateQueueFilters(query);

    const [reports, counts] = await Promise.all([
      reportsRepository.listAllReports({
        targetType: filters.targetType,
        statusFilter: filters.statusFilter,
        statuses: filters.statuses,
        limit: filters.limit,
        offset: filters.offset,
      }),
      reportsRepository.getAllReportCounts({
        targetType: filters.targetType,
      }),
    ]);

    return {
      scope: "all",
      filters: {
        targetType: filters.targetType,
        status: filters.statusFilter,
      },
      counts,
      reports,
      pagination: {
        limit: filters.limit,
        offset: filters.offset,
        count: reports.length,
      },
    };
  }

  async function getReportDetail(communityId, reportId) {
    const commId = parsePositiveInt(communityId, "community ID");
    const repId = parsePositiveInt(reportId, "report ID");

    const report = await reportsRepository.getReportDetail(commId, repId);
    if (!report) {
      throw createHttpError(404, "Report not found");
    }

    const activeRegulations = await reportsRepository.getActiveRegulations();

    return {
      report,
      activeRegulations,
    };
  }

  async function evaluateReport(communityId, reportId) {
    const commId = parsePositiveInt(communityId, "community ID");
    const repId = parsePositiveInt(reportId, "report ID");

    const report = await reportsRepository.getReportDetail(commId, repId);
    if (!report) {
      throw createHttpError(404, "Report not found");
    }

    if (FINAL_REPORT_STATUSES.includes(report.status)) {
      throw createHttpError(
        409,
        "Cannot re-evaluate a report that has already been resolved"
      );
    }

    const activeRegulations = await reportsRepository.getActiveRegulations();

    const provider = getEvaluationProvider();
    const { evaluation: rawEvaluation, modelName } = await provider.evaluate({
      report,
      activeRegulations,
    });

    const normalized = validateEvaluationResult(rawEvaluation, activeRegulations);
    const nextStatus = mapFindingToNextStatus(normalized.finding);

    return reportsRepository.saveReportEvaluation({
      reportId: repId,
      finding: normalized.finding,
      regulationFindings: normalized.regulationFindings,
      evidence: normalized.evidence,
      explanation: normalized.explanation,
      confidence: normalized.confidence,
      modelName,
      nextStatus,
    });
  }

  async function updateReportStatus(communityId, reportId, payload) {
    const commId = parsePositiveInt(communityId, "community ID");
    const repId = parsePositiveInt(reportId, "report ID");
    const { status } = validateStatusUpdate(payload);

    const existing = await reportsRepository.getReportDetail(commId, repId);
    if (!existing) {
      throw createHttpError(404, "Report not found");
    }
    if (FINAL_REPORT_STATUSES.includes(existing.status)) {
      throw createHttpError(
        409,
        "Cannot change status of a report that has already been resolved"
      );
    }

    const updated = await reportsRepository.updateReportStatus(
      commId,
      repId,
      status
    );
    if (!updated) {
      throw createHttpError(409, "Report status could not be updated");
    }
    return updated;
  }

  async function submitModerationDecision(
    communityId,
    reportId,
    moderatorId,
    payload
  ) {
    const commId = parsePositiveInt(communityId, "community ID");
    const repId = parsePositiveInt(reportId, "report ID");
    const modId = parsePositiveInt(moderatorId, "moderator user ID");
    const decision = validateModerationDecision(payload);

    return reportsRepository.applyModerationDecision({
      communityId: commId,
      reportId: repId,
      moderatorId: modId,
      actionType: decision.actionType,
      decisionReason: decision.decisionReason,
      removeContent: decision.removeContent,
      endDate: decision.endDate,
    });
  }

  async function getActiveRegulations() {
    const regulations = await reportsRepository.getActiveRegulations();
    return { regulations };
  }

  async function reopenReport(communityId, reportId) {
    const commId = parsePositiveInt(communityId, "community ID");
    const repId = parsePositiveInt(reportId, "report ID");
    return reportsRepository.reopenDismissedReport(commId, repId);
  }

  return {
    getActiveRegulations,
    submitCommentReport,
    submitPostReport,
    getMyReports,
    getCommunityReports,
    getAllReports,
    getReportDetail,
    evaluateReport,
    updateReportStatus,
    submitModerationDecision,
    reopenReport,
  };
}

module.exports = createReportsService;
