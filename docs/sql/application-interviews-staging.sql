-- BẢN THỬ NGHIỆM staging, không nằm trong migrations.
-- Một lịch hiện hành cho mỗi hồ sơ; ứng viên chỉ đọc lịch của mình.
create table public.application_interviews (
 application_id uuid primary key references public.applications(id) on delete cascade,
 starts_at timestamptz not null,
 duration_minutes integer not null check(duration_minutes between 15 and 240),
 status text not null default 'scheduled' check(status in ('scheduled','cancelled')),
 revision uuid not null default gen_random_uuid(),
 created_at timestamptz not null default now()
);
alter table public.application_interviews enable row level security;
revoke all on public.application_interviews from public,anon,authenticated;
create schema if not exists app_private;
create or replace function app_private.employer_can_access_application(p_application uuid,p_require_shortlisted boolean default false)
returns boolean language sql stable security definer set search_path='' as $helper$
 select exists(
  select 1 from public.applications a
  join public.jobs j on j.id=a.job_id
  join public.companies c on c.id=j.company_id
  where a.id=p_application and c.owner_id=auth.uid() and c.status='approved'
    and (not p_require_shortlisted or a.status='shortlisted')
 )
$helper$;
revoke all on function app_private.employer_can_access_application(uuid,boolean) from public,anon;
grant execute on function app_private.employer_can_access_application(uuid,boolean) to authenticated;
grant select on public.application_interviews to authenticated;
grant insert(application_id,starts_at,duration_minutes,status),
 update(starts_at,duration_minutes,status) on public.application_interviews to authenticated;
create policy "candidate or employer reads interview" on public.application_interviews for select to authenticated
using (
 exists(select 1 from public.applications a where a.id=application_id and a.candidate_id=(select auth.uid()))
 or app_private.employer_can_access_application(application_id,false)
);
create policy "approved employer schedules own interview" on public.application_interviews for insert to authenticated
with check (starts_at>now() and app_private.employer_can_access_application(application_id,true));
create policy "approved employer edits own interview" on public.application_interviews for update to authenticated
using (app_private.employer_can_access_application(application_id,false))
with check ((status='cancelled' or starts_at>now()) and app_private.employer_can_access_application(application_id,status<>'cancelled'));
-- Mỗi lần đổi lịch/hủy lịch phải tạo revision mới; client không được ghi revision.
create function public.rotate_interview_revision() returns trigger language plpgsql security invoker set search_path='' as $body$
begin
 if (new.starts_at,new.duration_minutes,new.status) is distinct from (old.starts_at,old.duration_minutes,old.status)
 then new.revision=gen_random_uuid();end if;
 return new;
end;$body$;
revoke all on function public.rotate_interview_revision() from public,anon,authenticated;
create trigger rotate_interview_revision before update on public.application_interviews for each row execute function public.rotate_interview_revision();
create table public.interview_responses(
 application_id uuid not null references public.application_interviews(application_id) on delete cascade,
 revision uuid not null,
 response text not null check(response in ('accepted','declined','reschedule')),
 primary key(application_id,revision)
);
alter table public.interview_responses enable row level security;
revoke all on public.interview_responses from public,anon,authenticated;
grant select on public.interview_responses to authenticated;
grant insert(application_id,revision,response),update(response) on public.interview_responses to authenticated;
create policy "participants read current response" on public.interview_responses for select to authenticated
using (exists(select 1 from public.application_interviews i where i.application_id=interview_responses.application_id and i.revision=interview_responses.revision));
create policy "candidate responds to own current interview" on public.interview_responses for insert to authenticated
with check (exists(select 1 from public.application_interviews i join public.applications a on a.id=i.application_id
 where i.application_id=interview_responses.application_id and i.revision=interview_responses.revision and i.status='scheduled' and i.starts_at>now() and a.candidate_id=(select auth.uid())));
create policy "candidate updates own current response" on public.interview_responses for update to authenticated
using (exists(select 1 from public.application_interviews i join public.applications a on a.id=i.application_id
 where i.application_id=interview_responses.application_id and i.revision=interview_responses.revision and i.status='scheduled' and i.starts_at>now() and a.candidate_id=(select auth.uid())))
with check (exists(select 1 from public.application_interviews i join public.applications a on a.id=i.application_id
 where i.application_id=interview_responses.application_id and i.revision=interview_responses.revision and i.status='scheduled' and i.starts_at>now() and a.candidate_id=(select auth.uid())));
-- Staging: ràng buộc chống chồng lịch tại DB, kể cả giao dịch đồng thời.
create extension if not exists btree_gist;
create table app_private.interview_slot_reservations(
 application_id uuid primary key references public.application_interviews(application_id) on delete cascade,
 candidate_id uuid not null, employer_id uuid not null, slot tstzrange not null,
 exclude using gist (candidate_id with =,slot with &&),
 exclude using gist (employer_id with =,slot with &&)
);
alter table app_private.interview_slot_reservations enable row level security;
revoke all on app_private.interview_slot_reservations from public,anon,authenticated;
-- AFTER trigger chạy sau RLS; function chỉ dùng nội bộ và không cấp EXECUTE cho client.
create function app_private.reserve_interview_slot() returns trigger language plpgsql security definer set search_path='' as $reserve$
declare candidate uuid; employer uuid;
begin
 if new.status='cancelled' then
   delete from app_private.interview_slot_reservations where application_id=new.application_id;
   return new;
 end if;
 select a.candidate_id,c.owner_id into strict candidate,employer
 from public.applications a join public.jobs j on j.id=a.job_id join public.companies c on c.id=j.company_id
 where a.id=new.application_id;
 insert into app_private.interview_slot_reservations(application_id,candidate_id,employer_id,slot)
 values(new.application_id,candidate,employer,tstzrange(new.starts_at,new.starts_at+make_interval(mins=>new.duration_minutes),'[)'))
 on conflict(application_id) do update set candidate_id=excluded.candidate_id,employer_id=excluded.employer_id,slot=excluded.slot;
 return new;
exception when exclusion_violation then
 raise exception using errcode='23P01',message='interview_slot_unavailable',detail='',hint='';
end;$reserve$;
revoke all on function app_private.reserve_interview_slot() from public,anon,authenticated;
create trigger reserve_interview_slot after insert or update on public.application_interviews for each row execute function app_private.reserve_interview_slot();
-- Từ chối hoặc đề nghị đổi lịch không tự giải phóng chỗ. Chỉ hủy/đổi lịch mới giải phóng.
-- Chưa triển khai production; cần audit owner của function và staging Supabase thật.

-- Hộp thư sự kiện trong ứng dụng, không gửi ra nhà cung cấp.
create table public.interview_events(
 id uuid primary key default gen_random_uuid(),
 application_id uuid not null references public.application_interviews(application_id) on delete cascade,
 recipient_id uuid not null,
 revision uuid not null,
 kind text not null check(kind in ('scheduled','rescheduled','cancelled','accepted','declined','reschedule')),
 created_at timestamptz not null default now()
);
create index interview_events_recipient_idx on public.interview_events(recipient_id,created_at desc,id);
alter table public.interview_events enable row level security;
revoke all on public.interview_events from public,anon,authenticated;
grant select on public.interview_events to authenticated;
alter table public.interview_events add column read_at timestamptz;
grant update(read_at) on public.interview_events to authenticated;
create policy "recipient reads own interview events" on public.interview_events for select to authenticated
using (recipient_id=(select auth.uid()) and exists(select 1 from public.application_interviews i where i.application_id=interview_events.application_id));
-- Người nhận chỉ được đánh dấu đã đọc một lần; không được thay đổi nội dung hay người nhận.
create policy "recipient marks own unread events" on public.interview_events for update to authenticated
using (recipient_id=(select auth.uid()) and read_at is null and exists(select 1 from public.application_interviews i where i.application_id=interview_events.application_id))
with check (recipient_id=(select auth.uid()) and read_at is not null and exists(select 1 from public.application_interviews i where i.application_id=interview_events.application_id));
create function app_private.stamp_interview_read() returns trigger language plpgsql security invoker set search_path='' as $stamp$
begin
 if old.read_at is null and new.read_at is not null then new.read_at=now();end if;
 return new;
end;$stamp$;
revoke all on function app_private.stamp_interview_read() from public,anon,authenticated;
create trigger stamp_interview_read before update of read_at on public.interview_events for each row execute function app_private.stamp_interview_read();
create function public.mark_interview_event_read(p_event uuid) returns boolean language sql volatile security invoker set search_path='' as $read$
 with changed as (update public.interview_events set read_at=now() where id=p_event and recipient_id=(select auth.uid()) and read_at is null returning id)
 select exists(select 1 from changed);
$read$;
revoke all on function public.mark_interview_event_read(uuid) from public,anon,authenticated;
grant execute on function public.mark_interview_event_read(uuid) to authenticated;
-- Trigger private only: events contain identifiers and fixed status, no CV/email/phone.
create function app_private.emit_interview_event() returns trigger language plpgsql security definer set search_path='' as $event$
declare target uuid; event_kind text;
begin
 if tg_table_name='application_interviews' then
   if tg_op='UPDATE' then
     if new.revision=old.revision then return new;end if;
   end if;
   select a.candidate_id into strict target from public.applications a where a.id=new.application_id;
   event_kind=case when new.status='cancelled' then 'cancelled' when tg_op='INSERT' then 'scheduled' else 'rescheduled' end;
 else
   if tg_op='UPDATE' then
     if new.response=old.response then return new;end if;
   end if;
   select c.owner_id into strict target from public.applications a join public.jobs j on j.id=a.job_id join public.companies c on c.id=j.company_id where a.id=new.application_id;
   event_kind=new.response;
 end if;
 insert into public.interview_events(application_id,recipient_id,revision,kind) values(new.application_id,target,new.revision,event_kind);
 return new;
end;$event$;
revoke all on function app_private.emit_interview_event() from public,anon,authenticated;
create trigger emit_schedule_event after insert or update on public.application_interviews for each row execute function app_private.emit_interview_event();
create trigger emit_response_event after insert or update on public.interview_responses for each row execute function app_private.emit_interview_event();
