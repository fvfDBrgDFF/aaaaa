-- Add display_name to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS display_name text;

-- Exam dates table for countdown widget and settings
CREATE TABLE IF NOT EXISTS exam_dates (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade,
  subject text,
  exam_board text,
  paper_name text,
  exam_date date,
  created_at timestamptz default now()
);

ALTER TABLE exam_dates DISABLE ROW LEVEL SECURITY;
