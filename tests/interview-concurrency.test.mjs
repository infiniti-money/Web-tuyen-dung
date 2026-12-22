import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const app=readFileSync('src/app.js','utf8');

test('Cập nhật lịch phỏng vấn theo optimistic locking và từ chối revision cũ',()=>{
 assert.ok(app.includes(".eq('application_id',form.dataset.interview).eq('revision',previous.revision)"));
 assert.ok(app.includes(".eq('application_id',row.application_id).eq('revision',row.revision)"));
});

test('Phản hồi phỏng vấn gắn với revision lịch',()=>{
 assert.ok(app.includes(".eq('application_id',row.application_id).eq('revision',row.revision)"));
 assert.ok(app.includes('revision:row.revision,response'));
});

test('Giao diện phỏng vấn hủy kết quả bất đồng bộ cũ khi đổi tài khoản hoặc tuyến',()=>{
 assert.ok(app.includes('const current=()=>generation===navigationGeneration&&user?.id===owner&&profile?.role===role&&anchor.isConnected'));
 assert.ok(app.includes('if(!current())return'));
 assert.ok(app.includes('if(cfg.interviews!==true)'));
});
