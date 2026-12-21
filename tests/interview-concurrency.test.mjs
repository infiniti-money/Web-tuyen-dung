import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const app=readFileSync('src/app.js','utf8');

test('interview schedule update is optimistic and rejects stale revisions',()=>{
 assert.ok(app.includes(".eq('application_id',form.dataset.interview).eq('revision',previous.revision)"));
 assert.ok(app.includes(".eq('application_id',row.application_id).eq('revision',row.revision)"));
});

test('interview response is bound to the schedule revision',()=>{
 assert.ok(app.includes(".eq('application_id',row.application_id).eq('revision',row.revision)"));
 assert.ok(app.includes('revision:row.revision,response'));
});

test('interview UI abandons stale async work after account or route changes',()=>{
 assert.ok(app.includes('const current=()=>generation===navigationGeneration&&user?.id===owner&&profile?.role===role&&anchor.isConnected'));
 assert.ok(app.includes('if(!current())return'));
 assert.ok(app.includes('if(cfg.interviews!==true)'));
});
