-- BẢN THỬ NGHIỆM: chạy trên DB staging có schema hiện tại; KHÔNG tự áp dụng production.
-- Tìm kiếm công khai, SECURITY INVOKER giữ RLS; không trả dữ liệu ứng viên.
create or replace function public.search_public_jobs_v1(
 p_keyword text default '', p_location text default '', p_industry text default '',
 p_company uuid default null, p_page integer default 1, p_size integer default 12
) returns jsonb language sql stable security invoker set search_path='' as $$
 with matched as (
   select j.id,j.company_id,j.title,j.description,j.requirements,j.location,j.industry,
          j.salary_min,j.salary_max,j.created_at,
          jsonb_build_object('id',c.id,'name',c.name,'status',c.status) as companies
   from public.jobs j join public.companies c on c.id=j.company_id
   where j.status='published' and c.status='approved'
     and (coalesce(p_location,'')='' or j.location=p_location)
     and (coalesce(p_industry,'')='' or j.industry=p_industry)
     and (p_company is null or j.company_id=p_company)
     and not exists (
       select 1 from regexp_split_to_table(lower(btrim(left(coalesce(p_keyword,''),90))), '\s+') as term
       where term<>'' and strpos(lower(concat_ws(' ',j.title,j.description,j.requirements,j.location,j.industry,c.name)),term)=0
     )
 ), page as (
   select * from matched order by created_at desc,id asc
   limit greatest(1,least(coalesce(p_size,12),50))
   offset (greatest(1,least(coalesce(p_page,1),10000))-1)*greatest(1,least(coalesce(p_size,12),50))
 )
 select jsonb_build_object('total',(select count(*) from matched),'items',
   coalesce((select jsonb_agg(to_jsonb(page) order by created_at desc,id asc) from page),'[]'::jsonb));
$$;
revoke all on function public.search_public_jobs_v1(text,text,text,uuid,integer,integer) from public;
grant execute on function public.search_public_jobs_v1(text,text,text,uuid,integer,integer) to anon,authenticated;
-- Chưa có bỏ dấu tiếng Việt, lọc lương, sắp xếp lương và facets: không thay thế marketplace hiện tại.
-- Rollback: drop function public.search_public_jobs_v1(text,text,text,uuid,integer,integer);
