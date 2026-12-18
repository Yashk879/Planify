-- =========================================
-- 1. USERS
-- =========================================

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =========================================
-- 2. PLANS
-- =========================================

CREATE TABLE IF NOT EXISTS plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    creator_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    title VARCHAR(120) NOT NULL,
    description TEXT,

    category VARCHAR(50) NOT NULL
        CHECK (
            category IN (
                'trip',
                'outing',
                'movie',
                'dinner',
                'sports',
                'celebration',
                'other'
            )
        ),

    status VARCHAR(20) NOT NULL DEFAULT 'planning'
        CHECK (
            status IN (
                'planning',
                'finalized',
                'cancelled'
            )
        ),

    scheduled_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add scheduled_at to existing databases
ALTER TABLE plans
ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_plans_creator_id
ON plans(creator_id);

CREATE INDEX IF NOT EXISTS idx_plans_scheduled_at
ON plans(scheduled_at);


-- =========================================
-- 3. PLAN MEMBERS
-- =========================================

CREATE TABLE IF NOT EXISTS plan_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    plan_id UUID NOT NULL
        REFERENCES plans(id) ON DELETE CASCADE,

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    role VARCHAR(20) NOT NULL DEFAULT 'member'
        CHECK (role IN ('creator', 'member')),

    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (plan_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_plan_members_user_id
ON plan_members(user_id);


-- =========================================
-- 4. PLAN INVITES
-- =========================================

CREATE TABLE IF NOT EXISTS plan_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    plan_id UUID NOT NULL
        REFERENCES plans(id) ON DELETE CASCADE,

    token_hash TEXT NOT NULL UNIQUE,

    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    expires_at TIMESTAMPTZ,
    max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),

    use_count INTEGER NOT NULL DEFAULT 0
        CHECK (use_count >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (max_uses IS NULL OR use_count <= max_uses)
);

CREATE INDEX IF NOT EXISTS idx_plan_invites_plan_id
ON plan_invites(plan_id);


-- =========================================
-- 5. AVAILABILITY
-- =========================================

CREATE TABLE IF NOT EXISTS availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    plan_id UUID NOT NULL
        REFERENCES plans(id) ON DELETE CASCADE,

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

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


-- =========================================
-- 6. POLLS
-- =========================================

CREATE TABLE IF NOT EXISTS polls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    plan_id UUID NOT NULL
        REFERENCES plans(id) ON DELETE CASCADE,

    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    question VARCHAR(255) NOT NULL,

    poll_type VARCHAR(30) NOT NULL
        CHECK (
            poll_type IN (
                'activity',
                'destination',
                'time',
                'budget'
            )
        ),

    allow_multiple BOOLEAN NOT NULL DEFAULT FALSE,

    status VARCHAR(20) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'closed')),

    expires_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_polls_plan_id
ON polls(plan_id);


-- =========================================
-- 7. POLL OPTIONS
-- =========================================

CREATE TABLE IF NOT EXISTS poll_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    poll_id UUID NOT NULL
        REFERENCES polls(id) ON DELETE CASCADE,

    option_text VARCHAR(255) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (poll_id, option_text)
);

CREATE INDEX IF NOT EXISTS idx_poll_options_poll_id
ON poll_options(poll_id);


-- =========================================
-- 8. VOTES
-- =========================================

CREATE TABLE IF NOT EXISTS votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    poll_id UUID NOT NULL
        REFERENCES polls(id) ON DELETE CASCADE,

    option_id UUID NOT NULL
        REFERENCES poll_options(id) ON DELETE CASCADE,

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (poll_id, option_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_votes_poll_id
ON votes(poll_id);

CREATE INDEX IF NOT EXISTS idx_votes_user_id
ON votes(user_id);


-- =========================================
-- 9. PLAN BUDGETS
-- =========================================

CREATE TABLE IF NOT EXISTS plan_budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    plan_id UUID NOT NULL
        REFERENCES plans(id) ON DELETE CASCADE,

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    amount NUMERIC(10, 2) NOT NULL
        CHECK (amount >= 0),

    currency CHAR(3) NOT NULL DEFAULT 'INR',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (plan_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_plan_budgets_plan_id
ON plan_budgets(plan_id);


-- =========================================
-- 10. NOTIFICATIONS
-- =========================================

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    plan_id UUID
        REFERENCES plans(id) ON DELETE CASCADE,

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


-- =========================================
-- 11. POLL INTEGRITY CONSTRAINTS
-- =========================================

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


-- =========================================
-- 12. MEMBERSHIP INTEGRITY CONSTRAINTS
-- =========================================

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


-- =========================================
-- 13. TIME POLL OPTION SUPPORT
-- =========================================

ALTER TABLE poll_options
ADD COLUMN IF NOT EXISTS proposed_by UUID
REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE poll_options
ADD COLUMN IF NOT EXISTS proposed_at TIMESTAMPTZ;

-- Prevent duplicate proposed times within a poll.
CREATE UNIQUE INDEX IF NOT EXISTS
idx_poll_options_unique_proposed_time
ON poll_options(poll_id, proposed_at)
WHERE proposed_at IS NOT NULL;

-- Efficiently count creator/member suggestions.
CREATE INDEX IF NOT EXISTS
idx_poll_options_proposed_by
ON poll_options(poll_id, proposed_by);
