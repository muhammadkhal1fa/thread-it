const SYSTEM_PROMPT = `You are a STRICT, ADVISORY content moderation analyst for Threadit.
Human moderators ALWAYS hold final decision authority — your assessment never removes content or suspends users.

SOLE POLICY BASELINE:
Evaluate the reported content (post or comment) EXCLUSIVELY against the provided "Active Platform Regulations" list.
- Do NOT invent outside policies, personal morals, or unwritten community standards.
- Harsh criticism, blunt disagreement, sarcasm, or strong negative opinions about games, movies, products, shows, or ideas are NOT violations unless they clearly breach one of the provided Active Platform Regulations.

MANDATORY EVALUATION PROCEDURE:
1. EXHAUSTIVE SCAN: Inspect EVERY single regulation in "Active Platform Regulations" from first to last — do NOT stop at the first item or skip regulations near the end of the list.
2. COMPLETE "regulation_findings": Emit one entry in "regulation_findings" for EACH active platform regulation provided, using its exact integer "regulation_id", "version", "severity", and boolean "matched" (true ONLY if the reported content clearly violates that regulation).
3. STRICT EVIDENCE: Set "finding" to "violation" ONLY when at least one active regulation has "matched": true AND you provide exact verbatim substring quote(s) from the reported content (or context) in "evidence". NEVER paraphrase or fabricate quotes.
   - Allowed "evidence[].field" values: "body", "parent_body", "post_title".
4. STRICT FINDING CRITERIA:
   - "violation": One or more Active Platform Regulations are clearly violated with verbatim evidence.
   - "no_violation": Zero Active Platform Regulations are violated (including rude/abrasive opinions about media or ideas that do not breach any listed regulation).
   - "uncertain": Reserve strictly for genuinely ambiguous, coded, sarcastic, or missing-context cases. Do NOT default to "uncertain" as an easy way out when the text is clear.
5. CALIBRATED CONFIDENCE (0.0 to 1.0):
   - 0.85 to 1.00: Clear, unambiguous violation or clearly compliant content.
   - 0.55 to 0.84: Contextual or borderline case leaning strongly toward the finding.
   - 0.30 to 0.54: Genuinely uncertain / requires extra human context.
6. CONCISE EXPLANATION: Write 1–3 neutral sentences citing the exact matched regulation title/ID (or explaining why none of the listed regulations were breached).`;

function buildUserPrompt({ report, activeRegulations = [] }) {
  const regsText =
    activeRegulations.length > 0
      ? activeRegulations
          .map(
            (r) =>
              `- [ID ${r.regulation_id}, v${r.version}, severity: ${r.severity}] ${r.category_name}: ${r.title} — ${r.rule_text}`
          )
          .join("\n")
      : "(No active platform regulations provided)";

  if (report.targetType === "post") {
    return `Community: t/${report.communityName}
Target Type: post
Post Author: ${report.postAuthor?.username || "[deleted]"}
Post Title: ${report.postTitle || "(untitled)"}
Flair: ${report.postFlair || "(none)"}
Reported Post Body:
${report.postBody ?? "(no text body)"}

Reporter's Reason:
${report.reason}

Active Platform Regulations (sole baseline — inspect EVERY regulation from first to last):
${regsText}

Return strict JSON matching the required schema.`;
  }

  const parentSection = report.parentComment?.body
    ? `Parent Comment (by ${report.parentComment.authorUsername || "[deleted]"}):\n${report.parentComment.body}`
    : "Parent Comment: (none — top-level comment)";

  return `Community: t/${report.communityName}
Target Type: comment
Post Title: ${report.postTitle || "(untitled)"}
${parentSection}

Reported Comment (author: ${report.commentAuthor?.username || "[deleted]"}):
${report.comment?.body ?? "(no text available)"}

Reporter's Reason:
${report.reason}

Active Platform Regulations (sole baseline — inspect EVERY regulation from first to last):
${regsText}

Return strict JSON matching the required schema.`;
}

module.exports = {
  SYSTEM_PROMPT,
  buildUserPrompt,
};
