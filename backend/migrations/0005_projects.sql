CREATE TABLE projects (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 title TEXT NOT NULL,
 description TEXT NOT NULL,
 project_type TEXT NOT NULL CHECK(project_type IN ('Product','Volunteer','Research','Creative','Others')),
 duration TEXT NOT NULL CHECK(duration IN ('1-2 weeks','1-3 months','3-6 months','6+ months','Custom dates')),
 start_date TEXT,
 end_date TEXT,
 visibility TEXT NOT NULL CHECK(visibility IN ('public','private')),
 recruiting INTEGER NOT NULL CHECK(recruiting IN (0,1)),
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed')),
 links TEXT NOT NULL DEFAULT '[]',
 questions TEXT NOT NULL DEFAULT '[]',
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE INDEX projects_public_new ON projects (visibility, created_at DESC);
CREATE INDEX projects_owner_new ON projects (owner_id, created_at DESC);

CREATE TABLE project_roles (
 id TEXT PRIMARY KEY,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 seats INTEGER NOT NULL CHECK(seats BETWEEN 1 AND 10),
 skills TEXT NOT NULL DEFAULT '[]',
 display_order INTEGER NOT NULL,
 UNIQUE(project_id, id),
 UNIQUE(project_id, name COLLATE NOCASE)
);

CREATE TABLE project_applications (
 id TEXT PRIMARY KEY,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 role_id TEXT NOT NULL,
 applicant_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 skills TEXT NOT NULL DEFAULT '[]',
 note TEXT NOT NULL DEFAULT '',
 answers TEXT NOT NULL DEFAULT '[]',
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected','withdrawn')),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 FOREIGN KEY(project_id, role_id) REFERENCES project_roles(project_id, id) ON DELETE CASCADE,
 UNIQUE(project_id, applicant_id)
);
CREATE INDEX project_applications_role_status ON project_applications (role_id, status);
CREATE INDEX project_applications_project_status ON project_applications (project_id, status);
CREATE INDEX project_applications_mine ON project_applications (applicant_id, created_at DESC);

CREATE TABLE project_follows (
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY(project_id, account_id)
);
CREATE TABLE project_comments (
 id TEXT PRIMARY KEY,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 author_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 body TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX project_comments_new ON project_comments (project_id, created_at DESC);
