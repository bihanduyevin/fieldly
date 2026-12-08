# Fieldly — GIS & Field Survey Platform

**Live Production App:** https://fieldlylk.vercel.app

Fieldly is a Next.js + TypeScript + Tailwind CSS + Supabase web and Progressive Web App (PWA) for planning versioned GIS field surveys, collecting offline geotagged data and consent-gated interviews, running synchronized multi-team traffic count sessions, and exporting QGIS-ready GeoJSON and CSV datasets.

*Developed by Atom Interactives.*
**Tech Stack**

## Core Features

- **Location-Aware GIS Surveys:** Build flexible, versioned field surveys with GPS point, line, and polygon capture, photo uploads (EXIF-stripped JPEG), acoustic readings, and structured schemas.
- **Offline-First Field Collection:** Join studies via 32-character invite codes or QR links, cache published surveys locally in IndexedDB, collect reliably offline, and sync idempotently with client-generated UUIDs once reconnected.
- **Interactive MapLibre GIS Maps:** Inspect submitted points and geometries on interactive MapLibre GL JS maps with opt-in live team map tracking and RFC 7946 GeoJSON + formula-safe CSV exports for QGIS and spreadsheets.
- **Synchronized Traffic Counts & Private Interviews:** Run multi-direction traffic count timers with undo/haptic feedback and consent-gated interviews with server-side location redaction and private 16 kHz WAV audio storage.
- **Installable PWA (Android, iOS & Windows PC):** Includes Web App Manifest (`/manifest.webmanifest`), adaptive maskable icons, safe offline service worker (`/sw.js`), and prominent Android & Windows install controls directly on the homepage and in **Settings → Install Fieldly App**.
- **Dark-First Workspace:** Defaults automatically to a deep-black starry Dark Mode, with optional Light and System themes configurable in **Settings → Appearance**.

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide icons, MapLibre GL JS
- **Backend:** Supabase (PostgreSQL, Row Level Security, Auth, Private & Read-Only Storage Buckets)
- **Offline Storage:** Browser IndexedDB (`src/lib/offline-store.ts`) + safe PWA Service Worker (`public/sw.js`)
- **Hosting:** Vercel (`https://fieldlylk.vercel.app`)

## Local Development Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` (never commit `.env.local` or real secrets):
   ```bash
   cp .env.example .env.local
   ```
   Key variables documented in `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase project API URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public anon / publishable key
   - `NEXT_PUBLIC_APP_URL` — Canonical URL (`http://localhost:3000` locally, or `https://fieldlylk.vercel.app` in production)
   - `SUPABASE_SERVICE_ROLE_KEY` — Server-only key used exclusively in trusted server routes (never prefix with `NEXT_PUBLIC_`)
   - Optional: `NEXT_PUBLIC_MAP_STYLE_URL`, `NEXT_PUBLIC_MAP_OFFLINE_ALLOWED`, `NEXT_PUBLIC_ANDROID_DOWNLOAD_URL`, and `NEXT_PUBLIC_WINDOWS_DOWNLOAD_URL`

3. Apply version-controlled Supabase SQL migrations in `supabase/migrations/` in order:
   - `20261204072932_fieldly_core.sql`
   - `20261204073059_fieldly_rls_and_rpcs.sql`
   - `20261204073411_fieldly_harden_rpc_grants.sql`
   - `20261204083210_fieldly_fix_projects_select_rls.sql`
   - `20261204101721_fieldly_google_profile_avatar_trigger.sql`
   - `20261207053332_fieldly_installers_bucket.sql`

4. Configure Supabase Auth:
   - Enable **Email/Password** and **Anonymous Sign-Ins** (for invite-code field collectors).
   - Add Redirect URLs under **Authentication → URL Configuration**:
     - `http://localhost:3000/**`
     - `https://fieldlylk.vercel.app/**`
   - (Optional) Enable **Google** OAuth and **Allow manual linking** for Profile → Link Google Account.

5. Start the development server and run verification checks:
   ```bash
   npm run dev
   ```
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
