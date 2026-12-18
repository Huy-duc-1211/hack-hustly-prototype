CREATE TABLE account_profile (
 account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
 display_name TEXT NOT NULL,
 bio TEXT NOT NULL DEFAULT '',
 skills TEXT NOT NULL DEFAULT '',
 updated_at INTEGER NOT NULL
);
