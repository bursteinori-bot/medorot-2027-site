---
applyTo: "site/api/**/*.ts,site/db/**"
---
- Validate every request body with the shared zod schemas before touching the database.
- Return clear Hebrew error messages to the client, and never leak stack traces or SQL.
- Admin endpoints must check authorization first, before any read or write.
- Schema changes go in a new numbered migration in `site/db/migrations/`. Never edit an applied migration.
