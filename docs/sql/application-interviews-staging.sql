-- BẢN THỬ NGHIỆM staging, không nằm trong migrations.
-- Một lịch hiện hành cho mỗi hồ sơ; ứng viên chỉ đọc lịch của mình.
create table public.application_interviews (
 application_id uuid primary key references public.applications(id) on delete cascade,
 starts_at timestamptz not null,
 duration_minutes integer not null check(duration_minutes between 15 and 240),
 status text not null default 'scheduled' check(status in ('scheduled','cancelled')),
 created_at timestamptz not null default now()
);
alter table public.application_interviews enable row level security;
revoke all on public.application_interviews from public,anon,authenticated;
grant select on public.application_interviews to authenticated;
grant insert(application_id,starts_at,duration_minutes,status),
 update(starts_at,duration_minutes,status) on public.application_interviews to authenticated;
create policy "candidate or employer reads interview" on public.application_interviews for select to authenticated
using (exists (select 1 from public.applications a join public.jobs j on j.id=a.job_id
 join public.companies c on c.id=j.company_id
 where a.id=application_id and (a.candidate_id=(select auth.uid()) or c.owner_id=(select auth.uid()))));
create policy "approved employer schedules own interview" on public.application_interviews for insert to authenticated
with check (starts_at>now() and exists (select 1 from public.applications a join public.jobs j on j.id=a.job_id
 join public.companies c on c.id=j.company_id
 where a.id=application_id and c.owner_id=(select auth.uid()) and c.status='approved' and a.status='shortlisted'));
create policy "approved employer edits own interview" on public.application_interviews for update to authenticated
using (exists (select 1 from public.applications a join public.jobs j on j.id=a.job_id
 join public.companies c on c.id=j.company_id where a.id=application_id and c.owner_id=(select auth.uid()) and c.status='approved'))
with check ((status='cancelled' or starts_at>now()) and exists (select 1 from public.applications a join public.jobs j on j.id=a.job_id
 join public.companies c on c.id=j.company_id where a.id=application_id and c.owner_id=(select auth.uid()) and c.status='approved'));
-- Chưa có giao diện đồng bộ, phản hồi ứng viên hay kiểm tra trùng lịch; cần test RLS staging trước migration.
