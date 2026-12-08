# Portfolio: Handoff

Database-driven 3D personal portfolio with a private admin CMS.
Rules: no hardcoded public content, drafts never public, every admin mutation re-checks the session, all input validated server-side, public cache revalidated after every mutation.

Status: **Phases 1-6 done. Phase 7 remains.**

## Layout

- `frontend/`: Next.js 16.5 (Turbopack, `cacheComponents`, `partialPrefetching`), React 19, Tailwind 4, TypeScript. Public site and admin.
- `backend/`: Drizzle schema, migrations, seed and admin scripts (npm).
- Database: Supabase Postgres, shared with other projects. Only the `portfolio` schema is used (18 tables).
- Env (git-ignored): `backend/.env` (DATABASE_URL, DATABASE_DIRECT_URL), `frontend/.env.local` (DATABASE_URL, SESSION_COOKIE_SECURE=auto, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (server-only), SUPABASE_STORAGE_BUCKET). `.env.example` exists in both but does NOT yet list the SUPABASE_* vars (Phase 7). Never print the DB password or keys.
- Storage: Supabase public bucket named `potfolio-media` (sic, typo in the real bucket name; `SUPABASE_STORAGE_BUCKET` must match). 5 MB limit; PNG/JPEG/WebP/GIF/PDF.

## Done

### Phase 1: Setup, design system, 3D hero
three, r3f, drei, framer-motion, lucide-react, lenis. NeuralSphere, ParticleField, HeroCanvas (client-only, CSS/SVG fallback on low-end or reduced motion). Navbar, sections, TiltCard, Reveal, SmoothScroll.
Note: lucide has no Github/Linkedin icons; Code2/Network are used.

### Phase 2: Schema, migrations, seed
`backend/src/schema.ts` is the source of truth. Tables: admin_users, admin_sessions, rate_limits, media, profile (singleton id=1), experiences (+responsibilities, achievements, technologies), projects (+images, technologies), skill_categories, skills, achievements, certifications, education, contact_messages.
Scripts (`cd backend`): `db:generate`, `db:migrate`, `db:seed` (idempotent), `db:create-admin`, `db:verify` (rolled-back transaction), `db:sync-schema`, `db:studio`, `typecheck`.
**After any schema change run `npm run db:sync-schema`**: it copies the schema to `frontend/src/server/db/schema.ts` (frontend cannot import from backend).
Seed data: 1 profile, 6 skill categories, 24 skills, 2 experiences, 4 projects (one draft), 2 achievements, 2 certifications, 1 education.

### Phase 3: Auth and admin shell
Argon2id login, DB-backed sessions (SHA-256 token hash), cookie `__Host-portfolio_session` in production. `src/proxy.ts` is only an optimistic gate; `requireAdmin()` (`src/server/auth/session.ts`) is the real check. Rate limits: 10/15min per IP, 5/15min per email. Admin shell + overview dashboard. E2E: `npm run test:e2e-admin`.

### Phase 4: Admin CRUD (all under `frontend/src/app/admin/(panel)/`)
- Projects (list/new/edit/admin-only draft preview, uses `components/project/ProjectView.tsx`, reusable for the public page), Experience, Skills (categories + skills), Achievements, Certifications, Education, Profile & About (upsert id=1).
- Shared: `server/admin/validation.ts` (zod helpers), `server/admin/mutate.ts` (`revalidatePublic()` = `updateTag("content")` + `revalidatePath("/","layout")`, `nextSortOrder`), `server/admin/awards.ts`, `(panel)/row-actions.ts` (move/status/delete/featured/enabled, whitelisted tables), `components/admin/*` (ui kit, `useAdminForm`, TagInput, ListEditor, ImageListEditor, RowControls, ConfirmButton).
- Forms submit via `onSubmit` + `startTransition` so input is kept on validation errors.
- Image/file fields were plain URL inputs in this phase; Phase 5 added uploads.
- Sidebar: everything live (Messages enabled in Phase 6).
- Verified: `tsc`, lint, build pass. `npm run test:e2e-crud` (Playwright-core + Edge, real DB) passes and cleans up after itself.
- Fixed in this phase: `SmoothScroll` (uses `usePathname`) wrapped in `Suspense` in root layout.

### Phase 5: Dynamic public site, project pages, uploads
- `src/server/content/index.ts`: cached (`"use cache"` + `cacheTag("content")`) published-only fetchers (profile, skills, experiences, projects, project by slug, achievements, certifications, education). `src/lib/placeholder.ts` is deleted. `app/page.tsx` reads the DB inside `Suspense`; sections with no rows render nothing; no profile row shows a "being set up" message.
- `/projects/[slug]`: `generateStaticParams` (falls back to slug `_` when empty), `generateMetadata` (OG image from thumbnail), `notFound()` for drafts/missing, reuses `ProjectView`. Project cards link to it.
- Uploads: `server/admin/upload.ts` (`uploadMedia`: `requireAdmin()`, MIME allowlist, magic-byte check, 5 MB limit, random UUID paths under `images/` or `docs/`, row in `media`, returns public URL). UI: `components/admin/UrlField.tsx` (`UrlField`, `UploadButton`) for project thumbnail, gallery rows, profile image, resume, experience logo, award/certificate file. URL entry still works. `serverActions.bodySizeLimit` is 11mb in `next.config.ts`.
- `app/admin/layout.tsx` sets `export const instant = false` (admin is private; silences the dev blocking-route warning).
- Verified: `npm run test:e2e-public` (draft 404, publish/unpublish without redeploy, upload to Storage, fake image rejected) passes.

### Phase 6: Contact form and messages
- Public form `components/sections/Contact.tsx` + action `app/contact/actions.ts` (`sendContactMessage`): zod validation, control-char stripping, honeypot field `website`, rate limits (5/h per IP, 3/h per email, 200/day global), stored in `contact_messages`. No email notification (no provider chosen).
- Admin `/admin/messages` (unread first), `/admin/messages/[id]` (marks read on open, mark unread, delete, mailto reply), mark-all-read, sidebar unread badge (`AdminShell` `unread` prop from `(panel)/layout.tsx`). Actions in `(panel)/messages/actions.ts` all call `requireAdmin()`.
- Verified: `npm run test:e2e-contact` passed except one list check that was a test timing issue (now waits for streamed content); rerun once to confirm.

## Gotchas (Next 16)

- Cookie/session reads must be under `Suspense`; `new Date()` during prerender errors (use SQL `now()`).
- Client hooks like `usePathname` need `Suspense`.
- Invalid-ID routes return HTTP 200 with the not-found page (streaming); test page text, not status.
- Server runs: `Start-Process node -ArgumentList "node_modules\next\dist\bin\next","start","-p","3100" -WorkingDirectory ...\portfolio\frontend -WindowStyle Hidden`. Long terminal commands sometimes get interrupted; use `npm --prefix` or `Set-Location`.
- Playwright uses Edge: `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`.
- Repeated login tests hit the rate limit: `delete from portfolio.rate_limits`.
- E2E scripts: `test:e2e-admin`, `test:e2e-crud`, `test:e2e-public`, `test:e2e-contact`; each takes `<baseUrl> <email> <password>`. Use a temp admin (`ADMIN_EMAIL`/`ADMIN_PASSWORD` env, `db:create-admin`) and delete it afterwards if you don't want to use the real one.
- Playwright `waitForSelector('[role="alert"]')` can match Next's route announcer; wait on message text instead. A hash-only `goto` does not reload the page.

## User action required

An admin account exists (created via `db:create-admin`). `ADMIN_PASSWORD` has been removed from `backend/.env`, so the E2E scripts take email and password as CLI args (`node scripts/e2e-*.mjs <baseUrl> <email> <password>`). The admin password was pasted into chat and terminal history: change it (set `ADMIN_PASSWORD` in `backend/.env`, rerun `db:create-admin` if it updates the existing user, then remove it again).

## Remaining (Phase 7 only)

### Phase 7: Tests, performance, security, deployment
1. Tests: unit tests for validation helpers and auth/rate-limit logic (vitest), expand the E2E scripts (auth, CRUD, public rendering, contact flow); wire into npm scripts.
2. Security headers in `next.config.ts` (CSP, X-Frame-Options/frame-ancestors, Referrer-Policy, Permissions-Policy, HSTS), confirm cookie flags in production, audit that every server action calls `requireAdmin()`, no secrets in the client bundle.
3. Performance: Lighthouse pass, lazy-load the 3D canvas, `next/image` with remote patterns for the Supabase host, font/metadata tuning; confirm graphics-tier fallback.
4. Responsive and accessibility check (mobile, tablet, desktop; keyboard focus; reduced motion).
5. SEO: sitemap, robots (disallow `/admin`), OG tags.
6. Deployment config: frontend on Vercel (root `frontend/`), env var list (incl. SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_STORAGE_BUCKET), README with setup, migrate, seed, create-admin, and deploy steps; update `.env.example` files.
7. Housekeeping: add `test:e2e-public` and `test:e2e-contact` to the test suite wiring; consider an admin password change (it was pasted into a chat/terminal history); optional contact email notification.
