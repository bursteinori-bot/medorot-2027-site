-- The talking points of the live talk (/show), edited in its presenter window. One row. Kept apart from site_content_versions,
-- which is public. api/admin.ts creates the same table on the first save, so this file may run before or after it.
create table if not exists show_notes (
  id          int primary key default 1 check (id = 1),
  notes       jsonb not null,                                       -- { slideId: [point, ...] }
  updated_at  timestamptz not null default now(),
  updated_by  uuid references admin_users (id) on delete set null
);
-- every saved version, so nothing that was once saved is ever lost
create table if not exists show_notes_log (
  id        bigint generated always as identity primary key,
  notes     jsonb not null,
  saved_at  timestamptz not null default now()
);
-- the presenter window's own password (scrypt hash only)
create table if not exists show_access (
  id          int primary key default 1 check (id = 1),
  code_hash   text not null,
  updated_at  timestamptz not null default now()
);
