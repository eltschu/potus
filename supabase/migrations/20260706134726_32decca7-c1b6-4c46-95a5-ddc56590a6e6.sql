
CREATE TABLE public.lobbies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  key text NOT NULL,
  name text NOT NULL,
  short_desc text,
  ideology jsonb NOT NULL DEFAULT '{}'::jsonb,
  standing integer NOT NULL DEFAULT 50,
  stance text NOT NULL DEFAULT 'neutral',
  last_effect jsonb NOT NULL DEFAULT '{}'::jsonb,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, key)
);

CREATE INDEX lobbies_campaign_idx ON public.lobbies(campaign_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lobbies TO authenticated;
GRANT ALL ON public.lobbies TO service_role;

ALTER TABLE public.lobbies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage lobbies in their own campaigns"
  ON public.lobbies
  FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = lobbies.campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = lobbies.campaign_id AND c.user_id = auth.uid()));

CREATE POLICY "Admins can read all lobbies"
  ON public.lobbies
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
