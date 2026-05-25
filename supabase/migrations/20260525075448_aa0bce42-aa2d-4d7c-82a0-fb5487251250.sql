
-- Dedupe cabinet_members: keep earliest row per (campaign_id, role)
WITH ranked AS (
  SELECT id, row_number() OVER (PARTITION BY campaign_id, role ORDER BY created_at ASC, id ASC) AS rn
  FROM public.cabinet_members
)
DELETE FROM public.cabinet_members cm
USING ranked r
WHERE cm.id = r.id AND r.rn > 1;

-- Prevent future duplicates
CREATE UNIQUE INDEX IF NOT EXISTS cabinet_members_campaign_role_uniq
  ON public.cabinet_members (campaign_id, role);
