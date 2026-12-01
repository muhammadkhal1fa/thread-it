BEGIN;

--seed Users 
INSERT INTO users (email, password_hash, dob, username, displayname, pfp, karma, contributions, posts, comments)
VALUES
  ('alex@redditclone.dev', '$2b$10$hashedpassword1', '2004-05-12', 'alex_dev', 'Alex Mercer', NULL, 245, 5, 2, 3),
  ('maya@redditclone.dev', '$2b$10$hashedpassword2', '2003-11-23', 'maya_codes', 'Maya Lin', NULL, 180, 4, 2, 2),
  ('liam@redditclone.dev', '$2b$10$hashedpassword3', '2004-02-08', 'liam_sec', 'Liam Carter', NULL, 95, 3, 1, 2),
  ('chloe@redditclone.dev', '$2b$10$hashedpassword4', '2005-07-19', 'chloe_ui', 'Chloe Bennett', NULL, 60, 2, 1, 1);

--seed Communities
INSERT INTO communities (creator_id, name, description, weekly_visitors, weekly_contributions, rules)
VALUES
  (1, 'r/DeadlockTheGame', 'Hero builds, lane movement tech, patch notes, and clips for Valve''s Deadlock.', 4280, 310, '1. Tag spoilers for unreleased hero leaks. 2. No toxic matchmaking rants.'),
  (2, 'r/gameofthrones', 'Discussions, lore theories, favorite battles, and house debates across Westeros and Essos.', 6450, 510, '1. Mark book and show spoilers properly. 2. Be civil in house debates.'),
  (3, 'r/expedition33', 'Clair Obscur: Expedition 33 turn-based parry builds, Lumina combos, soundtrack, and lore.', 3790, 285, '1. Tag Act II and ending spoilers. 2. Share build stats when posting boss clears.');

--a private community (4): only members 3 and 1 can see its posts
INSERT INTO communities (creator_id, name, description, visibility, rules)
VALUES
  (3, 'r/threaditTesters', 'Private space for testing new features before they ship.', 'private', '1. Members only.');

--seeding Community Memberships
INSERT INTO community_members (user_id, community_id)
VALUES
  (1, 1), (1, 2), (1, 3), (1, 4),
  (2, 1), (2, 2),
  (3, 2), (3, 3), (3, 4),
  (4, 1), (4, 3);

--seed Posts
INSERT INTO posts (author_id, community_id, title, flair, tag, body, image, video, upvotes, downvotes)
VALUES
  (1, 1, 'Best Spirit Lash movement build after the latest balance patch?', 'Builds', NULL, 'Been experimenting with Majestic Leap + Superior Stamina for rooftop flanks. What items are you rushing in lane?', NULL, NULL, 64, 3),
  (2, 2, 'Battle of the Bastards vs Hardhome — which episode had better tension?', 'Discussion', NULL, 'Hardhome came completely out of nowhere with the Night King stare-down, while Battle of the Bastards had unmatched claustrophobic cinematography.', NULL, NULL, 92, 4),
  (3, 3, 'Maelle solo parry build completely melts late-game chromatic bosses', 'Builds', 'Spoiler', 'Stacking Virtuose stance multipliers with counterattack Pictos makes every dodge window feel absurdly rewarding.', 'https://picsum.photos/seed/expedition33/800/450', NULL, 89, 2),
  (4, 1, 'Insane 1v4 Mid-Boss steal in overtime!', 'Highlight', 'Spoiler', 'Timed the heavy melee right as the patron dropped—still shaking.', NULL, 'https://example.com/videos/deadlock_midboss_steal.mp4', 112, 4),
  (1, 2, 'Tywin Lannister''s small council scenes are still peak television writing', 'Appreciation', NULL, 'Charles Dance commanded every single room without ever raising his voice.', 'https://picsum.photos/seed/westeros/800/450', NULL, 77, 1),
  (2, NULL, 'My personal weekend log: rewatching Season 4 and grinding ranked', NULL, NULL, 'Posting this directly to my profile.', NULL, NULL, 19, 0),
  (3, 4, 'Testing the new comment threads before release', NULL, NULL, 'Private post: non-members should not be able to see this or its comments.', NULL, NULL, 2, 0);

--seed Comments
--comment_id is per post, thread_id = the top-level comment, depth = how deep the reply is
INSERT INTO comments (post_id, comment_id, parent_comment_id, thread_id, depth, author_id, body, reply_count)
VALUES
  --Thread on Post 1 (Deadlock)
  (1, 1, NULL, 1, 0, 4, 'Extra Charge + Mystic Reach early gives you crazy grapple range before 10 minutes.', 1),
  (1, 2, 1,    1, 1, 1, 'Tried that last night—makes securing the mid-bridge souls way easier.', 1),
  (1, 3, 2,    1, 2, 2, 'Just watch out for Knockdown counters once the enemy team hits 3k souls.', 1),
  (1, 4, 3,    1, 3, 1, 'Good call, usually grab Debuff Remover right after.', 0),

  --Thread on Post 2 (Game of Thrones)
  (2, 1, NULL, 1, 0, 1, 'Hardhome wins for me purely because nobody saw that ending coming.', 1),
  (2, 2, 1,    1, 1, 3, 'The dead silence as the boats rowed away gave me chills.', 0),

  --Two threads on Post 3 (Clair Obscur Expedition 33)
  (3, 1, NULL, 1, 0, 4, 'The parry timing on multi-hit combos took me an hour to learn, worth every try.', 0),
  (3, 2, NULL, 2, 0, 2, 'Gustave and Lune synergize so well with that setup too, plus the soundtrack goes crazy.', 0),

  --Deep thread on Post 4 (8 levels, to test "continue this thread")
  (4, 1, NULL, 1, 0, 1, 'How did you even get the timing on that?', 1),
  (4, 2, 1,    1, 1, 4, 'Watched the patron health bar and swung at about 5%.', 1),
  (4, 3, 2,    1, 2, 2, 'Heavy melee does bonus damage to objectives too, right?', 1),
  (4, 4, 3,    1, 3, 4, 'Yep, that is why it beat their burst.', 1),
  (4, 5, 4,    1, 4, 1, 'Feels like it should get nerfed honestly.', 1),
  (4, 6, 5,    1, 5, 2, 'Nah, it is a skill check, you have to land it.', 1),
  (4, 7, 6,    1, 6, 1, 'Fair, the hitbox is tiny.', 1),
  (4, 8, 7,    1, 7, 4, 'Tiny hitbox, huge payoff. That is Deadlock.', 0),

  --Post 7 is in the private community
  (7, 1, NULL, 1, 0, 1, 'Threads look good so far, replies nest correctly.', 0);

--a deleted comment that still has replies (post 1, comment 2 keeps replies 3 and 4)
UPDATE comments SET is_deleted = TRUE WHERE post_id = 1 AND comment_id = 2;

--post comment counters (must match the comments above; comment_count skips deleted/removed)
UPDATE posts SET last_comment_id = 4, comment_count = 3, thread_count = 1 WHERE post_id = 1;
UPDATE posts SET last_comment_id = 2, comment_count = 2, thread_count = 1 WHERE post_id = 2;
UPDATE posts SET last_comment_id = 2, comment_count = 2, thread_count = 2 WHERE post_id = 3;
UPDATE posts SET last_comment_id = 8, comment_count = 8, thread_count = 1 WHERE post_id = 4;
UPDATE posts SET last_comment_id = 1, comment_count = 1, thread_count = 1 WHERE post_id = 7;

--seed Post Votes
INSERT INTO post_votes (user_id, post_id, vote_type)
VALUES
  (1, 1, 1), (2, 1, 1), (3, 1, -1), (4, 1, 1),
  (1, 2, 1), (2, 2, 1), (3, 2, 1),
  (1, 3, 1), (2, 3, 1), (3, 3, 1), (4, 3, 1),
  (1, 4, 1), (2, 4, 1), (4, 4, 1),
  (1, 5, 1), (2, 5, 1), (3, 5, 1),
  (2, 6, 1);

COMMIT;