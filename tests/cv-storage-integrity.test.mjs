// Chỉ dùng fixture tổng hợp; không truy cập Storage hoặc dữ liệu thật.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, cp, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

async function manifest(root, prefix = '') {
  const result = [];
  for (const entry of await readdir(join(root, prefix), { withFileTypes: true })) {
    const name = entry.name;
    if (name.includes('\\') || name === '.' || name === '..') throw new Error('Đường dẫn không an toàn');
    const relative = prefix ? prefix + '/' + name : name;
    if (entry.isDirectory()) result.push(...await manifest(root, relative));
    else if (entry.isFile()) {
      const bytes = await readFile(join(root, relative));
      result.push({ path: relative, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
    } else throw new Error('Loại tệp không an toàn');
  }
  return result.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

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
    await writeFile(join(restored, 'fixture', 'cv.pdf'), 'changed');
    assert.notDeepEqual(await manifest(restored), expected);
    await rm(join(restored, 'fixture', 'cv.pdf'));
    assert.deepEqual(await manifest(restored), []);
    await writeFile(join(restored, 'orphan.pdf'), 'orphan');
    assert.notDeepEqual(await manifest(restored), expected);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Từ chối liên kết tượng trưng trong fixture', { skip: process.platform === 'win32' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-link-'));
  try {
    await symlink(tmpdir(), join(root, 'unsafe'));
    await assert.rejects(manifest(root), /không an toàn/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
