# Contributing to Fieldly

Thank you for contributing to **Fieldly** (https://fieldlylk.vercel.app). Follow this short guide to keep pull requests clean, safe, and easy to review.

## Branch Naming

Always branch from the latest `main` using a clear prefix:

- `feat/<short-description>` — New user-facing features or capabilities
- `fix/<short-description>` — Bug fixes and regressions
- `docs/<short-description>` — README, setup guides, and inline documentation
- `chore/<short-description>` — Tooling, dependencies, config, and cleanup

Example:

```bash
git checkout main
git pull origin main
git checkout -b docs/improve-readme
```

## Local Verification Commands

Before opening a pull request, run the full check suite locally:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

All four commands should exit cleanly with zero TypeScript or ESLint errors.

## Security & Secrets Hygiene

- Never commit `.env`, `.env.local`, API keys, Supabase service-role keys, or Android/Windows signing certificates (`*.keystore`, `*.jks`, `*.p12`, `*.pfx`).
- Only document placeholder variable names in `.env.example`.
- Database schema or RLS changes must be added as ordered SQL migrations inside `supabase/migrations/`.

## Pull Request Checklist

- [ ] Branch created from an up-to-date `main`
- [ ] `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` pass locally
- [ ] UI changes checked on both desktop and mobile viewports
- [ ] Workspace changes verified in both Dark Mode (default) and Light Mode (`Settings → Appearance`)
- [ ] No secrets, `.env.local` files, or build artifacts included in the diff
- [ ] PR description clearly summarizes what changed and why (link any related issue with `Closes #<number>`)
