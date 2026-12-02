-- Chỉ chạy trên fixture cô lập; không xuất bản ghi cá nhân.
set timezone='UTC';
select 'companies',count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E'\n' order by id),'')) from public.companies t;
select 'jobs',count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E'\n' order by id),'')) from public.jobs t;
select 'applications',count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E'\n' order by id),'')) from public.applications t;
select 'interviews',count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E'\n' order by application_id),'')) from public.application_interviews t;
select 'responses',count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E'\n' order by application_id,revision),'')) from public.interview_responses t;
select 'events',count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E'\n' order by id),'')) from public.interview_events t;
select 'slots',count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E'\n' order by application_id),'')) from app_private.interview_slot_reservations t;
