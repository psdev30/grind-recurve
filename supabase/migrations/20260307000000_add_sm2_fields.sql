-- Add proper SM-2 fields to problem_progress
-- These were previously stored only in localStorage; now persisted in DB
ALTER TABLE public.problem_progress
  ADD COLUMN IF NOT EXISTS ease_factor NUMERIC DEFAULT 2.5,
  ADD COLUMN IF NOT EXISTS interval_days INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS retired BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS success_count INTEGER DEFAULT 0;

-- Backfill success_count from review_count for existing rows (conservative estimate)
UPDATE public.problem_progress
SET success_count = GREATEST(0, review_count - 1)
WHERE review_count > 0 AND success_count = 0;

-- Add new simplified settings columns to user_settings
ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS daily_new_problems INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS max_reviews_per_day INTEGER DEFAULT 5;

-- Backfill retired flag from the old workaround pattern
-- (next_review >= 2099 OR notes starts with '[RETIRED]')
UPDATE public.problem_progress
SET retired = true
WHERE
  (next_review IS NOT NULL AND EXTRACT(YEAR FROM next_review) >= 2099)
  OR (notes IS NOT NULL AND notes LIKE '[RETIRED]%');

-- Clean up the [RETIRED] prefix from notes now that we have a real column
UPDATE public.problem_progress
SET notes = LTRIM(SUBSTRING(notes FROM 10), ' ')
WHERE notes IS NOT NULL AND notes LIKE '[RETIRED]%';
