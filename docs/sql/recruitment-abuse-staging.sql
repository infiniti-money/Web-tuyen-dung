-- Bản thử nghiệm, không tự áp dụng production.
-- Kiểm tra chỉ khi tạo/sửa nội dung, không chặn đổi trạng thái dữ liệu cũ.
create function app_private.validate_recruitment_content() returns trigger
language plpgsql security invoker set search_path='' as $guard$
begin
 if tg_table_name='jobs' then
  if tg_op='UPDATE' then
   if (new.title,new.description,new.requirements,new.location,new.industry) is not distinct from (old.title,old.description,old.requirements,old.location,old.industry) then return new;end if;
  end if;
  if char_length(trim(coalesce(new.title,''))) not between 5 and 180
   or char_length(trim(coalesce(new.description,''))) not between 1 and 10000
   or char_length(coalesce(new.requirements,''))>5000
   or char_length(trim(coalesce(new.location,''))) not between 1 and 150
   or char_length(trim(coalesce(new.industry,''))) not between 1 and 120
  then raise exception using errcode='22023',message='recruitment_content_invalid';end if;
 else
  if char_length(coalesce(new.cover_letter,''))>5000 then raise exception using errcode='22023',message='recruitment_content_invalid';end if;
 end if;
 return new;
end;$guard$;
revoke all on function app_private.validate_recruitment_content() from public,anon,authenticated;
create trigger staging_validate_job_content before insert or update on public.jobs for each row execute function app_private.validate_recruitment_content();
create trigger staging_validate_application_content before insert on public.applications for each row execute function app_private.validate_recruitment_content();
-- Chỉ lưu tín hiệu cố định, không sao chép nội dung cá nhân hay tự kết luận gian lận.
create table app_private.job_review_signals(
 job_id uuid primary key references public.jobs(id) on delete cascade,
 signals text[] not null,
 revision uuid not null default gen_random_uuid(),
 updated_at timestamptz not null default now()
);
alter table app_private.job_review_signals enable row level security;
revoke all on app_private.job_review_signals from public,anon,authenticated;
create function app_private.collect_job_review_signals() returns trigger language plpgsql security definer set search_path='' as $signals$
declare body text; hits text[]:=array[]::text[];
begin
 if tg_op='UPDATE' then
  if (new.title,new.description,new.requirements) is not distinct from (old.title,old.description,old.requirements) then return new;end if;
 end if;
 body=lower(concat_ws(' ',new.title,new.description,new.requirements));
 if body~'(đặt cọc|chuyển tiền trước|phí giữ chỗ|phí nhận việc)' then hits=array_append(hits,'advance_payment');end if;
 if body~'(mã otp|mật khẩu ngân hàng|mật khẩu tài khoản)' then hits=array_append(hits,'credential_request');end if;
 if cardinality(hits)=0 then delete from app_private.job_review_signals where job_id=new.id;
 else insert into app_private.job_review_signals(job_id,signals) values(new.id,hits)
 on conflict(job_id) do update set signals=excluded.signals,revision=gen_random_uuid(),updated_at=now();end if;
 return new;
end;$signals$;
revoke all on function app_private.collect_job_review_signals() from public,anon,authenticated;
create trigger staging_collect_job_signals after insert or update on public.jobs for each row execute function app_private.collect_job_review_signals();

-- Nhật ký ghi nhận xem xét, không tự thay đổi trạng thái tin.
create table app_private.job_review_audit(
 job_id uuid not null references public.jobs(id) on delete cascade,
 revision uuid not null, reviewer_id uuid not null, reviewed_at timestamptz not null default now(),
 primary key(job_id,revision)
);
alter table app_private.job_review_audit enable row level security;
revoke all on app_private.job_review_audit from public,anon,authenticated;
create function app_private.ack_job_review(p_job uuid,p_revision uuid) returns boolean
language plpgsql volatile security definer set search_path='' as $ack$
declare actual uuid;
begin
 if (select auth.uid()) is null or not coalesce(app_private.is_admin(),false) then
  raise exception using errcode='42501',message='admin_required';
 end if;
 select s.revision into actual from app_private.job_review_signals s where s.job_id=p_job for update;
 if actual is null or actual is distinct from p_revision then return false;end if;
 insert into app_private.job_review_audit(job_id,revision,reviewer_id)
 values(p_job,p_revision,(select auth.uid())) on conflict do nothing;
 return true;
end;$ack$;
revoke all on function app_private.ack_job_review(uuid,uuid) from public,anon,authenticated;
grant execute on function app_private.ack_job_review(uuid,uuid) to authenticated;
create function public.admin_ack_job_review(p_job uuid,p_revision uuid) returns boolean
language sql volatile security invoker set search_path='' as $ack$
 select app_private.ack_job_review(p_job,p_revision);
$ack$;
revoke all on function public.admin_ack_job_review(uuid,uuid) from public,anon,authenticated;
grant execute on function public.admin_ack_job_review(uuid,uuid) to authenticated;
-- Danh sách kiểm duyệt chỉ đọc, phân quyền server. Không công khai nội dung hồ sơ ứng viên.
create function app_private.list_job_review_signals(p_limit integer)
returns table(job_id uuid,title text,company_name text,job_status text,signals text[],updated_at timestamptz,revision uuid,reviewed_at timestamptz)
language plpgsql stable security definer set search_path='' as $review$
begin
 if (select auth.uid()) is null or not coalesce(app_private.is_admin(),false) then
   raise exception using errcode='42501',message='admin_required';
 end if;
 return query select s.job_id,j.title,c.name,j.status,s.signals,s.updated_at,s.revision,r.reviewed_at
 from app_private.job_review_signals s join public.jobs j on j.id=s.job_id join public.companies c on c.id=j.company_id
 left join app_private.job_review_audit r on r.job_id=s.job_id and r.revision=s.revision
 order by s.updated_at desc,s.job_id asc limit greatest(1,least(coalesce(p_limit,50),100));
end;$review$;
revoke all on function app_private.list_job_review_signals(integer) from public,anon,authenticated;
grant execute on function app_private.list_job_review_signals(integer) to authenticated;
create function public.admin_job_review_signals(p_limit integer default 50)
returns table(job_id uuid,title text,company_name text,job_status text,signals text[],updated_at timestamptz,revision uuid,reviewed_at timestamptz)
language sql stable security invoker set search_path='' as $review$
 select * from app_private.list_job_review_signals(p_limit);
$review$;
revoke all on function public.admin_job_review_signals(integer) from public,anon,authenticated;
grant execute on function public.admin_job_review_signals(integer) to authenticated;
