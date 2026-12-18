CREATE TABLE competition_banners (
 competition_id TEXT PRIMARY KEY REFERENCES competitions(id) ON DELETE CASCADE,
 content_type TEXT NOT NULL CHECK(content_type IN ('image/png','image/jpeg','image/webp')),
 bytes BLOB NOT NULL CHECK(length(bytes) BETWEEN 1 AND 393216),
 created_at INTEGER NOT NULL
);
