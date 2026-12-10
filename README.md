# OM SAI SPORTS

Custom jersey design studio for **OM SAI SPORTS**, Navi Mumbai - a server-rendered showcase with a searchable jersey archive, a full-screen 3D jersey viewer, per-design SEO pages, an NFC contact card and a Supabase-backed admin.

This repository is a portfolio, not a store: there is no cart, checkout, pricing or payment flow. Every design ends in a prefilled WhatsApp inquiry.

![SLHS round-neck jersey preview](./slhs1-round-preview.png)

## Project layout

```
omsaisports/
|-- README.md
|-- slhs1-round-preview.png
`-- om-sai-sports/          # Next.js 16 application
    |-- src/                 # App Router pages, components, features, lib
    |-- public/              # Brand, designs, thumbnails, models, cursor assets
    |-- supabase/            # SQL schemas and RLS policies
    |-- scripts/             # Design preparation tooling
    `-- README.md            # Full setup and architecture guide
```

## What's inside

- **Home** - once-per-session preloader and liquid-sculpture hero with an optional video, WebGL silk-shader fallback and scroll choreography.
- **Topstitch theme** - light/dark themes with a GSAP stitch transition and persisted preference.
- **Jersey archive** (`/designs`) - collection filters, festival/school sub-filters, search and deep linkable design IDs.
- **3D stage viewer** - React Three Fiber, GLB jersey models, camera presets, hotspots, orbit/zoom, spin and a graceful image fallback.
- **Design pages** (`/design/[id]`) - SSG + ISR, per-design metadata, dynamic OG images and JSON-LD.
- **NFC tap page** (`/tap`) - mobile-first digital business card.
- **Admin** (`/admin/jersey-upload`) - Supabase Auth login, jersey CRUD, Cloudinary uploads and live preview.

## Quick start

```bash
cd om-sai-sports
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`. On Windows PowerShell use `Copy-Item .env.example .env`.

The public site works without Supabase or Cloudinary in read-only demo mode using `om-sai-sports/public/designs/manifest.json`. Supabase enables the admin, and Cloudinary enables image uploads.

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, GSAP, Motion/Framer Motion, Three.js / React Three Fiber, Supabase and Cloudinary.

## Documentation

See [`om-sai-sports/README.md`](./om-sai-sports/README.md) for:

- environment variables and scripts
- route map and rendering strategy
- adding designs with `scripts/prepare-designs.py`
- Supabase schema, admin auth and RLS notes
- Cloudinary setup
- deployment and pre-production checklist

## Production

```bash
cd om-sai-sports
npm run typecheck
npm run build
npm run start
```

The app deploys to Vercel with the default Next.js build settings. Add the `NEXT_PUBLIC_*` environment variables and set `NEXT_PUBLIC_SITE_URL` to the production domain.
