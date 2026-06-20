
CREATE TABLE public.x_users (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  handle text NOT NULL,
  display_name text NOT NULL,
  bio text NOT NULL DEFAULT '',
  verified_kind text NOT NULL DEFAULT 'none',
  follower_count integer NOT NULL DEFAULT 0,
  following_count integer NOT NULL DEFAULT 0,
  persona text NOT NULL DEFAULT 'public',
  ref_kind text NOT NULL DEFAULT 'public',
  cabinet_member_id uuid REFERENCES public.cabinet_members(id) ON DELETE CASCADE,
  joined_year integer NOT NULL DEFAULT 2020,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, handle)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.x_users TO authenticated;
GRANT ALL ON public.x_users TO service_role;

ALTER TABLE public.x_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own campaign x_users"
ON public.x_users FOR ALL
USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = x_users.campaign_id AND c.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = x_users.campaign_id AND c.user_id = auth.uid()));

CREATE INDEX x_users_campaign_idx ON public.x_users(campaign_id);

ALTER TABLE public.tweets ADD COLUMN IF NOT EXISTS x_user_id uuid REFERENCES public.x_users(id) ON DELETE SET NULL;
ALTER TABLE public.tweets ADD COLUMN IF NOT EXISTS verified_kind text;
CREATE INDEX IF NOT EXISTS tweets_x_user_idx ON public.tweets(x_user_id);
