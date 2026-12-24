CREATE TABLE IF NOT EXISTS learner_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  daily_goal INTEGER NOT NULL DEFAULT 10 CHECK (daily_goal BETWEEN 5 AND 100),
  new_per_day INTEGER NOT NULL DEFAULT 10 CHECK (new_per_day BETWEEN 0 AND 50),
  timezone TEXT NOT NULL DEFAULT 'UTC',
  sound BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO learner_settings(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS study_sessions (
  id UUID PRIMARY KEY,
  request_id UUID NOT NULL UNIQUE,
  mode TEXT NOT NULL,
  options JSONB NOT NULL,
  items JSONB NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  revealed BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','complete','abandoned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_study_active ON study_sessions(updated_at DESC) WHERE status = 'active';
-- Activity remains meaningful after removing a word from the collection.
ALTER TABLE review_events DROP CONSTRAINT IF EXISTS review_events_word_id_fkey;
ALTER TABLE review_events ADD CONSTRAINT review_events_word_id_fkey FOREIGN KEY(word_id) REFERENCES vocabulary(id) ON DELETE SET NULL;
ALTER TABLE review_events DROP CONSTRAINT IF EXISTS review_events_rating_check;
ALTER TABLE review_events ADD CONSTRAINT review_events_rating_check CHECK (rating IN ('again','hard','good','easy'));
ALTER TABLE review_events ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES study_sessions(id) ON DELETE SET NULL;
ALTER TABLE review_events ADD COLUMN IF NOT EXISTS exercise TEXT NOT NULL DEFAULT 'recall';
ALTER TABLE review_events ADD COLUMN IF NOT EXISTS correct BOOLEAN;
ALTER TABLE review_events ADD COLUMN IF NOT EXISTS xp INTEGER NOT NULL DEFAULT 0;
ALTER TABLE review_events ADD COLUMN IF NOT EXISTS local_day DATE;
ALTER TABLE review_events ADD COLUMN IF NOT EXISTS scheduled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE review_events ADD COLUMN IF NOT EXISTS result JSONB;
CREATE INDEX IF NOT EXISTS idx_review_events_day ON review_events(local_day);
CREATE TABLE IF NOT EXISTS daily_word_rewards (
  local_day DATE NOT NULL,
  word_key TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp BETWEEN 0 AND 15),
  correct BOOLEAN NOT NULL DEFAULT FALSE,
  introduced BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY(local_day, word_key)
);
CREATE TABLE IF NOT EXISTS achievements (
  key TEXT PRIMARY KEY,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS installed_packs (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  installed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_study_session ON study_sessions(status) WHERE status = 'active';
