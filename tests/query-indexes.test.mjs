import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sql=readFileSync('supabase/migrations/20261221000100_p2_recruitment_query_indexes.sql','utf8');

test('Chỉ mục P2 bao phủ tìm kiếm việc đã đăng, sắp xếp bảng điều khiển và hộp thư phỏng vấn',()=>{
 for(const index of ['jobs_published_created_id_idx','jobs_published_location_created_idx','jobs_published_industry_created_idx','applications_created_id_idx','applications_status_created_idx','interview_events_recipient_created_idx','application_interviews_starts_at_idx'])
  assert.ok(sql.includes(index),index);
 assert.match(sql,/where status = 'published'/);
 assert.match(sql,/on public\.interview_events \(recipient_id, created_at desc, id desc\)/);
 assert.match(sql,/on public\.application_interviews \(starts_at\)/);
});

test('Migration P2 chỉ bổ sung, không sửa đổi hoặc làm lộ dữ liệu production',()=>{
 assert.doesNotMatch(sql,/\b(drop|truncate|delete|update|insert)\s+/i);
 assert.match(sql,/create index if not exists/);
});
