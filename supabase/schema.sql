-- =====================================================================
-- Judiel Portfolio — Supabase schema
-- Run once in Supabase → SQL Editor → New query → Run.
-- Safe to re-run: uses IF NOT EXISTS / OR REPLACE / DROP POLICY IF EXISTS.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Admins: who may write. Rows are added by hand (step 4 in README).
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- A signed-in user can only see their own admin row (if any).
-- There are NO insert/update/delete policies, so nobody can make
-- themselves admin through the API — only via the SQL Editor.
drop policy if exists "admins: read own row" on public.admins;
create policy "admins: read own row"
  on public.admins for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- 2. is_admin(): used by RLS policies and by the Node API.
--    SECURITY DEFINER so it can read admins regardless of caller.
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant  execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- 3. Showcase items: everything dynamic on the site lives here.
--    kind = which section it renders in.
-- ---------------------------------------------------------------------
create table if not exists public.showcase_items (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('feature', 'module', 'changelog', 'wireframe', 'figma')),
  title       text not null check (char_length(title) between 1 and 120),
  body        text check (char_length(body) <= 2000),
  tag         text check (char_length(tag) <= 40),       -- filter chip / version / "Low-fi" etc.
  image_url   text check (char_length(image_url) <= 500),
  link_url    text check (char_length(link_url) <= 500),
  sort_order  integer not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists showcase_items_kind_order_idx
  on public.showcase_items (kind, sort_order);

-- Keep updated_at fresh on every edit.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists showcase_items_touch on public.showcase_items;
create trigger showcase_items_touch
  before update on public.showcase_items
  for each row execute function public.touch_updated_at();

alter table public.showcase_items enable row level security;

-- Public visitors (and everyone else) can read PUBLISHED items.
drop policy if exists "items: public read published" on public.showcase_items;
create policy "items: public read published"
  on public.showcase_items for select
  to anon, authenticated
  using (published = true);

-- Admins can also read drafts.
drop policy if exists "items: admin read all" on public.showcase_items;
create policy "items: admin read all"
  on public.showcase_items for select
  to authenticated
  using ((select public.is_admin()));

-- Only admins can write.
drop policy if exists "items: admin insert" on public.showcase_items;
create policy "items: admin insert"
  on public.showcase_items for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "items: admin update" on public.showcase_items;
create policy "items: admin update"
  on public.showcase_items for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "items: admin delete" on public.showcase_items;
create policy "items: admin delete"
  on public.showcase_items for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Site settings: one JSON row (availability toggles, hero, about, contact…)
-- ---------------------------------------------------------------------
create table if not exists public.site_settings (
  id         smallint primary key default 1 check (id = 1),
  data       jsonb not null default $t${}$t$::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists site_settings_touch on public.site_settings;
create trigger site_settings_touch
  before update on public.site_settings
  for each row execute function public.touch_updated_at();

alter table public.site_settings enable row level security;

drop policy if exists "settings: public read" on public.site_settings;
create policy "settings: public read"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "settings: admin insert" on public.site_settings;
create policy "settings: admin insert"
  on public.site_settings for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "settings: admin update" on public.site_settings;
create policy "settings: admin update"
  on public.site_settings for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- More editable sections: projects, experience, skills, education, certs
-- ---------------------------------------------------------------------
alter table public.showcase_items add column if not exists link2_url text check (char_length(link2_url) <= 500);
alter table public.showcase_items drop constraint if exists showcase_items_tag_check;
alter table public.showcase_items add constraint showcase_items_tag_check check (char_length(tag) <= 200);
alter table public.showcase_items drop constraint if exists showcase_items_kind_check;
alter table public.showcase_items add constraint showcase_items_kind_check check (kind in (
  $t$feature$t$, $t$module$t$, $t$changelog$t$, $t$wireframe$t$, $t$figma$t$,
  $t$project$t$, $t$experience$t$, $t$skill$t$, $t$education$t$, $t$certification$t$
));

-- ---------------------------------------------------------------------
-- Project inquiries from the /hire form. Visitors can't read or write
-- this table directly: they can only call submit_inquiry(), which
-- rate-limits. Only admins can read and delete.
-- ---------------------------------------------------------------------
create table if not exists public.inquiries (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 100),
  email        text not null check (char_length(email) between 3 and 200),
  region       text not null check (region in ($t$ph$t$, $t$intl$t$)),
  project_type text check (char_length(project_type) <= 60),
  budget       text check (char_length(budget) <= 60),
  timeline     text check (char_length(timeline) <= 60),
  facebook     text check (char_length(facebook) <= 200),
  message      text not null check (char_length(message) between 10 and 4000),
  ip_hash      text check (char_length(ip_hash) <= 128),
  created_at   timestamptz not null default now()
);

create index if not exists inquiries_created_idx on public.inquiries (created_at desc);

alter table public.inquiries enable row level security;

drop policy if exists "inquiries: admin read" on public.inquiries;
create policy "inquiries: admin read"
  on public.inquiries for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "inquiries: admin delete" on public.inquiries;
create policy "inquiries: admin delete"
  on public.inquiries for delete
  to authenticated
  using ((select public.is_admin()));

-- Max 3 per visitor per 15 minutes, and 30 per hour overall (spam cap).
create or replace function public.submit_inquiry(
  p_name text, p_email text, p_region text, p_project_type text, p_budget text,
  p_timeline text, p_facebook text, p_message text, p_ip_hash text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if (select count(*) from public.inquiries where created_at > now() - interval $t$1 hour$t$) >= 30 then
    raise exception $t$rate_limited$t$;
  end if;
  if p_ip_hash is not null and (
    select count(*) from public.inquiries
    where ip_hash = p_ip_hash and created_at > now() - interval $t$15 minutes$t$
  ) >= 3 then
    raise exception $t$rate_limited$t$;
  end if;

  insert into public.inquiries (name, email, region, project_type, budget, timeline, facebook, message, ip_hash)
  values (p_name, p_email, p_region, p_project_type, p_budget, p_timeline, p_facebook, p_message, p_ip_hash)
  returning id into new_id;
  return new_id;
end;
$$;

revoke execute on function public.submit_inquiry(text, text, text, text, text, text, text, text, text) from public;
grant  execute on function public.submit_inquiry(text, text, text, text, text, text, text, text, text) to anon, authenticated;

-- Starter content lives in supabase/seed.sql (run it after this file).
