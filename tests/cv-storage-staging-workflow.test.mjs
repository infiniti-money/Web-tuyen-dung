import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync('.github/workflows/cv-storage-staging-qa.yml','utf8');

test('Storage QA chỉ chạy khi có PR phù hợp hoặc dispatch có chủ đích',()=>{
 assert.match(workflow,/pull_request:/);
 assert.match(workflow,/workflow_dispatch:/);
 assert.match(workflow,/steps\.staging\.outputs\.ready == 'true'/);
 assert.match(workflow,/Chưa cấu hình Supabase staging/);
});

test('Storage QA chỉ dùng fixture, không xuất CV thành artifact',()=>{
 assert.match(workflow,/candidate-cvs-restore/);
 assert.match(workflow,/00000000-0000-4000-8000-000000000001\//);
 assert.doesNotMatch(workflow,/upload-artifact/);
 assert.match(workflow,/rm -rf "\$RUNNER_TEMP\/hyjobs-cv-storage-backup"/);
});
