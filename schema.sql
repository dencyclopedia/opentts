-- D1 schema for votes and opt-in device reports (PLAN.md 5.7).
-- Never stored: typed text, audio, IP addresses, full user agents, persistent identifiers.
-- `session` is a random token made per browser session; it only limits one vote per pair and lets
-- us drop sessions that always pick position A. Days are UTC dates, not timestamps.

CREATE TABLE IF NOT EXISTS votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  pair_id TEXT NOT NULL,
  sentence_id TEXT,
  language TEXT NOT NULL,
  winner TEXT NOT NULL CHECK (winner IN ('a', 'b')),
  model_a TEXT NOT NULL,
  model_b TEXT NOT NULL,
  voice_a TEXT NOT NULL,
  voice_b TEXT NOT NULL,
  context TEXT NOT NULL CHECK (context IN ('arena-quick', 'arena-own', 'match-recorded', 'match-own')),
  text_len_bucket TEXT CHECK (text_len_bucket IN ('xs', 's', 'm', 'l', 'xl')),
  session TEXT NOT NULL,
  UNIQUE (pair_id, session)
);
CREATE INDEX IF NOT EXISTS votes_language ON votes (language, model_a, model_b);

CREATE TABLE IF NOT EXISTS run_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  model TEXT NOT NULL,
  revision TEXT NOT NULL,
  backend TEXT NOT NULL CHECK (backend IN ('webgpu', 'wasm')),
  selfcheck_passed INTEGER NOT NULL CHECK (selfcheck_passed IN (0, 1)),
  time_to_first_audio_ms INTEGER NOT NULL,
  real_time_factor REAL NOT NULL,
  browser_family TEXT NOT NULL,
  os_family TEXT NOT NULL,
  device_class TEXT NOT NULL CHECK (device_class IN ('phone', 'tablet', 'laptop', 'desktop', 'unknown'))
);
CREATE INDEX IF NOT EXISTS run_reports_model ON run_reports (model, backend, browser_family);
