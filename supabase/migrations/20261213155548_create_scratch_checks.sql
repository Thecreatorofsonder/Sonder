/*
# Create scratch_checks table for Sonder (single-tenant, no auth)

1. New Tables
- `scratch_checks`: one row per AI-detector check run, shown in the "recently checked" list.
  - `id` (uuid, primary key): unique check id.
  - `project_id` (text, not null): the Scratch project id that was checked.
  - `title` (text): project title, if known.
  - `source` (text, not null): how it was checked — 'link' or 'upload'.
  - `score` (integer, not null): 0-100 chance the project looks AI-made.
  - `verdict` (text, not null): one of six verdict labels.
  - `scripts` (integer): number of scripts found.
  - `sprites` (integer): number of sprites found.
  - `costumes` (integer): number of costumes found.
  - `sounds` (integer): number of sounds found.
  - `ai_share` (numeric): estimated share of the project made with AI (0-1).
  - `created_at` (timestamptz): when the check ran.

2. Security
- Enable RLS on `scratch_checks`.
- This is a public, shared list (no sign-in exists), so grant SELECT/INSERT to anon + authenticated with USING/WITH CHECK (true). Reads are intentionally public; inserts are anonymous check records only.
*/

CREATE TABLE IF NOT EXISTS scratch_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id text NOT NULL,
  title text,
  source text NOT NULL,
  score integer NOT NULL,
  verdict text NOT NULL,
  scripts integer,
  sprites integer,
  costumes integer,
  sounds integer,
  ai_share numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE scratch_checks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON scratch_checks TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view checks" ON scratch_checks;
CREATE POLICY "Anyone can view checks"
ON scratch_checks FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can record a check" ON scratch_checks;
CREATE POLICY "Anyone can record a check"
ON scratch_checks FOR INSERT
TO anon, authenticated
WITH CHECK (true);