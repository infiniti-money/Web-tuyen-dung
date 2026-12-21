import test from 'node:test';
import assert from 'node:assert/strict';
import {validateInterviewSchedule,isInterviewRevisionConflict,INTERVIEW_RESPONSES} from '../src/interview-workflow.js';

test('normalizes valid future schedule and keeps a bounded duration',()=>{
 const now=new Date('2026-12-21T00:00:00Z');
 const value=validateInterviewSchedule({start:'2026-12-22T09:30',durationMinutes:'45',now});
 assert.equal(value.starts_at,new Date('2026-12-22T09:30').toISOString());
 assert.equal(value.duration_minutes,45);
 assert.equal(value.status,'scheduled');
});

test('rejects invalid, past and out-of-range schedules',()=>{
 const now=new Date('2026-12-21T00:00:00Z');
 for(const input of [
  {start:'not-a-date',durationMinutes:30},
  {start:'2026-12-20T09:00',durationMinutes:30},
  {start:'2026-12-22T09:00',durationMinutes:14},
  {start:'2026-12-22T09:00',durationMinutes:241},
  {start:'2026-12-22T09:00',durationMinutes:30.5}
 ])assert.throws(()=>validateInterviewSchedule({...input,now}));
});

test('recognizes stale compare-and-swap outcomes for reload and retry',()=>{
 assert.equal(isInterviewRevisionConflict({code:'PGRST116'}),true);
 assert.equal(isInterviewRevisionConflict({code:'40001'}),true);
 assert.equal(isInterviewRevisionConflict({message:'revision conflict'}),true);
 assert.equal(isInterviewRevisionConflict({message:'network unavailable'}),false);
});

test('candidate response choices are an explicit allowlist',()=>{
 assert.deepEqual(INTERVIEW_RESPONSES,['accepted','declined','reschedule']);
});
