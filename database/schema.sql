BEGIN;

CREATE EXTENSION IF NOT EXISTS vector;
-- ============================================================================
-- ENUM TYPES
-- ============================================================================

CREATE TYPE community_visibility AS ENUM ('public', 'private');
CREATE TYPE community_role AS ENUM ('member', 'moderator');
CREATE TYPE platform_role AS ENUM ('user', 'admin');


-- ============================================================================
-- CORE TABLES (USERS, COMMUNITIES, POSTS, COMMENTS, VOTES, SESSIONS)
-- ============================================================================

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    dob TIMESTAMPTZ,
    username VARCHAR(50) UNIQUE NOT NULL,
    displayname VARCHAR(100) NOT NULL,
    pfp TEXT,
    karma INT NOT NULL DEFAULT 0,
    contributions INT NOT NULL DEFAULT 0,
    posts INT NOT NULL DEFAULT 0,
    comments INT NOT NULL DEFAULT 0,
    role platform_role NOT NULL DEFAULT 'user',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE communities (
    community_id SERIAL PRIMARY KEY,
    creator_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE RESTRICT,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    category VARCHAR(50),
    visibility community_visibility NOT NULL DEFAULT 'public',
    weekly_visitors INT NOT NULL DEFAULT 0,
    weekly_contributions INT NOT NULL DEFAULT 0,
    rules TEXT,
    image TEXT,
    banner_image TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE community_rules (
    rule_id SERIAL PRIMARY KEY,
    community_id INT NOT NULL
        REFERENCES communities(community_id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    "position" INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE community_members (
    user_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE CASCADE,
    community_id INT NOT NULL
        REFERENCES communities(community_id) ON DELETE CASCADE,
    role community_role NOT NULL DEFAULT 'member',
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, community_id)
);

-- Pending requests to join a private community (deleted once approved or rejected)
CREATE TABLE community_join_requests (
    user_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE CASCADE,
    community_id INT NOT NULL
        REFERENCES communities(community_id) ON DELETE CASCADE,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, community_id)
);

CREATE TABLE posts (
    post_id SERIAL PRIMARY KEY,
    author_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE CASCADE,
    community_id INT
        REFERENCES communities(community_id) ON DELETE CASCADE,
    title VARCHAR(300) NOT NULL,
    flair VARCHAR(100),
    tag SMALLINT NOT NULL DEFAULT 0
        CONSTRAINT posts_tag_mask_check CHECK (tag >= 0 AND tag <= 7),
    body TEXT,
    upvotes INT NOT NULL DEFAULT 0,
    downvotes INT NOT NULL DEFAULT 0,
    is_removed BOOLEAN NOT NULL DEFAULT FALSE,
    date_of_publish TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ,
    last_comment_id INT NOT NULL DEFAULT 0,
    comment_count INT NOT NULL DEFAULT 0,
    thread_count INT NOT NULL DEFAULT 0
);

CREATE TABLE post_media (
    media_id SERIAL PRIMARY KEY,
    post_id INT NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
    kind VARCHAR(5) NOT NULL CHECK (kind IN ('image', 'video')),
    url TEXT NOT NULL,
    position INT NOT NULL,
    UNIQUE (post_id, position)
);

CREATE TABLE comments (
    post_id INT NOT NULL
        REFERENCES posts(post_id) ON DELETE CASCADE,
    comment_id INT NOT NULL,
    parent_comment_id INT,
    thread_id INT NOT NULL,
    depth SMALLINT NOT NULL DEFAULT 0,
    author_id INT
        REFERENCES users(user_id) ON DELETE SET NULL,
    body TEXT NOT NULL,
    reply_count INT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    is_removed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ,
    PRIMARY KEY (post_id, comment_id),
    FOREIGN KEY (post_id, parent_comment_id)
        REFERENCES comments(post_id, comment_id) ON DELETE CASCADE
);

CREATE TABLE post_votes (
    user_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE CASCADE,
    post_id INT NOT NULL
        REFERENCES posts(post_id) ON DELETE CASCADE,
    vote_type SMALLINT NOT NULL CHECK (vote_type IN (-1, 1)),
    PRIMARY KEY (user_id, post_id)
);

CREATE TABLE comment_votes (
    user_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE CASCADE,
    post_id INT NOT NULL,
    comment_id INT NOT NULL,
    vote_type SMALLINT NOT NULL CHECK (vote_type IN (-1, 1)),
    PRIMARY KEY (user_id, post_id, comment_id),
    FOREIGN KEY (post_id, comment_id)
        REFERENCES comments(post_id, comment_id) ON DELETE CASCADE
);

ALTER TABLE post_votes    ADD COLUMN voted_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE comment_votes ADD COLUMN voted_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE session (
    sid VARCHAR PRIMARY KEY,
    sess JSON NOT NULL,
    expire TIMESTAMP NOT NULL
);


-- ============================================================================
-- DIRECT MESSAGING (CHATS)
-- ============================================================================

CREATE TABLE chats (
    chat_id SERIAL PRIMARY KEY,
    user_a INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    user_b INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (user_a < user_b),
    UNIQUE (user_a, user_b)
);

CREATE TABLE chat_messages (
    message_id SERIAL PRIMARY KEY,
    chat_id INT NOT NULL REFERENCES chats(chat_id) ON DELETE CASCADE,
    sender_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_chat
    ON chat_messages(chat_id, message_id);


-- ============================================================================
-- TOPIC CLASSIFICATION & ANALYTICS
-- ============================================================================

CREATE TABLE topics (
    topic_id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_topics_name_lower
    ON topics (LOWER(name));

-- Exactly one classification status row per post.
CREATE TABLE post_topic_classifications (
    post_id INT PRIMARY KEY
        REFERENCES posts(post_id) ON DELETE CASCADE,
    classification_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (classification_status IN ('pending', 'completed', 'failed')),
    model_name VARCHAR(100),
    source_hash VARCHAR(128),
    classified_at TIMESTAMPTZ,
    error_message TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        classification_status <> 'completed'
        OR classified_at IS NOT NULL
    )
);

-- Many-to-many: posts can have multiple topics; topics can label many posts.
CREATE TABLE post_topics (
    post_id INT NOT NULL
        REFERENCES posts(post_id) ON DELETE CASCADE,
    topic_id BIGINT NOT NULL
        REFERENCES topics(topic_id) ON DELETE RESTRICT,
    confidence NUMERIC(4,3)
        CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (post_id, topic_id)
);


-- ============================================================================
-- MODERATION, REGULATIONS, REPORTS, SUSPENSIONS & APPEALS
-- ============================================================================

CREATE TABLE regulation_categories (
    category_id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Individual, versioned rules under each global regulation category.
CREATE TABLE moderation_regulations (
    regulation_id BIGSERIAL PRIMARY KEY,
    category_id BIGINT NOT NULL
        REFERENCES regulation_categories(category_id) ON DELETE RESTRICT,
    title VARCHAR(200) NOT NULL,
    rule_text TEXT NOT NULL,
    severity VARCHAR(20) NOT NULL
        CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    version INT NOT NULL CHECK (version > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (category_id, version)
);

-- At most one active version within each category.
CREATE UNIQUE INDEX uq_active_regulation_version
    ON moderation_regulations(category_id)
    WHERE is_active = TRUE;

-- A report targets either a post or a comment.
-- post_id is always populated. For a comment report, comment_id is also set.
CREATE TABLE reports (
    report_id BIGSERIAL PRIMARY KEY,
    reporter_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE RESTRICT,
    community_id INT NOT NULL
        REFERENCES communities(community_id) ON DELETE RESTRICT,
    post_id INT NOT NULL
        REFERENCES posts(post_id) ON DELETE RESTRICT,
    comment_id INT,
    target_type VARCHAR(10) NOT NULL
        CHECK (target_type IN ('post', 'comment')),
    reason TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'submitted'
        CHECK (
            status IN (
                'submitted',
                'investigating',
                'no_violation',
                'violation_found',
                'action_taken',
                'dismissed'
            )
        ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (post_id, comment_id)
        REFERENCES comments(post_id, comment_id) ON DELETE RESTRICT,

    CHECK (
        (target_type = 'post' AND comment_id IS NULL)
        OR
        (target_type = 'comment' AND comment_id IS NOT NULL)
    )
);

-- Exactly one AI evaluation per report.
CREATE TABLE report_evaluations (
    evaluation_id BIGSERIAL PRIMARY KEY,
    report_id BIGINT NOT NULL UNIQUE
        REFERENCES reports(report_id) ON DELETE RESTRICT,
    finding VARCHAR(30) NOT NULL
        CHECK (finding IN ('violation', 'no_violation', 'uncertain')),
    regulation_findings JSONB NOT NULL DEFAULT '[]'::JSONB,
    evidence JSONB NOT NULL DEFAULT '[]'::JSONB,
    explanation TEXT,
    confidence NUMERIC(4,3)
        CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
    model_name VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Historical suspension records across all communities.
CREATE TABLE user_suspensions (
    suspension_id BIGSERIAL PRIMARY KEY,
    user_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE RESTRICT,
    community_id INT NOT NULL
        REFERENCES communities(community_id) ON DELETE RESTRICT,
    report_id BIGINT NOT NULL UNIQUE
        REFERENCES reports(report_id) ON DELETE RESTRICT,
    suspension_type VARCHAR(20) NOT NULL
        CHECK (suspension_type IN ('temporary', 'permanent')),
    reason TEXT NOT NULL,
    start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_date TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'expired', 'revoked')),
    -- 'community': made by a community moderator, only blocks the user in community_id
    -- 'platform': made by a platform admin, blocks the user in every community
    -- (community_id is still the community where the reported content was)
    scope VARCHAR(20) NOT NULL DEFAULT 'community'
        CHECK (scope IN ('community', 'platform')),
    created_by INT NOT NULL
        REFERENCES users(user_id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        (suspension_type = 'temporary'
            AND end_date IS NOT NULL
            AND end_date > start_date)
        OR
        (suspension_type = 'permanent' AND end_date IS NULL)
    )
);

-- One human decision per report and at most one human decision per appeal.
CREATE TABLE moderation_actions (
    action_id BIGSERIAL PRIMARY KEY,
    report_id BIGINT
        REFERENCES reports(report_id) ON DELETE RESTRICT,
    appeal_id BIGINT,
    moderator_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE RESTRICT,
    suspension_id BIGINT
        REFERENCES user_suspensions(suspension_id) ON DELETE RESTRICT,
    action_type VARCHAR(30) NOT NULL
        CHECK (
            action_type IN (
                'temporary_suspension',
                'permanent_suspension',
                'no_action',
                'dismiss_report',
                'uphold_suspension',
                'revoke_suspension'
            )
        ),
    decision_reason TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        (report_id IS NOT NULL AND appeal_id IS NULL)
        OR
        (report_id IS NULL AND appeal_id IS NOT NULL)
    )
);

CREATE UNIQUE INDEX uq_moderation_action_per_report
    ON moderation_actions(report_id)
    WHERE report_id IS NOT NULL;

CREATE UNIQUE INDEX uq_moderation_action_per_appeal
    ON moderation_actions(appeal_id)
    WHERE appeal_id IS NOT NULL;

-- One appeal per report.
CREATE TABLE appeals (
    appeal_id BIGSERIAL PRIMARY KEY,
    report_id BIGINT NOT NULL UNIQUE
        REFERENCES reports(report_id) ON DELETE RESTRICT,
    suspension_id BIGINT NOT NULL
        REFERENCES user_suspensions(suspension_id) ON DELETE RESTRICT,
    user_id INT NOT NULL
        REFERENCES users(user_id) ON DELETE RESTRICT,
    appeal_text TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'submitted'
        CHECK (
            status IN (
                'submitted',
                'under_review',
                'upheld',
                'overturned',
                'rejected'
            )
        ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

ALTER TABLE moderation_actions
    ADD CONSTRAINT fk_moderation_actions_appeal
    FOREIGN KEY (appeal_id)
    REFERENCES appeals(appeal_id) ON DELETE RESTRICT;

-- Exactly one AI reassessment per appeal.
CREATE TABLE appeal_evaluations (
    evaluation_id BIGSERIAL PRIMARY KEY,
    appeal_id BIGINT NOT NULL UNIQUE
        REFERENCES appeals(appeal_id) ON DELETE RESTRICT,
    findings JSONB NOT NULL DEFAULT '{}'::JSONB,
    history_review JSONB NOT NULL DEFAULT '{}'::JSONB,
    recommendation VARCHAR(30) NOT NULL
        CHECK (
            recommendation IN (
                'uphold',
                'overturn',
                'insufficient_evidence'
            )
        ),
    explanation TEXT NOT NULL,
    confidence NUMERIC(4,3)
        CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
    model_name VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

--Recommender semantic embeddings


ALTER TABLE posts ADD COLUMN IF NOT EXISTS embedding vector(384);


CREATE TABLE IF NOT EXISTS post_views (
  user_id   INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  post_id   INTEGER REFERENCES posts(post_id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, post_id)
);


-- ============================================================================
-- INDEXES
-- ============================================================================

-- Analytics
CREATE INDEX idx_post_topics_topic
    ON post_topics(topic_id);

CREATE INDEX idx_classifications_status
    ON post_topic_classifications(classification_status);

-- Regulations
CREATE INDEX idx_regulations_category
    ON moderation_regulations(category_id);

-- Reports
CREATE INDEX idx_reports_community_status_created
    ON reports(community_id, status, created_at DESC);

CREATE INDEX idx_reports_reporter
    ON reports(reporter_id);

CREATE INDEX idx_reports_post
    ON reports(post_id);

CREATE INDEX idx_reports_comment
    ON reports(post_id, comment_id)
    WHERE comment_id IS NOT NULL;

-- Suspensions
CREATE INDEX idx_user_suspensions_user_created
    ON user_suspensions(user_id, created_at DESC);

CREATE INDEX idx_user_suspensions_user_community
    ON user_suspensions(user_id, community_id, created_at DESC);

CREATE INDEX idx_user_suspensions_community_status
    ON user_suspensions(community_id, status);

CREATE INDEX idx_user_suspensions_created_by
    ON user_suspensions(created_by);

-- Moderator decisions
CREATE INDEX idx_moderation_actions_moderator_created
    ON moderation_actions(moderator_id, created_at DESC);

-- Appeals
CREATE INDEX idx_appeals_user_created
    ON appeals(user_id, created_at DESC);

CREATE INDEX idx_appeals_status_created
    ON appeals(status, created_at DESC);

CREATE INDEX idx_appeals_suspension
    ON appeals(suspension_id);

--embeddings
CREATE INDEX IF NOT EXISTS posts_embedding_idx
    ON posts USING hnsw (embedding vector_cosine_ops);



COMMIT;
