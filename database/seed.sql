BEGIN;

-- ============================================================================
-- 1. USERS
-- ============================================================================
-- Passwords below are bcrypt hashes for 'Password123!'
INSERT INTO users (
    user_id, email, password_hash, dob, username, displayname, pfp,
    karma, contributions, posts, comments, role, created_at
) VALUES
    (1, 'admin@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '1995-04-12 00:00:00+00', 'sys_admin', 'Platform Admin', 'https://cdn.example.com/avatars/admin.png', 1420, 48, 6, 42, 'admin', NOW() - INTERVAL '180 days'),
    (2, 'marcus.vance@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '1999-08-23 00:00:00+00', 'mvance', 'Marcus Vance', 'https://cdn.example.com/avatars/mvance.png', 865, 31, 4, 27, 'user', NOW() - INTERVAL '140 days'),
    (3, 'elena.rostova@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '2001-01-15 00:00:00+00', 'erostova', 'Elena Rostova', 'https://cdn.example.com/avatars/erostova.png', 610, 23, 4, 19, 'user', NOW() - INTERVAL '110 days'),
    (4, 'devon.kline@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '1998-11-03 00:00:00+00', 'dkline', 'Devon Kline', NULL, 240, 12, 2, 10, 'user', NOW() - INTERVAL '75 days'),
    (5, 'sora.takahashi@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '2002-06-30 00:00:00+00', 'stakahashi', 'Sora Takahashi', 'https://cdn.example.com/avatars/sora.png', 495, 20, 2, 18, 'user', NOW() - INTERVAL '60 days'),
    (6, 'liam.oconnor@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '2000-09-19 00:00:00+00', 'loconnor', 'Liam O''Connor', NULL, -15, 5, 1, 4, 'user', NOW() - INTERVAL '30 days');


-- ============================================================================
-- 2. COMMUNITIES & RULES
-- ============================================================================
INSERT INTO communities (
    community_id, creator_id, name, description, category, visibility,
    weekly_visitors, weekly_contributions, rules, created_at
) VALUES
    (1, 2, 'Deadlock', 'Competitive strategy, hero builds, patch notes, and lane theory for Deadlock.', 'Gaming', 'public', 14820, 940, 'Be respectful in match critiques. Tag unreleased datamines as spoilers.', NOW() - INTERVAL '135 days'),
    (2, 3, 'ClairObscur', 'Discussion, lore analysis, and combat builds for Clair Obscur: Expedition 33.', 'Gaming', 'public', 8340, 512, 'Use spoiler tags for Act II and Act III story beats.', NOW() - INTERVAL '105 days'),
    (3, 1, 'GameOfThrones', 'A Song of Ice and Fire books, television series lore, and Westerosi history.', 'Television', 'public', 22150, 1310, 'Clearly distinguish book spoilers from show discussions.', NOW() - INTERVAL '170 days'),
    (4, 2, 'SystemsLab', 'Private engineering group for distributed systems architecture and kernel benchmarks.', 'Technology', 'private', 145, 38, 'No proprietary benchmark leaks. Keep discussions strictly technical.', NOW() - INTERVAL '90 days'),
    (5, 3, 'bookworms', 'Book club discussions, reading challenges, literary fiction, sci-fi/fantasy recommendations, and annotations.', 'Books & Literature', 'public', 6490, 415, 'Mark plot twists with the Spoiler bitmask. No pirated ebook links.', NOW() - INTERVAL '80 days');

INSERT INTO community_rules (
    rule_id, community_id, title, description, "position", created_at, updated_at
) VALUES
    (1, 1, 'No Harassment or Match Witch-Hunting', 'Do not post player IDs or match logs to target or harass individuals.', 1, NOW() - INTERVAL '130 days', NULL),
    (2, 1, 'Tag Datamines & Leaks', 'Any unannounced hero changes or map assets must carry the Spoiler bitmask.', 2, NOW() - INTERVAL '130 days', NULL),
    (3, 2, 'Protect Late-Game Story Beats', 'Keep major plot twists out of post titles and apply the Spoiler tag.', 1, NOW() - INTERVAL '100 days', NOW() - INTERVAL '40 days'),
    (4, 2, 'Credit Fan Art & Cosplay', 'Include the original artist handle in the title or body when sharing artwork.', 2, NOW() - INTERVAL '100 days', NULL),
    (5, 3, 'Civil House Debates', 'Debate character arcs and theories without personal attacks against other members.', 1, NOW() - INTERVAL '165 days', NULL),
    (6, 4, 'Sanitize Internal Logs', 'Strip hostnames, credentials, and internal IP addresses before posting traces.', 1, NOW() - INTERVAL '85 days', NULL),
    (7, 5, 'Tag Ending Spoilers', 'Any post discussing final-act twists or endings must use the Spoiler bitmask.', 1, NOW() - INTERVAL '78 days', NULL),
    (8, 5, 'No Piracy or Shadow-Library Links', 'Do not share unauthorized PDF/EPUB downloads; link to official publishers or libraries.', 2, NOW() - INTERVAL '78 days', NULL);


-- ============================================================================
-- 3. COMMUNITY MEMBERS & JOIN REQUESTS
-- ============================================================================
INSERT INTO community_members (user_id, community_id, role, joined_at) VALUES
    (2, 1, 'moderator', NOW() - INTERVAL '135 days'),
    (3, 1, 'member', NOW() - INTERVAL '120 days'),
    (4, 1, 'member', NOW() - INTERVAL '70 days'),
    (6, 1, 'member', NOW() - INTERVAL '25 days'),
    (3, 2, 'moderator', NOW() - INTERVAL '105 days'),
    (2, 2, 'member', NOW() - INTERVAL '95 days'),
    (5, 2, 'member', NOW() - INTERVAL '55 days'),
    (1, 3, 'moderator', NOW() - INTERVAL '170 days'),
    (4, 3, 'member', NOW() - INTERVAL '65 days'),
    (5, 3, 'member', NOW() - INTERVAL '50 days'),
    (2, 4, 'moderator', NOW() - INTERVAL '90 days'),
    (1, 4, 'member', NOW() - INTERVAL '88 days'),
    (3, 5, 'moderator', NOW() - INTERVAL '80 days'),
    (4, 5, 'member', NOW() - INTERVAL '60 days'),
    (5, 5, 'member', NOW() - INTERVAL '45 days');

-- Pending requests for private community (community_id = 4: SystemsLab)
INSERT INTO community_join_requests (user_id, community_id, requested_at) VALUES
    (3, 4, NOW() - INTERVAL '2 days'),
    (5, 4, NOW() - INTERVAL '6 hours');


-- ============================================================================
-- 4. POSTS & COMMENTS
-- ============================================================================
-- Tag bitmask convention (0..7): 1 = Spoiler, 2 = Brand affiliate, 4 = NSFW
INSERT INTO posts (
    post_id, author_id, community_id, title, flair, tag, body, image, video,
    upvotes, downvotes, is_removed, date_of_publish, updated_at,
    last_comment_id, comment_count, thread_count
) VALUES
    (1, 2, 1, 'Spirit Urn macro rotations after the latest soul-sharing patch', 'Strategy', 0,
     'Running the urn at 10:00 now gives a noticeable teamwide spike if your duo lane shoves wave first and rotates through mid.',
     NULL, NULL, 184, 9, FALSE, NOW() - INTERVAL '5 days', NOW() - INTERVAL '4 days', 3, 3, 2),
    (2, 3, 2, 'Act II Monolith boss parry timings and Pictos synergy breakdown', 'Guide', 1,
     'Spoilers ahead for the Monolith encounter: stacking Lumina points into Energising Parry lets Gustave chain breaks every second turn.',
     'https://cdn.example.com/posts/monolith-build.png', NULL, 246, 4, FALSE, NOW() - INTERVAL '4 days', NULL, 2, 2, 1),
    (3, 4, 3, 'Why the Battle of the Bastards cinematography still holds up', 'Discussion', 0,
     'The single-take sequence in the mud chaos conveys claustrophobia better than almost any large-scale TV battle.',
     NULL, NULL, 312, 18, FALSE, NOW() - INTERVAL '3 days', NULL, 1, 1, 1),
    (4, 5, 2, 'Sponsored: Custom Expedition 33 mechanical keycap set review', 'Merch', 2,
     'Full disclosure: the studio sent over a prototype set for testing. PBT dye-sub legends feel crisp.',
     'https://cdn.example.com/posts/keycaps.jpg', NULL, 67, 14, FALSE, NOW() - INTERVAL '2 days', NULL, 0, 0, 0),
    (5, 6, 1, 'Uninstall the game if you queue solo lane like this [removed]', 'Rant', 0,
     'Targeted flame post naming specific match participants and demanding players report them.',
     NULL, NULL, 2, 41, TRUE, NOW() - INTERVAL '1 day', NOW() - INTERVAL '20 hours', 1, 1, 1),
    (6, 2, 4, 'Zero-copy ring buffer benchmarks on Linux 6.11 io_uring', 'Benchmarks', 0,
     'Comparing registered buffers vs standard splice throughput across 64-byte frames on NVMe.',
     NULL, NULL, 42, 0, FALSE, NOW() - INTERVAL '12 hours', NULL, 0, 0, 0),
    (7, 3, 5, 'December Book Club Pick: The Left Hand of Darkness — Chapters 1–6 Thread', 'Book Club', 0,
     'Share your first impressions of Gethen, Estraven''s political maneuvering, and Le Guin''s worldbuilding without spoiling later chapters.',
     NULL, NULL, 118, 2, FALSE, NOW() - INTERVAL '18 hours', NULL, 1, 1, 1);

-- Composite PK: (post_id, comment_id)
INSERT INTO comments (
    post_id, comment_id, parent_comment_id, thread_id, depth, author_id,
    body, reply_count, is_deleted, is_removed, created_at, updated_at
) VALUES
    (1, 1, NULL, 1, 0, 3, 'Coordinating the mid-bridge smoke before picking up the urn makes it almost impossible for the enemy team to contest.', 1, FALSE, FALSE, NOW() - INTERVAL '4 days 22 hours', NULL),
    (1, 2, 1, 1, 1, 4, 'Agreed, especially if your initiator holds ult until the carrier reaches the drop altar.', 0, FALSE, FALSE, NOW() - INTERVAL '4 days 20 hours', NULL),
    (1, 3, NULL, 3, 0, 5, 'Does the soul split still favor the carrier if three teammates are within 20 meters?', 0, FALSE, FALSE, NOW() - INTERVAL '4 days 15 hours', NULL),
    (2, 1, NULL, 1, 0, 2, 'Thank you for flagging this with the Spoiler tag. The Lumina breakdown saved me three wipes.', 1, FALSE, FALSE, NOW() - INTERVAL '3 days 21 hours', NULL),
    (2, 2, 1, 1, 1, 5, 'Swapping in Cheater Picto for the extra turn makes the phase transition way cleaner too.', 0, FALSE, FALSE, NOW() - INTERVAL '3 days 18 hours', NULL),
    (3, 1, NULL, 1, 0, 6, 'This episode was garbage and anyone who likes it has zero taste in television.', 0, FALSE, FALSE, NOW() - INTERVAL '2 days 12 hours', NULL),
    (5, 1, NULL, 1, 0, 4, 'Naming players like this violates rule 1.', 0, FALSE, FALSE, NOW() - INTERVAL '23 hours', NULL),
    (7, 1, NULL, 1, 0, 5, 'The contrast between Karhide''s court intrigue and Genly Ai''s outsider perspective hooks you immediately.', 0, FALSE, FALSE, NOW() - INTERVAL '15 hours', NULL);


-- ============================================================================
-- 5. VOTES & SESSIONS
-- ============================================================================
INSERT INTO post_votes (user_id, post_id, vote_type) VALUES
    (1, 1, 1),
    (3, 1, 1),
    (4, 1, 1),
    (2, 2, 1),
    (5, 2, 1),
    (1, 3, 1),
    (5, 3, 1),
    (2, 5, -1),
    (3, 5, -1),
    (4, 5, -1),
    (4, 7, 1),
    (5, 7, 1);

INSERT INTO comment_votes (user_id, post_id, comment_id, vote_type) VALUES
    (2, 1, 1, 1),
    (4, 1, 1, 1),
    (3, 1, 2, 1),
    (3, 2, 1, 1),
    (2, 2, 2, 1),
    (4, 3, 1, -1),
    (3, 7, 1, 1);

INSERT INTO session (sid, sess, expire) VALUES
    ('sess_9f8a7b6c5d4e3f2a1b0c', '{"cookie":{"originalMaxAge":86400000,"httpOnly":true,"path":"/"},"userId":2,"role":"user"}', NOW() + INTERVAL '23 hours'),
    ('sess_1a2b3c4d5e6f7a8b9c0d', '{"cookie":{"originalMaxAge":86400000,"httpOnly":true,"path":"/"},"userId":1,"role":"admin"}', NOW() + INTERVAL '20 hours');


-- ============================================================================
-- 6. DIRECT MESSAGING (CHATS)
-- ============================================================================
-- Constraint: user_a < user_b
INSERT INTO chats (chat_id, user_a, user_b, created_at) VALUES
    (1, 2, 3, NOW() - INTERVAL '10 days'),
    (2, 1, 2, NOW() - INTERVAL '5 days');

INSERT INTO chat_messages (message_id, chat_id, sender_id, body, created_at) VALUES
    (1, 1, 2, 'Hey Elena, are we cross-promoting the Expedition 33 guide on the weekend?', NOW() - INTERVAL '10 days'),
    (2, 1, 3, 'Yes! Just finished polishing the Act II parry section so it is good to go.', NOW() - INTERVAL '9 days 23 hours'),
    (3, 2, 1, 'Thanks for cleaning up the witch-hunt thread in r/Deadlock quickly.', NOW() - INTERVAL '20 hours'),
    (4, 2, 2, 'No problem, logged the moderation action and suspension record as well.', NOW() - INTERVAL '19 hours 50 minutes');


-- ============================================================================
-- 7. TOPICS & POST CLASSIFICATIONS
-- ============================================================================
INSERT INTO topics (topic_id, name, description, is_active, created_at) VALUES
    (1, 'Competitive Gaming', 'Esports, hero shooters, MOBA mechanics, and balance patches.', TRUE, NOW() - INTERVAL '150 days'),
    (2, 'RPG & Narrative Games', 'Turn-based RPGs, character builds, and story analysis.', TRUE, NOW() - INTERVAL '150 days'),
    (3, 'TV & Film Critique', 'Cinematography, screenwriting, and television series discussions.', TRUE, NOW() - INTERVAL '150 days'),
    (4, 'Systems Engineering', 'Operating systems, networking, kernel I/O, and performance.', TRUE, NOW() - INTERVAL '120 days'),
    (5, 'Books & Literature', 'Novels, speculative fiction, reading clubs, and literary analysis.', TRUE, NOW() - INTERVAL '80 days');

INSERT INTO post_topic_classifications (
    post_id, classification_status, model_name, source_hash,
    classified_at, error_message, updated_at
) VALUES
    (1, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f601', NOW() - INTERVAL '4 days 23 hours', NULL, NOW() - INTERVAL '4 days 23 hours'),
    (2, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f602', NOW() - INTERVAL '3 days 23 hours', NULL, NOW() - INTERVAL '3 days 23 hours'),
    (3, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f603', NOW() - INTERVAL '2 days 23 hours', NULL, NOW() - INTERVAL '2 days 23 hours'),
    (4, 'failed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f604', NULL, 'Upstream embedding service timeout after 5000ms', NOW() - INTERVAL '1 day 23 hours'),
    (6, 'pending', NULL, 'sha256:a1b2c3d4e5f606', NULL, NULL, NOW() - INTERVAL '12 hours'),
    (7, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f607', NOW() - INTERVAL '17 hours', NULL, NOW() - INTERVAL '17 hours');

INSERT INTO post_topics (post_id, topic_id, confidence, created_at) VALUES
    (1, 1, 0.964, NOW() - INTERVAL '4 days 23 hours'),
    (2, 2, 0.981, NOW() - INTERVAL '3 days 23 hours'),
    (2, 1, 0.412, NOW() - INTERVAL '3 days 23 hours'),
    (3, 3, 0.955, NOW() - INTERVAL '2 days 23 hours'),
    (7, 5, 0.989, NOW() - INTERVAL '17 hours');


-- ============================================================================
-- 8. MODERATION REGULATIONS, REPORTS, SUSPENSIONS, ACTIONS & APPEALS
-- ============================================================================
INSERT INTO regulation_categories (
    category_id, name, description, is_active, created_at, updated_at
) VALUES
    (1, 'Harassment & Targeted Abuse', 'Rules prohibiting personal attacks, brigading, doxxing, and witch-hunting.', TRUE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '60 days'),
    (2, 'Spoiler & Content Labeling', 'Rules requiring accurate spoiler, NSFW, and commercial affiliation disclosures.', TRUE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '90 days'),
    (3, 'Spam & Malicious Links', 'Rules prohibiting unsolicited advertising, phishing, and automated spam.', TRUE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '180 days');

-- Only one active version per category (uq_active_regulation_version)
INSERT INTO moderation_regulations (
    regulation_id, category_id, title, rule_text, severity,
    version, is_active, effective_from, created_at
) VALUES
    (1, 1, 'No Targeted Harassment (v1)', 'Users must not direct insults or harassment at other community members.', 'high', 1, FALSE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '180 days'),
    (2, 1, 'No Targeted Harassment or Witch-Hunting (v2)', 'Users must not target individuals with personal abuse, share private identifiers, or organize in-game/on-platform witch-hunts.', 'high', 2, TRUE, NOW() - INTERVAL '60 days', NOW() - INTERVAL '60 days'),
    (3, 2, 'Mandatory Spoiler & Disclosure Flags', 'Posts revealing major narrative twists or featuring sponsored merchandise must set the corresponding bitmask flags.', 'low', 1, TRUE, NOW() - INTERVAL '90 days', NOW() - INTERVAL '90 days'),
    (4, 3, 'No Unsolicited Commercial Spam', 'Repetitive promotional links or deceptive affiliate posts without context are prohibited.', 'medium', 1, TRUE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '180 days');

-- Reports:
-- Report 1: Post 5 (targeted flame/witch-hunt) -> violation_found & action_taken (7-day suspension)
-- Report 2: Comment (3, 1) (rude comment on TV episode, no personal attack) -> no_violation / dismissed
-- Report 3: Post 4 (sponsored keycap post, already tagged with bit 2 = Brand affiliate) -> submitted
INSERT INTO reports (
    report_id, reporter_id, community_id, post_id, comment_id,
    target_type, reason, status, created_at, updated_at
) VALUES
    (1, 4, 1, 5, NULL, 'post', 'Author is witch-hunting specific players from their match and telling people to mass-report them.', 'action_taken', NOW() - INTERVAL '22 hours', NOW() - INTERVAL '20 hours'),
    (2, 5, 3, 3, 1, 'comment', 'Hostile tone toward people who enjoyed the episode.', 'dismissed', NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day 22 hours'),
    (3, 3, 2, 4, NULL, 'post', 'Looks like a sponsored post, checking if disclosure rules are met.', 'submitted', NOW() - INTERVAL '10 hours', NOW() - INTERVAL '10 hours');

-- AI Evaluations (at most 1 per report)
INSERT INTO report_evaluations (
    evaluation_id, report_id, finding, regulation_findings, evidence,
    explanation, confidence, model_name, created_at
) VALUES
    (1, 1, 'violation',
     '[{"regulation_id": 2, "version": 2, "matched": true, "severity": "high"}]'::JSONB,
     '[{"field": "body", "excerpt": "naming specific match participants and demanding players report them"}]'::JSONB,
     'The post explicitly identifies individual players and incites targeted reporting, violating Regulation 2 (v2).',
     0.972, 'mod-eval-gpt-2026', NOW() - INTERVAL '21 hours 55 minutes'),
    (2, 2, 'no_violation',
     '[{"regulation_id": 2, "version": 2, "matched": false, "severity": "high"}]'::JSONB,
     '[{"field": "body", "excerpt": "This episode was garbage and anyone who likes it has zero taste in television."}]'::JSONB,
     'While abrasive, the comment criticizes a television episode rather than targeting a specific user.',
     0.895, 'mod-eval-gpt-2026', NOW() - INTERVAL '1 day 23 hours');

-- Suspensions (linked to Report 1)
INSERT INTO user_suspensions (
    suspension_id, user_id, community_id, report_id, suspension_type,
    reason, start_date, end_date, status, created_by, created_at
) VALUES
    (1, 6, 1, 1, 'temporary',
     '7-day community suspension for witch-hunting and inciting targeted reports in r/Deadlock.',
     NOW() - INTERVAL '20 hours', NOW() + INTERVAL '6 days 4 hours', 'active', 2, NOW() - INTERVAL '20 hours');

-- Moderation Actions (XOR: either report_id or appeal_id is set)
INSERT INTO moderation_actions (
    action_id, report_id, appeal_id, moderator_id, suspension_id,
    action_type, decision_reason, created_at
) VALUES
    (1, 1, NULL, 2, 1, 'temporary_suspension', 'Removed post 5 and issued a 7-day suspension per Regulation 2.', NOW() - INTERVAL '20 hours'),
    (2, 2, NULL, 1, NULL, 'dismiss_report', 'Harsh opinion on a TV show, does not cross into personal harassment.', NOW() - INTERVAL '1 day 22 hours');

-- Appeals (User 6 appeals Suspension 1 / Report 1)
INSERT INTO appeals (
    appeal_id, report_id, suspension_id, user_id, appeal_text,
    status, created_at, resolved_at
) VALUES
    (1, 1, 1, 6, 'I was frustrated after a ranked match and deleted the player names in my head—didn''t realize naming them broke the rule. I won''t do it again.', 'under_review', NOW() - INTERVAL '14 hours', NULL);

-- AI Reassessment for Appeal 1
INSERT INTO appeal_evaluations (
    evaluation_id, appeal_id, findings, history_review, recommendation,
    explanation, confidence, model_name, created_at
) VALUES
    (1, 1,
     '{"acknowledges_rule": true, "policy_violation_confirmed": true}'::JSONB,
     '{"prior_suspensions": 0, "account_age_days": 30}'::JSONB,
     'uphold',
     'The original post clearly violated the anti-witch-hunting rule. Although this is the user''s first infraction, a 7-day temporary suspension is proportionate.',
     0.880, 'mod-appeal-eval-2026', NOW() - INTERVAL '13 hours 50 minutes');


-- ============================================================================
-- 9. RESET SEQUENCES TO MATCH EXPLICIT IDS
-- ============================================================================
SELECT setval('users_user_id_seq', (SELECT COALESCE(MAX(user_id), 1) FROM users));
SELECT setval('communities_community_id_seq', (SELECT COALESCE(MAX(community_id), 1) FROM communities));
SELECT setval('community_rules_rule_id_seq', (SELECT COALESCE(MAX(rule_id), 1) FROM community_rules));
SELECT setval('posts_post_id_seq', (SELECT COALESCE(MAX(post_id), 1) FROM posts));
SELECT setval('chats_chat_id_seq', (SELECT COALESCE(MAX(chat_id), 1) FROM chats));
SELECT setval('chat_messages_message_id_seq', (SELECT COALESCE(MAX(message_id), 1) FROM chat_messages));
SELECT setval('topics_topic_id_seq', (SELECT COALESCE(MAX(topic_id), 1) FROM topics));
SELECT setval('regulation_categories_category_id_seq', (SELECT COALESCE(MAX(category_id), 1) FROM regulation_categories));
SELECT setval('moderation_regulations_regulation_id_seq', (SELECT COALESCE(MAX(regulation_id), 1) FROM moderation_regulations));
SELECT setval('reports_report_id_seq', (SELECT COALESCE(MAX(report_id), 1) FROM reports));
SELECT setval('report_evaluations_evaluation_id_seq', (SELECT COALESCE(MAX(evaluation_id), 1) FROM report_evaluations));
SELECT setval('user_suspensions_suspension_id_seq', (SELECT COALESCE(MAX(suspension_id), 1) FROM user_suspensions));
SELECT setval('moderation_actions_action_id_seq', (SELECT COALESCE(MAX(action_id), 1) FROM moderation_actions));
SELECT setval('appeals_appeal_id_seq', (SELECT COALESCE(MAX(appeal_id), 1) FROM appeals));
SELECT setval('appeal_evaluations_evaluation_id_seq', (SELECT COALESCE(MAX(evaluation_id), 1) FROM appeal_evaluations));

COMMIT;
