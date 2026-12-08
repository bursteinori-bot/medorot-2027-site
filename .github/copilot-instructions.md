# Copilot instructions - medorot-2027-site

The site of the Medorot 2027 festival: an open call, a submission form with file uploads, an admin area and a CMS.
Before any change, read `HANDOFF.md` to the end. `PROJECT.md` has the status, `README.md` the links.

## Stack
- `site/`: React 19, Vite, TypeScript, Tailwind 4, react-router.
- `site/api/`: Vercel serverless functions in TypeScript. Shared validation with zod.
- Database: Neon Postgres. Migrations in `site/db/migrations/`. Files are stored in the database (up to 4MB each).
- Admin area: `site/src/admin/`, served at `/admin`.

## Commands (run from `site/`)
- `npm run dev`, `npm run build` (runs `tsc -b` then `vite build`), `npm run lint`.
- `site/dev/e2e-*.mjs` run against the LIVE site and create real records (they delete them afterwards). Do not run them without Ori's explicit "yes".

## Rules
- A push to `main` deploys to production through GitHub. Never push to `main` without Ori's explicit "yes".
- Environment variables: names only. Never copy their values into code, files or chat.
- Never send anything to Nave or anyone else. Prepare drafts and links; Ori sends.
- After each round of work, update `HANDOFF.md`: state, new instructions word for word with the date, open issues.
- The site is in Hebrew (RTL). Check layout in RTL and on mobile.
- Use "-" for dashes in copy, never long dashes.
- Reply to Ori in Hebrew.
