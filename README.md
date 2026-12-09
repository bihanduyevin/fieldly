<div align="center">

<a href="https://fieldlylk.vercel.app">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/fieldly-logo-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/fieldly-logo-light.png" />
    <img src=".github/assets/fieldly-logo-light.png" alt="Fieldly logo" width="320" />
  </picture>
</a>

<h3><strong>Better data. Out in the field.</strong></h3>

<p>
  Plan location-aware GIS surveys, collect offline field insights &amp; consent-gated interviews, run synchronized traffic counts, and map what matters — on Web, Android, iOS, and Windows PC.
</p>

<p>
  <a href="https://fieldlylk.vercel.app">
    <img src="https://img.shields.io/badge/Live_Web_App-fieldlylk.vercel.app-16A34A?style=flat-square&logo=vercel&logoColor=white" alt="Live Web App" />
  </a>
  <a href="https://github.com/bihanduyevin/fieldly/releases/latest">
    <img src="https://img.shields.io/github/v/release/bihanduyevin/fieldly?style=flat-square&label=Latest%20Release&color=2563EB" alt="Latest Release" />
  </a>
  <a href="https://github.com/bihanduyevin/fieldly/releases">
    <img src="https://img.shields.io/github/downloads/bihanduyevin/fieldly/total?style=flat-square&label=Downloads&color=0EA5E9" alt="GitHub Downloads" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Supabase-Postgres_%26_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/MapLibre_GL-GIS_Maps-396CB2?style=flat-square&logo=maplibre&logoColor=white" alt="MapLibre GL" />
</p>

---

## Download Center

<p>
  <a href="https://fieldlylk.vercel.app">
    <img src="https://img.shields.io/badge/Launch_Web_App-fieldlylk.vercel.app-111318?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Launch Web App" height="40" />
  </a>
  &nbsp;
  <a href="https://github.com/bihanduyevin/fieldly/releases/latest">
    <img src="https://img.shields.io/badge/Download_for-Android-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Download for Android" height="40" />
  </a>
  &nbsp;
  <a href="https://github.com/bihanduyevin/fieldly/releases/latest">
    <img src="https://img.shields.io/badge/Download_for-Windows-0078D6?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows" height="40" />
  </a>
  &nbsp;
  <a href="https://github.com/bihanduyevin/fieldly/releases">
    <img src="https://img.shields.io/badge/All_GitHub-Releases-24292F?style=for-the-badge&logo=github&logoColor=white" alt="All GitHub Releases" height="40" />
  </a>
</p>

<sub>
  Install instantly as a standalone PWA from <a href="https://fieldlylk.vercel.app">fieldlylk.vercel.app</a> on Android, iPhone/iPad, and Windows PC — or grab standalone packages (<code>Fieldly-Android.apk</code> / <code>Fieldly-Windows.msix</code>) from <a href="https://github.com/bihanduyevin/fieldly/releases/latest">GitHub Releases</a> once attached.
</sub>

</div>

---

## Key Capabilities

| Capability | What It Does |
| --- | --- |
| **Location-Aware Survey Builder** | Design versioned field questionnaires with GPS points, lines, polygons, EXIF-stripped JPEG photos, acoustic readings, and validation rules. |
| **Offline Field Capture & Auto-Sync** | Join studies with a 32-character invite code or QR link, cache published surveys locally in IndexedDB, collect offline anywhere, and sync idempotently on reconnect. |
| **Interactive MapLibre GIS Maps** | Explore submissions on interactive MapLibre GL JS maps with clustering, marker inspection, basemap switching, and opt-in live team location tracking. |
| **Live Traffic Count Sessions** | Run multi-direction vehicle & pedestrian tally timers with undo support, haptic feedback, and team coordination across intersections. |
| **Interview Consent & Privacy** | Enforce mandatory consent gates, strip GPS locations server-side when privacy mode is enabled, and store optional 16 kHz WAV clips in restricted private buckets. |
| **CSV & GeoJSON Exports** | Export QGIS-ready RFC 7946 GeoJSON (`EPSG:4326`) and formula-neutralized CSV spreadsheets while automatically excluding private audio clips. |

---

## Guides & Architecture

<details>
<summary><strong>📱 How to Install on Android, iPhone &amp; Windows PC</strong></summary>

<br />

Fieldly works immediately in any modern browser and can be installed as a standalone app with offline readiness:

### Option A — Standalone Package (GitHub Releases)
1. Open the [**Latest Release**](https://github.com/bihanduyevin/fieldly/releases/latest).
2. Download `Fieldly-Android.apk` (Android) or `Fieldly-Windows.msix` (Windows 10/11) when attached to the release assets.
3. Open the downloaded installer to add Fieldly directly to your device.

### Option B — Instant PWA Install (Works Everywhere Right Now)
- **Android (Chrome):** Open [fieldlylk.vercel.app](https://fieldlylk.vercel.app), tap **Download for Android** (or **⋮ Menu → Install app**), and confirm **Install**.
- **Windows 10 & 11 (Chrome / Edge):** Open [fieldlylk.vercel.app](https://fieldlylk.vercel.app), click **Download for Windows** (or the **Install** icon in the address bar), and pin Fieldly to Start/taskbar.
- **iPhone & iPad (Safari):** Open [fieldlylk.vercel.app](https://fieldlylk.vercel.app), tap **Share → Add to Home Screen → Add**.
- Inside the signed-in workspace, you can also install anytime via **Settings → Install Fieldly App**.

</details>

<details>
<summary><strong>🛠️ Local Development &amp; Environment Setup</strong></summary>

<br />

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/bihanduyevin/fieldly.git
   cd fieldly
   npm install
   ```

2. **Create `.env.local` from `.env.example`** *(never commit `.env.local` or secret keys)*:
   ```bash
   cp .env.example .env.local
   ```
   Variables documented in [`.env.example`](.env.example):
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase project API URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public anon / publishable key
   - `NEXT_PUBLIC_APP_URL` — Canonical URL (`http://localhost:3000` locally, `https://fieldlylk.vercel.app` in production)
   - `SUPABASE_SERVICE_ROLE_KEY` — Server-only secret for trusted server routes (`/api/delete`); never prefix with `NEXT_PUBLIC_`
   - Optional: `NEXT_PUBLIC_MAP_STYLE_URL`, `NEXT_PUBLIC_MAP_OFFLINE_ALLOWED`, `NEXT_PUBLIC_ANDROID_DOWNLOAD_URL`, `NEXT_PUBLIC_WINDOWS_DOWNLOAD_URL`

3. **Apply Supabase SQL migrations (`supabase/migrations/` in order):**
   - `20261204072932_fieldly_core.sql`
   - `20261204073059_fieldly_rls_and_rpcs.sql`
   - `20261204073411_fieldly_harden_rpc_grants.sql`
   - `20261204083210_fieldly_fix_projects_select_rls.sql`
   - `20261204101721_fieldly_google_profile_avatar_trigger.sql`
   - `20261207053332_fieldly_installers_bucket.sql`

4. **Run the app & verification checks:**
   ```bash
   npm run dev
   ```
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

</details>

<details>
<summary><strong>🧱 Tech Stack &amp; Architecture</strong></summary>

<br />

- **App Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide icons.
- **Database, Auth & Storage:** Supabase PostgreSQL with Row Level Security (5 project roles: Owner, Admin, Manager, Collector, Viewer), Email/Password + Google OAuth + Anonymous invite-code auth, private media buckets, and read-only `installers` bucket.
- **Mapping & Spatial Exports:** MapLibre GL JS with RFC 7946 GeoJSON (`EPSG:4326`) and spreadsheet-safe CSV export pipelines.
- **Offline & PWA Layer:** Client-side IndexedDB draft/media queue (`src/lib/offline-store.ts`), Web App Manifest (`src/app/manifest.ts`), adaptive maskable icons (`public/icons/`), and safe Service Worker (`public/sw.js` — never intercepts `/api/*`, `/auth/*`, non-GET, or cross-origin Supabase/tile requests).
- **Theme System:** Fixed dark frosted-glass video aesthetic on `/` and auth pages; Dark Mode default across workspace routes with Light & System switching in **Settings → Appearance**.

```text
├── .github/assets/    # Repository-hosted official logos for GitHub README
├── public/
│   ├── icons/         # PWA icons (192x192, 512x512, 512x512 maskable)
│   ├── media/         # Transparent theme logos & background video assets
│   └── sw.js          # Safe offline-capable service worker
├── src/
│   ├── app/           # Next.js App Router pages, API routes & manifest.ts
│   ├── components/    # AppShell, MapLibre views, PWA install & logo components
│   ├── context/       # FieldlyContext (auth, sync, appearance & demo workspace)
│   └── lib/           # Domain types, IndexedDB offline store, exports & Vitest tests
└── supabase/          # Supabase config & ordered PostgreSQL/RLS migrations
```

</details>

---

<div align="center">

<p>
  <a href="https://fieldlylk.vercel.app">
    <img src=".github/assets/atom-interactives-logo.jpg" alt="Atom Interactives logo" width="24" height="24" align="absmiddle" />
  </a>
  &nbsp;
  <strong>Developed by Atom Interactives</strong>
  &nbsp;·&nbsp;
  <a href="https://fieldlylk.vercel.app">fieldlylk.vercel.app</a>
  &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contributing Guide</a>
</p>

</div>
