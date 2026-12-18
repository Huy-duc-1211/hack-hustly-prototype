CREATE TABLE accounts (
 id TEXT PRIMARY KEY, handle TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, password_hash TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE sessions (
 digest TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires_at);
CREATE TABLE attempts (
 bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires_at INTEGER NOT NULL
);
CREATE INDEX attempts_expiry ON attempts(expires_at);
CREATE TABLE competitions (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES accounts(id), title TEXT NOT NULL,
 organization TEXT NOT NULL, description TEXT NOT NULL, registration_close INTEGER NOT NULL,
 submission_close INTEGER NOT NULL, visibility TEXT NOT NULL DEFAULT 'published' CHECK (visibility IN ('published','closed')),
 created_at INTEGER NOT NULL
);
CREATE INDEX published_competitions ON competitions(visibility,created_at);
CREATE TABLE entries (
 id TEXT PRIMARY KEY, competition_id TEXT NOT NULL REFERENCES competitions(id), account_id TEXT NOT NULL REFERENCES accounts(id),
 team TEXT NOT NULL, note TEXT NOT NULL, project_url TEXT, status TEXT NOT NULL DEFAULT 'registered'
 CHECK (status IN ('registered','advanced','submitted','reviewed')),
 review TEXT, created_at INTEGER NOT NULL, UNIQUE(competition_id,account_id)
);
CREATE INDEX competition_entries ON entries(competition_id,created_at);
