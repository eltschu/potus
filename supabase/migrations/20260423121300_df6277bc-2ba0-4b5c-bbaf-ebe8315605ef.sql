
-- 1. Role enum
do $$ begin
  create type public.app_role as enum ('admin', 'user');
exception when duplicate_object then null; end $$;

-- 2. user_roles table
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

-- 3. banned_users table
create table if not exists public.banned_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  banned_at timestamptz not null default now(),
  banned_by uuid references auth.users(id) on delete set null,
  reason text
);
alter table public.banned_users enable row level security;

-- 4. has_role security definer
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;

create or replace function public.is_banned(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.banned_users where user_id = _user_id);
$$;

-- 5. policies for user_roles
drop policy if exists "users see own roles" on public.user_roles;
create policy "users see own roles" on public.user_roles for select
  using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));
drop policy if exists "admins manage roles" on public.user_roles;
create policy "admins manage roles" on public.user_roles for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- 6. policies for banned_users
drop policy if exists "admins manage bans" on public.banned_users;
create policy "admins manage bans" on public.banned_users for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
drop policy if exists "users see own ban" on public.banned_users;
create policy "users see own ban" on public.banned_users for select
  using (auth.uid() = user_id);

-- 7. Replace campaign/related policies: owner OR admin (read), owner-only writes, ban blocks owner
drop policy if exists "own campaigns" on public.campaigns;
create policy "campaigns read" on public.campaigns for select
  using ((auth.uid() = user_id and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'));
create policy "campaigns insert" on public.campaigns for insert
  with check (auth.uid() = user_id and not public.is_banned(auth.uid()));
create policy "campaigns update" on public.campaigns for update
  using (auth.uid() = user_id and not public.is_banned(auth.uid()))
  with check (auth.uid() = user_id and not public.is_banned(auth.uid()));
create policy "campaigns delete" on public.campaigns for delete
  using ((auth.uid() = user_id and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'));

-- Helper macro: rebuild owner-or-admin-read policies on related tables
-- We'll do each one explicitly.

-- cabinet_members
drop policy if exists "own cabinet" on public.cabinet_members;
create policy "cabinet read" on public.cabinet_members for select
  using (exists (select 1 from public.campaigns c where c.id = cabinet_members.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "cabinet write" on public.cabinet_members for all
  using (exists (select 1 from public.campaigns c where c.id = cabinet_members.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = cabinet_members.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- chat_messages
drop policy if exists "own chat" on public.chat_messages;
create policy "chat read" on public.chat_messages for select
  using (exists (select 1 from public.campaigns c where c.id = chat_messages.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "chat write" on public.chat_messages for all
  using (exists (select 1 from public.campaigns c where c.id = chat_messages.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = chat_messages.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- decisions
drop policy if exists "own decisions" on public.decisions;
create policy "decisions read" on public.decisions for select
  using (exists (select 1 from public.campaigns c where c.id = decisions.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "decisions write" on public.decisions for all
  using (exists (select 1 from public.campaigns c where c.id = decisions.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = decisions.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- tweets
drop policy if exists "own tweets" on public.tweets;
create policy "tweets read" on public.tweets for select
  using (exists (select 1 from public.campaigns c where c.id = tweets.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "tweets write" on public.tweets for all
  using (exists (select 1 from public.campaigns c where c.id = tweets.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = tweets.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- week_results
drop policy if exists "own week_results" on public.week_results;
create policy "weekres read" on public.week_results for select
  using (exists (select 1 from public.campaigns c where c.id = week_results.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "weekres write" on public.week_results for all
  using (exists (select 1 from public.campaigns c where c.id = week_results.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = week_results.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- world_actors
drop policy if exists "own world_actors" on public.world_actors;
create policy "world read" on public.world_actors for select
  using (exists (select 1 from public.campaigns c where c.id = world_actors.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "world write" on public.world_actors for all
  using (exists (select 1 from public.campaigns c where c.id = world_actors.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = world_actors.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- military_actions
drop policy if exists "own military_actions" on public.military_actions;
create policy "mil read" on public.military_actions for select
  using (exists (select 1 from public.campaigns c where c.id = military_actions.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "mil write" on public.military_actions for all
  using (exists (select 1 from public.campaigns c where c.id = military_actions.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = military_actions.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- situation_reports
drop policy if exists "own situation_reports" on public.situation_reports;
create policy "sitrep read" on public.situation_reports for select
  using (exists (select 1 from public.campaigns c where c.id = situation_reports.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "sitrep write" on public.situation_reports for all
  using (exists (select 1 from public.campaigns c where c.id = situation_reports.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = situation_reports.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- elections
drop policy if exists "own elections" on public.elections;
create policy "elec read" on public.elections for select
  using (exists (select 1 from public.campaigns c where c.id = elections.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "elec write" on public.elections for all
  using (exists (select 1 from public.campaigns c where c.id = elections.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = elections.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- campaign_actions
drop policy if exists "own campaign_actions" on public.campaign_actions;
create policy "campact read" on public.campaign_actions for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_actions.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "campact write" on public.campaign_actions for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_actions.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_actions.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- campaign_staff
drop policy if exists "own campaign_staff" on public.campaign_staff;
create policy "campstaff read" on public.campaign_staff for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_staff.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "campstaff write" on public.campaign_staff for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_staff.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_staff.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- replacement_pool
drop policy if exists "own replacement_pool" on public.replacement_pool;
create policy "pool read" on public.replacement_pool for select
  using (exists (select 1 from public.campaigns c where c.id = replacement_pool.campaign_id
    and ((c.user_id = auth.uid() and not public.is_banned(auth.uid())) or public.has_role(auth.uid(), 'admin'))));
create policy "pool write" on public.replacement_pool for all
  using (exists (select 1 from public.campaigns c where c.id = replacement_pool.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())))
  with check (exists (select 1 from public.campaigns c where c.id = replacement_pool.campaign_id and c.user_id = auth.uid() and not public.is_banned(auth.uid())));

-- 8. Admin RPC: list all users with stats (admins only)
create or replace function public.admin_list_users()
returns table (user_id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, is_banned boolean, is_admin boolean, campaign_count bigint)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'forbidden';
  end if;
  return query
  select u.id, u.email::text, u.created_at, u.last_sign_in_at,
    exists(select 1 from public.banned_users b where b.user_id = u.id) as is_banned,
    public.has_role(u.id, 'admin') as is_admin,
    (select count(*) from public.campaigns c where c.user_id = u.id) as campaign_count
  from auth.users u
  order by u.created_at desc;
end $$;

-- 9. Seed admin
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role from auth.users where lower(email) = 'eltschu897@gmail.com'
on conflict (user_id, role) do nothing;
