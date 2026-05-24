
-- Campaign-level additions
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS game_status text NOT NULL DEFAULT 'active', -- active|impeached|defeated|reelected|term_limited
  ADD COLUMN IF NOT EXISTS term_number integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS last_sotu_week integer,
  ADD COLUMN IF NOT EXISTS congress_detail jsonb NOT NULL DEFAULT '{}'::jsonb, -- {house_dem,house_rep,senate_dem,senate_rep,speaker_approval,potus_congress_approval}
  ADD COLUMN IF NOT EXISTS military_stats jsonb NOT NULL DEFAULT '{}'::jsonb, -- {readiness,morale,troops_deployed,active_theaters,casualties_total,operations_success_rate}
  ADD COLUMN IF NOT EXISTS global_rankings jsonb NOT NULL DEFAULT '{}'::jsonb, -- {gdp:[...top5], military:[...], soft_power:[...], approval_world:[...], ...}
  ADD COLUMN IF NOT EXISTS campaign_mode boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS campaign_funds numeric NOT NULL DEFAULT 0;

-- Replacement candidate pool
CREATE TABLE IF NOT EXISTS public.replacement_pool (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL,
  term_number integer NOT NULL DEFAULT 1,
  role text NOT NULL,
  name text NOT NULL,
  persona text NOT NULL,
  backstory text NOT NULL,
  expected_approval integer NOT NULL DEFAULT 50,
  ideology text,
  used boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.replacement_pool ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own replacement_pool" ON public.replacement_pool FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = replacement_pool.campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = replacement_pool.campaign_id AND c.user_id = auth.uid()));
CREATE INDEX IF NOT EXISTS idx_replacement_pool_campaign_role ON public.replacement_pool(campaign_id, role, term_number);

-- Weekly situation reports (military/intel only)
CREATE TABLE IF NOT EXISTS public.situation_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL,
  week integer NOT NULL,
  threat_level text NOT NULL DEFAULT 'moderate',
  summary text NOT NULL,
  intel_briefs jsonb NOT NULL DEFAULT '[]'::jsonb,
  hotspots jsonb NOT NULL DEFAULT '[]'::jsonb,
  recommended_actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.situation_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own situation_reports" ON public.situation_reports FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = situation_reports.campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = situation_reports.campaign_id AND c.user_id = auth.uid()));
CREATE INDEX IF NOT EXISTS idx_situation_reports_campaign_week ON public.situation_reports(campaign_id, week DESC);

-- Campaign staff (re-election only)
CREATE TABLE IF NOT EXISTS public.campaign_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL,
  role text NOT NULL,
  name text NOT NULL,
  persona text NOT NULL,
  backstory text NOT NULL,
  effectiveness integer NOT NULL DEFAULT 50,
  cost integer NOT NULL DEFAULT 0,
  appointed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.campaign_staff ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own campaign_staff" ON public.campaign_staff FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_staff.campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_staff.campaign_id AND c.user_id = auth.uid()));

-- Campaign actions: rallies and ads in specific states
CREATE TABLE IF NOT EXISTS public.campaign_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL,
  week integer NOT NULL,
  action_type text NOT NULL, -- rally | ad | fundraiser | debate_prep
  state text,
  message text,
  cost integer NOT NULL DEFAULT 0,
  outcome text,
  approval_delta numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.campaign_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own campaign_actions" ON public.campaign_actions FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_actions.campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_actions.campaign_id AND c.user_id = auth.uid()));
CREATE INDEX IF NOT EXISTS idx_campaign_actions_campaign_week ON public.campaign_actions(campaign_id, week DESC);

-- Elections (midterm + presidential history)
CREATE TABLE IF NOT EXISTS public.elections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL,
  week integer NOT NULL,
  kind text NOT NULL, -- midterm | presidential
  potus_won boolean,
  popular_vote_pct numeric,
  electoral_votes integer,
  opponent_name text,
  opponent_party text,
  state_results jsonb NOT NULL DEFAULT '{}'::jsonb,
  house_seats jsonb NOT NULL DEFAULT '{}'::jsonb,
  senate_seats jsonb NOT NULL DEFAULT '{}'::jsonb,
  summary text,
  headlines jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.elections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own elections" ON public.elections FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = elections.campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = elections.campaign_id AND c.user_id = auth.uid()));

-- Add narrative recap to week_results (for screen 3)
ALTER TABLE public.week_results
  ADD COLUMN IF NOT EXISTS narrative_recap text,
  ADD COLUMN IF NOT EXISTS military_outcomes jsonb NOT NULL DEFAULT '[]'::jsonb;
