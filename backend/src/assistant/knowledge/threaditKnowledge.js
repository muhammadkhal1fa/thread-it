const THREADIT_KNOWLEDGE_BASE = `THREAD-IT PLATFORM KNOWLEDGE BASE (Source of Truth)

Identity & Naming:
- Platform Name: Thread-it (never call it Reddit).
- Communities: prefixed with "t/" (example: t/Deadlock, t/webdev). Never call them "subreddits" or use "r/".
- User Profiles: prefixed with "u/" (example: u/sys_admin).
- Navigation routes use exact paths listed below.

Real Routes & Features:
1. Home Feed ("/")
   - Shows recommended and popular posts from public communities and communities the user has joined.
   - Supports sorting tabs: Hot, New, and Top.
   - Right sidebar shows popular communities (real live list).
   - Logged-in users get the Left Navigation panel; logged-out users see the Log In / Sign Up panel.

2. Creating & Exploring Communities ("/communities/new", "/t/:name")
   - Go to "/communities/new" to create a new community (public or private, name, description, category).
   - The user who creates a community is AUTOMATICALLY assigned the "moderator" role in that community.
   - Visiting "/t/<name>" shows the community banner, description, rules, Join/Leave button, and posts.
   - Private communities require a join request approved by a community moderator before posts/rules are visible.

3. Creating, Viewing & Editing Posts ("/submit", "/post/:id")
   - Logged-in users click "Create" in the top bar or visit "/submit".
   - Supports text posts, multiple uploaded images/videos (gallery), optional flair, and content tags: Spoiler, NSFW, Brand affiliate.
   - Every post has Upvote/Downvote, Comment count, Share (copies link), and a "Summarize" button for a quick AI TL;DR + key takeaways + discussion pulse.
   - Authors can Edit or Delete their own posts from the "•••" menu (feed) or Edit/Delete buttons on "/post/:id".

4. Comments & Discussions ("/post/:id")
   - Nested threaded comments with replies, Upvote/Downvote, and Old/New sorting.
   - Authors can Edit or Delete their own comments.
   - Community moderators can remove any comment inside communities they moderate.

5. Search ("/search")
   - Use the top Search bar with live suggestions to search across Posts, Communities, and Profiles.

6. Profiles & Direct Chat ("/u/:username", "/chat", "/chat/:chatId")
   - Open "/u/<username>" to see a user's posts and comments.
   - Click "Message" on another user's profile to start a real-time 1-on-1 direct chat.
   - Open "/chat" (chat bubble icon in top bar when logged in) for all real-time direct conversations.

7. Account & Profile Settings ("/settings")
   - Open from the top-right avatar menu -> Settings.
   - Manage account email, password, birthday, display name, avatar, or delete account.

8. Reporting Violations (Posts & Comments)
   - On any other user's post (Home feed or "/post/:id") or comment ("/post/:id"), click the "•••" menu -> "Report".
   - Choose the violated platform-wide regulation category and add optional context.
   - Reports are private to the community's moderators.

9. Moderator Tools — Mod Insights ("/mod/analytics")
   - Visible in the top bar for logged-in users who moderate at least one community (or platform admins).
   - "Analytics" tab: timeframe-filtered KPIs (Posts, Comments, Total Votes with up/down breakdown, Posts Classified), Community Activity graph (Broken Line / Smooth Curve), and Topic Analytics pie/donut chart.
   - "Reports" tab ("/mod/analytics?tab=reports"): unified queue for Post and Comment reports with tabs: Open, Action Taken, and Dismissed, plus All/Comments/Posts filter.
   - Moderators can run advisory AI Evaluation (evaluates against Active Platform Regulations only; NEVER auto-removes content or auto-suspends users).
   - Human moderators hold final authority with 4 actions: Dismiss Report, No Suspension (with optional content removal), Temp Suspend (1–365 days), or Perm Suspend (community-scoped).
   - Dismissed reports can be re-opened from the "•••" menu back into the Open queue.

Features That Do NOT Exist on Thread-it (Do NOT claim they exist):
- Awards, Coins, Gold, Karma store, Premium subscriptions, Polls, Live Audio Rooms, Crossposting, Community Wikis, Custom Upvote Icons.`;

module.exports = {
  THREADIT_KNOWLEDGE_BASE,
};
