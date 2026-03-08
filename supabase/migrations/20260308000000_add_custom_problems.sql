-- Custom problems table for user-defined problems not in NeetCode 150
CREATE TABLE IF NOT EXISTS custom_problems (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  -- Stable integer ID used as the in-memory numeric problem ID (starts above NeetCode 150 range)
  client_id bigint GENERATED ALWAYS AS IDENTITY (START WITH 10001),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  url text DEFAULT '',
  difficulty text DEFAULT 'Medium' CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  topic text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, name)
);

ALTER TABLE custom_problems ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own custom problems"
  ON custom_problems FOR ALL
  USING (auth.uid() = user_id);
