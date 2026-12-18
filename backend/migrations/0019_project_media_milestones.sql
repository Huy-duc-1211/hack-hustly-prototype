CREATE TABLE project_media(
 id TEXT PRIMARY KEY,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 4),
 content_type TEXT NOT NULL CHECK(content_type IN ('image/png','image/jpeg','image/webp')),
 bytes BLOB NOT NULL CHECK(length(bytes) BETWEEN 1 AND 393216),
 created_at INTEGER NOT NULL,
 UNIQUE(project_id,slot)
);

CREATE TABLE project_milestones(
 id TEXT PRIMARY KEY,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 100),
 description TEXT NOT NULL DEFAULT '' CHECK(length(description)<=500),
 due_date TEXT NOT NULL CHECK(length(due_date)=10),
 completed_at INTEGER,
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE INDEX project_milestones_order ON project_milestones(project_id,due_date,created_at);
