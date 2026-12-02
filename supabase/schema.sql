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
-- 4. Starter content (edit freely later from /admin).
--    Only inserts if the table is empty.
-- ---------------------------------------------------------------------
insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order)
select * from (values
  ('feature',   'Operation lifecycle',      'Curators submit ops, admins approve, then a no-ping Discord teaser goes out. Slot-ins stay closed until an admin announces, so nobody gets pinged by accident.', 'Workflow', null, null, 10),
  ('feature',   'Role-based access',        'Six user roles with server-side checks and approval workflows. Supabase RLS decides what each role can read and change; the UI only mirrors it.', 'Security', null, null, 20),
  ('feature',   'Secure sign-in',           'bcrypt password hashing, JWT sessions, rate limiting and optional 2FA.', 'Security', null, null, 30),
  ('feature',   'Slotting & private intel', 'Players slot into enabled fireteams. The server password is only shown to players slotted into that op.', 'Security', null, null, 40),
  ('feature',   'Discord automation',       'Teaser, announce, reminder and operation-complete posts via webhooks, with scheduled reminders from Supabase cron jobs.', 'Integrations', null, null, 50),
  ('feature',   'Notifications & export',   'Email notifications over SMTP; roster export to CSV and Google Sheets for S2 admins.', 'Integrations', null, null, 60),
  ('feature',   'Nightly encrypted backups','GitHub Actions dumps and encrypts the database every night.', 'DevOps', null, null, 70),
  ('feature',   'Mobile-first UI',          'Bootstrap 5 layouts built mobile-first and kept lightweight so pages load fast on phones.', 'UI/UX', null, null, 80),
  ('module',    'Event calendar & ops',     'Event calendar with operation and training sign-ups: create, approve, announce, cancel and complete.', null, null, null, 10),
  ('module',    'Member profiles',          'Profiles, approval queue for new sign-ups and role management.', null, null, null, 20),
  ('module',    'Roster & leaderboard',     'Unit roster, billets org chart and a leaderboard.', null, null, null, 30),
  ('changelog', 'Initial launch',           'Ops, trainings, slotting and Discord announcements live for the unit.', 'v1.0', null, null, 10),
  ('wireframe', 'Home — low fidelity',      'Hero first: unit name, one primary CTA (Join Now) and sign-in. Everything else sits below the fold.', 'Low-fi',  '/assets/wireframes/home-lofi.svg', null, 10),
  ('wireframe', 'Home — high fidelity',     'Same structure with the unit theme applied. Contrast checked against WCAG AA; CTA keeps the strongest colour.', 'High-fi', '/assets/wireframes/home-hifi.svg', null, 20),
  ('figma',     'NexusReforged UI kit',     'Paste your Figma share link in /admin to embed the file here.', 'Figma', null, null, 10)
) as seed(kind, title, body, tag, image_url, link_url, sort_order)
where not exists (select 1 from public.showcase_items);
