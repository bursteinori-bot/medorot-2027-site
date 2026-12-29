-- The talking points of the live talk (/show), edited in its presenter window. One row. Kept apart from site_content_versions,
-- which is public. api/admin.ts creates the same table on the first save, so this file may run before or after it.
create table if not exists show_notes (
  id          int primary key default 1 check (id = 1),
  notes       jsonb not null,                                       -- { slideId: [point, ...] }
  updated_at  timestamptz not null default now(),
  updated_by  uuid references admin_users (id) on delete set null
);
