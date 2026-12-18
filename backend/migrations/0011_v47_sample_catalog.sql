-- Display-only demo catalog markers on real competition and project rows.
-- Empty DBs can migrate normally. backend/seeds/v47-samples.sql is run only
-- after the owner has registered the dedicated hustly-btc3 account.
ALTER TABLE competitions ADD COLUMN v47_sample_key TEXT
 CHECK(v47_sample_key IS NULL OR length(v47_sample_key) BETWEEN 1 AND 60);
ALTER TABLE competitions ADD COLUMN v47_sample_order INTEGER
 CHECK((v47_sample_key IS NULL AND v47_sample_order IS NULL) OR
       (v47_sample_key IS NOT NULL AND v47_sample_order IS NOT NULL AND typeof(v47_sample_order)='integer' AND v47_sample_order>=0));
ALTER TABLE competitions ADD COLUMN v47_sample_display TEXT
 CHECK((v47_sample_key IS NULL AND v47_sample_display IS NULL) OR
       (v47_sample_key IS NOT NULL AND v47_sample_display IS NOT NULL AND
        json_valid(v47_sample_display) AND json_type(v47_sample_display)='object' AND
        COALESCE(json_type(v47_sample_display,'$.id')='text' AND json_extract(v47_sample_display,'$.id')=v47_sample_key,0)));
CREATE UNIQUE INDEX v47_competitions_sample_key ON competitions(v47_sample_key) WHERE v47_sample_key IS NOT NULL;
CREATE UNIQUE INDEX v47_competitions_sample_order ON competitions(v47_sample_order) WHERE v47_sample_order IS NOT NULL;

ALTER TABLE projects ADD COLUMN v47_sample_key TEXT
 CHECK(v47_sample_key IS NULL OR length(v47_sample_key) BETWEEN 1 AND 60);
ALTER TABLE projects ADD COLUMN v47_sample_order INTEGER
 CHECK((v47_sample_key IS NULL AND v47_sample_order IS NULL) OR
       (v47_sample_key IS NOT NULL AND v47_sample_order IS NOT NULL AND typeof(v47_sample_order)='integer' AND v47_sample_order>=0));
ALTER TABLE projects ADD COLUMN v47_sample_display TEXT
 CHECK((v47_sample_key IS NULL AND v47_sample_display IS NULL) OR
       (v47_sample_key IS NOT NULL AND v47_sample_display IS NOT NULL AND
        json_valid(v47_sample_display) AND json_type(v47_sample_display)='object' AND
        COALESCE(json_type(v47_sample_display,'$.id')='text' AND json_extract(v47_sample_display,'$.id')=v47_sample_key,0)));
CREATE UNIQUE INDEX v47_projects_sample_key ON projects(v47_sample_key) WHERE v47_sample_key IS NOT NULL;
CREATE UNIQUE INDEX v47_projects_sample_order ON projects(v47_sample_order) WHERE v47_sample_order IS NOT NULL;
