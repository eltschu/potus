
DROP FUNCTION IF EXISTS public.admin_list_users();

CREATE FUNCTION public.admin_list_users()
RETURNS TABLE(
  user_id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz,
  is_banned boolean, is_admin boolean, is_owner boolean, is_ultimate boolean,
  campaign_count bigint
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN QUERY
  SELECT u.id, u.email::text, u.created_at, u.last_sign_in_at,
    EXISTS(SELECT 1 FROM public.banned_users b WHERE b.user_id = u.id),
    public.has_role(u.id, 'admin'),
    public.is_owner(u.id),
    public.is_ultimate(u.id),
    (SELECT count(*) FROM public.campaigns c WHERE c.user_id = u.id)
  FROM auth.users u
  ORDER BY u.created_at DESC;
END $$;
