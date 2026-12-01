-- Run as fixture owner, then simulate actual PostgreSQL roles and JWT sub.
set role anon;
do $$begin
 if (public.search_public_jobs_v2(p_keyword=>'ke toan dong a',p_salary=>'10to15')->>'total')::int<>1 then raise exception 'public search failed';end if;
 if (public.search_public_jobs_v2(p_page=>2,p_size=>1)->'items')<>'[]'::jsonb then raise exception 'pagination failed';end if;
 if (public.search_public_jobs_v2(p_salary=>'ge25')->>'total')::int<>0 then raise exception 'salary failed';end if;
 begin perform 1 from public.application_interviews;raise exception 'anon access allowed';exception when insufficient_privilege then null;end;
end$$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',false);
insert into public.application_interviews(application_id,starts_at,duration_minutes) values ('40000000-0000-4000-8000-000000000001',now()+interval '1 day',30);
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',false);
do $$begin
 if (select count(*) from public.application_interviews)<>1 then raise exception 'candidate cannot read own';end if;
 update public.application_interviews set duration_minutes=45;
 if found then raise exception 'candidate can update';end if;
end$$;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000002',false);
do $$begin
 if exists(select 1 from public.application_interviews) then raise exception 'cross candidate leak';end if;
 begin insert into public.application_interviews(application_id,starts_at,duration_minutes) values('40000000-0000-4000-8000-000000000001',now()+interval '1 day',30);raise exception 'candidate insert allowed';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',false);
do $$begin
 if exists(select 1 from public.application_interviews) then raise exception 'cross employer leak';end if;
end$$;
reset role;

-- Candidate accepts current schedule. Employer can read but not change response.
set role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',false);
insert into public.interview_responses(application_id,revision,response)
 select application_id,revision,'accepted' from public.application_interviews;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',false);
do $$begin
 if (select count(*) from public.interview_responses where response='accepted')<>1 then raise exception 'employer cannot see response';end if;
 update public.interview_responses set response='declined';
 if found then raise exception 'employer edited response';end if;
end$$;
update public.application_interviews set starts_at=starts_at+interval '1 day';
do $$begin
 if exists(select 1 from public.interview_responses) then raise exception 'stale response visible';end if;
end$$;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000002',false);
do $$begin
 if exists(select 1 from public.interview_responses) then raise exception 'cross candidate response leak';end if;
end$$;
reset role;
-- Load 10,005 synthetic public jobs only after baseline assertions.
insert into public.jobs(id,company_id,title,description,requirements,location,industry,salary_min,salary_max,status,created_at)
select gen_random_uuid(),'10000000-0000-4000-8000-000000000001','Nhân viên kiểm thử '||n,'','','Hưng Yên','Kho vận',10,15,'published',now()+n*interval '1 second' from generate_series(1,10005) n;
set role anon;
do $$declare result jsonb; first_page jsonb; second_page jsonb;begin
 result=public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>834,p_size=>12);
 if (result->>'total')::int<>10005 or jsonb_array_length(result->'items')<>9 then raise exception 'large dataset pagination failed';end if;
 first_page=public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>1);
 second_page=public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>2);
 if exists(select 1 from jsonb_array_elements(first_page->'items') x join jsonb_array_elements(second_page->'items') y on x->>'id'=y->>'id') then raise exception 'duplicate page rows';end if;
end$$;
reset role;

-- Overlap tests after baseline and 10,005 synthetic jobs.
insert into public.companies values ('10000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000003','QA thứ hai','approved');
insert into public.jobs values ('30000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000003','QA thứ hai','','','Hưng Yên','QA',10,15,'published',now());
insert into public.applications values
 ('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002','shortlisted'),
 ('40000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000003','50000000-0000-4000-8000-000000000001','shortlisted');
update public.application_interviews set starts_at='2099-01-01 09:00:00+00',duration_minutes=30 where application_id='40000000-0000-4000-8000-000000000001';
set role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',false);
do $test$begin
 begin
 insert into public.application_interviews(application_id,starts_at,duration_minutes) values('40000000-0000-4000-8000-000000000002','2099-01-01 09:15:00+00',30);
 raise exception 'overlap employer accepted';
 exception when exclusion_violation then
 if sqlerrm<>'interview_slot_unavailable' then raise exception 'unsafe conflict message';end if;
 end;
 begin perform 1 from app_private.interview_slot_reservations;raise exception 'private slot leak';exception when insufficient_privilege then null;end;
end;$test$;
insert into public.application_interviews(application_id,starts_at,duration_minutes) values('40000000-0000-4000-8000-000000000002','2099-01-01 09:30:00+00',30);
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000003',false);
do $test$begin
 begin
 insert into public.application_interviews(application_id,starts_at,duration_minutes) values('40000000-0000-4000-8000-000000000003','2099-01-01 09:15:00+00',30);
 raise exception 'overlap candidate accepted';
 exception when exclusion_violation then
 if sqlerrm<>'interview_slot_unavailable' then raise exception 'unsafe conflict message';end if;
 end;
end;$test$;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',false);
update public.application_interviews set status='cancelled' where application_id='40000000-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000003',false);
insert into public.application_interviews(application_id,starts_at,duration_minutes) values('40000000-0000-4000-8000-000000000003','2099-01-01 09:15:00+00',30);
reset role;

-- Benchmark fixture only: do not infer production latency from CI.
analyze public.jobs;
analyze public.companies;
set statement_timeout='15s';
set role anon;
\timing on
select (public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>834)->>'total')::int as measured_fixture_total;
\timing off
reset role;
reset statement_timeout;
-- Cancelled interview cannot be responded to using stale revision.
set role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',false);
do $check$begin
 begin
 insert into public.interview_responses(application_id,revision,response)
 select application_id,revision,'accepted' from public.application_interviews where status='cancelled';
 raise exception 'cancelled response accepted';exception when insufficient_privilege then null;end;
end;$check$;
reset role;

-- In-app events only visible to intended recipient; direct writes denied.
set role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',false);
do $event$begin
 if not exists(select 1 from public.interview_events where kind='cancelled') then raise exception 'missing cancellation event';end if;
 if exists(select 1 from public.interview_events where recipient_id<>auth.uid() or kind='accepted') then raise exception 'recipient leak';end if;
 begin insert into public.interview_events(application_id,recipient_id,revision,kind) values(gen_random_uuid(),auth.uid(),gen_random_uuid(),'accepted');raise exception 'client event insert allowed';exception when insufficient_privilege then null;end;
end;$event$;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',false);
do $event$begin
 if not exists(select 1 from public.interview_events where kind='accepted') then raise exception 'missing employer response event';end if;
 if exists(select 1 from public.interview_events where recipient_id<>auth.uid() or kind='cancelled') then raise exception 'employer event leak';end if;
end;$event$;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000099',false);
do $event$begin
 if exists(select 1 from public.interview_events) then raise exception 'unrelated account event leak';end if;
end;$event$;
reset role;

-- Read receipt only by the intended recipient; event payload remains immutable.
set role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',false);
do $receipt$declare event_id uuid;begin
 select id into strict event_id from public.interview_events where kind='cancelled' limit 1;
 if not public.mark_interview_event_read(event_id) then raise exception 'read receipt missing';end if;
 if public.mark_interview_event_read(event_id) then raise exception 'duplicate receipt';end if;
 if not exists(select 1 from public.interview_events where id=event_id and read_at is not null) then raise exception 'receipt not persisted';end if;
 begin update public.interview_events set kind='accepted' where id=event_id;raise exception 'event payload write allowed';exception when insufficient_privilege then null;end;
end;$receipt$;
reset role;
-- Simulate another authenticated user receiving an event identifier from outside the app.
do $receipt$declare event_id uuid;begin
 select id into strict event_id from public.interview_events where kind='accepted' limit 1;
 perform set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000099',true);
 set local role authenticated;
 if public.mark_interview_event_read(event_id) then raise exception 'cross-account receipt allowed';end if;
 reset role;
end;$receipt$;

-- Client cannot forge a read timestamp.
set role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',false);
update public.interview_events set read_at='2000-01-01' where read_at is null;
do $stamp$begin
 if exists(select 1 from public.interview_events where read_at='2000-01-01') then raise exception 'forged timestamp';end if;
end;$stamp$;
reset role;
