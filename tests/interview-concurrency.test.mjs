import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const app=readFileSync('src/app.js','utf8');

test('interview schedule update is optimistic and rejects stale revisions',()=>{
 assert.match(app,/\.update\(values\)\.eq\('application_id',form\.dataset\.interview\)\.eq\('revision',previous\.revision\)/);
 assert.match(app,/\.update\(\{status:'cancelled'\}\)\.eq\('application_id',row\.application_id\)\.eq\('revision',row\.revision\)/);
});

test('interview response is bound to the schedule revision',()=>{
 assert.match(app,/\.update\(\{response\}\)\.eq\('application_id',row\.application_id\)\.eq\('revision',row\.revision\)/);
 assert.match(app,/\.insert\(\{application_id:row\.application_id,revision:row\.revision,response\}\)/);
});

test('interview UI abandons stale async work after account or route changes',()=>{
 assert.match(app,/const current=\(\)=>user\?\.id===owner&&page==='dashboard'/);
 assert.match(app,/if\(!current\(\)\)return/);
 assert.match(app,/if\(cfg\.interviews!==true\)/);
});
