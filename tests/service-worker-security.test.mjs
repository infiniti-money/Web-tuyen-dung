import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sw=readFileSync('sw.js','utf8');

test('Service Worker không bao giờ cache phản hồi HTML, API, xác thực hoặc CV',()=>{
 assert.match(sw,/req\.method!=="GET"\|\|req\.mode!=="navigate"\)return/);
 assert.match(sw,/req\.destination!=="style"/);
 assert.match(sw,/url\.href!==new URL\("\.\/src\/app\.css",scope\)\.href/);
 assert.match(sw,/Cache-Control":"no-store"/);
 assert.match(sw,/if\(req\.method!==\"GET\"\|\|req\.destination!==\"style\"/);
});

test('Màn hình dự phòng ngoại tuyến nêu rõ trạng thái và không giả vờ dữ liệu riêng tư sẵn sàng',()=>{
 assert.match(sw,/Bạn đang ngoại tuyến/);
 assert.match(sw,/Dữ liệu cá nhân không được lưu ngoại tuyến/);
 assert.match(sw,/status:503/);
});

test('Đích thông báo đẩy và thao tác nhấn bị giới hạn trong tuyến cùng nguồn',()=>{
 assert.match(sw,/candidate\.origin===self\.location\.origin/);
 assert.match(sw,/candidate\.pathname===path/);
 assert.match(sw,/candidate\.origin===fallback\.origin/);
 assert.match(sw,/candidate\.pathname===fallback\.pathname/);
 assert.match(sw,/\^#job\\\//);
});
