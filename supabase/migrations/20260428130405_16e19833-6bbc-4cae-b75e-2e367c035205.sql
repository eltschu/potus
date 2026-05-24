
create table public.conflicts (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null,
  enemy text not null,
  enemy_kind text not null default 'state',
  theater text,
  status text not null default 'active',
  started_week integer not null,
  ended_week integer,
  escalation integer not null default 30,
  public_support integer not null default 50,
  us_casualties integer not null default 0,
  enemy_casualties integer not null default 0,
  civilian_casualties integer not null default 0,
  us_deployed jsonb not null default '{}'::jsonb,
  enemy_forces jsonb not null default '{}'::jsonb,
  objective text,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conflict_events (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null,
  conflict_id uuid not null,
  week integer not null,
  kind text not null,
  title text not null,
  description text not null default '',
  deployed_delta jsonb not null default '{}'::jsonb,
  enemy_delta jsonb not null default '{}'::jsonb,
  us_casualties integer not null default 0,
  enemy_casualties integer not null default 0,
  status text not null default 'logged',
  created_at timestamptz not null default now()
);

alter table public.conflicts enable row level security;
alter table public.conflict_events enable row level security;

create policy "conflicts read" on public.conflicts for select using (
  exists (select 1 from public.campaigns c where c.id = conflicts.campaign_id
    and ((c.user_id = auth.uid() and not is_banned(auth.uid())) or has_role(auth.uid(), 'admin')))
);
create policy "conflicts write" on public.conflicts for all using (
  exists (select 1 from public.campaigns c where c.id = conflicts.campaign_id
    and c.user_id = auth.uid() and not is_banned(auth.uid()))
) with check (
  exists (select 1 from public.campaigns c where c.id = conflicts.campaign_id
    and c.user_id = auth.uid() and not is_banned(auth.uid()))
);

create policy "cevents read" on public.conflict_events for select using (
  exists (select 1 from public.campaigns c where c.id = conflict_events.campaign_id
    and ((c.user_id = auth.uid() and not is_banned(auth.uid())) or has_role(auth.uid(), 'admin')))
);
create policy "cevents write" on public.conflict_events for all using (
  exists (select 1 from public.campaigns c where c.id = conflict_events.campaign_id
    and c.user_id = auth.uid() and not is_banned(auth.uid()))
) with check (
  exists (select 1 from public.campaigns c where c.id = conflict_events.campaign_id
    and c.user_id = auth.uid() and not is_banned(auth.uid()))
);

create index conflicts_campaign_idx on public.conflicts(campaign_id);
create index cevents_conflict_idx on public.conflict_events(conflict_id);
