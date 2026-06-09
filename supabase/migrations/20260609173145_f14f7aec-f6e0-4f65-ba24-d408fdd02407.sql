
ALTER TABLE public.premium_users
  ADD COLUMN IF NOT EXISTS tier text NOT NULL DEFAULT 'premium';

CREATE OR REPLACE FUNCTION public.is_ultimate(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.premium_users
    WHERE user_id = _user_id
      AND tier = 'ultimate'
      AND (expires_at IS NULL OR expires_at > now())
  );
$$;

CREATE OR REPLACE FUNCTION public.try_consume_week_advance(_campaign_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

  IF public.is_ultimate(v_user_id) THEN
    v_cap := 25;
  ELSIF public.is_premium(v_user_id) THEN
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
   WHERE v_consumed IS NULL AND user_id = v_user_id AND extra_week_credits > 0
   RETURNING extra_week_credits INTO v_consumed;

  IF v_consumed IS NOT NULL THEN
    INSERT INTO public.week_advance_log(user_id, campaign_id) VALUES (v_user_id, _campaign_id);
    RETURN jsonb_build_object('ok', true, 'credit_used', true, 'credits_left', v_consumed);
  END IF;

  RETURN jsonb_build_object('ok', false, 'reason', 'quota_exceeded', 'cap', v_cap);
END $$;
