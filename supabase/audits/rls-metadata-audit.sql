-- Audit chỉ đọc metadata, không truy vấn tên/email/CV. Chạy bằng tài khoản quản trị staging.
begin read only;
select n.nspname as schema_name,c.relname as table_name,c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind in ('r','p') order by c.relname;
select schemaname,tablename,policyname,roles,cmd,qual,with_check
from pg_policies where schemaname in ('public','storage') order by schemaname,tablename,policyname;
select table_name,privilege_type from information_schema.role_table_grants
where table_schema='public' and grantee='anon'
and table_name in ('profiles','applications','candidate_documents','saved_jobs','data_rights_requests','web_push_subscriptions','job_notification_deliveries');
select id,public,file_size_limit,allowed_mime_types from storage.buckets where id='candidate-cvs';
rollback;
