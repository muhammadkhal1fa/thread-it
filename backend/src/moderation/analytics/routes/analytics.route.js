const express = require('express');

const {
  requireCommunityModerator,
  requireModSession,
} = require('../../requireCommunityModerator');

function createAnalyticsRoutes(analyticsController) {
  const router = express.Router();

  router.get(
    '/communities',
    requireModSession,
    analyticsController.getModeratedCommunities
  );

  router.get(
    '/:communityId/overview',
    requireCommunityModerator,
    analyticsController.getOverview
  );

  router.get(
    '/:communityId/activity',
    requireCommunityModerator,
    analyticsController.getCommunityActivity
  );

  router.get(
    '/:communityId/topics',
    requireCommunityModerator,
    analyticsController.getTopicDistribution
  );

  router.get(
    '/:communityId/trending',
    requireCommunityModerator,
    analyticsController.getTrendingTopics
  );

  return router;
}

module.exports = createAnalyticsRoutes;
