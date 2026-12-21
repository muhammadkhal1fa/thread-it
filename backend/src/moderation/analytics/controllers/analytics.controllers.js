function createAnalyticsController(analyticsService) {
  if (!analyticsService) {
    throw new Error("Analytics service is required.");
  }

  async function getModeratedCommunities(req, res, next) {
    try {
      const userId = req.modUserId || req.session?.userId;
      const data = await analyticsService.getModeratedCommunities(userId);
      return res.status(200).json({
        success: true,
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async function getOverview(req, res, next) {
    try {
      const { communityId } = req.params;
      const { startDate, endDate, range } = req.query;

      const overview = await analyticsService.getOverview(communityId, {
        startDate,
        endDate,
        range
      });

      return res.status(200).json({
        success: true,
        data: overview
      });
    } catch (error) {
      next(error);
    }
  }

  async function getCommunityActivity(req, res, next) {
    try {
      const { communityId } = req.params;
      const { startDate, endDate } = req.query;

      const activity = await analyticsService.getCommunityActivity(communityId, {
        startDate,
        endDate
      });

      return res.status(200).json({
        success: true,
        data: activity
      });
    } catch (error) {
      next(error);
    }
  }

  async function getTopicDistribution(req, res, next) {
    try {
      const { communityId } = req.params;
      const { startDate, endDate, range } = req.query;

      const topics = await analyticsService.getTopicDistribution(communityId, {
        startDate,
        endDate,
        range
      });

      return res.status(200).json({
        success: true,
        data: topics
      });
    } catch (error) {
      next(error);
    }
  }

  async function getTrendingTopics(req, res, next) {
    try {
      const { communityId } = req.params;
      const limit = req.query.limit ?? 5;
      const { startDate, endDate, range } = req.query;

      const trendingTopics = await analyticsService.getTrendingTopics(
        communityId,
        limit,
        { startDate, endDate, range }
      );

      return res.status(200).json({
        success: true,
        data: trendingTopics
      });
    } catch (error) {
      next(error);
    }
  }

  async function getPlatformOverview(req, res, next) {
    try {
      const { startDate, endDate, range } = req.query;

      const overview = await analyticsService.getPlatformOverview({
        startDate,
        endDate,
        range
      });

      return res.status(200).json({
        success: true,
        data: overview
      });
    } catch (error) {
      next(error);
    }
  }

  async function getPlatformActivity(req, res, next) {
    try {
      const { startDate, endDate } = req.query;

      const activity = await analyticsService.getPlatformActivity({
        startDate,
        endDate
      });

      return res.status(200).json({
        success: true,
        data: activity
      });
    } catch (error) {
      next(error);
    }
  }

  async function getPlatformTopicDistribution(req, res, next) {
    try {
      const { startDate, endDate, range } = req.query;

      const topics = await analyticsService.getPlatformTopicDistribution({
        startDate,
        endDate,
        range
      });

      return res.status(200).json({
        success: true,
        data: topics
      });
    } catch (error) {
      next(error);
    }
  }

  async function getPlatformTrendingTopics(req, res, next) {
    try {
      const limit = req.query.limit ?? 5;
      const { startDate, endDate, range } = req.query;

      const trendingTopics = await analyticsService.getPlatformTrendingTopics(
        limit,
        { startDate, endDate, range }
      );

      return res.status(200).json({
        success: true,
        data: trendingTopics
      });
    } catch (error) {
      next(error);
    }
  }

  return {
    getModeratedCommunities,
    getOverview,
    getCommunityActivity,
    getTopicDistribution,
    getTrendingTopics,
    getPlatformOverview,
    getPlatformActivity,
    getPlatformTopicDistribution,
    getPlatformTrendingTopics
  };
}

module.exports = createAnalyticsController;
