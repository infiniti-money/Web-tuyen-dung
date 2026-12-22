import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sql=readFileSync('supabase/schema.sql','utf8');
const app=readFileSync('src/app.js','utf8');
const migration=readFileSync('supabase/migrations/20261221000200_p3_private_employer_applications.sql','utf8');

test('RLS vẫn bật trên mọi bảng tuyển dụng riêng tư',()=>{
 for(const table of ['profiles','companies','jobs','applications'])
  assert.ok(sql.includes('alter table public.'+table+' enable row level security'),table);
 assert.ok(sql.includes('candidate or admin view applications'));
 assert.ok(!sql.includes('candidate employer admin view applications'));
 assert.ok(sql.includes('where c.owner_id=auth.uid() and app_private.is_employer()'));
 assert.ok(sql.includes('returns table(id uuid, job_id uuid, full_name text, cover_letter text'));
 assert.ok(sql.includes('revoke all on function public.employer_applications() from public,anon'));
 assert.ok(migration.includes('drop policy if exists "candidate employer admin view applications"'));
 assert.ok(migration.includes('candidate_id=auth.uid() or app_private.is_admin()'));
});

test('Dữ liệu ứng viên của nhà tuyển dụng chỉ được trả về qua hàm riêng có phạm vi',()=>{
 assert.ok(sql.includes('where c.owner_id=auth.uid() and app_private.is_employer()'));
 assert.ok(sql.includes('revoke all on function app_private.employer_applications() from public,anon'));
 assert.ok(sql.includes('grant execute on function app_private.employer_applications() to authenticated'));
 assert.ok(sql.includes('revoke all on function public.employer_applications() from public,anon'));
});

test('Không thể nâng quyền hoặc sửa định danh, nội dung hồ sơ bằng cập nhật từ trình duyệt',()=>{
 assert.ok(sql.includes('if new.role is distinct from old.role then raise exception'));
 assert.ok(sql.includes('Application contents are immutable'));
 assert.ok(sql.includes('Application status belongs to employer'));
 assert.ok(sql.includes('grant update(full_name,phone) on public.profiles to authenticated'));
});

test('Kho CV ở chế độ riêng tư, thuộc ứng viên và chỉ nhận PDF',()=>{
 assert.ok(sql.includes("values('candidate-cvs','candidate-cvs',false"));
 assert.ok(sql.includes("values('candidate-cvs','candidate-cvs',false,5242880,array['application/pdf'])"));
 assert.ok(sql.includes('candidate uploads own pdf'));
 assert.ok(sql.includes("with check(bucket_id='candidate-cvs' and app_private.is_candidate() and (storage.foldername(name))[1]=auth.uid()::text)"));
 assert.ok(sql.includes('candidate or permitted reviewer reads cv'));
 assert.ok(sql.includes('(storage.foldername(name))[1]=auth.uid()::text or app_private.is_admin()'));
 assert.ok(sql.includes('where a.cv_path=storage.objects.name and c.owner_id=auth.uid()'));
 assert.ok(sql.includes('candidate deletes orphan cv'));
 assert.ok(sql.includes('not exists(select 1 from public.applications a where a.cv_path=name)'));
 assert.ok(sql.includes("split_part(new.cv_path,'/',1) <> new.candidate_id::text"));
 assert.ok(sql.includes("lower(right(new.cv_path,4)) <> '.pdf'"));
 assert.doesNotMatch(sql,/create policy[^;]+on storage\.objects for update/i);
});

test('Ghi lịch phỏng vấn dùng revision compare-and-swap và trạng thái giao diện gắn với tài khoản',()=>{
 assert.ok(app.includes(".eq('revision',previous.revision)"));
 assert.ok(app.includes(".eq('revision',row.revision)"));
 assert.ok(app.includes('const current=()=>user?.id===owner'));
 assert.ok(app.includes('if(!current())return'));
 assert.ok(app.includes("window.open('about:blank','_blank')"));
 assert.ok(app.includes("apps.some(item=>item.cv_path===path)"));
 assert.ok(app.includes("createSignedUrl(path,60)"));
});

test('Web Push và thư viện CV chỉ cho tài khoản ứng viên truy cập dữ liệu của chính mình',()=>{
 const cv=readFileSync('supabase/migrations/20261031053316_account_alerts_cv_company_profiles.sql','utf8');
 const push=readFileSync('supabase/migrations/20261031071529_opt_in_job_email_webpush_foundation.sql','utf8');
 assert.ok(cv.includes('alter table public.candidate_documents enable row level security'));
 assert.ok(cv.includes('candidate_documents_select_own'));
 assert.ok(cv.includes('using ((select auth.uid())=user_id and app_private.is_candidate())'));
 assert.ok(cv.includes('candidate_documents_insert_own'));
 assert.ok(cv.includes('(storage.foldername(file_path))[1]=(select auth.uid())::text'));
 assert.ok(cv.includes('candidate_documents_delete_unused'));
 assert.ok(cv.includes('not exists(select 1 from public.applications a where a.cv_path=candidate_documents.file_path)'));
 assert.ok(push.includes('alter table public.web_push_subscriptions enable row level security'));
 for(const policy of ['push_subscriptions_read_own','push_subscriptions_add_own','push_subscriptions_modify_own','push_subscriptions_remove_own']) assert.ok(push.includes(policy));
 assert.ok(push.includes('user_id=(select auth.uid()) and app_private.is_candidate()'));
 assert.ok(push.includes('revoke all on public.web_push_subscriptions from public,anon,authenticated'));
});
