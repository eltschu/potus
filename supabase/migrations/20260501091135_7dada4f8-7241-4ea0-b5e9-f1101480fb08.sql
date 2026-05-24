ALTER TABLE public.conflicts
  ADD COLUMN IF NOT EXISTS allies jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS enemy_allies jsonb NOT NULL DEFAULT '[]'::jsonb;