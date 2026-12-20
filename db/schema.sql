-- UniCash customer feedback - database structure
-- Run:  psql -h localhost -U root -d unicash_feedback -f db/schema.sql
-- Safe to run again (also upgrades the first version of these tables).

-- the water companies (enterprises); the name is typed in the form
CREATE TABLE IF NOT EXISTS enterprise (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(150) NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- one row = one support call to one enterprise
CREATE TABLE IF NOT EXISTS feedback (
    id               SERIAL PRIMARY KEY,
    enterprise_id    INTEGER NOT NULL REFERENCES enterprise(id),
    contact_name     VARCHAR(150) NOT NULL,
    contact_phone    VARCHAR(30)  NOT NULL,
    call_date        DATE NOT NULL DEFAULT CURRENT_DATE,
    supporter_name   VARCHAR(150) NOT NULL,          -- the UniCash supporter who made the call
    good_things      TEXT,                           -- what is good in the system
    support_rating   SMALLINT CHECK (support_rating BETWEEN 1 AND 5),
    support_comment  TEXT,                           -- how UniCash support supported them
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- issues in a call:
--   BANK    -> bank_name + branch + what happened
--   UNICASH -> what happened in the billing system (e.g. paid but status not changed)
CREATE TABLE IF NOT EXISTS feedback_issue (
    id           SERIAL PRIMARY KEY,
    feedback_id  INTEGER NOT NULL REFERENCES feedback(id) ON DELETE CASCADE,
    category     VARCHAR(10) NOT NULL CHECK (category IN ('BANK', 'UNICASH')),
    bank_name    VARCHAR(100),
    branch       VARCHAR(100),
    description  TEXT NOT NULL,
    severity     VARCHAR(10) NOT NULL DEFAULT 'MEDIUM' CHECK (severity IN ('HIGH', 'MEDIUM', 'LOW')),
    status       VARCHAR(10) NOT NULL DEFAULT 'OPEN'   CHECK (status IN ('OPEN', 'RESOLVED'))
);
-- upgrade from the first version (had "area", no bank/branch)
ALTER TABLE feedback_issue ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100);
ALTER TABLE feedback_issue ADD COLUMN IF NOT EXISTS branch    VARCHAR(100);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_name = 'feedback_issue' AND column_name = 'area') THEN
    ALTER TABLE feedback_issue ALTER COLUMN area DROP NOT NULL;
  END IF;
END $$;

-- optional: features the enterprise wants added (e.g. SMS)
CREATE TABLE IF NOT EXISTS feedback_feature (
    id           SERIAL PRIMARY KEY,
    feedback_id  INTEGER NOT NULL REFERENCES feedback(id) ON DELETE CASCADE,
    feature      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_feedback_enterprise ON feedback(enterprise_id);
CREATE INDEX IF NOT EXISTS idx_feedback_call_date  ON feedback(call_date);
CREATE INDEX IF NOT EXISTS idx_issue_feedback      ON feedback_issue(feedback_id);
CREATE INDEX IF NOT EXISTS idx_feature_feedback    ON feedback_feature(feedback_id);
