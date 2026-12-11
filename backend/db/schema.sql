-- Login Monitor schema (PostgreSQL 17 and 18).
-- Safe to run more than once: every object is created only if it is missing.

-- People who can sign in. Usernames are unique ignoring case.
-- Students sign in to SIS and LMS; admins sign in to the Login Monitor dashboard.
CREATE TABLE IF NOT EXISTS accounts (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username       text        NOT NULL CHECK (username = btrim(username) AND username <> ''),
    email          text,
    full_name      text        NOT NULL,
    role           text        NOT NULL CHECK (role IN ('admin', 'student')),
    password_hash  text        NOT NULL,          -- argon2id, never the password
    is_active      boolean     NOT NULL DEFAULT true,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS accounts_username_key ON accounts (lower(username));

-- Student record shown on the SIS account page.
CREATE TABLE IF NOT EXISTS students (
    account_id         bigint PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
    student_number     text   NOT NULL UNIQUE,
    program            text   NOT NULL,
    track              text,
    level              int    NOT NULL CHECK (level BETWEEN 1 AND 5),
    status             text   NOT NULL DEFAULT 'Active',
    advisor            text,
    credits_completed  int    NOT NULL DEFAULT 0,
    credits_required   int    NOT NULL DEFAULT 160,
    cumulative_gpa     numeric(3, 2) CHECK (cumulative_gpa BETWEEN 0 AND 4)
);

CREATE TABLE IF NOT EXISTS courses (
    code          text PRIMARY KEY,
    title         text NOT NULL,
    credits       int  NOT NULL CHECK (credits > 0),
    instructor    text,
    meeting_day   text,
    meeting_time  text,
    room          text
);

-- grade is null while the course is in progress; progress is the LMS completion percentage.
CREATE TABLE IF NOT EXISTS enrollments (
    account_id   bigint NOT NULL REFERENCES students (account_id) ON DELETE CASCADE,
    course_code  text   NOT NULL REFERENCES courses (code),
    term         text   NOT NULL,
    grade        text,
    progress     int CHECK (progress BETWEEN 0 AND 100),
    PRIMARY KEY (account_id, course_code, term)
);

CREATE TABLE IF NOT EXISTS tuition (
    account_id  bigint        NOT NULL REFERENCES students (account_id) ON DELETE CASCADE,
    term        text          NOT NULL,
    total       numeric(10, 2) NOT NULL,
    paid        numeric(10, 2) NOT NULL DEFAULT 0,
    due_date    date,
    PRIMARY KEY (account_id, term)
);

-- One row: the rule that flags repeated failures on the same account.
CREATE TABLE IF NOT EXISTS detection_rule (
    id                 boolean PRIMARY KEY DEFAULT true CHECK (id),
    failure_threshold  int NOT NULL DEFAULT 5  CHECK (failure_threshold BETWEEN 2 AND 50),
    window_minutes     int NOT NULL DEFAULT 10 CHECK (window_minutes BETWEEN 1 AND 1440),
    updated_at         timestamptz NOT NULL DEFAULT now()
);
INSERT INTO detection_rule (id) VALUES (true) ON CONFLICT (id) DO NOTHING;

-- Every sign-in attempt, successful or not. Never store the submitted password.
-- username is what was typed (trimmed); account_id is set only when it matched an account.
CREATE TABLE IF NOT EXISTS login_events (
    id                      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    occurred_at             timestamptz NOT NULL DEFAULT now(),
    system                  text    NOT NULL CHECK (system IN ('SIS', 'LMS', 'ADMIN')),
    username                text    NOT NULL,
    account_id              bigint  REFERENCES accounts (id) ON DELETE SET NULL,
    source_ip               inet    NOT NULL,
    user_agent              text,
    success                 boolean NOT NULL,
    failure_reason          text CHECK (failure_reason IN ('wrong_password', 'unknown_account', 'blocked', 'inactive')),
    flagged                 boolean NOT NULL DEFAULT false,
    rule_failure_threshold  int,   -- rule in force when the event was flagged
    rule_window_minutes     int,
    CHECK (success = (failure_reason IS NULL))
);
CREATE INDEX IF NOT EXISTS login_events_username_time ON login_events (lower(username), occurred_at DESC);
CREATE INDEX IF NOT EXISTS login_events_time ON login_events (occurred_at DESC);
CREATE INDEX IF NOT EXISTS login_events_ip_time ON login_events (source_ip, occurred_at DESC);
CREATE INDEX IF NOT EXISTS login_events_flagged ON login_events (occurred_at DESC) WHERE flagged;

-- 'locked': refused while the username is in its lockout after a flagged failure.
ALTER TABLE login_events DROP CONSTRAINT IF EXISTS login_events_failure_reason_check;
ALTER TABLE login_events ADD CONSTRAINT login_events_failure_reason_check
    CHECK (failure_reason IN ('wrong_password', 'unknown_account', 'blocked', 'inactive', 'locked'));

-- Admin-managed blocks. A removed block keeps its row for the audit trail.
-- target is canonical: lower-case username, or the normalized IP address text.
CREATE TABLE IF NOT EXISTS sign_in_blocks (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type        text NOT NULL CHECK (type IN ('account', 'ip')),
    target      text NOT NULL,
    created_by  bigint REFERENCES accounts (id) ON DELETE SET NULL,
    created_at  timestamptz NOT NULL DEFAULT now(),
    removed_at  timestamptz,
    removed_by  bigint REFERENCES accounts (id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS sign_in_blocks_active ON sign_in_blocks (type, target) WHERE removed_at IS NULL;
