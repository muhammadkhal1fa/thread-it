-- Adds the scope column to user_suspensions (schema.sql already has it for fresh databases).
-- 'community' = made by a community moderator, only blocks the user in that community
-- 'platform'  = made by a platform admin, blocks the user everywhere
-- Existing suspensions all become 'community', which matches how they were made.

BEGIN;

ALTER TABLE user_suspensions
    ADD COLUMN IF NOT EXISTS scope VARCHAR(20) NOT NULL DEFAULT 'community'
        CHECK (scope IN ('community', 'platform'));

COMMIT;
