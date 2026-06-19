CREATE TABLE public.bills (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  week_proposed int NOT NULL,
  week_resolved int,
  title text NOT NULL,
  summary text NOT NULL,
  sponsor text NOT NULL,
  sponsor_party text,
  topic text NOT NULL,
  status text NOT NULL DEFAULT 'pending_signature',
  house_yea int NOT NULL DEFAULT 0,
  house_nay int NOT NULL DEFAULT 0,
  senate_yea int NOT NULL DEFAULT 0,
  senate_nay int NOT NULL DEFAULT 0,
  effects jsonb NOT NULL DEFAULT '{}'::jsonb,
  potus_action text,
  override_attempted boolean NOT NULL DEFAULT false,
  override_house_yea int,
  override_senate_yea int,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bills_campaign_status_idx ON public.bills(campaign_id, status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bills TO authenticated;
GRANT ALL ON public.bills TO service_role;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own campaign bills" ON public.bills FOR ALL
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = bills.campaign_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = bills.campaign_id AND c.user_id = auth.uid()));