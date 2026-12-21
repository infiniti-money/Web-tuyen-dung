import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sw=readFileSync('sw.js','utf8');

test('service worker never caches HTML, API, authentication or CV responses',()=>{
 assert.match(sw,/req\.method!=="GET"\|\|req\.mode!=="navigate"\)return/);
 assert.match(sw,/req\.destination!=="style"/);
 assert.match(sw,/url\.href!==new URL\("\.\/src\/app\.css",scope\)\.href/);
 assert.match(sw,/Cache-Control":"no-store"/);
 assert.match(sw,/if\(req\.method!==\"GET\"\|\|req\.destination!==\"style\"/);
});

test('offline fallback is explicit and does not claim private data is available offline',()=>{
 assert.match(sw,/Bạn đang ngoại tuyến/);
 assert.match(sw,/Dữ liệu cá nhân không được lưu ngoại tuyến/);
 assert.match(sw,/status:503/);
});

test('push and click destinations are restricted to same-origin app routes',()=>{
 assert.match(sw,/candidate\.origin===self\.location\.origin/);
 assert.match(sw,/candidate\.pathname===path/);
 assert.match(sw,/candidate\.origin===fallback\.origin/);
 assert.match(sw,/candidate\.pathname===fallback\.pathname/);
 assert.match(sw,/\^#job\\\//);
});
