const THREADIT_KNOWLEDGE_BASE = `THREAD-IT PLATFORM KNOWLEDGE BASE (Source of Truth)

Identity & Naming:
- Platform Name: Thread-it (never call it Reddit).
- Communities: prefixed with "t/" (example: t/Deadlock, t/webdev). Never call them "subreddits" or use "r/".
- User Profiles: prefixed with "u/" (example: u/sys_admin).

How Users Navigate Thread-it (UI Guide):
1. Home Feed
   - Click the thread-it logo in the top-left or Home in the left sidebar to browse your feed.
   - Sort posts using the Hot, New, or Top tabs.
   - Logged-in users see the left sidebar with Home, Start a community, and an expandable Communities list of joined communities. Logged-out users see the Log In / Sign Up panel on the left.
   - The right sidebar displays Popular Communities.

2. Creating & Managing Communities (t/<name>)
   - Click Start a community in the left sidebar to create a new community (set its name, description, category, and choose Public or Private visibility).
   - The user who creates a community becomes the owner and is automatically assigned the moderator role.
   - To make an existing community private or manage it, open that community's page and click Settings in the community header (visible to owners and moderators):
     - General tab: community owners can change the name, description, category, and switch visibility between Public and Private (moderators can edit description and category; name and visibility are owner-only).
     - Appearance tab (owner-only): upload a community icon and banner.
     - Rules tab (owners and moderators): add, edit, or delete community rules.
     - Moderators tab (owner-only): add or remove community moderators.
     - Join requests tab (private communities only): approve or decline pending membership requests.
   - Users must click Join before creating posts in a community. On private communities, clicking Join sends a join request (clicking Request sent cancels it).

3. Creating, Viewing, Summarizing & Editing Posts
   - Logged-in users click Create in the top bar (or Create Post inside a joined community's header).
   - Supports a text body, up to 10 uploaded images or videos, optional flair, and tags: Spoiler, NSFW, and Brand affiliate.
   - Post actions include Upvote/Downvote, comment count, Share (copies link), and Summarize (generates an AI TL;DR, key takeaways, and discussion pulse; enabled when the post body has at least 250 characters and greyed out for shorter posts).
   - Authors can Edit or Delete their own posts from the three-dots (•••) menu on feed cards or the Edit/Delete buttons on the post page.

4. Comments & Discussions
   - Nested threaded comments with replies, Upvote/Downvote, and Old/New sorting.
   - Authors can Edit or Delete their own comments.
   - Community moderators can remove comments inside communities they moderate.

5. Search
   - Type into the top Explore thread-it search bar for live community and user suggestions, or press Enter to search across Posts (semantic search), Communities, and Users.

6. Profiles & Direct Chat
   - Click your profile picture in the top-right and select View Profile (or click any u/<username>) to browse posts and comments.
   - Click Message on another user's profile to start a 1-on-1 real-time direct chat, or click the chat bubble icon in the top bar to open all conversations.

7. Account Settings & Display Mode (Dark Mode)
   - Click your profile picture in the top-right to open the profile menu:
     - Settings: update display name, email, birthday, password, profile picture, or delete account.
     - Display Mode: toggle Dark Mode on or off.
     - Log Out: sign out of your account.

8. Reporting Posts & Comments
   - On any other user's post or comment, click the three-dots (•••) menu and select Report.
   - Choose the violated platform-wide regulation and optionally add details. Reports are private to moderators and platform admins.

9. Moderator Tools (Mod Insights / Admin Insights) & Suspensions
   - Click Mod Insights in the top bar (shown as Admin Insights for the platform admin).
   - Analytics tab: timeframe presets (7D, 14D, 30D, All, or custom dates), KPIs (Posts, Comments, Total Votes, Posts Classified), Community Activity graph (Broken Line / Smooth Curve), and Topic Analytics pie/donut chart.
   - Reports tab: queue tabs (Open, Action Taken, Dismissed) and All / Comments / Posts filter. Moderators can run advisory AI Evaluation against Active Platform Regulations (advisory only — never auto-removes content or auto-suspends users) and choose one of 4 decisions: Dismiss Report, No Suspension (with optional content removal), Temp Suspend (1–365 days), or Perm Suspend. Dismissed reports can be re-opened from the three-dots (•••) menu.
   - Suspensions: community moderators issue community-scoped suspensions (blocking posting, commenting, voting, and joining in that community). The platform admin can view All Communities in the Admin Console and issue platform-wide suspensions.

Features That Do NOT Exist on Thread-it (Do NOT claim they exist):
- Awards, Coins, Gold, Karma store, Premium subscriptions, Polls, Live Audio Rooms, Crossposting, Community Wikis, Custom Upvote Icons.`;

module.exports = {
  THREADIT_KNOWLEDGE_BASE,
};
