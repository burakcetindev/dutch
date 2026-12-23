ALTER TABLE vocabulary ADD COLUMN IF NOT EXISTS contexts TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE vocabulary ADD COLUMN IF NOT EXISTS next_review TIMESTAMPTZ;
ALTER TABLE vocabulary ADD COLUMN IF NOT EXISTS interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0);
ALTER TABLE vocabulary ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0);
-- Refuse ambiguous existing duplicates rather than deleting personal vocabulary.
CREATE UNIQUE INDEX IF NOT EXISTS idx_vocabulary_normalized_dutch ON vocabulary (lower(btrim(dutch)));
CREATE INDEX IF NOT EXISTS idx_vocabulary_due ON vocabulary (next_review) WHERE progress <> 'new';
CREATE INDEX IF NOT EXISTS idx_vocabulary_categories ON vocabulary USING gin(categories);
CREATE TABLE IF NOT EXISTS review_events (
  request_id UUID PRIMARY KEY,
  word_id VARCHAR(255) REFERENCES vocabulary(id) ON DELETE CASCADE,
  rating TEXT NOT NULL CHECK (rating IN ('again', 'good', 'easy')),
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
