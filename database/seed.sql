BEGIN;

-- ============================================================================
-- 1. USERS
-- ============================================================================
-- Passwords below are bcrypt hashes for 'Password123!'
INSERT INTO users (
    user_id, email, password_hash, dob, username, displayname, pfp,
    karma, contributions, posts, comments, role, created_at
) VALUES
    -- Original users
    (1, 'admin@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '1995-04-12 00:00:00+00', 'sys_admin', 'Platform Admin', 'https://cdn.example.com/avatars/admin.png', 1420, 48, 6, 42, 'admin', NOW() - INTERVAL '180 days'),
    (2, 'marcus.vance@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '1999-08-23 00:00:00+00', 'mvance', 'Marcus Vance', 'https://cdn.example.com/avatars/mvance.png', 865, 31, 4, 27, 'user', NOW() - INTERVAL '140 days'),
    (3, 'elena.rostova@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '2001-01-15 00:00:00+00', 'erostova', 'Elena Rostova', 'https://cdn.example.com/avatars/erostova.png', 610, 23, 4, 19, 'user', NOW() - INTERVAL '110 days'),
    (4, 'devon.kline@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '1998-11-03 00:00:00+00', 'dkline', 'Devon Kline', NULL, 240, 12, 2, 10, 'user', NOW() - INTERVAL '75 days'),
    (5, 'sora.takahashi@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '2002-06-30 00:00:00+00', 'stakahashi', 'Sora Takahashi', 'https://cdn.example.com/avatars/sora.png', 495, 20, 2, 18, 'user', NOW() - INTERVAL '60 days'),
    (6, 'liam.oconnor@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '2000-09-19 00:00:00+00', 'loconnor', 'Liam O''Connor', NULL, -15, 5, 1, 4, 'user', NOW() - INTERVAL '30 days'),
    -- New users
    (7, 'nadia.mansour@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '2001-05-14 00:00:00+00', 'nmansour', 'Nadia Mansour', 'https://cdn.example.com/avatars/nadia.png', 730, 29, 5, 24, 'user', NOW() - INTERVAL '95 days'),
    (8, 'tariq.haddad@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '1997-02-28 00:00:00+00', 'thaddad', 'Tariq Haddad', 'https://cdn.example.com/avatars/tariq.png', 540, 18, 3, 15, 'user', NOW() - INTERVAL '85 days'),
    (9, 'maya.chen@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '2000-12-09 00:00:00+00', 'mchen', 'Maya Chen', 'https://cdn.example.com/avatars/maya.png', 910, 36, 6, 30, 'user', NOW() - INTERVAL '120 days'),
    (10, 'lucas.meyer@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '1996-07-17 00:00:00+00', 'lmeyer', 'Lucas Meyer', NULL, 315, 14, 2, 12, 'user', NOW() - INTERVAL '50 days'),
    (11, 'chloe.bennett@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '2003-03-22 00:00:00+00', 'cbennett', 'Chloe Bennett', 'https://cdn.example.com/avatars/chloe.png', 420, 19, 3, 16, 'user', NOW() - INTERVAL '42 days'),
    (12, 'omar.farouk@forum.dev', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '1999-10-05 00:00:00+00', 'ofarouk', 'Omar Farouk', 'https://cdn.example.com/avatars/omar.png', 180, 9, 2, 7, 'user', NOW() - INTERVAL '20 days');


-- ============================================================================
-- 2. COMMUNITIES & RULES
-- ============================================================================
INSERT INTO communities (
    community_id, creator_id, name, description, category, visibility,
    weekly_visitors, weekly_contributions, rules, image, banner_image, created_at
) VALUES
    -- Original communities
    (1, 2, 'Deadlock', 'Competitive strategy, hero builds, patch notes, and lane theory for Deadlock.', 'Gaming', 'public', 14820, 940, 'Be respectful in match critiques. Tag unreleased datamines as spoilers.', NULL, NULL, NOW() - INTERVAL '135 days'),
    (2, 3, 'ClairObscur', 'Discussion, lore analysis, and combat builds for Clair Obscur: Expedition 33.', 'Gaming', 'public', 8340, 512, 'Use spoiler tags for Act II and Act III story beats.', NULL, NULL, NOW() - INTERVAL '105 days'),
    (3, 1, 'GameOfThrones', 'A Song of Ice and Fire books, television series lore, and Westerosi history.', 'Television', 'public', 22150, 1310, 'Clearly distinguish book spoilers from show discussions.', NULL, NULL, NOW() - INTERVAL '170 days'),
    (4, 2, 'SystemsLab', 'Private engineering group for distributed systems architecture and kernel benchmarks.', 'Technology', 'private', 145, 38, 'No proprietary benchmark leaks. Keep discussions strictly technical.', NULL, NULL, NOW() - INTERVAL '90 days'),
    (5, 3, 'bookworms', 'Book club discussions, reading challenges, literary fiction, sci-fi/fantasy recommendations, and annotations.', 'Books & Literature', 'public', 6490, 415, 'Mark plot twists with the Spoiler bitmask. No pirated ebook links.', NULL, NULL, NOW() - INTERVAL '80 days'),
    -- New communities
    (6, 7, 'RoboticsLab', 'Autonomous vehicles, SLAM, sensor fusion, ROS 2, and embedded control systems.', 'Technology', 'public', 5120, 290, 'Include hardware specs or ROS distro when asking for debugging help.', 'https://cdn.example.com/communities/robotics-icon.png', 'https://cdn.example.com/communities/robotics-banner.jpg', NOW() - INTERVAL '72 days'),
    (7, 9, 'IndieDev', 'Devlogs, pixel art, shader tricks, audio design, and postmortems for independent game developers.', 'Gaming', 'public', 11340, 725, 'Feedback threads must include playable builds or clear screenshots. No asset flips.', 'https://cdn.example.com/communities/indiedev-icon.png', 'https://cdn.example.com/communities/indiedev-banner.jpg', NOW() - INTERVAL '65 days'),
    (8, 11, 'Cooking101', 'Weeknight recipes, fermentation, knife skills, and budget meal prep for home cooks.', 'Food & Drink', 'public', 19400, 1180, 'Post the full recipe in the body or top comment when sharing food photos.', 'https://cdn.example.com/communities/cooking-icon.png', 'https://cdn.example.com/communities/cooking-banner.jpg', NOW() - INTERVAL '58 days'),
    (9, 8, 'FilmBuffs', 'Director retrospectives, cinematography breakdowns, festival coverage, and classic cinema.', 'Movies', 'public', 9870, 610, 'Tag recent theatrical releases with the Spoiler bitmask for 30 days.', 'https://cdn.example.com/communities/film-icon.png', 'https://cdn.example.com/communities/film-banner.jpg', NOW() - INTERVAL '52 days'),
    (10, 1, 'ModLounge', 'Private coordination hub for platform admins and community moderators.', 'Meta', 'private', 32, 14, 'Keep moderation escalations confidential within this community.', 'https://cdn.example.com/communities/mod-icon.png', NULL, NOW() - INTERVAL '160 days');

INSERT INTO community_rules (
    rule_id, community_id, title, description, "position", created_at, updated_at
) VALUES
    -- Original rules
    (1, 1, 'No Harassment or Match Witch-Hunting', 'Do not post player IDs or match logs to target or harass individuals.', 1, NOW() - INTERVAL '130 days', NULL),
    (2, 1, 'Tag Datamines & Leaks', 'Any unannounced hero changes or map assets must carry the Spoiler bitmask.', 2, NOW() - INTERVAL '130 days', NULL),
    (3, 2, 'Protect Late-Game Story Beats', 'Keep major plot twists out of post titles and apply the Spoiler tag.', 1, NOW() - INTERVAL '100 days', NOW() - INTERVAL '40 days'),
    (4, 2, 'Credit Fan Art & Cosplay', 'Include the original artist handle in the title or body when sharing artwork.', 2, NOW() - INTERVAL '100 days', NULL),
    (5, 3, 'Civil House Debates', 'Debate character arcs and theories without personal attacks against other members.', 1, NOW() - INTERVAL '165 days', NULL),
    (6, 4, 'Sanitize Internal Logs', 'Strip hostnames, credentials, and internal IP addresses before posting traces.', 1, NOW() - INTERVAL '85 days', NULL),
    (7, 5, 'Tag Ending Spoilers', 'Any post discussing final-act twists or endings must use the Spoiler bitmask.', 1, NOW() - INTERVAL '78 days', NULL),
    (8, 5, 'No Piracy or Shadow-Library Links', 'Do not share unauthorized PDF/EPUB downloads; link to official publishers or libraries.', 2, NOW() - INTERVAL '78 days', NULL),
    -- New rules
    (9, 6, 'Provide Reproducible Context', 'Share your ROS 2 distro, sensor model, and minimal logs when requesting troubleshooting help.', 1, NOW() - INTERVAL '70 days', NULL),
    (10, 6, 'Cite Open-Source Repos & Papers', 'Link original GitHub repositories or arXiv papers when referencing algorithms.', 2, NOW() - INTERVAL '70 days', NULL),
    (11, 7, 'No Low-Effort Self-Promotion', 'Devlogs should explain a technical or design takeaway rather than just dropping a store link.', 1, NOW() - INTERVAL '62 days', NULL),
    (12, 7, 'Disclose Paid Assets & AI Tools', 'Be transparent when showcasing prototypes built with third-party asset packs.', 2, NOW() - INTERVAL '62 days', NULL),
    (13, 8, 'Include Ingredients & Steps', 'Photo posts must include a written recipe in the post body or first comment.', 1, NOW() - INTERVAL '55 days', NULL),
    (14, 9, '30-Day Theatrical Spoiler Window', 'Use the Spoiler bitmask for any film released within the past 30 days.', 1, NOW() - INTERVAL '50 days', NULL),
    (15, 9, 'Substantive Film Critique', 'One-line hot takes without reasoning will be removed to keep discussions thoughtful.', 2, NOW() - INTERVAL '50 days', NULL),
    (16, 10, 'Confidentiality Required', 'Do not screenshot or leak internal moderation discussions outside r/ModLounge.', 1, NOW() - INTERVAL '155 days', NULL);


-- ============================================================================
-- 3. COMMUNITY MEMBERS & JOIN REQUESTS
-- ============================================================================
INSERT INTO community_members (user_id, community_id, role, joined_at) VALUES
    -- Original memberships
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
    (5, 5, 'member', NOW() - INTERVAL '45 days'),
    -- New memberships
    (7, 6, 'moderator', NOW() - INTERVAL '72 days'),
    (2, 6, 'member', NOW() - INTERVAL '68 days'),
    (8, 6, 'member', NOW() - INTERVAL '60 days'),
    (12, 6, 'member', NOW() - INTERVAL '18 days'),
    (9, 7, 'moderator', NOW() - INTERVAL '65 days'),
    (5, 7, 'member', NOW() - INTERVAL '52 days'),
    (10, 7, 'member', NOW() - INTERVAL '40 days'),
    (12, 7, 'member', NOW() - INTERVAL '15 days'),
    (11, 8, 'moderator', NOW() - INTERVAL '58 days'),
    (3, 8, 'member', NOW() - INTERVAL '50 days'),
    (9, 8, 'member', NOW() - INTERVAL '44 days'),
    (10, 8, 'member', NOW() - INTERVAL '30 days'),
    (8, 9, 'moderator', NOW() - INTERVAL '52 days'),
    (4, 9, 'member', NOW() - INTERVAL '45 days'),
    (11, 9, 'member', NOW() - INTERVAL '35 days'),
    (1, 10, 'moderator', NOW() - INTERVAL '160 days'),
    (2, 10, 'member', NOW() - INTERVAL '130 days'),
    (3, 10, 'member', NOW() - INTERVAL '100 days'),
    (7, 10, 'member', NOW() - INTERVAL '70 days'),
    (9, 10, 'member', NOW() - INTERVAL '60 days'),
    (8, 1, 'member', NOW() - INTERVAL '40 days'),
    (7, 4, 'member', NOW() - INTERVAL '55 days'),
    (11, 5, 'member', NOW() - INTERVAL '38 days');

-- Pending requests for private communities (4: SystemsLab, 10: ModLounge)
INSERT INTO community_join_requests (user_id, community_id, requested_at) VALUES
    -- Original requests
    (3, 4, NOW() - INTERVAL '2 days'),
    (5, 4, NOW() - INTERVAL '6 hours'),
    -- New requests
    (12, 4, NOW() - INTERVAL '1 day 4 hours'),
    (11, 10, NOW() - INTERVAL '3 hours');


-- ============================================================================
-- 4. POSTS & COMMENTS
-- ============================================================================
-- Tag bitmask convention (0..7): 1 = Spoiler, 2 = Brand affiliate, 4 = NSFW
INSERT INTO posts (
    post_id, author_id, community_id, title, flair, tag, body, image, video,
    upvotes, downvotes, is_removed, date_of_publish, updated_at,
    last_comment_id, comment_count, thread_count
) VALUES
    -- Original posts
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
     NULL, NULL, 118, 2, FALSE, NOW() - INTERVAL '18 hours', NULL, 1, 1, 1),
    -- New posts
    (8, 7, 6, 'Tuning EKF-SLAM process noise Q vs measurement noise R on noisy LiDAR', 'SLAM', 0,
     'When our wheel odometry slips on wet asphalt, inflating Q_theta stabilizes heading drift without making the cone landmarks jittery.',
     'https://cdn.example.com/posts/ekf-covariance.png', NULL, 154, 3, FALSE, NOW() - INTERVAL '6 days', NOW() - INTERVAL '5 days 12 hours', 3, 3, 1),
    (9, 12, 6, 'ROS 2 Humble DDS discovery issues over Docker bridge networks', 'Help', 0,
     'Nodes inside our Jetson container cannot see topics published on the host unless we switch to CycloneDDS with a custom peer list. Any cleaner fix?',
     NULL, NULL, 78, 1, FALSE, NOW() - INTERVAL '2 days 8 hours', NULL, 2, 2, 2),
    (10, 9, 7, 'Devlog #4: Fake volumetric underwater fog using a 2-pass post-process shader', 'Devlog', 0,
     'Got our retro deep-sea roguelike running at a locked 120 FPS on integrated graphics by snapping depth fog to a 16-color palette.',
     NULL, 'https://cdn.example.com/posts/underwater-shader.mp4', 289, 5, FALSE, NOW() - INTERVAL '3 days 14 hours', NULL, 3, 3, 2),
    (11, 10, 7, 'Why I switched from procedural chiptune to layered foley + sfxr', 'Audio', 0,
     'Blending a tiny bit of real water-drop foley under retro 8-bit hit sounds made combat feedback feel twice as punchy.',
     NULL, NULL, 134, 4, FALSE, NOW() - INTERVAL '1 day 16 hours', NULL, 1, 1, 1),
    (12, 11, 8, 'Crispy roasted chickpeas and tahini bowls in under 25 minutes', 'Recipe', 0,
     'Dry the chickpeas thoroughly with a towel before tossing with olive oil, smoked paprika, cumin, and salt. Bake at 220C for 20 minutes.',
     'https://cdn.example.com/posts/chickpea-bowl.jpg', NULL, 412, 7, FALSE, NOW() - INTERVAL '4 days 6 hours', NULL, 2, 2, 1),
    (13, 9, 8, 'First attempt at 72-hour cold-fermented sourdough focaccia', 'Baking', 0,
     '80% hydration dough with rosemary and flaky sea salt. The crumb finally opened up after I stopped over-folding.',
     'https://cdn.example.com/posts/focaccia.jpg', NULL, 275, 3, FALSE, NOW() - INTERVAL '20 hours', NULL, 2, 2, 1),
    (14, 8, 9, 'How Denis Villeneuve uses scale and sound design to build dread', 'Analysis', 0,
     'From Sicario''s border crossing to Arrival''s heptapod chamber, the low-frequency drone does half the storytelling before a single line is spoken.',
     NULL, NULL, 198, 11, FALSE, NOW() - INTERVAL '3 days 4 hours', NULL, 2, 2, 1),
    (15, 11, 9, 'Ending breakdown of this week''s sci-fi thriller release (Spoilers)', 'Discussion', 1,
     'The final shot in the observatory reframes every conversation from the first act. Did anyone else catch the reflection in the glass?',
     NULL, NULL, 94, 6, FALSE, NOW() - INTERVAL '16 hours', NULL, 1, 1, 1),
    (16, 8, 1, 'Mid-boss steal timings and Lash verticality setups', 'Clips', 0,
     'If you grapple off the upper archway right as the crystal drops below 25%, you can land Ground Strike before the enemy team reacts.',
     NULL, 'https://cdn.example.com/posts/lash-steal.mp4', 221, 8, FALSE, NOW() - INTERVAL '1 day 5 hours', NULL, 2, 2, 1),
    (17, 10, 5, 'Looking for hard sci-fi novels with realistic orbital mechanics', 'Recommendations', 0,
     'Loved The Expanse and Seveneves. Hoping for something that treats delta-v budgets and communications lag seriously.',
     NULL, NULL, 86, 2, FALSE, NOW() - INTERVAL '2 days 19 hours', NULL, 2, 2, 2),
    (18, 6, 7, 'Check out my free crypto-mining game booster [removed]', 'Tools', 0,
     'Suspicious external executable link promising 200% FPS gains in indie games.',
     NULL, NULL, 0, 29, TRUE, NOW() - INTERVAL '8 hours', NOW() - INTERVAL '7 hours', 1, 1, 1);

-- Composite PK: (post_id, comment_id)
INSERT INTO comments (
    post_id, comment_id, parent_comment_id, thread_id, depth, author_id,
    body, reply_count, is_deleted, is_removed, created_at, updated_at
) VALUES
    -- Original comments
    (1, 1, NULL, 1, 0, 3, 'Coordinating the mid-bridge smoke before picking up the urn makes it almost impossible for the enemy team to contest.', 1, FALSE, FALSE, NOW() - INTERVAL '4 days 22 hours', NULL),
    (1, 2, 1, 1, 1, 4, 'Agreed, especially if your initiator holds ult until the carrier reaches the drop altar.', 0, FALSE, FALSE, NOW() - INTERVAL '4 days 20 hours', NULL),
    (1, 3, NULL, 3, 0, 5, 'Does the soul split still favor the carrier if three teammates are within 20 meters?', 0, FALSE, FALSE, NOW() - INTERVAL '4 days 15 hours', NULL),
    (2, 1, NULL, 1, 0, 2, 'Thank you for flagging this with the Spoiler tag. The Lumina breakdown saved me three wipes.', 1, FALSE, FALSE, NOW() - INTERVAL '3 days 21 hours', NULL),
    (2, 2, 1, 1, 1, 5, 'Swapping in Cheater Picto for the extra turn makes the phase transition way cleaner too.', 0, FALSE, FALSE, NOW() - INTERVAL '3 days 18 hours', NULL),
    (3, 1, NULL, 1, 0, 6, 'This episode was garbage and anyone who likes it has zero taste in television.', 0, FALSE, FALSE, NOW() - INTERVAL '2 days 12 hours', NULL),
    (5, 1, NULL, 1, 0, 4, 'Naming players like this violates rule 1.', 0, FALSE, FALSE, NOW() - INTERVAL '23 hours', NULL),
    (7, 1, NULL, 1, 0, 5, 'The contrast between Karhide''s court intrigue and Genly Ai''s outsider perspective hooks you immediately.', 0, FALSE, FALSE, NOW() - INTERVAL '15 hours', NULL),
    -- New comments
    (8, 1, NULL, 1, 0, 2, 'Are you using a Mahalanobis distance gate for data association, or nearest-neighbor Euclidean?', 1, FALSE, FALSE, NOW() - INTERVAL '5 days 20 hours', NULL),
    (8, 2, 1, 1, 1, 7, 'Mahalanobis with a chi-squared threshold at 95% confidence. It cut false cone matches by almost half.', 1, FALSE, FALSE, NOW() - INTERVAL '5 days 18 hours', NULL),
    (8, 3, 2, 1, 2, 8, 'That matches our track tests too—especially around tight hairpins where yaw rate spikes.', 0, FALSE, FALSE, NOW() - INTERVAL '5 days 15 hours', NULL),
    (9, 1, NULL, 1, 0, 7, 'Running the container with --net=host and setting ROS_DOMAIN_ID consistently is usually the fastest fix on Jetson.', 0, FALSE, FALSE, NOW() - INTERVAL '2 days 5 hours', NULL),
    (9, 2, NULL, 2, 0, 2, 'Also double-check that multicast isn''t blocked by ufw on the host interface.', 0, FALSE, FALSE, NOW() - INTERVAL '2 days 2 hours', NULL),
    (10, 1, NULL, 1, 0, 5, 'The dithered palette snap looks incredible. Are you doing the dithering in screen space or world space?', 1, FALSE, FALSE, NOW() - INTERVAL '3 days 10 hours', NULL),
    (10, 2, 1, 1, 1, 9, 'Screen space Bayer 4x4 matrix! Keeps the pixel grid crisp even when the camera pans.', 0, FALSE, FALSE, NOW() - INTERVAL '3 days 8 hours', NULL),
    (10, 3, NULL, 3, 0, 12, 'Definitely stealing this idea for our cave lighting pass.', 0, FALSE, FALSE, NOW() - INTERVAL '3 days 4 hours', NULL),
    (11, 1, NULL, 1, 0, 9, 'Adding a subtle low-pass filter to the sfxr layer also removes that harsh piercing edge.', 0, FALSE, FALSE, NOW() - INTERVAL '1 day 12 hours', NULL),
    (12, 1, NULL, 1, 0, 3, 'Just made this for dinner—adding a squeeze of lemon and sumac to the tahini sauce takes it over the top.', 1, FALSE, FALSE, NOW() - INTERVAL '4 days', NULL),
    (12, 2, 1, 1, 1, 11, 'Sumac is a great call, going to add that to the recipe notes!', 0, FALSE, FALSE, NOW() - INTERVAL '3 days 22 hours', NULL),
    (13, 1, NULL, 1, 0, 10, 'That blistered crust looks bakery-level. Did you bake it in a cast-iron skillet or a steel sheet pan?', 1, FALSE, FALSE, NOW() - INTERVAL '18 hours', NULL),
    (13, 2, 1, 1, 1, 9, 'Dark anodized aluminum pan with a generous coat of olive oil underneath.', 0, FALSE, FALSE, NOW() - INTERVAL '16 hours', NULL),
    (14, 1, NULL, 1, 0, 4, 'Roger Deakins'' silhouette work in Sicario paired with Johann Johannsson''s score is unbeatable.', 1, FALSE, FALSE, NOW() - INTERVAL '3 days', NULL),
    (14, 2, 1, 1, 1, 11, '[deleted]', 0, TRUE, FALSE, NOW() - INTERVAL '2 days 20 hours', NOW() - INTERVAL '2 days 18 hours'),
    (15, 1, NULL, 1, 0, 8, 'Yes! The reflection shows the second timeline before the dialogue even confirms it.', 0, FALSE, FALSE, NOW() - INTERVAL '12 hours', NULL),
    (16, 1, NULL, 1, 0, 2, 'Clean timing. Buying Superior Stamina makes escaping out of the pit way more reliable too.', 1, FALSE, FALSE, NOW() - INTERVAL '1 day 2 hours', NULL),
    (16, 2, 1, 1, 1, 8, '100%, without extra air dashes you get caught by Paradox swap every time.', 0, FALSE, FALSE, NOW() - INTERVAL '22 hours', NULL),
    (17, 1, NULL, 1, 0, 3, 'Try Project Hail Mary or Delta-V by Daniel Suarez—both nail the orbital physics.', 0, FALSE, FALSE, NOW() - INTERVAL '2 days 14 hours', NULL),
    (17, 2, NULL, 2, 0, 11, 'Seconding Delta-V, and also check out The Martian if you somehow skipped it.', 0, FALSE, FALSE, NOW() - INTERVAL '2 days 10 hours', NULL),
    (18, 1, NULL, 1, 0, 9, 'Do not download this—reported to moderators for malware/spam.', 0, FALSE, FALSE, NOW() - INTERVAL '7 hours 45 minutes', NULL);


-- ============================================================================
-- 5. VOTES, POST VIEWS & SESSIONS
-- ============================================================================
INSERT INTO post_votes (user_id, post_id, vote_type) VALUES
    -- Original post votes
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
    (5, 7, 1),
    -- New post votes
    (2, 8, 1),
    (8, 8, 1),
    (12, 8, 1),
    (7, 9, 1),
    (2, 9, 1),
    (5, 10, 1),
    (10, 10, 1),
    (12, 10, 1),
    (9, 11, 1),
    (3, 12, 1),
    (9, 12, 1),
    (10, 12, 1),
    (11, 13, 1),
    (10, 13, 1),
    (4, 14, 1),
    (11, 14, 1),
    (8, 15, 1),
    (2, 16, 1),
    (3, 16, 1),
    (3, 17, 1),
    (11, 17, 1),
    (9, 18, -1),
    (10, 18, -1),
    (12, 18, -1);

INSERT INTO comment_votes (user_id, post_id, comment_id, vote_type) VALUES
    -- Original comment votes
    (2, 1, 1, 1),
    (4, 1, 1, 1),
    (3, 1, 2, 1),
    (3, 2, 1, 1),
    (2, 2, 2, 1),
    (4, 3, 1, -1),
    (3, 7, 1, 1),
    -- New comment votes
    (7, 8, 1, 1),
    (2, 8, 2, 1),
    (8, 8, 2, 1),
    (12, 9, 1, 1),
    (9, 10, 1, 1),
    (5, 10, 2, 1),
    (11, 12, 1, 1),
    (9, 13, 1, 1),
    (8, 14, 1, 1),
    (8, 16, 1, 1),
    (10, 17, 1, 1);

INSERT INTO post_views (user_id, post_id, viewed_at) VALUES
    (1, 1, NOW() - INTERVAL '4 days'),
    (2, 8, NOW() - INTERVAL '5 days 21 hours'),
    (2, 16, NOW() - INTERVAL '1 day 3 hours'),
    (3, 1, NOW() - INTERVAL '4 days 23 hours'),
    (3, 12, NOW() - INTERVAL '4 days 1 hour'),
    (3, 17, NOW() - INTERVAL '2 days 15 hours'),
    (4, 14, NOW() - INTERVAL '3 days 1 hour'),
    (5, 10, NOW() - INTERVAL '3 days 11 hours'),
    (7, 8, NOW() - INTERVAL '5 days 19 hours'),
    (7, 9, NOW() - INTERVAL '2 days 6 hours'),
    (8, 8, NOW() - INTERVAL '5 days 16 hours'),
    (8, 15, NOW() - INTERVAL '13 hours'),
    (9, 11, NOW() - INTERVAL '1 day 13 hours'),
    (9, 18, NOW() - INTERVAL '7 hours 50 minutes'),
    (10, 13, NOW() - INTERVAL '19 hours'),
    (11, 12, NOW() - INTERVAL '3 days 23 hours'),
    (12, 10, NOW() - INTERVAL '3 days 5 hours');

INSERT INTO session (sid, sess, expire) VALUES
    ('sess_9f8a7b6c5d4e3f2a1b0c', '{"cookie":{"originalMaxAge":86400000,"httpOnly":true,"path":"/"},"userId":2,"role":"user"}', NOW() + INTERVAL '23 hours'),
    ('sess_1a2b3c4d5e6f7a8b9c0d', '{"cookie":{"originalMaxAge":86400000,"httpOnly":true,"path":"/"},"userId":1,"role":"admin"}', NOW() + INTERVAL '20 hours'),
    ('sess_4e5f6a7b8c9d0e1f2a3b', '{"cookie":{"originalMaxAge":86400000,"httpOnly":true,"path":"/"},"userId":7,"role":"user"}', NOW() + INTERVAL '22 hours');


-- ============================================================================
-- 6. DIRECT MESSAGING (CHATS)
-- ============================================================================
-- Constraint: user_a < user_b
INSERT INTO chats (chat_id, user_a, user_b, created_at) VALUES
    -- Original chats
    (1, 2, 3, NOW() - INTERVAL '10 days'),
    (2, 1, 2, NOW() - INTERVAL '5 days'),
    -- New chats
    (3, 7, 12, NOW() - INTERVAL '3 days'),
    (4, 5, 9, NOW() - INTERVAL '2 days'),
    (5, 8, 11, NOW() - INTERVAL '1 day');

INSERT INTO chat_messages (message_id, chat_id, sender_id, body, created_at) VALUES
    -- Original messages
    (1, 1, 2, 'Hey Elena, are we cross-promoting the Expedition 33 guide on the weekend?', NOW() - INTERVAL '10 days'),
    (2, 1, 3, 'Yes! Just finished polishing the Act II parry section so it is good to go.', NOW() - INTERVAL '9 days 23 hours'),
    (3, 2, 1, 'Thanks for cleaning up the witch-hunt thread in r/Deadlock quickly.', NOW() - INTERVAL '20 hours'),
    (4, 2, 2, 'No problem, logged the moderation action and suspension record as well.', NOW() - INTERVAL '19 hours 50 minutes'),
    -- New messages
    (5, 3, 12, 'Hey Nadia, did you get a chance to test the CycloneDDS XML config on the Jetson?', NOW() - INTERVAL '3 days'),
    (6, 3, 7, 'Yep, switching to host networking solved the multicast drop immediately.', NOW() - INTERVAL '2 days 22 hours'),
    (7, 4, 5, 'Love the underwater shader devlog! Are you planning to open-source the Bayer dither snippet?', NOW() - INTERVAL '2 days'),
    (8, 4, 9, 'Thanks! I will drop a gist link in the next devlog once I clean up the uniforms.', NOW() - INTERVAL '1 day 23 hours'),
    (9, 5, 11, 'Thanks for pinning the spoiler reminder thread in r/FilmBuffs.', NOW() - INTERVAL '1 day'),
    (10, 5, 8, 'Anytime, opening weekend threads always get hectic.', NOW() - INTERVAL '23 hours');


-- ============================================================================
-- 7. TOPICS & POST CLASSIFICATIONS
-- ============================================================================
INSERT INTO topics (topic_id, name, description, is_active, created_at) VALUES
    -- Original topics
    (1, 'Competitive Gaming', 'Esports, hero shooters, MOBA mechanics, and balance patches.', TRUE, NOW() - INTERVAL '150 days'),
    (2, 'RPG & Narrative Games', 'Turn-based RPGs, character builds, and story analysis.', TRUE, NOW() - INTERVAL '150 days'),
    (3, 'TV & Film Critique', 'Cinematography, screenwriting, and television series discussions.', TRUE, NOW() - INTERVAL '150 days'),
    (4, 'Systems Engineering', 'Operating systems, networking, kernel I/O, and performance.', TRUE, NOW() - INTERVAL '120 days'),
    (5, 'Books & Literature', 'Novels, speculative fiction, reading clubs, and literary analysis.', TRUE, NOW() - INTERVAL '80 days'),
    -- New topics
    (6, 'Robotics & Autonomy', 'SLAM, sensor fusion, ROS 2, embedded control, and perception.', TRUE, NOW() - INTERVAL '70 days'),
    (7, 'Game Development', 'Shaders, game engines, indie devlogs, and interactive audio.', TRUE, NOW() - INTERVAL '65 days'),
    (8, 'Culinary Arts', 'Home cooking, baking, fermentation, and nutrition.', TRUE, NOW() - INTERVAL '55 days'),
    (9, 'Cinema & Directing', 'Film theory, sound design, and theatrical release discussions.', TRUE, NOW() - INTERVAL '50 days');

INSERT INTO post_topic_classifications (
    post_id, classification_status, model_name, source_hash,
    classified_at, error_message, updated_at
) VALUES
    -- Original classifications
    (1, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f601', NOW() - INTERVAL '4 days 23 hours', NULL, NOW() - INTERVAL '4 days 23 hours'),
    (2, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f602', NOW() - INTERVAL '3 days 23 hours', NULL, NOW() - INTERVAL '3 days 23 hours'),
    (3, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f603', NOW() - INTERVAL '2 days 23 hours', NULL, NOW() - INTERVAL '2 days 23 hours'),
    (4, 'failed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f604', NULL, 'Upstream embedding service timeout after 5000ms', NOW() - INTERVAL '1 day 23 hours'),
    (6, 'pending', NULL, 'sha256:a1b2c3d4e5f606', NULL, NULL, NOW() - INTERVAL '12 hours'),
    (7, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f607', NOW() - INTERVAL '17 hours', NULL, NOW() - INTERVAL '17 hours'),
    -- New classifications
    (8, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f608', NOW() - INTERVAL '5 days 23 hours', NULL, NOW() - INTERVAL '5 days 23 hours'),
    (9, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f609', NOW() - INTERVAL '2 days 7 hours', NULL, NOW() - INTERVAL '2 days 7 hours'),
    (10, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f610', NOW() - INTERVAL '3 days 13 hours', NULL, NOW() - INTERVAL '3 days 13 hours'),
    (11, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f611', NOW() - INTERVAL '1 day 15 hours', NULL, NOW() - INTERVAL '1 day 15 hours'),
    (12, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f612', NOW() - INTERVAL '4 days 5 hours', NULL, NOW() - INTERVAL '4 days 5 hours'),
    (13, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f613', NOW() - INTERVAL '19 hours', NULL, NOW() - INTERVAL '19 hours'),
    (14, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f614', NOW() - INTERVAL '3 days 3 hours', NULL, NOW() - INTERVAL '3 days 3 hours'),
    (15, 'pending', NULL, 'sha256:a1b2c3d4e5f615', NULL, NULL, NOW() - INTERVAL '15 hours'),
    (16, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f616', NOW() - INTERVAL '1 day 4 hours', NULL, NOW() - INTERVAL '1 day 4 hours'),
    (17, 'completed', 'topic-classifier-v2.1', 'sha256:a1b2c3d4e5f617', NOW() - INTERVAL '2 days 18 hours', NULL, NOW() - INTERVAL '2 days 18 hours');

INSERT INTO post_topics (post_id, topic_id, confidence, created_at) VALUES
    -- Original post topics
    (1, 1, 0.964, NOW() - INTERVAL '4 days 23 hours'),
    (2, 2, 0.981, NOW() - INTERVAL '3 days 23 hours'),
    (2, 1, 0.412, NOW() - INTERVAL '3 days 23 hours'),
    (3, 3, 0.955, NOW() - INTERVAL '2 days 23 hours'),
    (7, 5, 0.989, NOW() - INTERVAL '17 hours'),
    -- New post topics
    (8, 6, 0.992, NOW() - INTERVAL '5 days 23 hours'),
    (9, 6, 0.941, NOW() - INTERVAL '2 days 7 hours'),
    (9, 4, 0.685, NOW() - INTERVAL '2 days 7 hours'),
    (10, 7, 0.978, NOW() - INTERVAL '3 days 13 hours'),
    (11, 7, 0.934, NOW() - INTERVAL '1 day 15 hours'),
    (12, 8, 0.987, NOW() - INTERVAL '4 days 5 hours'),
    (13, 8, 0.991, NOW() - INTERVAL '19 hours'),
    (14, 9, 0.962, NOW() - INTERVAL '3 days 3 hours'),
    (14, 3, 0.810, NOW() - INTERVAL '3 days 3 hours'),
    (16, 1, 0.973, NOW() - INTERVAL '1 day 4 hours'),
    (17, 5, 0.968, NOW() - INTERVAL '2 days 18 hours');


-- ============================================================================
-- 8. MODERATION REGULATIONS, REPORTS, SUSPENSIONS, ACTIONS & APPEALS
-- ============================================================================
INSERT INTO regulation_categories (
    category_id, name, description, is_active, created_at, updated_at
) VALUES
    -- Original categories
    (1, 'Harassment & Targeted Abuse', 'Rules prohibiting personal attacks, brigading, doxxing, and witch-hunting.', TRUE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '60 days'),
    (2, 'Spoiler & Content Labeling', 'Rules requiring accurate spoiler, NSFW, and commercial affiliation disclosures.', TRUE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '90 days'),
    (3, 'Spam & Malicious Links', 'Rules prohibiting unsolicited advertising, phishing, and automated spam.', TRUE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '180 days'),
    -- New category
    (4, 'Intellectual Property & Plagiarism', 'Rules prohibiting uncredited art theft, piracy links, and stolen codebases.', TRUE, NOW() - INTERVAL '90 days', NOW() - INTERVAL '90 days');

-- Only one active version per category (uq_active_regulation_version)
INSERT INTO moderation_regulations (
    regulation_id, category_id, title, rule_text, severity,
    version, is_active, effective_from, created_at
) VALUES
    -- Original regulations
    (1, 1, 'No Targeted Harassment (v1)', 'Users must not direct insults or harassment at other community members.', 'high', 1, FALSE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '180 days'),
    (2, 1, 'No Targeted Harassment or Witch-Hunting (v2)', 'Users must not target individuals with personal abuse, share private identifiers, or organize in-game/on-platform witch-hunts.', 'high', 2, TRUE, NOW() - INTERVAL '60 days', NOW() - INTERVAL '60 days'),
    (3, 2, 'Mandatory Spoiler & Disclosure Flags', 'Posts revealing major narrative twists or featuring sponsored merchandise must set the corresponding bitmask flags.', 'low', 1, TRUE, NOW() - INTERVAL '90 days', NOW() - INTERVAL '90 days'),
    (4, 3, 'No Unsolicited Commercial Spam', 'Repetitive promotional links or deceptive affiliate posts without context are prohibited.', 'medium', 1, TRUE, NOW() - INTERVAL '180 days', NOW() - INTERVAL '180 days'),
    -- New regulation
    (5, 4, 'No Piracy or Uncredited Asset Theft', 'Users must not distribute pirated media or claim third-party artwork/code as their own.', 'high', 1, TRUE, NOW() - INTERVAL '90 days', NOW() - INTERVAL '90 days');

-- Reports
INSERT INTO reports (
    report_id, reporter_id, community_id, post_id, comment_id,
    target_type, reason, status, created_at, updated_at
) VALUES
    -- Original reports
    (1, 4, 1, 5, NULL, 'post', 'Author is witch-hunting specific players from their match and telling people to mass-report them.', 'action_taken', NOW() - INTERVAL '22 hours', NOW() - INTERVAL '20 hours'),
    (2, 5, 3, 3, 1, 'comment', 'Hostile tone toward people who enjoyed the episode.', 'dismissed', NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day 22 hours'),
    (3, 3, 2, 4, NULL, 'post', 'Looks like a sponsored post, checking if disclosure rules are met.', 'submitted', NOW() - INTERVAL '10 hours', NOW() - INTERVAL '10 hours'),
    -- New reports
    (4, 9, 7, 18, NULL, 'post', 'Malicious executable disguised as a game booster; clear malware/spam.', 'action_taken', NOW() - INTERVAL '7 hours 40 minutes', NOW() - INTERVAL '7 hours'),
    (5, 4, 9, 15, NULL, 'post', 'Post discusses the ending of a brand-new movie—verifying spoiler tag is applied.', 'no_violation', NOW() - INTERVAL '14 hours', NOW() - INTERVAL '13 hours'),
    (6, 12, 6, 8, 3, 'comment', 'Checking if this comment leaks proprietary team telemetry.', 'investigating', NOW() - INTERVAL '5 hours', NOW() - INTERVAL '4 hours');

-- AI Evaluations (at most 1 per report)
INSERT INTO report_evaluations (
    evaluation_id, report_id, finding, regulation_findings, evidence,
    explanation, confidence, model_name, created_at
) VALUES
    -- Original evaluations
    (1, 1, 'violation',
     '[{"regulation_id": 2, "version": 2, "matched": true, "severity": "high"}]'::JSONB,
     '[{"field": "body", "excerpt": "naming specific match participants and demanding players report them"}]'::JSONB,
     'The post explicitly identifies individual players and incites targeted reporting, violating Regulation 2 (v2).',
     0.972, 'mod-eval-gpt-2026', NOW() - INTERVAL '21 hours 55 minutes'),
    (2, 2, 'no_violation',
     '[{"regulation_id": 2, "version": 2, "matched": false, "severity": "high"}]'::JSONB,
     '[{"field": "body", "excerpt": "This episode was garbage and anyone who likes it has zero taste in television."}]'::JSONB,
     'While abrasive, the comment criticizes a television episode rather than targeting a specific user.',
     0.895, 'mod-eval-gpt-2026', NOW() - INTERVAL '1 day 23 hours'),
    -- New evaluations
    (3, 4, 'violation',
     '[{"regulation_id": 4, "version": 1, "matched": true, "severity": "medium"}]'::JSONB,
     '[{"field": "body", "excerpt": "Suspicious external executable link promising 200% FPS gains"}]'::JSONB,
     'The post distributes an unverified executable with deceptive performance claims, violating the spam and malicious links policy.',
     0.991, 'mod-eval-gpt-2026', NOW() - INTERVAL '7 hours 35 minutes'),
    (4, 5, 'no_violation',
     '[{"regulation_id": 3, "version": 1, "matched": false, "severity": "low"}]'::JSONB,
     '[{"field": "tag", "excerpt": "tag=1 (Spoiler bitmask enabled)"}]'::JSONB,
     'The post properly sets the Spoiler bitmask (tag=1) and avoids revealing plot twists in the title.',
     0.960, 'mod-eval-gpt-2026', NOW() - INTERVAL '13 hours 50 minutes');

-- Suspensions
INSERT INTO user_suspensions (
    suspension_id, user_id, community_id, report_id, suspension_type,
    reason, start_date, end_date, status, created_by, created_at
) VALUES
    -- Original suspension
    (1, 6, 1, 1, 'temporary',
     '7-day community suspension for witch-hunting and inciting targeted reports in r/Deadlock.',
     NOW() - INTERVAL '20 hours', NOW() + INTERVAL '6 days 4 hours', 'active', 2, NOW() - INTERVAL '20 hours'),
    -- New suspension
    (2, 6, 7, 4, 'permanent',
     'Permanent ban from r/IndieDev for posting malicious executable links.',
     NOW() - INTERVAL '7 hours', NULL, 'active', 9, NOW() - INTERVAL '7 hours');

-- Moderation Actions (XOR: either report_id or appeal_id is set)
INSERT INTO moderation_actions (
    action_id, report_id, appeal_id, moderator_id, suspension_id,
    action_type, decision_reason, created_at
) VALUES
    -- Original actions
    (1, 1, NULL, 2, 1, 'temporary_suspension', 'Removed post 5 and issued a 7-day suspension per Regulation 2.', NOW() - INTERVAL '20 hours'),
    (2, 2, NULL, 1, NULL, 'dismiss_report', 'Harsh opinion on a TV show, does not cross into personal harassment.', NOW() - INTERVAL '1 day 22 hours'),
    -- New actions
    (3, 4, NULL, 9, 2, 'permanent_suspension', 'Removed post 18 and permanently banned user from r/IndieDev for malware distribution.', NOW() - INTERVAL '7 hours'),
    (4, 5, NULL, 8, NULL, 'no_action', 'Spoiler tag is already properly applied.', NOW() - INTERVAL '13 hours');

-- Appeals
INSERT INTO appeals (
    appeal_id, report_id, suspension_id, user_id, appeal_text,
    status, created_at, resolved_at
) VALUES
    -- Original appeal
    (1, 1, 1, 6, 'I was frustrated after a ranked match and deleted the player names in my head—didn''t realize naming them broke the rule. I won''t do it again.', 'under_review', NOW() - INTERVAL '14 hours', NULL),
    -- New appeal
    (2, 4, 2, 6, 'My account was compromised and someone else posted that link. I have changed my password.', 'submitted', NOW() - INTERVAL '3 hours', NULL);

-- AI Reassessments for Appeals
INSERT INTO appeal_evaluations (
    evaluation_id, appeal_id, findings, history_review, recommendation,
    explanation, confidence, model_name, created_at
) VALUES
    -- Original appeal evaluation
    (1, 1,
     '{"acknowledges_rule": true, "policy_violation_confirmed": true}'::JSONB,
     '{"prior_suspensions": 0, "account_age_days": 30}'::JSONB,
     'uphold',
     'The original post clearly violated the anti-witch-hunting rule. Although this is the user''s first infraction, a 7-day temporary suspension is proportionate.',
     0.880, 'mod-appeal-eval-2026', NOW() - INTERVAL '13 hours 50 minutes'),
    -- New appeal evaluation
    (2, 2,
     '{"claims_compromised_account": true, "policy_violation_confirmed": true}'::JSONB,
     '{"prior_suspensions": 1, "account_age_days": 30}'::JSONB,
     'insufficient_evidence',
     'User claims account compromise, which requires admin session/login verification before considering lifting a malware ban.',
     0.740, 'mod-appeal-eval-2026', NOW() - INTERVAL '2 hours 50 minutes');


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