-- Task Manager Extended – database structure
-- Run this in a NEW Supabase project (SQL Editor -> New query -> Run),
-- so the database of the previous assignment stays unchanged.

-- 1. Categories (the "one" side of the relationship)
CREATE TABLE categories (
    id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL
);

-- 2. Tasks (the "many" side of the relationship)
--    category_id is a FOREIGN KEY: it must contain an id that exists in categories.
CREATE TABLE tasks (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title       TEXT NOT NULL,
    description TEXT,
    completed   BOOLEAN NOT NULL DEFAULT false,
    category_id BIGINT NOT NULL REFERENCES categories (id)
);

-- 3. Example data
INSERT INTO categories (name) VALUES
    ('University'),
    ('Work'),
    ('Personal');

INSERT INTO tasks (title, description, completed, category_id) VALUES
    ('Finish REST API assignment', 'Team Project – IT', false, 1),
    ('Prepare presentation',        'Technical presentation',  false, 1),
    ('Send weekly report',          NULL,                      true,  2),
    ('Go to the gym',               'Leg day',                 false, 3);

-- 4. Access for the public (anon) key used by the browser
GRANT SELECT, INSERT ON categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks TO anon;

-- 5. Row Level Security
--    With RLS enabled, nothing is allowed unless a policy allows it.
--    Categories: read and create only (no update/delete from the app).
--    Tasks: full CRUD for this demonstration database.
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read categories"
    ON categories FOR SELECT TO anon USING (true);

CREATE POLICY "Public can create categories"
    ON categories FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Public can read tasks"
    ON tasks FOR SELECT TO anon USING (true);

CREATE POLICY "Public can create tasks"
    ON tasks FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Public can update tasks"
    ON tasks FOR UPDATE TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Public can delete tasks"
    ON tasks FOR DELETE TO anon USING (true);
