-- P2: Indexes for public search, dashboards and interview inbox.
-- Additive only: no table rewrite, data mutation, or production execution in this PR.
create index if not exists jobs_published_created_id_idx
  on public.jobs (created_at desc, id desc)
  where status = 'published';

create index if not exists jobs_published_location_created_idx
  on public.jobs (location, created_at desc)
  where status = 'published';

create index if not exists jobs_published_industry_created_idx
  on public.jobs (industry, created_at desc)
  where status = 'published';

create index if not exists applications_created_id_idx
  on public.applications (created_at desc, id desc);

create index if not exists applications_status_created_idx
  on public.applications (status, created_at desc);

create index if not exists interview_events_recipient_created_idx
  on public.interview_events (recipient_id, created_at desc, id desc);

create index if not exists application_interviews_starts_at_idx
  on public.application_interviews (starts_at)
  where status = 'scheduled';
