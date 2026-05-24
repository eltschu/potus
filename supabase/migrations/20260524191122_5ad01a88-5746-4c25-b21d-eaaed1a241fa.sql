
-- access_codes
create table public.access_codes (
  code text primary key,
  created_by uuid not null,
  used_by uuid,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.access_codes enable row level security;
create policy "admins manage access codes" on public.access_codes
  for all using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- week_advance_log
create table public.week_advance_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  campaign_id uuid not null,
  advanced_at timestamptz not null default now()
);
create index week_advance_log_user_time_idx on public.week_advance_log(user_id, advanced_at desc);
alter table public.week_advance_log enable row level security;
create policy "users read own log" on public.week_advance_log
  for select using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));

-- user_credits
create table public.user_credits (
  user_id uuid primary key,
  extra_week_credits int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.user_credits enable row level security;
create policy "users read own credits" on public.user_credits
  for select using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));
create policy "admins manage credits" on public.user_credits
  for all using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- validate access code (public, pre-signup)
create or replace function public.validate_access_code(_code text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists(select 1 from public.access_codes where code = _code and used_by is null);
$$;

-- redeem access code (auth required)
create or replace function public.redeem_access_code(_code text)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return false; end if;
  update public.access_codes
    set used_by = v_uid, used_at = now()
    where code = _code and used_by is null;
  return found;
end $$;

-- admin create access code
create or replace function public.admin_create_access_code()
returns text
language plpgsql security definer set search_path = public
as $$
declare v_code text;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'forbidden'; end if;
  v_code := upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 10));
  insert into public.access_codes(code, created_by) values (v_code, auth.uid());
  return v_code;
end $$;

-- admin grant weeks
create or replace function public.admin_grant_weeks(_user_id uuid, _amount int)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'forbidden'; end if;
  insert into public.user_credits(user_id, extra_week_credits, updated_at)
    values (_user_id, _amount, now())
    on conflict (user_id) do update
      set extra_week_credits = greatest(0, public.user_credits.extra_week_credits + _amount),
          updated_at = now();
end $$;

-- admin list access codes
create or replace function public.admin_list_access_codes()
returns table(code text, created_at timestamptz, used_at timestamptz, used_by_email text)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'forbidden'; end if;
  return query
  select ac.code, ac.created_at, ac.used_at, u.email::text
  from public.access_codes ac
  left join auth.users u on u.id = ac.used_by
  order by ac.created_at desc;
end $$;

-- can advance week (also consumes a credit if quota exhausted) + logs
create or replace function public.try_consume_week_advance(_campaign_id uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_user_id uuid;
  v_count int;
  v_consumed int;
begin
  select user_id into v_user_id from public.campaigns where id = _campaign_id;
  if v_user_id is null then return jsonb_build_object('ok', false, 'reason', 'campaign_not_found'); end if;

  if public.has_role(v_user_id, 'admin') then
    insert into public.week_advance_log(user_id, campaign_id) values (v_user_id, _campaign_id);
    return jsonb_build_object('ok', true, 'admin', true);
  end if;

  select count(*) into v_count
    from public.week_advance_log
    where user_id = v_user_id and advanced_at > now() - interval '24 hours';

  if v_count < 5 then
    insert into public.week_advance_log(user_id, campaign_id) values (v_user_id, _campaign_id);
    return jsonb_build_object('ok', true, 'remaining', 4 - v_count);
  end if;

  -- quota exhausted, try credit
  update public.user_credits
    set extra_week_credits = extra_week_credits - 1, updated_at = now()
    where user_id = v_user_id and extra_week_credits > 0
    returning extra_week_credits into v_consumed;

  if v_consumed is not null then
    insert into public.week_advance_log(user_id, campaign_id) values (v_user_id, _campaign_id);
    return jsonb_build_object('ok', true, 'credit_used', true, 'credits_left', v_consumed);
  end if;

  return jsonb_build_object('ok', false, 'reason', 'quota_exceeded');
end $$;

-- Seed admin for eltschu897@gmail.com (if user exists now)
insert into public.user_roles (user_id, role)
  select id, 'admin'::app_role from auth.users where email = 'eltschu897@gmail.com'
  on conflict do nothing;

-- Trigger to auto-grant admin to that email on future signup
create or replace function public.auto_grant_admin()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.email = 'eltschu897@gmail.com' then
    insert into public.user_roles(user_id, role) values (new.id, 'admin')
      on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists auto_grant_admin_trigger on auth.users;
create trigger auto_grant_admin_trigger
  after insert on auth.users
  for each row execute function public.auto_grant_admin();
