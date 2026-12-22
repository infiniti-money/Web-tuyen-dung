import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const deploy = readFileSync('.github/workflows/deploy-pages.yml','utf8');
const release = readFileSync('.github/workflows/publish-v2-release.yml','utf8');
const verify = readFileSync('scripts/verify-pages-artifact.mjs','utf8');
const rollbackVerify = readFileSync('scripts/verify-rollback-artifact.mjs','utf8');

test('Pages chỉ deploy sau validate và không deploy từ pull request', () => {
  assert.match(deploy,/deploy:\s*\n\s*if: github\.event_name != 'pull_request'/);
  assert.match(deploy,/needs: validate/);
  assert.match(deploy,/uses: actions\/deploy-pages@v4/);
});

test('phát hành phiên bản chỉ chạy từ main hoặc thao tác dispatch có chủ đích', () => {
  assert.match(release,/push:\s*\n\s*branches: \[main\]/);
  assert.doesNotMatch(release,/pull_request:/);
  assert.match(release,/gh release view v2\.0\.0/);
  assert.match(release,/--target "\$GITHUB_SHA"/);
});

test('artifact được kiểm định allowlist trước khi phát hành hoặc phục hồi', () => {
  assert.match(verify,/release-manifest\.json/);
  assert.match(verify,/HYJOBS_ARTIFACT_DIR/);
  assert.match(rollbackVerify,/index\.html/);
  assert.match(rollbackVerify,/app\.html/);
  assert.match(rollbackVerify,/sw\.js/);
  assert.match(rollbackVerify,/\.env/);
  assert.match(verify,/forbidden/);
  assert.match(verify,/Tệp không có trong danh sách phát hành/);
});
