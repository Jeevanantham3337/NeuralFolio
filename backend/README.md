# Backend (database layer)

Supabase Postgres schema, migrations and admin/seed scripts, managed with Drizzle ORM.

All tables live in a dedicated **`portfolio`** Postgres schema, so this app can share a Supabase
project with other apps (`public.*`, `gmail_tracker.*`) without touching their tables.

## Setup

1. Copy `.env.example` to `.env` and fill in `DATABASE_URL` (and optionally `DATABASE_DIRECT_URL`).
2. `npm install`
3. `npm run db:migrate` applies `migrations/` (creates the `portfolio` schema).
4. `npm run db:seed` inserts placeholder content (only into empty tables, so it never overwrites admin edits).
5. Set `ADMIN_EMAIL` / `ADMIN_PASSWORD` (12+ chars) in `.env`, then `npm run db:create-admin`. Remove the password from `.env` afterwards.

## Scripts

| Script | Purpose |
| --- | --- |
| `db:generate` | Generate a new SQL migration after editing `src/schema.ts` |
| `db:migrate` | Apply migrations |
| `db:seed` | Placeholder content |
| `db:create-admin` | Create or rotate the single admin (argon2id) |
| `db:verify` | Assert constraints/cascades on the real DB inside a transaction that is rolled back |
| `db:studio` | Drizzle Studio |
| `typecheck` | `tsc --noEmit` |

There is no public admin registration; `db:create-admin` is the only way to create an admin.
