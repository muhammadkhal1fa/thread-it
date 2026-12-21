function createReportsController(reportsService) {
  if (!reportsService) {
    throw new Error("Reports service is required.");
  }

  async function submitCommentReport(req, res, next) {
    try {
      const data = await reportsService.submitCommentReport(
        req.session?.userId,
        req.body
      );
      return res.status(201).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function submitPostReport(req, res, next) {
    try {
      const data = await reportsService.submitPostReport(
        req.session?.userId,
        req.body
      );
      return res.status(201).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function getMyReports(req, res, next) {
    try {
      const data = await reportsService.getMyReports(
        req.session?.userId,
        req.query
      );
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function getCommunityReports(req, res, next) {
    try {
      const data = await reportsService.getCommunityReports(
        req.params.communityId,
        req.query
      );
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function getAllReports(req, res, next) {
    try {
      const data = await reportsService.getAllReports(req.query);
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function getReportDetail(req, res, next) {
    try {
      const data = await reportsService.getReportDetail(
        req.params.communityId,
        req.params.reportId
      );
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function evaluateReport(req, res, next) {
    try {
      const data = await reportsService.evaluateReport(
        req.params.communityId,
        req.params.reportId
      );
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function updateReportStatus(req, res, next) {
    try {
      const data = await reportsService.updateReportStatus(
        req.params.communityId,
        req.params.reportId,
        req.body
      );
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function submitModerationDecision(req, res, next) {
    try {
      const moderatorId = req.modUserId || req.session?.userId;
      const data = await reportsService.submitModerationDecision(
        req.params.communityId,
        req.params.reportId,
        moderatorId,
        req.body
      );
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function getActiveRegulations(req, res, next) {
    try {
      const data = await reportsService.getActiveRegulations();
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function reopenReport(req, res, next) {
    try {
      const data = await reportsService.reopenReport(
        req.params.communityId,
        req.params.reportId
      );
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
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

module.exports = createReportsController;
