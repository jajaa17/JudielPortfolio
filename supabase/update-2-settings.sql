-- =====================================================================
-- Update 2: site settings (freelance toggle etc.) + editable sections.
-- Run once on an existing database. Safe to re-run.
-- If Supabase asks about RLS, choose "Run without RLS" (this script
-- turns RLS on itself).
-- =====================================================================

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

-- Starter content for the new sections (skipped for any kind that already has items)
do $content$
begin
  if not exists (select 1 from public.showcase_items where kind = $t$project$t$) then
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$project$t$, $t$CobbleForever Server Pokédex$t$, $t$A searchable Pokédex for my modded Minecraft (Cobblemon) server. It covers all 1,097 species on the server: where each one spawns and under what conditions, full evolution trees, Mega Evolution stones, and a team builder that exports to Showdown. Python scripts read the data straight from the mod files, so the site stays accurate after every mod update.
- Search and filters by name, number, type, generation and biome
- Spawn details: biome, level range, time, weather, moon phase, Y level
- Team builder with Smogon sets and Showdown export
- Read-aloud entries, plus light and dark themes
- One static page: no server, no login, zero hosting cost$t$, $t$JavaScript, HTML & CSS, Python, JSON data pipeline, GitHub Pages$t$, $t$https://jajaa17.github.io/server-pokedex/$t$, $t$https://github.com/jajaa17/server-pokedex$t$, 10);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$project$t$, $t$Project Sorcery$t$, $t$An open-source 2D arena fighting game built in Unity 6.$t$, $t$Unity, C#$t$, null, null, 20);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$project$t$, $t$Arma Reforger mods$t$, $t$Published PJSF CRX Unconscious on the Reforger Workshop. Multiplayer client mods (radios, HUD, medical trainer) built to cost zero FPS.$t$, $t$Enforce Script$t$, null, null, 30);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$project$t$, $t$RadicalHex & PTHex$t$, $t$Open-source desktop save editors for fan-made games, with validation that prevents save corruption.$t$, $t$Desktop, Validation$t$, null, null, 40);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$project$t$, $t$This portfolio$t$, $t$Bootstrap front end, Node.js API on Vercel, Supabase auth with an admin-only CMS protected by RLS.$t$, $t$Bootstrap, Node.js, Supabase$t$, null, $t$https://github.com/jajaa17/JudielPortfolio$t$, 50);
  end if;
  if not exists (select 1 from public.showcase_items where kind = $t$experience$t$) then
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$experience$t$, $t$UI/UX Designer Intern$t$, $t$- Designed and wireframed web app interfaces in Figma, turning complex back-end logic into clear, accessible front-end designs.
- Worked remotely with developers on UI/UX best practices and reviewed designs with a QA mindset to keep visuals consistent across assets.$t$, $t$Apr 2026 – Jul 2026$t$, null, null, 10);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$experience$t$, $t$Game Programmer$t$, $t$- Built interactive game mechanics and UI counters for the studio’s game Perch in Unreal Engine 5 using Blueprint visual scripting.
- Debugged and optimized material graphs and gameplay logic, drawing on problem-solving and foundational C++.$t$, $t$Dec 2025 – Mar 2026$t$, null, null, 20);
  end if;
  if not exists (select 1 from public.showcase_items where kind = $t$skill$t$) then
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$skill$t$, $t$Web development$t$, $t$JavaScript, React, Next.js, HTML & CSS, Bootstrap 5, REST APIs$t$, null, null, null, 10);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$skill$t$, $t$Back end & tools$t$, $t$Supabase, PostgreSQL, Vercel, SQL, Git & GitHub, GitHub Actions, Python$t$, null, null, null, 20);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$skill$t$, $t$Design$t$, $t$Figma, UI/UX Design, Wireframing, Responsive Design, Quality Assurance$t$, null, null, null, 30);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$skill$t$, $t$Game development$t$, $t$Unreal Engine 5, Blueprints, Unity, C#, C++, Autodesk Maya$t$, null, null, null, 40);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$skill$t$, $t$Other$t$, $t$Computer Networking, Project Management, Video Editing$t$, null, null, null, 50);
  end if;
  if not exists (select 1 from public.showcase_items where kind = $t$education$t$) then
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$education$t$, $t$BS in Information Technology$t$, $t$FEU Institute of Technology, Metro Manila$t$, $t$Aug 2022 – Jul 2026$t$, null, null, 10);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$education$t$, $t$Senior High School$t$, $t$San Beda University–Rizal, Taytay$t$, $t$Aug 2020 – Jun 2022$t$, null, null, 20);
  end if;
  if not exists (select 1 from public.showcase_items where kind = $t$certification$t$) then
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$certification$t$, $t$Autodesk Maya Certified User$t$, $t$Certiport$t$, $t$Nov 2025$t$, null, null, 10);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$certification$t$, $t$PMI Project Management Ready™$t$, $t$Project Management Institute$t$, $t$Mar 2025$t$, null, null, 20);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$certification$t$, $t$IT Specialist – Networking$t$, $t$Certiport$t$, $t$Jul 2024$t$, null, null, 30);
    insert into public.showcase_items (kind, title, body, tag, link_url, link2_url, sort_order) values ($t$certification$t$, $t$IT Specialist – Python$t$, $t$Certiport$t$, $t$Mar 2024$t$, null, null, 40);
  end if;
end
$content$;
