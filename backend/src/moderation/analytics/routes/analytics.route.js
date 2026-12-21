const express = require('express');

const { requireAdmin } = require('../../../auth/requireAdmin');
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

  // Platform admin-only cross-community analytics (must be before /:communityId routes)
  router.get(
    '/all/overview',
    requireAdmin,
    analyticsController.getPlatformOverview
  );

  router.get(
    '/all/activity',
    requireAdmin,
    analyticsController.getPlatformActivity
  );

  router.get(
    '/all/topics',
    requireAdmin,
    analyticsController.getPlatformTopicDistribution
  );

  router.get(
    '/all/trending',
    requireAdmin,
    analyticsController.getPlatformTrendingTopics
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
