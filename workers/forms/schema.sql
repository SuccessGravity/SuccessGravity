CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  form TEXT NOT NULL,
  form_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  email TEXT,
  fields TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  ip_hash TEXT,
  emailed_at TEXT,
  tries INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  retry_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_sub_ip ON submissions (ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_sub_unsent ON submissions (status, emailed_at);
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  email TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,
  stack TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  confirm_sent_at TEXT,
  confirm_wanted INTEGER NOT NULL DEFAULT 0,
  confirms INTEGER NOT NULL DEFAULT 0,
  last_issue TEXT,
  last_error TEXT
);
