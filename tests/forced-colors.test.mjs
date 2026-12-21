import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(path,'utf8');

test('forced-colors stylesheet is loaded and included in the public build',()=>{
  const shell=read('app.html');
  const build=read('scripts/build-pages.mjs');
  const workflow=read('.github/workflows/validate.yml');
  assert.match(shell,/\.\/src\/accessibility-forced-colors\.css/);
  assert.match(build,/'src\/accessibility-forced-colors\.css'/);
  assert.match(workflow,/node --test tests\/forced-colors\.test\.mjs/);
});

test('forced-colors uses system colors and preserves keyboard focus visibility',()=>{
  const css=read('src/accessibility-forced-colors.css');
  assert.match(css,/@media\s*\(forced-colors:\s*active\)/);
  for(const token of ['Canvas','CanvasText','LinkText','ButtonFace','ButtonText','Field','FieldText','Highlight'])
    assert.ok(css.includes(token),'Thiếu màu hệ thống '+token);
  assert.match(css,/:focus-visible/);
  assert.match(css,/outline-offset:\s*3px/);
  assert.match(css,/box-shadow:\s*none/);
  assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b/i);
});
