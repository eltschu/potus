-- Inbox messages: AI characters can contact the player first
CREATE TABLE public.inbox_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL,
  week INTEGER NOT NULL,
  sender_kind TEXT NOT NULL, -- 'cabinet' | 'world_actor'
  sender_id UUID NOT NULL,   -- cabinet_member_id or world_actor_id
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  urgency TEXT NOT NULL DEFAULT 'normal', -- 'low'|'normal'|'urgent'
  read BOOLEAN NOT NULL DEFAULT false,
  related_event_title TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.inbox_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "inbox read" ON public.inbox_messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM campaigns c WHERE c.id = inbox_messages.campaign_id
    AND ((c.user_id = auth.uid() AND NOT is_banned(auth.uid())) OR has_role(auth.uid(),'admin')))
);
CREATE POLICY "inbox write" ON public.inbox_messages FOR ALL USING (
  EXISTS (SELECT 1 FROM campaigns c WHERE c.id = inbox_messages.campaign_id AND c.user_id = auth.uid() AND NOT is_banned(auth.uid()))
) WITH CHECK (
  EXISTS (SELECT 1 FROM campaigns c WHERE c.id = inbox_messages.campaign_id AND c.user_id = auth.uid() AND NOT is_banned(auth.uid()))
);

-- Event responses: player drafts a reply to a specific active event
CREATE TABLE public.event_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL,
  week INTEGER NOT NULL,
  event_title TEXT NOT NULL,
  response_text TEXT NOT NULL,
  outcome TEXT, -- 'positive'|'neutral'|'escalated'
  outcome_detail TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.event_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "evresp read" ON public.event_responses FOR SELECT USING (
  EXISTS (SELECT 1 FROM campaigns c WHERE c.id = event_responses.campaign_id
    AND ((c.user_id = auth.uid() AND NOT is_banned(auth.uid())) OR has_role(auth.uid(),'admin')))
);
CREATE POLICY "evresp write" ON public.event_responses FOR ALL USING (
  EXISTS (SELECT 1 FROM campaigns c WHERE c.id = event_responses.campaign_id AND c.user_id = auth.uid() AND NOT is_banned(auth.uid()))
) WITH CHECK (
  EXISTS (SELECT 1 FROM campaigns c WHERE c.id = event_responses.campaign_id AND c.user_id = auth.uid() AND NOT is_banned(auth.uid()))
);

-- UN resolutions
CREATE TABLE public.un_resolutions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL,
  week INTEGER NOT NULL,
  body TEXT NOT NULL DEFAULT 'general', -- 'general' | 'security'
  sponsor TEXT NOT NULL,                -- country name or 'United States'
  sponsor_is_player BOOLEAN NOT NULL DEFAULT false,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',  -- 'open'|'passed'|'failed'|'vetoed'
  player_vote TEXT,                     -- 'yes'|'no'|'abstain' once player votes
  result_summary TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.un_resolutions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "unres read" ON public.un_resolutions FOR SELECT USING (
  EXISTS (SELECT 1 FROM campaigns c WHERE c.id = un_resolutions.campaign_id
    AND ((c.user_id = auth.uid() AND NOT is_banned(auth.uid())) OR has_role(auth.uid(),'admin')))
);
CREATE POLICY "unres write" ON public.un_resolutions FOR ALL USING (
  EXISTS (SELECT 1 FROM campaigns c WHERE c.id = un_resolutions.campaign_id AND c.user_id = auth.uid() AND NOT is_banned(auth.uid()))
) WITH CHECK (
  EXISTS (SELECT 1 FROM campaigns c WHERE c.id = un_resolutions.campaign_id AND c.user_id = auth.uid() AND NOT is_banned(auth.uid()))
);

-- UN votes (one per actor per resolution)
CREATE TABLE public.un_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  resolution_id UUID NOT NULL,
  voter_name TEXT NOT NULL,
  voter_country TEXT,
  vote TEXT NOT NULL, -- 'yes'|'no'|'abstain'|'veto'
  is_p5 BOOLEAN NOT NULL DEFAULT false,
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.un_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "unvotes read" ON public.un_votes FOR SELECT USING (
  EXISTS (SELECT 1 FROM un_resolutions r JOIN campaigns c ON c.id = r.campaign_id
    WHERE r.id = un_votes.resolution_id
    AND ((c.user_id = auth.uid() AND NOT is_banned(auth.uid())) OR has_role(auth.uid(),'admin')))
);
CREATE POLICY "unvotes write" ON public.un_votes FOR ALL USING (
  EXISTS (SELECT 1 FROM un_resolutions r JOIN campaigns c ON c.id = r.campaign_id
    WHERE r.id = un_votes.resolution_id AND c.user_id = auth.uid() AND NOT is_banned(auth.uid()))
) WITH CHECK (
  EXISTS (SELECT 1 FROM un_resolutions r JOIN campaigns c ON c.id = r.campaign_id
    WHERE r.id = un_votes.resolution_id AND c.user_id = auth.uid() AND NOT is_banned(auth.uid()))
);

-- Add column for US UN ambassador (separate from cabinet)
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS un_ambassador JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_inbox_campaign_week ON public.inbox_messages(campaign_id, week DESC);
CREATE INDEX IF NOT EXISTS idx_evresp_campaign_week ON public.event_responses(campaign_id, week DESC);
CREATE INDEX IF NOT EXISTS idx_unres_campaign_week ON public.un_resolutions(campaign_id, week DESC);
CREATE INDEX IF NOT EXISTS idx_unvotes_resolution ON public.un_votes(resolution_id);