import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync('app.html','utf8');
const manifest = JSON.parse(readFileSync('manifest.webmanifest','utf8'));
const sw = readFileSync('sw.js','utf8');

test('PWA khai báo metadata cài đặt trên iOS và manifest tiếng Việt', () => {
  assert.match(app,/name="apple-mobile-web-app-capable"\s+content="yes"/i);
  assert.match(app,/name="apple-mobile-web-app-title"\s+content="Hưng Yên Jobs"/i);
  assert.match(app,/name="apple-mobile-web-app-status-bar-style"/i);
  assert.equal(manifest.lang,'vi');
  assert.equal(manifest.display,'standalone');
  assert.equal(manifest.scope,'./');
  assert.match(manifest.start_url,/^\.\/app\.html/);
});

test('PWA chỉ lưu CSS công khai, không cache HTML, CV, API hoặc phiên', () => {
  assert.match(sw,/publicStyleCache/);
  assert.match(sw,/req\.destination!=="style"/);
  assert.match(sw,/Cache-Control":"no-store"/);
  assert.match(sw,/Dữ liệu cá nhân không được lưu ngoại tuyến/);
});
