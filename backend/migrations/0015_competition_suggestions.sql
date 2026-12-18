-- Suggestions are private to the submission account and moderation storage.
CREATE TABLE competition_suggestions (
 id TEXT PRIMARY KEY,
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 suggestion TEXT NOT NULL CHECK(length(suggestion) BETWEEN 1 AND 500),
 created_at INTEGER NOT NULL
);
CREATE INDEX competition_suggestions_account ON competition_suggestions(account_id,created_at);
