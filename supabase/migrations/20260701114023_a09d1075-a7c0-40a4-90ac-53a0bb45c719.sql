
DROP TRIGGER IF EXISTS on_auth_user_created_grant_admin ON auth.users;
CREATE TRIGGER on_auth_user_created_grant_admin
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.auto_grant_admin();

-- Backfill any missing admin rows for the two hardcoded accounts
INSERT INTO public.user_roles(user_id, role)
SELECT id, 'admin'::app_role FROM auth.users
WHERE lower(email) IN ('eltschu897@gmail.com','president@whitehouse.com')
ON CONFLICT DO NOTHING;
