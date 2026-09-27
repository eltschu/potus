CREATE TABLE public.campaign_memory (
  campaign_id uuid PRIMARY KEY REFERENCES public.campaigns(id) ON DELETE CASCADE,
  summary text NOT NULL DEFAULT '',
  facts jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_week integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.campaign_memory TO authenticated;
GRANT ALL ON public.campaign_memory TO service_role;
ALTER TABLE public.campaign_memory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read memory" ON public.campaign_memory FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.user_id = auth.uid()));