import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sql=readFileSync('supabase/schema.sql','utf8');
const app=readFileSync('src/app.js','utf8');
const migration=readFileSync('supabase/migrations/20261221000200_p3_private_employer_applications.sql','utf8');

test('RLS remains enabled for every private recruitment table',()=>{
 for(const table of ['profiles','companies','jobs','applications'])
  assert.ok(sql.includes('alter table public.'+table+' enable row level security'),table);
 assert.ok(sql.includes('candidate or admin view applications'));
 assert.ok(!sql.includes('candidate employer admin view applications'));
 assert.ok(sql.includes('where c.owner_id=auth.uid() and app_private.is_employer()'));
 assert.ok(sql.includes('returns table(id uuid, job_id uuid, full_name text, cover_letter text'));
 assert.ok(sql.includes('revoke all on function public.employer_applications() from public,anon'));
 assert.ok(migration.includes('drop policy if exists \\"candidate employer admin view applications\\"'));
 assert.ok(migration.includes('candidate_id=auth.uid() or app_private.is_admin()'));
});

test('employer applicant data is returned only by the scoped private function',()=>{
 assert.ok(sql.includes('where c.owner_id=auth.uid() and app_private.is_employer()'));
 assert.ok(sql.includes('revoke all on function app_private.employer_applications() from public,anon'));
 assert.ok(sql.includes('grant execute on function app_private.employer_applications() to authenticated'));
 assert.ok(sql.includes('revoke all on function public.employer_applications() from public,anon'));
});

test('role and application identity/content cannot be escalated by browser updates',()=>{
 assert.ok(sql.includes('if new.role is distinct from old.role then raise exception'));
 assert.ok(sql.includes('Application contents are immutable'));
 assert.ok(sql.includes('Application status belongs to employer'));
 assert.ok(sql.includes('grant update(full_name,phone) on public.profiles to authenticated'));
});

test('CV storage is private, applicant-owned and PDF-scoped',()=>{
 assert.ok(sql.includes("values('candidate-cvs','candidate-cvs',false"));
 assert.ok(sql.includes('candidate uploads own pdf'));
 assert.ok(sql.includes("split_part(new.cv_path,'/',1) <> new.candidate_id::text"));
 assert.ok(sql.includes("lower(right(new.cv_path,4)) <> '.pdf'"));
});

test('interview writes use revision compare-and-swap and account-bound UI state',()=>{
 assert.ok(app.includes(".eq('revision',previous.revision)"));
 assert.ok(app.includes(".eq('revision',row.revision)"));
 assert.ok(app.includes('const current=()=>user?.id===owner'));
 assert.ok(app.includes('if(!current())return'));
 assert.ok(app.includes("window.open('about:blank','_blank')"));
 assert.ok(app.includes("apps.some(item=>item.cv_path===path)"));
 assert.ok(app.includes("createSignedUrl(path,60)"));
});
