
CREATE OR REPLACE FUNCTION public.is_owner(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM auth.users WHERE id = _user_id AND lower(email) = 'eltschu897@gmail.com');
$$;

CREATE OR REPLACE FUNCTION public.owner_grant_admin(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  INSERT INTO public.user_roles(user_id, role) VALUES (_user_id, 'admin') ON CONFLICT DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.owner_revoke_admin(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF public.is_owner(_user_id) THEN RAISE EXCEPTION 'cannot revoke owner'; END IF;
  DELETE FROM public.user_roles WHERE user_id = _user_id AND role = 'admin';
END $$;

CREATE OR REPLACE FUNCTION public.admin_grant_ultimate(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  INSERT INTO public.premium_users(user_id, source, tier, granted_by)
    VALUES (_user_id, 'admin_gift', 'ultimate', auth.uid())
    ON CONFLICT (user_id) DO UPDATE
      SET source = 'admin_gift', tier = 'ultimate', granted_at = now(), expires_at = NULL, granted_by = auth.uid();
END $$;

CREATE OR REPLACE FUNCTION public.admin_revoke_ultimate(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.premium_users SET tier = 'premium' WHERE user_id = _user_id AND tier = 'ultimate';
END $$;

-- Backfill: ensure owner + president account have admin
INSERT INTO public.user_roles(user_id, role)
SELECT id, 'admin' FROM auth.users
WHERE lower(email) IN ('eltschu897@gmail.com', 'president@whitehouse.com')
ON CONFLICT DO NOTHING;
