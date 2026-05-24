-- Secretary Mode foundation
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'potus',
  ADD COLUMN IF NOT EXISTS secretary_role text,
  ADD COLUMN IF NOT EXISTS player_name text,
  ADD COLUMN IF NOT EXISTS player_persona text,
  ADD COLUMN IF NOT EXISTS potus_persona jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS presidential_approval numeric NOT NULL DEFAULT 60,
  ADD COLUMN IF NOT EXISTS weekly_agenda jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS dept_stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS dept_budget jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS player_polling jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Department staff: extend cabinet_members usage with a department field.
-- 'department' = which department they belong to (e.g. 'SECDEF'). NULL = main cabinet/staff/wh.
ALTER TABLE public.cabinet_members
  ADD COLUMN IF NOT EXISTS department text,
  ADD COLUMN IF NOT EXISTS reports_to text;

-- Department actions (parallel to campaign_actions but for secretary's own dept work)
CREATE TABLE IF NOT EXISTS public.dept_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL,
  week integer NOT NULL,
  department text NOT NULL,
  action_type text NOT NULL,
  title text NOT NULL,
  details text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  outcome text,
  stat_impact jsonb NOT NULL DEFAULT '{}'::jsonb,
  approval_delta numeric NOT NULL DEFAULT 0,
  presidential_delta numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dept_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "deptact read" ON public.dept_actions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = dept_actions.campaign_id
    AND ((c.user_id = auth.uid() AND NOT public.is_banned(auth.uid())) OR public.has_role(auth.uid(), 'admin')))
);
CREATE POLICY "deptact write" ON public.dept_actions FOR ALL USING (
  EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = dept_actions.campaign_id
    AND c.user_id = auth.uid() AND NOT public.is_banned(auth.uid()))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = dept_actions.campaign_id
    AND c.user_id = auth.uid() AND NOT public.is_banned(auth.uid()))
);

-- POTUS weekly agenda log + compliance tracking
CREATE TABLE IF NOT EXISTS public.potus_agendas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL,
  week integer NOT NULL,
  directive text NOT NULL,
  priorities jsonb NOT NULL DEFAULT '[]'::jsonb,
  tone text,
  compliance_score integer,
  potus_reaction text,
  presidential_delta numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.potus_agendas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agenda read" ON public.potus_agendas FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = potus_agendas.campaign_id
    AND ((c.user_id = auth.uid() AND NOT public.is_banned(auth.uid())) OR public.has_role(auth.uid(), 'admin')))
);
CREATE POLICY "agenda write" ON public.potus_agendas FOR ALL USING (
  EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = potus_agendas.campaign_id
    AND c.user_id = auth.uid() AND NOT public.is_banned(auth.uid()))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = potus_agendas.campaign_id
    AND c.user_id = auth.uid() AND NOT public.is_banned(auth.uid()))
);