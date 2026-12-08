/*
# Create profiles and question_counts tables for AceLevel

1. New Tables
- `profiles`
  - `id` (uuid, primary key, references auth.users)
  - `subscription_status` (text, default 'free')
  - `stripe_customer_id` (text, nullable)
  - `created_at` (timestamptz, default now())
- `question_counts`
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users)
  - `count` (int, default 0)
  - `date` (date, default current_date)
  - Unique constraint on (user_id, date)

2. Security
- Enable RLS on both tables.
- Owner-scoped CRUD on profiles: users can only access their own profile.
- Owner-scoped CRUD on question_counts: users can only access their own counts.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_status text NOT NULL DEFAULT 'free',
  stripe_customer_id text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE TABLE IF NOT EXISTS question_counts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  count int NOT NULL DEFAULT 0,
  date date NOT NULL DEFAULT current_date,
  UNIQUE(user_id, date)
);

ALTER TABLE question_counts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_counts" ON question_counts;
CREATE POLICY "select_own_counts" ON question_counts FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_counts" ON question_counts;
CREATE POLICY "insert_own_counts" ON question_counts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_counts" ON question_counts;
CREATE POLICY "update_own_counts" ON question_counts FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Create index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_question_counts_user_date ON question_counts(user_id, date);