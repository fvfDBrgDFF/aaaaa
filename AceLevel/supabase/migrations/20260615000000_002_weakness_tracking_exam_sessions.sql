/*
# Add weakness_tracking and exam_sessions tables for AceLevel

1. weakness_tracking
   - Tracks which topics each user asks about, with a counter
   - Upserted on each successful AI chat response

2. exam_sessions
   - Stores completed timed exam results
*/

CREATE TABLE IF NOT EXISTS weakness_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exam_board text NOT NULL,
  subject text NOT NULL,
  topic text NOT NULL,
  times_asked int NOT NULL DEFAULT 1,
  last_practiced timestamptz DEFAULT now(),
  UNIQUE(user_id, exam_board, subject, topic)
);

ALTER TABLE weakness_tracking ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_weakness" ON weakness_tracking FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "insert_own_weakness" ON weakness_tracking FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "update_own_weakness" ON weakness_tracking FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_weakness_user_id ON weakness_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_weakness_times_asked ON weakness_tracking(user_id, times_asked DESC);

CREATE TABLE IF NOT EXISTS exam_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject text NOT NULL,
  exam_board text NOT NULL,
  topic text NOT NULL,
  total_marks int NOT NULL,
  possible_marks int NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE exam_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_exam_sessions" ON exam_sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "insert_own_exam_sessions" ON exam_sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_exam_sessions_user_id ON exam_sessions(user_id);
