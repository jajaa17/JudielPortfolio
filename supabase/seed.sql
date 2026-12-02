-- =====================================================================
-- Starter content. Run AFTER schema.sql. Optional: you can also add
-- everything from /admin instead. Text uses $t$...$t$ quoting.
-- Only inserts if the table is empty, so re-running is safe.
-- =====================================================================
do $seed$
begin
  if exists (select 1 from public.showcase_items) then
    return;
  end if;

  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$feature$t$, $t$Operation lifecycle$t$, $t$Curators submit ops, admins approve, then a no-ping Discord teaser goes out. Slot-ins stay closed until an admin announces, so nobody gets pinged by accident.$t$, $t$Workflow$t$, null, null, 10);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$feature$t$, $t$Role-based access$t$, $t$Six user roles with server-side checks and approval workflows. Supabase RLS decides what each role can read and change; the UI only mirrors it.$t$, $t$Security$t$, null, null, 20);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$feature$t$, $t$Secure sign-in$t$, $t$bcrypt password hashing, JWT sessions, rate limiting and optional 2FA.$t$, $t$Security$t$, null, null, 30);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$feature$t$, $t$Slotting & private intel$t$, $t$Players slot into enabled fireteams. The server password is only shown to players slotted into that op.$t$, $t$Security$t$, null, null, 40);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$feature$t$, $t$Discord automation$t$, $t$Teaser, announce, reminder and operation-complete posts via webhooks, with scheduled reminders from Supabase cron jobs.$t$, $t$Integrations$t$, null, null, 50);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$feature$t$, $t$Notifications & export$t$, $t$Email notifications over SMTP; roster export to CSV and Google Sheets for S2 admins.$t$, $t$Integrations$t$, null, null, 60);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$feature$t$, $t$Nightly encrypted backups$t$, $t$GitHub Actions dumps and encrypts the database every night.$t$, $t$DevOps$t$, null, null, 70);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$feature$t$, $t$Mobile-first UI$t$, $t$Bootstrap 5 layouts built mobile-first and kept lightweight so pages load fast on phones.$t$, $t$UI/UX$t$, null, null, 80);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$module$t$, $t$Event calendar & ops$t$, $t$Event calendar with operation and training sign-ups: create, approve, announce, cancel and complete.$t$, null, null, null, 10);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$module$t$, $t$Member profiles$t$, $t$Profiles, approval queue for new sign-ups and role management.$t$, null, null, null, 20);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$module$t$, $t$Roster & leaderboard$t$, $t$Unit roster, billets org chart and a leaderboard.$t$, null, null, null, 30);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$changelog$t$, $t$Initial launch$t$, $t$Ops, trainings, slotting and Discord announcements live for the unit.$t$, $t$v1.0$t$, null, null, 10);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$figma$t$, $t$NexusReforged UI kit$t$, $t$Paste your Figma share link in /admin to embed the file here.$t$, $t$Figma$t$, null, null, 10);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$wireframe$t$, $t$Home: desktop$t$, $t$Hero first: PJSF × AO logo lockup, one primary CTA, admin controls inline, and a live stats strip that overlaps the hero.$t$, $t$Low-fi$t$, $t$/assets/wireframes/nexus-home-lofi.svg$t$, null, 10);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$wireframe$t$, $t$Partnership & how we run$t$, $t$Balikatan banner with numbered value cards. Five op classifications live in one tabbed panel with an intensity meter.$t$, $t$Low-fi$t$, $t$/assets/wireframes/nexus-partnership-lofi.svg$t$, null, 20);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$wireframe$t$, $t$Battle rhythm & roadmap$t$, $t$Weekly schedule with a time-zone switcher for AO members abroad, plus an alternating milestone timeline admins edit inline.$t$, $t$Low-fi$t$, $t$/assets/wireframes/nexus-schedule-lofi.svg$t$, null, 30);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$wireframe$t$, $t$Server & next deployment$t$, $t$Public 24/7 server card with the exact server name, and a next-op card with live status and a single Slot In action.$t$, $t$Low-fi$t$, $t$/assets/wireframes/nexus-deployment-lofi.svg$t$, null, 40);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$wireframe$t$, $t$Mobile: home & nav drawer$t$, $t$Designed at 360–390px first. Stacked full-width CTAs, a 2×2 stats grid, and a full-height drawer with 48px touch targets.$t$, $t$Mobile$t$, $t$/assets/wireframes/nexus-mobile-lofi.svg$t$, null, 50);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$wireframe$t$, $t$Operation lifecycle$t$, $t$Swimlanes for curator, admin, Discord and player: submit → review → teaser → announce → slot in → reminder → complete.$t$, $t$User flow$t$, $t$/assets/wireframes/nexus-flow.svg$t$, null, 60);
  insert into public.showcase_items (kind, title, body, tag, image_url, link_url, sort_order) values ($t$wireframe$t$, $t$Home: shipped UI$t$, $t$The live page with redlines: type, CTA contrast, admin-only controls, the card system and the PJSF colour tokens.$t$, $t$High-fi$t$, $t$/assets/wireframes/nexus-home-hifi.svg$t$, null, 70);
end
$seed$;
