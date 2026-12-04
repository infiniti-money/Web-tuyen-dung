// Chỉ dùng fixture tổng hợp; không truy cập Storage hoặc dữ liệu thật.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { manifest } from '../scripts/cv-storage-manifest.mjs';
import { mkdtemp, mkdir, writeFile, readdir, rm, cp, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';


test('Phục hồi CV fixture và phát hiện sai lệch nội dung', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-'));
  try {
    const source = join(root, 'source');
    const backup = join(root, 'backup');
    const restored = join(root, 'restored');
    await mkdir(join(source, 'fixture'), { recursive: true });
    await writeFile(join(source, 'fixture', 'cv.pdf'), '%PDF-1.4\nfixture only\n%%EOF');
    const expected = await manifest(source);
    assert.equal(expected.length, 1);
    await cp(source, backup, { recursive: true, errorOnExist: true, force: false });
    await cp(backup, restored, { recursive: true, errorOnExist: true, force: false });
    assert.deepEqual(await manifest(restored), expected);
    await writeFile(join(restored, 'fixture', 'cv.pdf'), Buffer.alloc(expected[0].size, 65));
    const altered = await manifest(restored);
    assert.equal(altered[0].size, expected[0].size);
    assert.notEqual(altered[0].sha256, expected[0].sha256);
    await rm(join(restored, 'fixture', 'cv.pdf'));
    assert.deepEqual(await manifest(restored), []);
    await cp(join(source, 'fixture', 'cv.pdf'), join(restored, 'fixture', 'cv.pdf'));
    assert.deepEqual(await manifest(restored), expected);
    await writeFile(join(restored, 'orphan.pdf'), 'orphan');
    assert.deepEqual((await manifest(restored)).map(entry => entry.path), ['fixture/cv.pdf', 'orphan.pdf']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Từ chối liên kết tượng trưng trong fixture', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-link-'));
  try {
    await symlink(tmpdir(), join(root, 'unsafe'), process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(manifest(root), /không an toàn/);
    await assert.rejects(manifest(join(root, 'unsafe')), /không an toàn/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
