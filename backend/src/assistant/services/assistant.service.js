const { createAssistantProvider } = require("../providers/assistant.provider");
const { MIN_SUMMARY_BODY_CHARS } = require("../prompts/summarizer.prompt");

const SUMMARY_CACHE_TTL_MS = 10 * 60 * 1000;
const SUMMARY_CACHE_MAX_ENTRIES = 200;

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

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  const cleaned = [];
  for (const entry of history.slice(-10)) {
    if (!entry || typeof entry !== "object") continue;
    const role = entry.role === "assistant" ? "assistant" : entry.role === "user" ? "user" : null;
    if (!role) continue;
    const content = typeof entry.content === "string" ? entry.content.trim().slice(0, 1200) : "";
    if (!content) continue;
    cleaned.push({ role, content });
  }
  return cleaned;
}

function truncateCleanly(text, maxChars) {
  if (typeof text !== "string") return "";
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  if (maxChars <= 1) return trimmed.slice(0, Math.max(0, maxChars));

  const slice = trimmed.slice(0, maxChars - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace >= Math.floor(maxChars * 0.5) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[\s,.;:!?-]+$/, "")}…`;
}

function normalizeSummaryOutput(raw, post, commentsCount) {
  const bodyLength = typeof post.body === "string" ? post.body.trim().length : 0;
  const maxTotalChars = Math.min(360, Math.max(130, Math.floor(bodyLength * 0.5)));
  const maxPoints = bodyLength < 550 ? 2 : 3;

  const tldrMaxChars = Math.min(180, maxTotalChars);
  const tldrText =
    typeof raw?.tldr === "string" && raw.tldr.trim().length > 0
      ? truncateCleanly(raw.tldr, tldrMaxChars)
      : truncateCleanly(post.title || "", Math.min(150, tldrMaxChars));

  const rawPoints = Array.isArray(raw?.keyPoints) ? raw.keyPoints : [];
  const keyPoints = [];
  let usedChars = tldrText.length;

  for (const point of rawPoints) {
    if (keyPoints.length >= maxPoints) break;
    if (typeof point !== "string") continue;
    const trimmed = truncateCleanly(point, 110);
    if (!trimmed) continue;
    if (usedChars + trimmed.length > maxTotalChars) break;
    keyPoints.push(trimmed);
    usedChars += trimmed.length;
  }

  const rawPulse =
    commentsCount > 0 && typeof raw?.discussionPulse === "string"
      ? truncateCleanly(raw.discussionPulse, 130)
      : "";

  return {
    tldr: tldrText,
    keyPoints,
    discussionPulse: rawPulse || null,
  };
}

function createAssistantService(assistantRepository, options = {}) {
  if (!assistantRepository) {
    throw new Error("Assistant repository is required.");
  }

  let providerInstance = options.assistantProvider || null;
  const cacheTtlMs = options.summaryCacheTtlMs ?? SUMMARY_CACHE_TTL_MS;
  const summaryCache = new Map();

  function getProvider() {
    if (!providerInstance) {
      providerInstance = createAssistantProvider();
    }
    return providerInstance;
  }

  function getCachedSummary(cacheKey) {
    const entry = summaryCache.get(cacheKey);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      summaryCache.delete(cacheKey);
      return null;
    }
    return entry.value;
  }

  function setCachedSummary(cacheKey, value) {
    if (summaryCache.size >= SUMMARY_CACHE_MAX_ENTRIES) {
      const oldestKey = summaryCache.keys().next().value;
      if (oldestKey !== undefined) {
        summaryCache.delete(oldestKey);
      }
    }
    summaryCache.set(cacheKey, {
      value,
      expiresAt: Date.now() + cacheTtlMs,
    });
  }

  async function chatWithCipher(payload = {}, context = {}) {
    const rawMessage = payload.message;
    if (typeof rawMessage !== "string") {
      throw createHttpError(400, "Message is required");
    }
    const message = rawMessage.trim();
    if (message.length === 0) {
      throw createHttpError(400, "Message cannot be empty");
    }
    if (message.length > 1500) {
      throw createHttpError(400, "Message must be at most 1500 characters");
    }

    const history = sanitizeHistory(payload.history);
    const messages = [...history, { role: "user", content: message }];

    const provider = getProvider();
    const { reply, model } = await provider.chatWithCipher({
      messages,
      context: {
        currentPath:
          typeof payload.context?.currentPath === "string"
            ? payload.context.currentPath
            : context.currentPath || "/",
        isLoggedIn: Boolean(context.isLoggedIn),
      },
    });

    return {
      reply,
      model,
    };
  }

  async function summarizePost(rawPostId, viewerId = null) {
    const postId = parsePositiveInt(rawPostId, "post ID");
    const post = await assistantRepository.getPostForSummary(postId, viewerId);

    if (!post || post.isRemoved || !post.canView) {
      throw createHttpError(404, "Post not found");
    }

    const trimmedBodyLength = typeof post.body === "string" ? post.body.trim().length : 0;
    if (trimmedBodyLength < MIN_SUMMARY_BODY_CHARS) {
      throw createHttpError(
        400,
        `Post body is too short to summarize (minimum ${MIN_SUMMARY_BODY_CHARS} characters).`
      );
    }

    const updatedKey = post.updatedAt ? new Date(post.updatedAt).toISOString() : "none";
    const cacheKey = `v2:${post.postId}:${updatedKey}:${post.commentCount}`;
    const cached = getCachedSummary(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const comments = await assistantRepository.getTopCommentsForSummary(post.postId, 8);
    const provider = getProvider();
    const { summary: rawSummary, model } = await provider.summarizePost({
      post,
      comments,
    });

    const normalized = normalizeSummaryOutput(rawSummary, post, comments.length);
    const result = {
      postId: post.postId,
      tldr: normalized.tldr,
      keyPoints: normalized.keyPoints,
      discussionPulse: normalized.discussionPulse,
      commentCountAnalyzed: comments.length,
      cached: false,
      model,
    };

    setCachedSummary(cacheKey, result);
    return result;
  }

  return {
    chatWithCipher,
    summarizePost,
  };
}

module.exports = createAssistantService;
