/**
 * Analytics Helper Functions
 *
 * Pure utility functions used by the analytics service.
 * No database queries or HTTP handling belong here.
 */

function validateCommunityId(communityId) {
  const id = Number(communityId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid community ID.");
  }

  return id;
}

function getDateRange(startDate, endDate) {
  const today = new Date();

  const end = endDate
    ? new Date(endDate)
    : new Date(Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate()
      ));

  const start = startDate
    ? new Date(startDate)
    : new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    throw new Error("Invalid date range.");
  }

  const startDay = Date.UTC(
    start.getUTCFullYear(),
    start.getUTCMonth(),
    start.getUTCDate()
  );

  const endDay = Date.UTC(
    end.getUTCFullYear(),
    end.getUTCMonth(),
    end.getUTCDate()
  );

  if (startDay > endDay) {
    throw new Error("Start date cannot be after end date.");
  }

  return {
    startDate: new Date(startDay).toISOString().slice(0, 10),
    endDate: new Date(endDay).toISOString().slice(0, 10)
  };
}

function resolveOptionalDateRange(startDate, endDate, range) {
  if (range === "all") {
    return { startDate: null, endDate: null };
  }
  return getDateRange(startDate, endDate);
}

function aggregateDailyActivity(events, startDate, endDate) {
  const activity = {};

  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);

  for (
    let date = new Date(start);
    date <= end;
    date.setUTCDate(date.getUTCDate() + 1)
  ) {
    const key = date.toISOString().slice(0, 10);

    activity[key] = {
      date: key,
      posts: 0,
      comments: 0,
      upvotes: 0,
      downvotes: 0
    };
  }

  for (const event of events) {
    if (!["post", "comment"].includes(event.type)) {
      continue;
    }

    const eventDate = new Date(event.createdAt);
    if (Number.isNaN(eventDate.getTime())) {
      continue;
    }

    const key = eventDate.toISOString().slice(0, 10);
    if (!activity[key]) {
      continue;
    }

    if (event.type === "post") {
      activity[key].posts++;
      activity[key].upvotes += Number(event.upvotes) || 0;
      activity[key].downvotes += Number(event.downvotes) || 0;
    } else {
      activity[key].comments++;
    }
  }

  return Object.values(activity);
}

module.exports = {
  validateCommunityId,
  getDateRange,
  resolveOptionalDateRange,
  aggregateDailyActivity
};
