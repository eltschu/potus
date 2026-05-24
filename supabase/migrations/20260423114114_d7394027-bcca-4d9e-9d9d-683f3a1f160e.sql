-- 1. Cabinet members: add category, backstory, last_actions, approval, member_tweets
ALTER TABLE public.cabinet_members
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'cabinet',
  ADD COLUMN IF NOT EXISTS backstory text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS approval numeric NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS member_tweets jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 2. World actors (foreign leaders + orgs)
CREATE TABLE IF NOT EXISTS public.world_actors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL,
  kind text NOT NULL, -- 'country' | 'organization'
  country text,
  name text NOT NULL,
  title text NOT NULL,
  persona text NOT NULL DEFAULT '',
  relation integer NOT NULL DEFAULT 50,
  stance text NOT NULL DEFAULT 'neutral',
  is_key boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.world_actors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own world_actors" ON public.world_actors FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = world_actors.campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = world_actors.campaign_id AND c.user_id = auth.uid()));

-- 3. Military actions log
CREATE TABLE IF NOT EXISTS public.military_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL,
  week integer NOT NULL,
  action_type text NOT NULL,
  target text NOT NULL,
  objective text NOT NULL,
  outcome text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.military_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own military_actions" ON public.military_actions FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = military_actions.campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = military_actions.campaign_id AND c.user_id = auth.uid()));

-- 4. Chat messages: support world actors + situation room
ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS world_actor_id uuid,
  ADD COLUMN IF NOT EXISTS scope text;
ALTER TABLE public.chat_messages ALTER COLUMN cabinet_member_id DROP NOT NULL;