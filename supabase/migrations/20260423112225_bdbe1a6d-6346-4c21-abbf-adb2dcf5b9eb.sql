
-- Campaigns
CREATE TABLE public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  president_name TEXT NOT NULL,
  party TEXT NOT NULL,
  home_state TEXT NOT NULL,
  current_week INT NOT NULL DEFAULT 1,
  approval NUMERIC NOT NULL DEFAULT 50,
  stats JSONB NOT NULL DEFAULT '{}'::jsonb,
  foreign_relations JSONB NOT NULL DEFAULT '{}'::jsonb,
  congress JSONB NOT NULL DEFAULT '{}'::jsonb,
  party_stability NUMERIC NOT NULL DEFAULT 70,
  polling JSONB NOT NULL DEFAULT '{}'::jsonb,
  state_approval JSONB NOT NULL DEFAULT '{}'::jsonb,
  active_events JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own campaigns" ON public.campaigns FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Decisions
CREATE TABLE public.decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  week INT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  details TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.decisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own decisions" ON public.decisions FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()));

-- Week results
CREATE TABLE public.week_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  week INT NOT NULL,
  score INT NOT NULL,
  summary TEXT NOT NULL,
  state_approval JSONB NOT NULL DEFAULT '{}'::jsonb,
  global_reactions JSONB NOT NULL DEFAULT '[]'::jsonb,
  voter_comments JSONB NOT NULL DEFAULT '[]'::jsonb,
  stat_deltas JSONB NOT NULL DEFAULT '{}'::jsonb,
  events JSONB NOT NULL DEFAULT '[]'::jsonb,
  headlines JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.week_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own week_results" ON public.week_results FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()));

-- Tweets (both POTUS tweets and AI-generated public reactions)
CREATE TABLE public.tweets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  week INT NOT NULL,
  author_handle TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_type TEXT NOT NULL, -- 'potus' | 'public' | 'pundit' | 'politician' | 'foreign'
  content TEXT NOT NULL,
  reply_to UUID REFERENCES public.tweets(id) ON DELETE CASCADE,
  likes INT NOT NULL DEFAULT 0,
  retweets INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tweets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own tweets" ON public.tweets FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()));

-- Cabinet
CREATE TABLE public.cabinet_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  name TEXT NOT NULL,
  persona TEXT NOT NULL,
  appointable BOOLEAN NOT NULL DEFAULT true,
  appointed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.cabinet_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own cabinet" ON public.cabinet_members FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()));

-- Chat messages
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  cabinet_member_id UUID NOT NULL REFERENCES public.cabinet_members(id) ON DELETE CASCADE,
  role TEXT NOT NULL, -- 'user' | 'assistant'
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own chat" ON public.chat_messages FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()));

CREATE INDEX idx_decisions_campaign_week ON public.decisions(campaign_id, week);
CREATE INDEX idx_tweets_campaign ON public.tweets(campaign_id, created_at DESC);
CREATE INDEX idx_chat_member ON public.chat_messages(cabinet_member_id, created_at);
CREATE INDEX idx_week_results_campaign ON public.week_results(campaign_id, week);
