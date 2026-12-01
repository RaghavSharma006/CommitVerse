CREATE TABLE IF NOT EXISTS installations (
  repo_key TEXT PRIMARY KEY NOT NULL,
  theme_mask INTEGER NOT NULL CHECK (theme_mask BETWEEN 1 AND 127),
  last_seen INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS installations_last_seen ON installations(last_seen);
