import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync('src/app.css','utf8');
test('giao diện hỗ trợ forced-colors',()=>{assert.match(css,/@media\s*\(forced-colors:\s*active\)/);assert.match(css,/forced-color-adjust:\s*auto/);assert.match(css,/CanvasText/);assert.match(css,/Highlight/);});
test('giao diện tôn trọng giảm chuyển động',()=>{assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)/);assert.match(css,/animation-duration:\s*\.01ms\s*!important/);assert.match(css,/transition-duration:\s*\.01ms\s*!important/);assert.match(css,/scroll-behavior:\s*auto\s*!important/);});
test('điều hướng và nhập liệu có focus rõ ràng',()=>{assert.match(css,/:focus-visible/);assert.match(css,/outline-offset:\s*3px/);});
