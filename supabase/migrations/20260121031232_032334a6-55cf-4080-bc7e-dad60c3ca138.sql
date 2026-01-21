-- Add interval multiplier setting for customizing spaced repetition intervals
ALTER TABLE public.user_settings 
ADD COLUMN interval_multiplier numeric DEFAULT 1.0;