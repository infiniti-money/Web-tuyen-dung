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
