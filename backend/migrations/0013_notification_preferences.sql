-- Each authenticated person has one set of preferences irrespective of competition role.
CREATE TABLE notification_preferences (
 account_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL CHECK (typeof(revision)='integer' AND revision>=1),
 new_in_app INTEGER NOT NULL CHECK(new_in_app IN (0,1)),
 new_email INTEGER NOT NULL CHECK(new_email IN (0,1)),
 deadline_in_app INTEGER NOT NULL CHECK(deadline_in_app IN (0,1)),
 deadline_email INTEGER NOT NULL CHECK(deadline_email IN (0,1)),
 invite_in_app INTEGER NOT NULL CHECK(invite_in_app IN (0,1)),
 invite_email INTEGER NOT NULL CHECK(invite_email IN (0,1)),
 pool_in_app INTEGER NOT NULL CHECK(pool_in_app IN (0,1)),
 pool_email INTEGER NOT NULL CHECK(pool_email IN (0,1)),
 application_in_app INTEGER NOT NULL CHECK(application_in_app IN (0,1)),
 application_email INTEGER NOT NULL CHECK(application_email IN (0,1)),
 days INTEGER NOT NULL CHECK(days IN (1,3,7)),
 digest INTEGER NOT NULL CHECK(digest IN (0,1)),
 quiet INTEGER NOT NULL CHECK(quiet IN (0,1))
);
