# OM SAI SPORTS - Jersey Design Studio

A responsive, editorial custom-jersey showcase for **OM SAI SPORTS**, Navi Mumbai. Built with **Next.js 16 (App Router)**, React 19, TypeScript, Tailwind CSS, GSAP, Motion and Three.js / React Three Fiber.

This is a design portfolio, not a store. There is no cart, checkout, pricing or payment flow. Every design ends in a prefilled WhatsApp inquiry.

![BVPT jersey 3D preview](./public/preview-bvpt1-model.png)

## Highlights

- **Server-rendered showcase** - home, jersey archive and per-design pages are rendered on the server for SEO.
- **Hero** - liquid-sculpture hero with an optional Cloudinary video, a WebGL silk-fabric shader fallback, a local poster for first paint, scroll choreography and a once-per-session preloader.
- **Topstitch theme** - light/dark themes with a GSAP stitch transition (four techniques), persisted in `localStorage` and using the CSS tokens in `src/topstitch.css`.
- **Jersey archive** (`/designs`) - collection filters (Sports, Schools, Festival, Corporate), festival and school sub-filters, search, and a deep-linkable detail view (`?d=<design-id>`).
- **Full-screen 3D stage** - lazy-loaded React Three Fiber viewer with GLB jersey models, generated textures, camera presets, hotspots, orbit/zoom, spin, auto-rotate, keyboard controls and a theme-aware palette. Falls back to the design image when WebGL is unavailable.
- **Design pages** (`/design/[id]`) - SSG + ISR (60 s), per-design metadata, dynamic OG images (`/api/og/design`), CreativeWork and Breadcrumb JSON-LD, related designs and WhatsApp inquiries prefilled with the Design ID.
- **NFC tap page** (`/tap`) - mobile-first digital business card with WhatsApp, email, Instagram, website and archive actions.
- **Admin** (`/admin/jersey-upload`) - Supabase Auth login, jersey design CRUD, Cloudinary image uploads, live jersey preview, edit/delete and theme toggle.
- **Demo-ready** - the public site reads `public/designs/manifest.json` when Supabase is not configured or has no rows.
- **Resilient motion** - respects `prefers-reduced-motion`, data saver, slow connections and missing WebGL.

## Tech stack

| Area         | Choice                                                       |
| ------------ | ------------------------------------------------------------ |
| Framework    | Next.js 16.5 (App Router), React 19                          |
| Language     | TypeScript 5.7 (strict)                                      |
| Styling      | Tailwind CSS 3.4 + hand-authored CSS tokens                  |
| Motion       | GSAP 3.15 (`@gsap/react`), Motion/Framer Motion 12/14        |
| 3D           | Three.js 0.187, React Three Fiber 9, drei 10                 |
| Data/Auth    | Supabase 2 (`@supabase/supabase-js`)                         |
| Media        | Cloudinary (unsigned uploads)                                |
| Icons        | lucide-react                                                 |
| Content tool | Python 3 + Pillow (`scripts/prepare-designs.py`)             |

## Requirements

- Node.js **20.9+** and npm.
- Python 3 with **Pillow** only if you want to run the design preparation script.

## Getting started

```bash
cd om-sai-sports
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Production build:

```bash
npm run build
npm run start
```

Type-check without emitting:

```bash
npm run typecheck
```

## Environment variables

Copy `.env.example` to `.env` and fill in what you need. Everything is optional for local browsing - without Supabase or Cloudinary the public site runs from the local manifest in read-only demo mode.

| Variable                               | Purpose                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                 | Production URL for canonical links, Open Graph, sitemap and robots.     |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase project URL. Leave blank for demo mode.                        |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | Supabase anon (public) key. Never use a service-role key in the client. |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`    | Cloudinary cloud name for admin image uploads.                          |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Cloudinary **unsigned** upload preset.                                  |
| `NEXT_PUBLIC_WHATSAPP_NUMBER`          | Full international WhatsApp number, digits only (no `+` or spaces).     |
| `NEXT_PUBLIC_CONTACT_PHONE`            | Display phone number.                                                   |
| `NEXT_PUBLIC_CONTACT_EMAIL`            | Display / contact email.                                                |

Brand fallbacks live in `src/lib/config.ts` if an environment value is missing.

## Routes

| Route                     | Rendering                                     |
| ------------------------- | --------------------------------------------- |
| `/`                       | Server page, client islands                   |
| `/?mode=designs`          | Archive alias (same UI as `/designs`)         |
| `/designs`                | Server page with server-loaded archive data   |
| `/designs?d=<design-id>`  | Archive with the 3D stage open for one design |
| `/design/<id>`            | SSG + ISR, per-design metadata                |
| `/tap`                    | NFC business card, server metadata + JSON-LD  |
| `/admin`                  | Redirects to `/admin/jersey-upload`           |
| `/admin/jersey-upload`    | Admin login + jersey dashboard, `noindex`     |
| `/admin/hero-text`        | Admin widgets for mobile hero text, `noindex` |
| `/api/og/design?id=<id>`  | Generated Open Graph image                    |
| `/api/admin/session`      | Admin sign-in / sign-out cookie endpoint      |
| `/sitemap.xml`            | Generated sitemap                             |
| `/robots.txt`             | Generated crawl rules                         |

## Content and design pipeline

The shipped catalogue is `public/designs/manifest.json`. The archive merges Supabase rows (when configured) with this manifest, so local or unpublished designs still appear.

### Adding designs from artwork

1. Drop front/back composite images into `design-sources/incoming/` (PNG, JPG or WEBP). The file name becomes the design ID.
2. Run the preparation script:

   ```bash
   python scripts/prepare-designs.py
   ```

   It writes optimized WebP thumbnails to `public/thumbnails/`, a front-only 3D texture to `public/designs/textures/`, and an entry in `public/designs/manifest.json`. Originals stay in `design-sources/` and are not shipped.

3. Review the new manifest entry (title, category, colours, model, specs) and commit the generated files.

You can also publish designs from `/admin/jersey-upload`, which writes to the `jersey_designs` Supabase table and overrides matching manifest entries at read time.

### Theme accents

`public/designs/settings.json` controls the shared collar and placket colour used by the showcase and 3D materials:

```json
{
  "collarColor": "#ff5a24",
  "placketColor": "#ff5a24"
}
```

### 3D assets

Runtime jersey models live in `public/models/` (GLB). They are large (tens of MB), loaded lazily only when the stage opens, and are cached by the browser. Keep them compressed before publishing.

## Admin and authentication

1. Configure Supabase and create the admin user (see below).
2. Open `/admin/jersey-upload`.
3. Sign in. The form calls `/api/admin/session`, which validates credentials with Supabase `signInWithPassword` and sets an `httpOnly` `oss_admin` cookie for 8 hours. The client also keeps a Supabase session for row-level-security-protected writes.
4. From the dashboard you can add, edit and delete jersey designs, upload thumbnail/full images to Cloudinary and preview the result live.
5. Open **Hero text** from the top bar (or `/admin/hero-text`) to adjust the mobile headline, subtitle, giant word, size, spacing, alignment and position. The phone preview updates live; drag its orange handle to reposition the copy. Save persists the values in Supabase, so the live site picks them up on every load.

`src/middleware.ts` redirects `/admin` to `/admin/jersey-upload` and sends signed-out visitors to the login screen.

**Security note:** the `oss_admin` cookie is a simple UI gate, not a signed session. The real write protection is Supabase RLS. Before production, disable public signups and tighten `jersey_designs` policies to the single admin email. Everyone authenticated currently has write access to that table in `supabase/jersey_designs.sql`.

## Supabase setup

1. Create a Supabase project.
2. In the SQL Editor, run all three:
   - `supabase/schema.sql` - legacy `designs` table plus the single-row `site_settings` table.
   - `supabase/jersey_designs.sql` - the active archive table used by `/designs`, the 3D viewer and the admin.
   - `supabase/hero_mobile_text.sql` - adds `site_settings.hero_mobile_text` for the hero-text widgets (safe to rerun; existing installs need this one).
3. Replace `YOUR_ADMIN_EMAIL@example.com` in `schema.sql` with the real admin email. For `jersey_designs.sql`, replace `for insert/update/delete to authenticated` policies with email-scoped checks before launch.
4. Create the admin user under **Authentication > Users**. Disable public signups after creating it.
5. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env`.

Public visitors can read designs. Never expose a Supabase service-role key in this frontend.

Optional hero background data lives in `site_settings` (`hero_video_url`, `hero_poster_url`, `hero_use_video`). Edit those directly in the Supabase table editor; when the table is missing, video is off, or the URL is empty, the hero uses its built-in shader and `/hero-poster.svg`. Mobile hero text is managed from `/admin/hero-text` and stored in `site_settings.hero_mobile_text` as JSONB — no code edits or redeploys are needed after saving.

## Cloudinary setup

1. Create a Cloudinary account.
2. Create an **unsigned** upload preset that allows images with sensible format and size limits.
3. Set `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` and `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`.
4. Uploads return secure Cloudinary URLs. Add `f_auto,q_auto` through a delivery transformation or in the upload preset.

The unsigned preset is public by design. Restrict allowed formats, size and folder in Cloudinary. For stronger production security, proxy uploads through a serverless function that signs requests.

## SEO

- `src/app/layout.tsx` defines global metadata, Open Graph/Twitter cards, icons, theme colours and LocalBusiness JSON-LD.
- `/designs` and `/design/[id]` export their own metadata, canonical URLs, keywords and social images.
- `/api/og/design` renders a dynamic per-design OG image.
- `src/app/sitemap.ts` and `src/app/robots.ts` generate `/sitemap.xml` and `/robots.txt` (`/admin` is disallowed).
- Set `NEXT_PUBLIC_SITE_URL` so canonical, Open Graph and sitemap URLs are absolute.

## Deployment

- **Vercel:** import the repository, let Next.js be auto-detected, keep `npm run build` and no output directory override. Add the `NEXT_PUBLIC_*` variables.
- **Other Node hosts:** run `npm run build`, then `npm run start`. No SPA rewrite or static `dist/` output is needed.
- Large GLB models and hero video should be served with compression/caching; check your host's file-size limits if the models stay in `public/models/`.

## Notes before production

- Replace remaining demo/seed content and confirm phone, email, WhatsApp number and factory address in `src/lib/config.ts` and `.env`.
- Disable Supabase public signups and restrict `jersey_designs` RLS to the admin account.
- Compress the GLB models and any hero video, and add Cloudinary delivery transformations.
- The legacy `designs` table and `src/lib/data.ts` seed data are still used by some detail-page fallbacks; the live archive is driven by `jersey_designs` + `public/designs/manifest.json`.
- There is no automated test suite yet. Run `npm run typecheck` and `npm run build` before every deploy.
