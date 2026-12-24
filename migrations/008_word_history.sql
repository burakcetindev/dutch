CREATE INDEX IF NOT EXISTS idx_review_events_word_recent
  ON review_events(word_id, reviewed_at DESC, request_id DESC)
  WHERE word_id IS NOT NULL;
