-- Imported timetable data and provenance stay owner-only until reviewed.
create table private.gtfs_sources(
 checksum text primary key check(checksum ~ '^[0-9a-f]{64}$'),
 metadata jsonb not null,
 imported_at timestamptz not null default now()
);
revoke all on private.gtfs_sources from public,anon,authenticated;
