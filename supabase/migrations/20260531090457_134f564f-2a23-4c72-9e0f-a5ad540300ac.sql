CREATE TABLE public.country_military (
  user_id uuid NOT NULL,
  country text NOT NULL,
  stockpile jsonb NOT NULL DEFAULT '{}'::jsonb,
  casualties_total integer NOT NULL DEFAULT 0,
  last_war_week integer,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, country)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.country_military TO authenticated;
GRANT ALL ON public.country_military TO service_role;

ALTER TABLE public.country_military ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cm read"
  ON public.country_military FOR SELECT
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "cm write"
  ON public.country_military FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);