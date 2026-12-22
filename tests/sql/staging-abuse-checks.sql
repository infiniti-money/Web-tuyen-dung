-- Dedicated synthetic transaction after scale and before rollback.
begin;
alter table public.applications add column if not exists cover_letter text not null default '';
alter table public.applications add column if not exists created_at timestamptz not null default now();
-- Fixture role helpers: use identity fixed for QA, never use this in production.
create or replace function app_private.is_candidate() returns boolean language sql stable as $role$select auth.uid()='50000000-0000-4000-8000-000000000099'::uuid$role$;
create or replace function app_private.is_employer() returns boolean language sql stable as $role$select auth.uid()='20000000-0000-4000-8000-000000000099'::uuid$role$;
create or replace function app_private.is_admin() returns boolean language sql stable as $role$select auth.uid()='60000000-0000-4000-8000-000000000099'::uuid$role$;
grant usage on schema app_private to authenticated;
grant execute on function app_private.is_admin() to authenticated;
grant execute on function app_private.is_candidate(),app_private.is_employer() to authenticated;
grant insert on public.jobs,public.applications to authenticated;
create policy qa_job_insert on public.jobs for insert to authenticated with check(app_private.is_employer() and exists(select 1 from public.companies c where c.id=company_id and c.owner_id=auth.uid() and c.status='approved'));
create policy qa_application_insert on public.applications for insert to authenticated with check(app_private.is_candidate() and candidate_id=auth.uid());
insert into public.companies values('10000000-0000-4000-8000-000000000099','20000000-0000-4000-8000-000000000099','QA guard','approved');
\ir ../../supabase/migrations/20261102002025_v21_application_and_job_rate_limits.sql
\ir ../../docs/sql/recruitment-abuse-staging.sql
set role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000099',false);
do $test$begin
 begin insert into public.jobs values(gen_random_uuid(),'10000000-0000-4000-8000-000000000099','QA bad',repeat('a',10001),'','Hưng Yên','QA',10,15,'pending',now());raise exception 'oversized job accepted';exception when invalid_parameter_value then null;end;
end;$test$;
insert into public.jobs values('30000000-0000-4000-8000-000000000099','10000000-0000-4000-8000-000000000099','QA kiểm duyệt','Yêu cầu đặt cọc và mã OTP','','Hưng Yên','QA',10,15,'pending',now());
do $test$begin
 begin perform 1 from app_private.job_review_signals;raise exception 'private signals leaked';exception when insufficient_privilege then null;end;
end;$test$;
insert into public.jobs select gen_random_uuid(),'10000000-0000-4000-8000-000000000099','QA tin '||n,'Nội dung thử nghiệm','','Hưng Yên','QA',10,15,'pending',now() from generate_series(1,49) n;
do $test$begin
 begin insert into public.jobs values(gen_random_uuid(),'10000000-0000-4000-8000-000000000099','QA limit','Nội dung','','Hưng Yên','QA',10,15,'pending',now());raise exception 'rate limit missing';exception when raise_exception then if sqlerrm<>'Job posting rate limit: contact administrator' then raise;end if;end;
end;$test$;
reset role;
do $test$begin
 if not exists(select 1 from app_private.job_review_signals where job_id='30000000-0000-4000-8000-000000000099' and signals@>array['advance_payment','credential_request']) then raise exception 'missing review signals';end if;
end;$test$;
set role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000099',false);
do $test$begin
 begin insert into public.applications(id,job_id,candidate_id,status,cover_letter) values(gen_random_uuid(),'30000000-0000-4000-8000-000000000001',auth.uid(),'submitted',repeat('a',5001));raise exception 'oversized letter accepted';exception when invalid_parameter_value then null;end;
end;$test$;
insert into public.applications(id,job_id,candidate_id,status,cover_letter)
select gen_random_uuid(),id,auth.uid(),'submitted','QA' from public.jobs where company_id='10000000-0000-4000-8000-000000000001' and status='published' limit 15;
do $test$begin
 begin insert into public.applications(id,job_id,candidate_id,status,cover_letter) values(gen_random_uuid(),'30000000-0000-4000-8000-000000000001',auth.uid(),'submitted','QA');raise exception 'candidate rate missing';exception when raise_exception then if sqlerrm<>'Application rate limit: try again later' then raise;end if;end;
end;$test$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000099',false);
do $test$begin
 begin perform 1 from public.admin_job_review_signals(100);raise exception 'employer access allowed';exception when insufficient_privilege then null;end;
end;$test$;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000099',false);
do $test$begin
 begin perform 1 from public.admin_job_review_signals(100);raise exception 'candidate access allowed';exception when insufficient_privilege then null;end;
end;$test$;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000099',false);
do $test$begin
 if not exists(select 1 from public.admin_job_review_signals(100) where job_id='30000000-0000-4000-8000-000000000099' and signals@>array['advance_payment','credential_request']) then raise exception 'admin review data missing';end if;
 begin perform 1 from app_private.job_review_signals;raise exception 'direct table access allowed';exception when insufficient_privilege then null;end;
end;$test$;
reset role;
set role anon;
do $test$begin
 begin perform 1 from public.admin_job_review_signals(100);raise exception 'anonymous access allowed';exception when insufficient_privilege then null;end;
end;$test$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000099',false);
do $ack$declare rev uuid;begin
 select revision into strict rev from public.admin_job_review_signals(100) where job_id='30000000-0000-4000-8000-000000000099';
 if not public.admin_ack_job_review('30000000-0000-4000-8000-000000000099',rev) then raise exception 'ack failed';end if;
 if not public.admin_ack_job_review('30000000-0000-4000-8000-000000000099',rev) then raise exception 'idempotent ack failed';end if;
 if not exists(select 1 from public.admin_job_review_signals(100) where job_id='30000000-0000-4000-8000-000000000099' and reviewed_at is not null) then raise exception 'missing review receipt';end if;
 begin perform 1 from app_private.job_review_audit;raise exception 'direct audit read allowed';exception when insufficient_privilege then null;end;
end;$ack$;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000099',false);
do $ack$begin
 begin perform public.admin_ack_job_review('30000000-0000-4000-8000-000000000099',gen_random_uuid());raise exception 'employer ack allowed';exception when insufficient_privilege then null;end;
end;$ack$;
reset role;
do $ack$declare rev uuid;begin
 select revision into strict rev from app_private.job_review_signals where job_id='30000000-0000-4000-8000-000000000099';
 if (select count(*) from app_private.job_review_audit where job_id='30000000-0000-4000-8000-000000000099')<>1 then raise exception 'duplicate audit';end if;
 update public.jobs set description='Yêu cầu đặt cọc (nội dung thay đổi)' where id='30000000-0000-4000-8000-000000000099';
 perform set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000099',true);
 set local role authenticated;
 if public.admin_ack_job_review('30000000-0000-4000-8000-000000000099',rev) then raise exception 'stale revision accepted';end if;
 if exists(select 1 from public.admin_job_review_signals(100) where job_id='30000000-0000-4000-8000-000000000099' and reviewed_at is not null) then raise exception 'stale acknowledgement shown';end if;
 reset role;
end;$ack$;
rollback;
