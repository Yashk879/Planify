-- =========================================
-- PLANIFY DATABASE SCHEMA
-- Existing tables are preserved.
-- Safe to run against an existing Planify DB.
-- =========================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    token_version INTEGER NOT NULL DEFAULT 0,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. PLANS
CREATE TABLE IF NOT EXISTS plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title VARCHAR(120) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL CHECK (
        category IN (
            'trip', 'outing', 'movie', 'dinner',
            'sports', 'celebration', 'other'
        )
    ),
    status VARCHAR(20) NOT NULL DEFAULT 'planning'
        CHECK (status IN ('planning', 'finalized', 'cancelled')),
    scheduled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE plans
    ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_plans_creator_id
    ON plans(creator_id);

CREATE INDEX IF NOT EXISTS idx_plans_scheduled_at
    ON plans(scheduled_at);

-- 3. PLAN MEMBERS
CREATE TABLE IF NOT EXISTS plan_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'member'
        CHECK (role IN ('creator', 'member')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (plan_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_plan_members_user_id
    ON plan_members(user_id);

-- Ensure existing plan creators are also members.
INSERT INTO plan_members (plan_id, user_id, role)
SELECT p.id, p.creator_id, 'creator'
FROM plans p
WHERE NOT EXISTS (
    SELECT 1
    FROM plan_members pm
    WHERE pm.plan_id = p.id
      AND pm.user_id = p.creator_id
)
ON CONFLICT (plan_id, user_id) DO NOTHING;

-- 4. PLAN INVITE HISTORY
-- Only successful invite-link joins are recorded.
-- Rows survive removal from plan_members.
CREATE TABLE IF NOT EXISTS plan_invite_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID REFERENCES plans(id) ON DELETE SET NULL,
    invited_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_plan_invite_history
        UNIQUE (plan_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_plan_invite_history_invited_by
    ON plan_invite_history(invited_by);

CREATE INDEX IF NOT EXISTS idx_plan_invite_history_user
    ON plan_invite_history(user_id);

CREATE INDEX IF NOT EXISTS idx_plan_invite_history_inviter
    ON plan_invite_history(invited_by, joined_at DESC);

-- 5. PLAN INVITES
CREATE TABLE IF NOT EXISTS plan_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    expires_at TIMESTAMPTZ,
    max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
    use_count INTEGER NOT NULL DEFAULT 0 CHECK (use_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (max_uses IS NULL OR use_count <= max_uses)
);

CREATE INDEX IF NOT EXISTS idx_plan_invites_plan_id
    ON plan_invites(plan_id);

-- 6. AVAILABILITY
CREATE TABLE IF NOT EXISTS availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_time > start_time),
    UNIQUE (plan_id, user_id, start_time, end_time)
);

CREATE INDEX IF NOT EXISTS idx_availability_plan_id
    ON availability(plan_id);

CREATE INDEX IF NOT EXISTS idx_availability_user_id
    ON availability(user_id);

-- 7. POLLS
CREATE TABLE IF NOT EXISTS polls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    question VARCHAR(255) NOT NULL,
    poll_type VARCHAR(30) NOT NULL
        CHECK (poll_type IN ('activity', 'destination', 'time', 'budget')),
    allow_multiple BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'closed')),
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_polls_plan_id
    ON polls(plan_id);

-- 8. POLL OPTIONS
CREATE TABLE IF NOT EXISTS poll_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_text VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (poll_id, option_text)
);

CREATE INDEX IF NOT EXISTS idx_poll_options_poll_id
    ON poll_options(poll_id);

-- 9. POLL VOTES
CREATE TABLE IF NOT EXISTS votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_id UUID NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (poll_id, option_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_votes_poll_id
    ON votes(poll_id);

CREATE INDEX IF NOT EXISTS idx_votes_user_id
    ON votes(user_id);

-- 10. PLAN BUDGETS
-- Retained for compatibility.
-- No budget feature/API/UI is being added.
CREATE TABLE IF NOT EXISTS plan_budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (plan_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_plan_budgets_plan_id
    ON plan_budgets(plan_id);

-- 11. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES plans(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
    ON notifications(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_unread
    ON notifications(user_id)
    WHERE is_read = FALSE;

-- 12. POLL INTEGRITY
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'poll_options_id_poll_id_key'
          AND conrelid = 'poll_options'::regclass
    ) THEN
        ALTER TABLE poll_options
            ADD CONSTRAINT poll_options_id_poll_id_key
            UNIQUE (id, poll_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'votes_option_poll_fkey'
          AND conrelid = 'votes'::regclass
    ) THEN
        ALTER TABLE votes
            ADD CONSTRAINT votes_option_poll_fkey
            FOREIGN KEY (option_id, poll_id)
            REFERENCES poll_options(id, poll_id)
            ON DELETE CASCADE;
    END IF;
END $$;

-- 13. MEMBERSHIP INTEGRITY
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'availability_member_fkey'
          AND conrelid = 'availability'::regclass
    ) THEN
        ALTER TABLE availability
            ADD CONSTRAINT availability_member_fkey
            FOREIGN KEY (plan_id, user_id)
            REFERENCES plan_members(plan_id, user_id)
            ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'plan_budgets_member_fkey'
          AND conrelid = 'plan_budgets'::regclass
    ) THEN
        ALTER TABLE plan_budgets
            ADD CONSTRAINT plan_budgets_member_fkey
            FOREIGN KEY (plan_id, user_id)
            REFERENCES plan_members(plan_id, user_id)
            ON DELETE CASCADE;
    END IF;
END $$;

-- 14. TIME POLL OPTION SUPPORT
ALTER TABLE poll_options
    ADD COLUMN IF NOT EXISTS proposed_by UUID
    REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE poll_options
    ADD COLUMN IF NOT EXISTS proposed_at TIMESTAMPTZ;

ALTER TABLE poll_options
    ADD COLUMN IF NOT EXISTS is_initial BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_poll_options_unique_proposed_time
    ON poll_options(poll_id, proposed_at)
    WHERE proposed_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_poll_options_proposed_by
    ON poll_options(poll_id, proposed_by);

-- 15. PASSWORD RESETS
CREATE TABLE IF NOT EXISTS password_resets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    otp_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    verified_at TIMESTAMPTZ,
    reset_token_hash TEXT,
    reset_token_expires_at TIMESTAMPTZ,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_resets_user_id
    ON password_resets(user_id);

-- 16. PLACE SUGGESTIONS
CREATE TABLE IF NOT EXISTS place_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    suggested_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    google_place_id VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    address TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    google_maps_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT place_suggestions_plan_google_place_unique
        UNIQUE (plan_id, google_place_id),

    CONSTRAINT place_suggestions_id_plan_unique
        UNIQUE (id, plan_id)
);

CREATE INDEX IF NOT EXISTS idx_place_suggestions_plan
    ON place_suggestions(plan_id, created_at);

CREATE INDEX IF NOT EXISTS idx_place_suggestions_user
    ON place_suggestions(plan_id, suggested_by);

-- 17. SELECTED PLACES
-- Multiple places can be selected for a plan.
-- Selecting/unselecting does not change plans.status.
CREATE TABLE IF NOT EXISTS plan_selected_places (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    suggestion_id UUID NOT NULL,
    selected_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    selected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT plan_selected_places_unique
        UNIQUE (plan_id, suggestion_id),

    CONSTRAINT plan_selected_places_suggestion_fkey
        FOREIGN KEY (suggestion_id, plan_id)
        REFERENCES place_suggestions(id, plan_id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_plan_selected_places_plan
    ON plan_selected_places(plan_id, selected_at DESC);

-- 18. PLACE VOTES
-- Each member can vote on multiple suggestions.
-- Each member can vote only once per suggestion.
CREATE TABLE IF NOT EXISTS place_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL,
    suggestion_id UUID NOT NULL,
    user_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT place_votes_plan_suggestion_user_unique
        UNIQUE (plan_id, suggestion_id, user_id),

    CONSTRAINT place_votes_suggestion_plan_fkey
        FOREIGN KEY (suggestion_id, plan_id)
        REFERENCES place_suggestions(id, plan_id)
        ON DELETE CASCADE,

    CONSTRAINT place_votes_member_fkey
        FOREIGN KEY (plan_id, user_id)
        REFERENCES plan_members(plan_id, user_id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_place_votes_suggestion
    ON place_votes(suggestion_id);

CREATE INDEX IF NOT EXISTS idx_place_votes_plan
    ON place_votes(plan_id);

CREATE INDEX IF NOT EXISTS idx_place_votes_user
    ON place_votes(plan_id, user_id);

-- 19. PLACE VOTE MIGRATION
-- Remove the old one-vote-per-plan constraint from existing databases.
-- Ensure the new one-vote-per-suggestion constraint exists.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'place_votes_one_per_member'
          AND conrelid = 'place_votes'::regclass
    ) THEN
        ALTER TABLE place_votes
            DROP CONSTRAINT place_votes_one_per_member;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'unique_plan_member_vote'
          AND conrelid = 'place_votes'::regclass
    ) THEN
        ALTER TABLE place_votes
            DROP CONSTRAINT unique_plan_member_vote;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'place_votes_plan_suggestion_user_unique'
          AND conrelid = 'place_votes'::regclass
    ) THEN
        ALTER TABLE place_votes
            ADD CONSTRAINT place_votes_plan_suggestion_user_unique
            UNIQUE (plan_id, suggestion_id, user_id);
    END IF;
END $$;

-- 20. MIGRATE A LEGACY SINGLE SELECTION, IF PRESENT.
-- Do not drop the old selected_place_id column.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'plans'
          AND column_name = 'selected_place_id'
    ) THEN
        EXECUTE '
            INSERT INTO plan_selected_places
                (plan_id, suggestion_id, selected_by)
            SELECT p.id, p.selected_place_id, p.creator_id
            FROM plans p
            WHERE p.selected_place_id IS NOT NULL
            ON CONFLICT (plan_id, suggestion_id) DO NOTHING
        ';
    END IF;
END $$;
