
-- Premium tier table
CREATE TABLE public.premium_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'admin_gift' CHECK (source IN ('purchase','admin_gift')),
  granted_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NULL,
  granted_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL
);

GRANT SELECT ON public.premium_users TO authenticated;
GRANT ALL ON public.premium_users TO service_role;

ALTER TABLE public.premium_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own premium row"
  ON public.premium_users FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- is_premium helper
CREATE OR REPLACE FUNCTION public.is_premium(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.has_role(_user_id, 'admin')
    OR EXISTS (
      SELECT 1 FROM public.premium_users
       WHERE user_id = _user_id
         AND (expires_at IS NULL OR expires_at > now())
    );
$$;

-- Admin grant / revoke
CREATE OR REPLACE FUNCTION public.admin_grant_premium(_user_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  INSERT INTO public.premium_users(user_id, source, granted_by)
    VALUES (_user_id, 'admin_gift', auth.uid())
    ON CONFLICT (user_id) DO UPDATE
      SET source = 'admin_gift', granted_at = now(), expires_at = NULL, granted_by = auth.uid();
END $$;

CREATE OR REPLACE FUNCTION public.admin_revoke_premium(_user_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  DELETE FROM public.premium_users WHERE user_id = _user_id;
END $$;

-- Update week-advance cap: 5 default, 15 premium, unlimited admin
CREATE OR REPLACE FUNCTION public.try_consume_week_advance(_campaign_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_count int;
  v_consumed int;
  v_cap int := 5;
BEGIN
  SELECT user_id INTO v_user_id FROM public.campaigns WHERE id = _campaign_id;
  IF v_user_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'campaign_not_found'); END IF;

  IF public.has_role(v_user_id, 'admin') THEN
    INSERT INTO public.week_advance_log(user_id, campaign_id) VALUES (v_user_id, _campaign_id);
    RETURN jsonb_build_object('ok', true, 'admin', true);
  END IF;

  IF public.is_premium(v_user_id) THEN
    v_cap := 15;
  END IF;

  SELECT count(*) INTO v_count
    FROM public.week_advance_log
   WHERE user_id = v_user_id AND advanced_at > now() - interval '24 hours';

  IF v_count < v_cap THEN
    INSERT INTO public.week_advance_log(user_id, campaign_id) VALUES (v_user_id, _campaign_id);
    RETURN jsonb_build_object('ok', true, 'remaining', v_cap - 1 - v_count, 'cap', v_cap);
  END IF;

  UPDATE public.user_credits
     SET extra_week_credits = extra_week_credits - 1, updated_at = now()
   WHERE user_id = v_user_id AND extra_week_credits > 0
   RETURNING extra_week_credits INTO v_consumed;

  IF v_consumed IS NOT NULL THEN
    INSERT INTO public.week_advance_log(user_id, campaign_id) VALUES (v_user_id, _campaign_id);
    RETURN jsonb_build_object('ok', true, 'credit_used', true, 'credits_left', v_consumed);
  END IF;

  RETURN jsonb_build_object('ok', false, 'reason', 'quota_exceeded', 'cap', v_cap);
END $$;

-- Campaign mods + year + minigame flag
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS start_year int NOT NULL DEFAULT 2026,
  ADD COLUMN IF NOT EXISTS mods jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS election_minigame_played boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS preset_key text NULL;
