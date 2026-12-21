import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sql=readFileSync('supabase/schema.sql','utf8');
const app=readFileSync('src/app.js','utf8');

test('RLS remains enabled for every private recruitment table',()=>{
 for(const table of ['profiles','companies','jobs','applications'])
  assert.match(sql,new RegExp('alter table public\\.'+table+' enable row level security'));
 assert.match(sql,/candidate employer admin view applications/);
});

test('employer applicant data is returned only by the scoped private function',()=>{
 assert.match(sql,/where c\.owner_id=auth\.uid\(\) and app_private\.is_employer\(\)/);
 assert.match(sql,/revoke all on function app_private\.employer_applications\(\) from public,anon/);
 assert.match(sql,/grant execute on function app_private\.employer_applications\(\) to authenticated/);
 assert.match(sql,/revoke all on function public\.employer_applications\(\) from public,anon/);
});

test('role and application identity/content cannot be escalated by browser updates',()=>{
 assert.match(sql,/if new\.role is distinct from old\.role then raise exception/);
 assert.match(sql,/Application contents are immutable/);
 assert.match(sql,/Application status belongs to employer/);
 assert.match(sql,/grant update\(full_name,phone\) on public\.profiles to authenticated/);
});

test('CV storage is private, applicant-owned and PDF-scoped',()=>{
 assert.match(sql,/values\('candidate-cvs','candidate-cvs',false/);
 assert.match(sql,/candidate uploads own pdf/);
 assert.match(sql,/split_part\(new\.cv_path,'\\/',1\) <> new\.candidate_id::text/);
 assert.match(sql,/lower\(right\(new\.cv_path,4\)\) <> '\\.pdf'/);
 assert.doesNotMatch(sql,/candidate-cvs'[^;]*public=true/s);
});

test('interview writes use revision compare-and-swap and account-bound UI state',()=>{
 assert.match(app,/\.eq\('revision',previous\.revision\)/);
 assert.match(app,/\.eq\('revision',row\.revision\)/);
 assert.match(app,/const current=\(\)=>user\?\.id===owner/);
 assert.match(app,/if\(!current\(\)\)return/);
});
