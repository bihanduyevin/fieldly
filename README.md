# Fieldly — GIS & Field Survey Web Application

Fieldly is an independent Next.js + TypeScript + Tailwind CSS + Supabase web application for planning versioned GIS field surveys, collecting offline field data & consent-gated interviews, running synchronized multi-team traffic count sessions, and exporting QGIS-ready GeoJSON and CSV datasets.

## Architecture

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide outline icons, MapLibre GL JS
- **Backend**: Supabase (PostgreSQL, Row Level Security, Auth, Private Storage Buckets)
- **Offline Storage**: Browser IndexedDB (`src/lib/offline-store.ts`) for drafts, EXIF-stripped JPEG photos, private 16 kHz WAV interview clips, and traffic checkpoints
- **Deployment Target**: Vercel (`vercel.json`)

## Local Development Setup

1. Install dependencies:
   ```bash
   cd app
   npm install
   ```

2. Create `.env.local` from `.env.example` and configure your **new, separate** Supabase project:
   ```bash
   cp .env.example .env.local
   ```
   Required environment variables (never commit secrets):
   - `NEXT_PUBLIC_SUPABASE_URL` — Project API URL from your new Supabase project
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public anon / publishable key
   - `NEXT_PUBLIC_APP_URL` — Canonical URL (`http://localhost:3000` locally, or your Vercel deployment URL)
   - `SUPABASE_SERVICE_ROLE_KEY` — Server-only key used exclusively in `/api/delete` for permanent storage attachment cleanup (never prefix with `NEXT_PUBLIC_`)
   - Optional: `NEXT_PUBLIC_MAP_STYLE_URL` and `NEXT_PUBLIC_MAP_OFFLINE_ALLOWED`

3. Apply version-controlled database migrations to your new Supabase project:
   - `supabase/migrations/20261204072932_fieldly_core.sql`
   - `supabase/migrations/20261204073059_fieldly_rls_and_rpcs.sql`
   - `supabase/migrations/20261204073411_fieldly_harden_rpc_grants.sql`
   - `supabase/migrations/20261204083210_fieldly_fix_projects_select_rls.sql`
   - `supabase/migrations/20261204101721_fieldly_google_profile_avatar_trigger.sql`

   Using Supabase CLI:
   ```bash
   supabase link --project-ref <YOUR_NEW_PROJECT_REF>
   supabase db push
   ```
   Or execute both SQL files in order inside the Supabase SQL Editor.

4. Configure Supabase Auth settings:
   - Enable **Email/Password** authentication (configure email verification according to your environment).
   - Enable **Anonymous Sign-Ins** so field collectors can join projects via 32-character invite codes or QR codes without creating an organizer account.
   - Add Redirect URLs under **Authentication → URL Configuration**:
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/reset-password`
     - `https://<your-vercel-domain>/auth/callback`
     - `https://<your-vercel-domain>/reset-password`
   - (Optional) Enable **Google** OAuth provider and **Allow manual linking** for Profile → Link Google Account.

5. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

> **Note on Demo Mode**: If Supabase environment variables are not yet configured, Fieldly transparently informs you and lets you opt into an isolated **Demo Workspace** powered by fictional local data (never mixed with real Supabase data).

## Verification Commands

```bash
npm run typecheck
npm test
npm run build
```

## Deploying to Vercel

1. Import the `app/` directory into a new Vercel project.
2. Add the environment variables from `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`, and `SUPABASE_SERVICE_ROLE_KEY`).
3. Deploy and add the production Vercel URL to your Supabase Auth Redirect URL allowlist.
4. Map attribution: OpenStreetMap contributors and Esri World Imagery basemaps are attributed on all map views. Online basemaps require connectivity; GPS capture and offline draft queuing operate offline.
