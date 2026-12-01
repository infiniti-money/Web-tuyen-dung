-- Staging ONLY. SECURITY INVOKER; only public approved jobs. No production migration.
create index if not exists jobs_public_created_id_staging_idx on public.jobs(created_at desc,id) where status='published';
create index if not exists jobs_public_company_staging_idx on public.jobs(company_id,created_at desc,id) where status='published';
create or replace function public.search_public_jobs_v2(
 p_keyword text default '',p_location text default '',p_industry text default '',
 p_company uuid default null,p_page integer default 1,p_size integer default 12,
 p_salary text default '',p_sort text default 'newest'
) returns jsonb language sql stable security invoker set search_path='' as $$
 with tokens as materialized (
 select distinct term from regexp_split_to_table(replace(regexp_replace(normalize(lower(left(coalesce(p_keyword,''),90)),NFD),'[̀-ͯ]','','g'),'đ','d'),'\s+') as term where term<>''
 ), available as materialized (
 select j.id,j.company_id,j.title,j.description,j.requirements,j.location,j.industry,j.salary_min,j.salary_max,j.created_at,
 jsonb_build_object('id',c.id,'name',c.name,'status',c.status) as companies
 from public.jobs j join public.companies c on c.id=j.company_id
 where j.status='published' and c.status='approved'
 ), filtered as materialized (
 select * from available j where
 (coalesce(p_location,'')='' or j.location=p_location)
 and (coalesce(p_industry,'')='' or j.industry=p_industry)
 and (p_company is null or j.company_id=p_company)
 and case coalesce(p_salary,'') when '' then true
 when 'negotiable' then j.salary_min is null and j.salary_max is null
 when 'lt10' then j.salary_min<10
 when '10to15' then coalesce(j.salary_max,j.salary_min)>=10 and coalesce(j.salary_min,j.salary_max)<=15
 when '15to25' then coalesce(j.salary_max,j.salary_min)>=15 and coalesce(j.salary_min,j.salary_max)<=25
 when 'ge25' then coalesce(j.salary_max,j.salary_min)>=25 else false end
 ), normalized as materialized (
 select j.*,case when exists(select 1 from tokens) then replace(regexp_replace(normalize(lower(concat_ws(' ',j.title,j.description,j.requirements,j.location,j.industry,j.companies->>'name')),NFD),'[̀-ͯ]','','g'),'đ','d') else '' end as search_text
 from filtered j
 ), matched as materialized (
 select j.id,j.created_at,j.salary_min,j.salary_max from normalized j where not exists(select 1 from tokens where strpos(j.search_text,term)=0)
 ), ranked as (
 select *,row_number() over(order by
 case when p_sort='oldest' then created_at end asc,
 case when p_sort='salaryasc' then coalesce(salary_min,salary_max) end asc nulls last,
 case when p_sort='salarydesc' then coalesce(salary_max,salary_min) end desc nulls last,
 created_at desc,id asc) as rn from matched
 ), selected as (
 select id,rn from ranked order by rn
 limit greatest(1,least(coalesce(p_size,12),50))
 offset (greatest(1,least(coalesce(p_page,1),10000))-1)*greatest(1,least(coalesce(p_size,12),50))
 ), page as (
 select j.id,j.company_id,j.title,j.description,j.requirements,j.location,j.industry,j.salary_min,j.salary_max,j.created_at,
 jsonb_build_object('id',c.id,'name',c.name,'status',c.status) as companies,s.rn
 from selected s join public.jobs j on j.id=s.id join public.companies c on c.id=j.company_id
 where j.status='published' and c.status='approved'
 )
 select jsonb_build_object('total',(select count(*) from matched),'publicTotal',(select count(*) from available),
 'locations',coalesce((select jsonb_agg(distinct location) from available where location is not null),'[]'::jsonb),
 'industries',coalesce((select jsonb_agg(distinct industry) from available where industry is not null),'[]'::jsonb),
 'items',coalesce((select jsonb_agg(to_jsonb(page)-'rn'-'search_text' order by rn) from page),'[]'::jsonb));
$$;
revoke all on function public.search_public_jobs_v2(text,text,text,uuid,integer,integer,text,text) from public;
grant execute on function public.search_public_jobs_v2(text,text,text,uuid,integer,integer,text,text) to anon,authenticated;
