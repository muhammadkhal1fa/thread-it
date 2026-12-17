const {
  getTopicByName
} = require("../config/taxonomy");

const DEFAULT_MIN_CONFIDENCE = 0.35;

function resolveMinConfidence(optionValue) {
  if (optionValue !== undefined && optionValue !== null) {
    const parsed = Number(optionValue);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
      return parsed;
    }
  }

  const envValue = process.env.MIN_CONFIDENCE;
  if (envValue !== undefined && envValue !== "") {
    const parsed = Number(envValue);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
      return parsed;
    }
  }

  return DEFAULT_MIN_CONFIDENCE;
}

function roundConfidence(value) {
  return Math.round(value * 1000) / 1000;
}

function validateClassification(content, options = {}) {
  const minConfidence = resolveMinConfidence(options.minConfidence);

  let result;
  try {
    result = JSON.parse(content);
  } catch {
    throw new Error("Model returned invalid JSON.");
  }

  if (
    !result ||
    typeof result !== "object" ||
    !Array.isArray(result.topics)
  ) {
    throw new Error("Classification must contain a topics array.");
  }

  if (result.topics.length === 0) {
    throw new Error("Classification returned no topics.");
  }

  const deduped = new Map();

  for (const topic of result.topics) {
    if (
      !topic ||
      typeof topic.name !== "string" ||
      typeof topic.confidence !== "number"
    ) {
      throw new Error("Invalid topic assignment structure.");
    }

    const topicName = topic.name.trim();

    if (!getTopicByName(topicName)) {
      throw new Error(`Unknown topic returned: ${topicName}`);
    }

    if (
      !Number.isFinite(topic.confidence) ||
      topic.confidence < 0 ||
      topic.confidence > 1
    ) {
      throw new Error(`Invalid confidence score for topic: ${topicName}`);
    }

    const confidence = roundConfidence(topic.confidence);
    const existing = deduped.get(topicName);
    if (!existing || confidence > existing.confidence) {
      deduped.set(topicName, { name: topicName, confidence });
    }
  }

  const otherEntry = deduped.get("Other") || null;
  const survivingTopics = Array.from(deduped.values())
    .filter(topic => topic.name !== "Other" && topic.confidence >= minConfidence)
    .sort((a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name));

  if (survivingTopics.length > 0) {
    return { topics: survivingTopics };
  }

  return {
    topics: [
      {
        name: "Other",
        confidence: otherEntry ? otherEntry.confidence : 1.0
      }
    ]
  };
}

module.exports = {
  validateClassification,
  DEFAULT_MIN_CONFIDENCE
};
