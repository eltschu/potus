ALTER TABLE public.x_users ADD COLUMN IF NOT EXISTS is_followed_by_potus boolean NOT NULL DEFAULT false;
UPDATE public.x_users SET is_followed_by_potus = true WHERE ref_kind = 'cabinet';