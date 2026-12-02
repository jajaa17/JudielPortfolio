-- =====================================================================
-- Update 3: project inquiry form (/hire).
-- Run once on an existing database. Safe to re-run.
-- If Supabase asks about RLS, choose "Run without RLS" (this script
-- turns RLS on itself).
-- =====================================================================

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
