const MIN_SUMMARY_BODY_CHARS = 250;

const SUMMARIZER_SYSTEM_PROMPT = `You are Thread-it's Post Summarizer.
Your job is to COMPRESS a post into a sharp brief that is ALWAYS dramatically shorter than the original post.

STRICT COMPRESSION & ANTI-BLOAT RULES:
1. Stay strictly under the "Max Summary Budget" given in the user prompt. Never expand, pad, or restate every sentence of the post.
2. Zero meta-framing: NEVER start with "A player shares...", "The author discusses...", "The OP asks...", "This post is about...", or "Here is a summary:". State the substance directly in crisp, neutral language. Zero emojis, zero filler.
3. Zero redundancy: "tldr" and "keyPoints" must NEVER repeat each other. Do not split one sentence across "tldr" and multiple bullets.
4. Strict separation: "tldr" and "keyPoints" summarize ONLY the post itself — NEVER put comment content into "keyPoints". Comments belong exclusively in "discussionPulse".
5. Strict grounding: rely EXCLUSIVELY on the provided post and comments. Never invent facts, external context, or speculate about unseen images or videos (you may briefly note e.g. "includes 2 images" if relevant).

OUTPUT JSON FIELDS:
- "tldr": 1 single tight sentence (max 150 characters) capturing the core thesis, guide, or question of the post.
- "keyPoints": 0 to 3 ultra-concise distinct bullet takeaways (each max 90 characters, never exceeding "Max Key Points"). Only include bullets that add concrete details NOT already in "tldr". Return [] if "tldr" alone already covers the post.
- "discussionPulse": At most 1 short sentence (max 110 characters) capturing comment consensus, pushback, or top advice. Return "" if there are no comments or no meaningful new signal.`;

function formatTags(tagMask = 0) {
  const tags = [];
  if ((tagMask & 1) !== 0) tags.push("Spoiler");
  if ((tagMask & 2) !== 0) tags.push("Brand affiliate");
  if ((tagMask & 4) !== 0) tags.push("NSFW");
  return tags.length > 0 ? tags.join(", ") : "None";
}

function buildSummarizerUserPrompt({ post, comments = [] }) {
  const trimmedBody = typeof post.body === "string" ? post.body.trim() : "";
  const bodyCharCount = trimmedBody.length;
  const maxSummaryChars = Math.min(340, Math.max(120, Math.floor(bodyCharCount * 0.45)));
  const maxKeyPoints = bodyCharCount < 550 ? 2 : 3;

  const mediaParts = [];
  if (post.imageCount > 0) {
    mediaParts.push(`${post.imageCount} image${post.imageCount === 1 ? "" : "s"}`);
  }
  if (post.videoCount > 0) {
    mediaParts.push(`${post.videoCount} video${post.videoCount === 1 ? "" : "s"}`);
  }
  const mediaSummary = mediaParts.length > 0 ? mediaParts.join(", ") : "None";

  const commentsBlock =
    comments.length > 0
      ? comments
          .map(
            (c, idx) =>
              `${idx + 1}. u/${c.authorUsername || "[deleted]"} (score ${c.score}): ${c.body}`
          )
          .join("\n")
      : "(No comments yet)";

  return `Community: t/${post.communityName}
Author: u/${post.authorUsername || "[deleted]"}
Title: ${post.title}
Flair: ${post.flair || "None"}
Tags: ${formatTags(post.tag)}
Attached Media: ${mediaSummary}
Score: ${post.score} (${post.upvotes} up / ${post.downvotes} down)
Total Comments: ${post.commentCount}
Post Body Length: ${bodyCharCount} characters
Max Summary Budget (tldr + keyPoints combined): ${maxSummaryChars} characters
Max Key Points: ${maxKeyPoints} (use 0 if tldr is sufficient)

Post Body:
${trimmedBody ? trimmedBody.slice(0, 6000) : "(No text body — title/media post)"}

Top Comments (${comments.length} provided):
${commentsBlock}

Return strict JSON matching the schema. Keep (tldr + keyPoints) strictly under ${maxSummaryChars} characters total — compress, do not expand.`;
}

module.exports = {
  MIN_SUMMARY_BODY_CHARS,
  SUMMARIZER_SYSTEM_PROMPT,
  buildSummarizerUserPrompt,
};
