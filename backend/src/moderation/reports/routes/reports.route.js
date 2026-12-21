const express = require("express");
const requireAuth = require("../../../auth/requireAuth");
const { requireCommunityModerator } = require("../../requireCommunityModerator");

function createReportsRoutes(reportsController) {
  const router = express.Router();

  // Public platform-wide policy baseline (used when reporting content)
  router.get("/regulations", reportsController.getActiveRegulations);

  // Authenticated user endpoints
  router.post("/comments", requireAuth, reportsController.submitCommentReport);
  router.post("/posts", requireAuth, reportsController.submitPostReport);
  router.get("/my", requireAuth, reportsController.getMyReports);

  // Community-scoped moderator endpoints
  router.get(
    "/communities/:communityId",
    requireCommunityModerator,
    reportsController.getCommunityReports
  );
  router.get(
    "/communities/:communityId/:reportId",
    requireCommunityModerator,
    reportsController.getReportDetail
  );
  router.post(
    "/communities/:communityId/:reportId/evaluate",
    requireCommunityModerator,
    reportsController.evaluateReport
  );
  router.patch(
    "/communities/:communityId/:reportId/status",
    requireCommunityModerator,
    reportsController.updateReportStatus
  );
  router.post(
    "/communities/:communityId/:reportId/decision",
    requireCommunityModerator,
    reportsController.submitModerationDecision
  );
  router.post(
    "/communities/:communityId/:reportId/reopen",
    requireCommunityModerator,
    reportsController.reopenReport
  );

  return router;
}

module.exports = createReportsRoutes;
