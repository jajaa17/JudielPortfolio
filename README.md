# Judiel Hipolito — Portfolio

Personal portfolio and **Nexus Reforged** case study for Judiel Angelico B. Hipolito, a front-end developer, UI/UX designer and game programmer.

**Live:** [jaja-portfolio-xi.vercel.app](https://jaja-portfolio-xi.vercel.app) · **Résumé:** [`public/assets/resume`](public/assets/resume/Judiel_Hipolito_Resume.pdf)

| Layer | Tech |
|---|---|
| Front end | HTML, Bootstrap 5.3, Bootstrap Icons, vanilla JS modules (no build step) |
| Back end | Node.js serverless functions on Vercel (`/api`) |
| Database & auth | Supabase (PostgreSQL, Auth, Row Level Security) |
| Hosting | Vercel, auto-deployed from GitHub |

## Features

- **Nexus Reforged case study:** live-site link, a clearly marked *private repository* link, the architecture, and a feature list you can filter
- **Design & wireframes:** an embedded Figma file plus a low-fi → high-fi gallery with a lightbox and UX notes
- **Admin-only CMS** at `/admin`: create, edit, reorder, publish/unpublish and delete showcase items
- **Security in layers:** UI gate → Node API checks the admin role → Supabase RLS blocks writes from anyone who isn't an admin. No service-role key is used anywhere.
- **Fallback content:** if Supabase is paused or unreachable, the page loads `public/data/fallback.json` so recruiters never see an empty page

## Folder structure

```
JudielPortfolio/
├── api/                      # Vercel Node.js functions (each file = one route)
│   ├── config.js             # GET  /api/config       → public Supabase URL + anon key
│   ├── items.js              # GET  /api/items        → published items + settings (edge-cached 60s)
│   ├── inquiry.js            # POST /api/inquiry      → /hire form (rate-limited, emails you)
│   └── admin/
│       ├── me.js             # GET  /api/admin/me     → 200 only for admins
│       ├── items.js          # GET/POST/PUT/DELETE/PATCH (admin CRUD + reorder)
│       ├── settings.js       # GET/PUT site settings (toggles, hero, about, contact…)
│       └── inquiries.js      # GET/DELETE project inquiries
├── lib/                      # Shared server code (not routes)
│   ├── supabase.js           # clients + requireAdmin()
│   ├── validate.js           # input validation, https-only links
│   └── mail.js               # Gmail notification for new inquiries
├── public/                   # Static site (Vercel output directory)
│   ├── index.html            # Portfolio + case study + login modal
│   ├── hire.html             # Start a freelance project form
│   ├── admin.html            # Admin dashboard
│   ├── css/styles.css
│   ├── js/
│   │   ├── supabase-client.js
│   │   ├── main.js
│   │   ├── editor.js         # on-page edit mode (admins only)
│   │   ├── christmas.js      # seasonal theme (Dec 1–25 only)
│   │   ├── content-spec.js   # editable fields, shared by editor + dashboard
│   │   └── admin.js
│   ├── data/fallback.json    # Offline copy of the seed content
│   └── assets/
│       ├── resume/           # Judiel_Hipolito_Resume.pdf
│       ├── wireframes/       # Low-fi / high-fi exports
│       ├── screenshots/      # Nexus Reforged screenshots
│       └── img/favicon.svg
├── supabase/
│   ├── schema.sql            # Tables + RLS policies
│   ├── seed.sql              # Starter content (optional)
│   ├── update-wireframes.sql # Swaps in the Nexus wireframes on an existing database
│   ├── update-2-settings.sql # Adds site settings (freelance toggle) + editable sections
│   └── update-3-inquiries.sql # Adds the /hire project form inbox
├── .env.example
├── .gitignore
├── package.json
└── vercel.json               # output dir, clean URLs, headers, keep-alive cron
```

## Setup

### 1. Supabase
1. Create a project at [supabase.com](https://supabase.com) (the free plan allows 2 active projects).
2. **SQL Editor → New query** → paste `supabase/schema.sql` → **Run**. Then open another new query, paste `supabase/seed.sql` → **Run** (starter content, optional).
3. **Authentication → Sign In / Providers → Email**: turn **off** "Allow new users to sign up". Only you should have an account.
4. **Authentication → Users → Add user → Create new user**: enter your email and a strong password, and tick *Auto Confirm User*.
5. Make yourself admin (SQL Editor):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'judielhipolito@gmail.com';
   ```
6. **Project Settings → API**: copy the **Project URL** and the **anon public** key.

### 2. Run locally
```bash
npm install
npm i -g vercel          # once
cp .env.example .env.local   # paste your URL + anon key
vercel dev               # http://localhost:3000
```
`vercel dev` runs the `/api` functions and the static site together, the same way production does.

### 3. Push to GitHub
```bash
git add .
git commit -m "Describe your change"
git push
```

### 4. Deploy on Vercel
1. [vercel.com/new](https://vercel.com/new) → import `jajaa17/JudielPortfolio`.
2. Framework preset: **Other**. Leave the build command empty. The output directory comes from `vercel.json`.
3. **Environment Variables**: add `SUPABASE_URL` and `SUPABASE_ANON_KEY` for Production, Preview and Development. For email alerts from the /hire form, also add `GMAIL_USER` and `GMAIL_APP_PASSWORD` (a Google App Password, the same kind Nexus Reforged uses).
4. Deploy. From then on, every push to `main` redeploys automatically.
5. Back in Supabase: **Authentication → URL Configuration** → set **Site URL** to your Vercel URL.

## Managing content

Sign in with the shield icon in the navbar. You land on the page itself in **edit mode**:

- Click any outlined text to change it, then press Enter or click away to save.
- Each card has ✎ edit, ↑ ↓ move and 🗑 delete buttons, and each section has a **+ Add** button.
- Blue ✎ chips edit lists and links (stats, packages, Facebook link, GitHub link…).
- The edit bar has switches for Full-time, Freelance, PH pricing and Repo private.
- **Done** leaves edit mode. The 👁 button hides all admin tools on that browser so you see exactly what visitors see; open `/?edit` (or **Edit page** in the dashboard) to bring them back.

Visitors never download the editor, and every save still goes through the admin API and Supabase RLS.

The dashboard at `/admin` has the same content in table form, plus drafts and the Inquiries inbox.

**Site settings tab:** availability toggles (full-time and freelance), the Fiverr gig (title, price, link), hero text, About and stats, the experience heading, the Nexus case-study text and links, the private-repo toggle, UX notes, and contact details.

**Content tab:**

| Kind | Shows up in | Tips |
|---|---|---|
| `project` | More projects | The first one is the featured card. "- " lines become bullets. Tag = tech chips (comma-separated). Link = live site, second link = source |
| `experience` | Experience | Title = role, tag = dates, "- " bullet per line |
| `skill` | Skills | Title = group, description = comma-separated skills |
| `education` | Education | Title = degree, description = school, tag = dates |
| `certification` | Certifications | Title = certificate, description = issuer, tag = date |
| `feature` | Case study → Features | `tag` becomes a filter chip (Security, UI/UX…) |
| `module` | Case study → Core modules | |
| `changelog` | Case study → Changelog | Put the version in `tag` (v1.2) |
| `wireframe` | Design → Wireframes | `image_url` = `/assets/wireframes/x.svg`, `tag` = Low-fi / Mobile / User flow / High-fi |
| `figma` | Design → Figma embed | `link_url` = Figma share link; the first one is embedded |

Changes show on the public page within about a minute (edge cache).

Wireframes and screenshots go in `public/assets/…` and are committed to GitHub. That keeps them off Supabase Storage and bandwidth, so they don't count against the free-plan limits.

## Seasonal: Christmas theme

Switch **Christmas** on in the edit bar (or *Site settings → Seasonal*). It adds falling snow (visitors can turn it off), string lights, decorated trees, a Santa greeting that pops up once per visit, elves peeking from the edges and reindeer in the backgrounds. Every illustration is an original inline SVG, so there's nothing extra to download.

It only shows **December 1–25 (Philippine time)** and switches itself off on December 26. Leave the toggle on and it comes back next December. The code (`public/js/christmas.js`) only loads while the theme is active, and it respects "reduce motion".

## Freelance: services, regions and the /hire form

- **Services & pricing** shows Philippine peso packages with Facebook/email contact for visitors in the Philippines (detected from the browser's time zone, no tracking) and the Fiverr gig for everyone else. Visitors can switch manually, and their choice is remembered.
- **/hire** is a project form. Submissions are saved in Supabase (see the **Inquiries** tab in /admin) and emailed to `GMAIL_USER` with Reply-To set to the client.
- Spam protection: a hidden honeypot field, a minimum fill time, and a database rate limit (3 per visitor every 15 minutes, 30 per hour overall).

## Free-tier notes

- **Supabase** pauses free projects after a week without activity. The daily Vercel cron in `vercel.json` sends one request a day to keep the project awake, and the fallback JSON covers the rare case when it still pauses.
- **Vercel Hobby** is for personal, non-commercial use. A portfolio fits that.
- `/api/items` is edge-cached for 60 seconds, so traffic spikes barely reach Supabase.

## Security checklist

- [x] Public sign-ups disabled in Supabase
- [x] `admins` table has no write policies (only the SQL Editor can add admins)
- [x] RLS on every table; anonymous visitors can only read published rows and the site settings
- [x] Settings are validated against a fixed list of keys, types and lengths on the server
- [x] API verifies the token with Supabase Auth and checks `is_admin()` before any write
- [x] Writes run as the signed-in user, so RLS applies on the server too
- [x] Links are limited to `https://` or site-relative paths; all output is HTML-escaped
- [x] `.env*` is git-ignored; only the public anon key is ever sent to the browser
