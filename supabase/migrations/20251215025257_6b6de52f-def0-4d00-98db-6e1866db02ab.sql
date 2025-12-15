-- Add columns for code solution and notes history
ALTER TABLE public.problem_progress 
ADD COLUMN IF NOT EXISTS code_solution TEXT,
ADD COLUMN IF NOT EXISTS notes_history JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS time_complexity TEXT,
ADD COLUMN IF NOT EXISTS space_complexity TEXT;