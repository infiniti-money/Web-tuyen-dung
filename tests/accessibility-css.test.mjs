import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync('src/app.css','utf8');
test('giao diện hỗ trợ forced-colors',()=>{assert.match(css,/@media\s*\(forced-colors:\s*active\)/);assert.match(css,/forced-color-adjust:\s*auto/);assert.match(css,/CanvasText/);assert.match(css,/Highlight/);});
test('giao diện tôn trọng giảm chuyển động',()=>{assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)/);assert.match(css,/animation-duration:\s*\.01ms\s*!important/);assert.match(css,/transition-duration:\s*\.01ms\s*!important/);assert.match(css,/scroll-behavior:\s*auto\s*!important/);});
test('điều hướng và nhập liệu có focus rõ ràng',()=>{assert.match(css,/:focus-visible/);assert.match(css,/outline-offset:\s*3px/);});
test('các điều khiển biểu mẫu giữ nhận diện trong forced-colors',()=>{
  const block=css.match(/@media\s*\(forced-colors:\s*active\)\s*\{([\s\S]*?)\n\}/g)?.join('\n') ?? '';
  assert.match(block,/:is\(button,\.button,\.nav-link,input,select,textarea/);
  assert.match(block,/ButtonText/);
  assert.match(block,/CanvasText/);
});
test('chuyển động của vùng nội dung chính được tắt khi người dùng giảm chuyển động',()=>{
  assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?#root\s*\{\s*animation:\s*none/);
});

test('liên kết giữ màu hệ thống trong chế độ tương phản cưỡng bức',()=>{assert.match(css,/a\s*\{\s*color:\s*LinkText\s*;/);});
test('nút dùng màu nền hệ thống trong chế độ tương phản cưỡng bức',()=>{assert.match(css,/button,\s*\.button\s*\{\s*color:\s*ButtonText\s*;\s*background:\s*ButtonFace\s*;/);});

test('hero giữ độ tương phản bằng màu hệ thống trong forced-colors',()=>{
  assert.match(css,/@media\s*\(forced-colors:\s*active\)[\s\S]*?\.workspace-hero/);
  assert.match(css,/\.workspace-hero[\s\S]*?color:\s*CanvasText/);
  assert.match(css,/\.company-profile-hero[\s\S]*?background:\s*Canvas/);
  assert.match(css,/\.hero-count\s+b[\s\S]*?border-color:\s*CanvasText/);
});

test('focus bàn phím dùng màu hệ thống trong forced-colors',()=>{
  assert.match(css,/@media\s*\(forced-colors:\s*active\)[\s\S]*?:focus-visible,\.skip-link:focus\s*\{\s*outline:\s*2px solid Highlight/);
});


test('skip-link có màu và đường viền hệ thống khi nhận tiêu điểm trong forced-colors',()=>{
  assert.match(css,/\.skip-link:focus\s*\{[\s\S]*?color:\s*LinkText/);
  assert.match(css,/\.skip-link:focus\s*\{[\s\S]*?background:\s*Canvas/);
  assert.match(css,/\.skip-link:focus\s*\{[\s\S]*?border:\s*1px solid Highlight/);
});
