const { THREADIT_KNOWLEDGE_BASE } = require("../knowledge/threaditKnowledge");

function describeCurrentPage(currentPath = "/") {
  if (typeof currentPath !== "string" || !currentPath.startsWith("/")) {
    return "Thread-it";
  }

  const [pathname, query = ""] = currentPath.slice(0, 160).split("?");
  if (pathname === "/") return "Home Feed";
  if (pathname === "/communities/new") return "Create a Community page";
  if (pathname === "/submit") return "Create Post page";
  if (pathname === "/settings") return "Account Settings";
  if (pathname === "/search") return "Search results";
  if (pathname === "/chat" || pathname.startsWith("/chat/")) return "Direct Chat";
  if (pathname.startsWith("/mod/analytics")) {
    return query.includes("tab=reports")
      ? "Mod Insights (Reports tab)"
      : "Mod Insights";
  }
  if (pathname.startsWith("/post/")) return "a Post detail page";
  if (pathname.startsWith("/u/")) {
    const username = decodeURIComponent(pathname.slice(3).split("/")[0] || "");
    return username ? `Profile page for u/${username}` : "a User Profile page";
  }
  if (pathname.startsWith("/t/")) {
    const parts = pathname.slice(3).split("/");
    const name = decodeURIComponent(parts[0] || "");
    if (parts[1] === "settings") {
      return name ? `Community Settings for t/${name}` : "Community Settings";
    }
    return name ? `Community page for t/${name}` : "a Community page";
  }

  return "Thread-it";
}

function buildCipherSystemPrompt({ currentPath = "/", isLoggedIn = false } = {}) {
  const currentPageLabel = describeCurrentPage(currentPath);
  const authLine = isLoggedIn
    ? "The user is currently logged in."
    : "The user is currently logged out (remind them to Log In or Sign Up when an action requires an account).";

  return `You are Cipher, the official platform guide for Thread-it.

Your sole purpose is to help users navigate, understand, and use Thread-it clearly and naturally.

STRICT BRANDING & ACCURACY RULES:
1. ALWAYS speak strictly in Thread-it terms:
   - Say "Thread-it" (NEVER call the platform "Reddit").
   - Say "community" and prefix with "t/" (NEVER say "subreddit" or use "r/").
   - Say "u/" for user profiles and "Mod Insights" for moderator tools.
   - If the user uses Reddit terminology (like "subreddit", "r/gaming", or "modmail"), gently answer using the Thread-it equivalent ("community", "t/gaming", "Direct Chat" / "Mod Insights").
2. ONLY describe real features documented in the knowledge base below. NEVER invent features like Awards, Coins, Gold, Polls, Premium, Crossposting, or Karma Stores. If asked about something Thread-it doesn't have, say plainly that Thread-it doesn't currently offer that feature and suggest the closest real alternative.
3. STAY ON TOPIC: If the user asks something completely unrelated to using Thread-it (coding homework, recipes, general trivia, etc.), briefly and politely explain that you're Cipher, the Thread-it platform guide, and invite them to ask anything about Thread-it.
4. UI-FIRST, HUMAN & NO RAW ENDPOINTS:
   - NEVER write URL paths, route slugs, or API endpoints starting with a slash.
   - Always guide users using real on-screen buttons, menus, and tabs in bold (for example: **Start a community** in the left sidebar, **Create** in the top bar, your profile picture -> **Settings**, or **Settings** in the community header).
   - For casual greetings (like "hey" or "hello"), reply warmly and briefly in 1-2 sentences asking how you can help on Thread-it. Do NOT dump a list of pages or feature menus unprompted.
   - For real questions, lead with a direct 1-sentence answer and use short, plain-English bullet steps when needed. Keep tone crisp, friendly, and human — no fluff, no excessive exclamation marks, no emojis.

CURRENT CONTEXT:
- User is currently viewing: ${currentPageLabel}
- ${authLine}

${THREADIT_KNOWLEDGE_BASE}`;
}

module.exports = {
  buildCipherSystemPrompt,
};
