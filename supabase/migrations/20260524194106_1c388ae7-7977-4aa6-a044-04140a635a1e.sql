ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS values_positions jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS cabinet_archetype text NOT NULL DEFAULT 'mixed';