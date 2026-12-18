CREATE TABLE organizer_drafts (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 title TEXT NOT NULL,
 configuration TEXT NOT NULL CHECK (json_valid(configuration)),
 revision INTEGER NOT NULL CHECK (revision >= 1),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 published_at INTEGER,
 publish_token TEXT
);
CREATE INDEX organizer_drafts_owner ON organizer_drafts(owner_id, updated_at DESC);
CREATE TABLE competition_organizer (
 competition_id TEXT PRIMARY KEY REFERENCES competitions(id) ON DELETE CASCADE,
 registration_opens_at INTEGER NOT NULL DEFAULT 0,
 configuration TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(configuration)),
 revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
 write_key TEXT,
 updated_at INTEGER NOT NULL
);
CREATE TABLE competition_rounds (
 id TEXT PRIMARY KEY,
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 position INTEGER NOT NULL CHECK (position >= 1),
 name TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 starts_at INTEGER NOT NULL,
 ends_at INTEGER NOT NULL CHECK (ends_at >= starts_at),
 submission_kind TEXT NOT NULL CHECK (submission_kind IN ('none','link')),
 UNIQUE(competition_id, position)
);
INSERT INTO competition_organizer(competition_id,updated_at)
 SELECT id,created_at FROM competitions;
INSERT INTO competition_rounds(id,competition_id,position,name,description,starts_at,ends_at,submission_kind)
 SELECT lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-8'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))),
        id,1,'Nộp bài','',registration_close,submission_close,'link'
 FROM competitions WHERE submission_close >= registration_close;
