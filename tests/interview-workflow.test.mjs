import test from 'node:test';
import assert from 'node:assert/strict';
import {validateInterviewSchedule,isInterviewRevisionConflict,INTERVIEW_RESPONSES} from '../src/interview-workflow.js';

test('Chuẩn hóa lịch hợp lệ trong tương lai và giới hạn thời lượng',()=>{
 const now=new Date('2026-12-21T00:00:00Z');
 const value=validateInterviewSchedule({start:'2026-12-22T09:30',durationMinutes:'45',now});
 assert.equal(value.starts_at,new Date('2026-12-22T09:30').toISOString());
 assert.equal(value.duration_minutes,45);
 assert.equal(value.status,'scheduled');
});

test('Từ chối lịch sai, đã qua hoặc ngoài giới hạn',()=>{
 const now=new Date('2026-12-21T00:00:00Z');
 for(const input of [
  {start:'not-a-date',durationMinutes:30},
  {start:'2026-12-20T09:00',durationMinutes:30},
  {start:'2026-12-22T09:00',durationMinutes:14},
  {start:'2026-12-22T09:00',durationMinutes:241},
  {start:'2026-12-22T09:00',durationMinutes:30.5}
 ])assert.throws(()=>validateInterviewSchedule({...input,now}));
});

test('Nhận diện xung đột compare-and-swap để tải lại và thử lại',()=>{
 assert.equal(isInterviewRevisionConflict({code:'PGRST116'}),true);
 assert.equal(isInterviewRevisionConflict({code:'40001'}),true);
 assert.equal(isInterviewRevisionConflict({message:'revision conflict'}),true);
 assert.equal(isInterviewRevisionConflict({message:'network unavailable'}),false);
});

test('Lựa chọn phản hồi của ứng viên dùng danh sách cho phép tường minh',()=>{
 assert.deepEqual(INTERVIEW_RESPONSES,['accepted','declined','reschedule']);
});
