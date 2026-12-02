-- Nghiệm thu quyền sau phục hồi, không thay đổi dữ liệu nguồn.
begin;
set local role anon;
do $$begin
 begin perform 1 from public.interview_events;raise exception 'anon event access after restore';exception when insufficient_privilege then null;end;
end$$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000099',true);
do $$begin
 if exists(select 1 from public.application_interviews) or exists(select 1 from public.interview_events) or exists(select 1 from public.interview_responses) then raise exception 'cross account leak after restore';end if;
 begin perform 1 from app_private.interview_slot_reservations;raise exception 'private slots accessible after restore';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',true);
do $$begin
 if not exists(select 1 from public.interview_events where kind='cancelled' and read_at is not null) then raise exception 'read receipt missing after restore';end if;
 if exists(select 1 from public.interview_events where recipient_id<>auth.uid()) then raise exception 'recipient leak after restore';end if;
end$$;
reset role;
rollback;
