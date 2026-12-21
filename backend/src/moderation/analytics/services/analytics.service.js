const {
  validateCommunityId,
  getDateRange,
  resolveOptionalDateRange,
  aggregateDailyActivity
} = require("./analytics.helpers");

function createAnalyticsService(repository) {
  if (!repository) {
    throw new Error("Analytics repository is required.");
  }

  async function getModeratedCommunities(userId) {
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("Invalid user ID.");
    }
    return repository.getModeratedCommunities(id);
  }

  async function getOverview(communityId, options = {}) {
    const id = validateCommunityId(communityId);
    const { startDate, endDate } = resolveOptionalDateRange(
      options.startDate,
      options.endDate,
      options.range
    );

    const counts = await repository.getOverviewCounts(id, startDate, endDate);
    const totalUpvotes = Number(counts.totalUpvotes) || 0;
    const totalDownvotes = Number(counts.totalDownvotes) || 0;
    const totalVotes =
      counts.totalVotes !== undefined
        ? Number(counts.totalVotes) || 0
        : totalUpvotes + totalDownvotes;

    return {
      startDate,
      endDate,
      totalPosts: Number(counts.totalPosts) || 0,
      totalComments: Number(counts.totalComments) || 0,
      totalUpvotes,
      totalDownvotes,
      totalVotes,
      classifiedPosts: Number(counts.classifiedPosts) || 0,
      totalMembers: Number(counts.totalMembers) || 0
    };
  }

  async function getCommunityActivity(communityId, options = {}) {
    const id = validateCommunityId(communityId);

    const { startDate, endDate } = getDateRange(
      options.startDate,
      options.endDate
    );

    const events = await repository.getActivityEvents(
      id,
      startDate,
      endDate
    );

    return {
      startDate,
      endDate,
      activity: aggregateDailyActivity(events, startDate, endDate)
    };
  }

  function calculateTopicDistribution(assignments) {
    const topicMap = new Map();
    const seenAssignments = new Set();

    for (const assignment of assignments) {
      const { postId, topicId, topicName, confidence } = assignment;

      if (postId == null || topicId == null || !topicName) {
        continue;
      }

      const assignmentKey = `${postId}:${topicId}`;
      if (seenAssignments.has(assignmentKey)) {
        continue;
      }

      seenAssignments.add(assignmentKey);

      if (!topicMap.has(topicId)) {
        topicMap.set(topicId, {
          topicId,
          topicName,
          postCount: 0,
          confidenceSum: 0,
          confidenceCount: 0
        });
      }

      const entry = topicMap.get(topicId);
      entry.postCount++;
      const parsedConf = Number(confidence);
      if (Number.isFinite(parsedConf)) {
        entry.confidenceSum += parsedConf;
        entry.confidenceCount++;
      }
    }

    return Array.from(topicMap.values())
      .map(entry => ({
        topicId: entry.topicId,
        topicName: entry.topicName,
        postCount: entry.postCount,
        avgConfidence:
          entry.confidenceCount > 0
            ? Math.round((entry.confidenceSum / entry.confidenceCount) * 1000) / 1000
            : null
      }))
      .sort((a, b) => b.postCount - a.postCount || a.topicName.localeCompare(b.topicName));
  }

  async function getTopicDistribution(communityId, options = {}) {
    const id = validateCommunityId(communityId);
    const { startDate, endDate } = resolveOptionalDateRange(
      options.startDate,
      options.endDate,
      options.range
    );

    const assignments = await repository.getTopicAssignments(id, startDate, endDate);
    return calculateTopicDistribution(assignments);
  }

  async function getTrendingTopics(communityId, limit = 5, options = {}) {
    const id = validateCommunityId(communityId);
    const parsedLimit = Number(limit);

    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 50
    ) {
      throw new Error("Trending topics limit must be between 1 and 50.");
    }

    const { startDate, endDate } = resolveOptionalDateRange(
      options.startDate,
      options.endDate,
      options.range
    );

    const assignments = await repository.getTopicAssignments(id, startDate, endDate);
    return calculateTopicDistribution(assignments).slice(0, parsedLimit);
  }

  async function getPlatformOverview(options = {}) {
    const { startDate, endDate } = resolveOptionalDateRange(
      options.startDate,
      options.endDate,
      options.range
    );

    const counts = await repository.getOverviewCounts(null, startDate, endDate);
    const totalUpvotes = Number(counts.totalUpvotes) || 0;
    const totalDownvotes = Number(counts.totalDownvotes) || 0;
    const totalVotes =
      counts.totalVotes !== undefined
        ? Number(counts.totalVotes) || 0
        : totalUpvotes + totalDownvotes;

    return {
      startDate,
      endDate,
      totalPosts: Number(counts.totalPosts) || 0,
      totalComments: Number(counts.totalComments) || 0,
      totalUpvotes,
      totalDownvotes,
      totalVotes,
      classifiedPosts: Number(counts.classifiedPosts) || 0,
      totalMembers: Number(counts.totalMembers) || 0
    };
  }

  async function getPlatformActivity(options = {}) {
    const { startDate, endDate } = getDateRange(
      options.startDate,
      options.endDate
    );

    const events = await repository.getActivityEvents(
      null,
      startDate,
      endDate
    );

    return {
      startDate,
      endDate,
      activity: aggregateDailyActivity(events, startDate, endDate)
    };
  }

  async function getPlatformTopicDistribution(options = {}) {
    const { startDate, endDate } = resolveOptionalDateRange(
      options.startDate,
      options.endDate,
      options.range
    );

    const assignments = await repository.getTopicAssignments(null, startDate, endDate);
    return calculateTopicDistribution(assignments);
  }

  async function getPlatformTrendingTopics(limit = 5, options = {}) {
    const parsedLimit = Number(limit);

    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 50
    ) {
      throw new Error("Trending topics limit must be between 1 and 50.");
    }

    const { startDate, endDate } = resolveOptionalDateRange(
      options.startDate,
      options.endDate,
      options.range
    );

    const assignments = await repository.getTopicAssignments(null, startDate, endDate);
    return calculateTopicDistribution(assignments).slice(0, parsedLimit);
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

module.exports = createAnalyticsService;
