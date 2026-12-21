// Chỉ dùng fixture tổng hợp; không truy cập Storage hoặc dữ liệu thật.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { manifest } from '../scripts/cv-storage-manifest.mjs';
import { mkdtemp, mkdir, writeFile, rm, cp, symlink } from 'node:fs/promises';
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

test('Manifest rỗng và thứ tự đường dẫn lồng nhau ổn định', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-order-'));
  try {
    assert.deepEqual(await manifest(root), []);
    await mkdir(join(root, 'z', 'nested'), { recursive: true });
    await mkdir(join(root, 'a'));
    await writeFile(join(root, 'z', 'nested', 'cv.pdf'), '');
    await writeFile(join(root, 'a', 'cv.pdf'), 'abc');
    await writeFile(join(root, 'middle.pdf'), 'abc');
    const entries = await manifest(root);
    assert.deepEqual(entries.map(entry => entry.path), ['a/cv.pdf', 'middle.pdf', 'z/nested/cv.pdf']);
    assert.equal(entries[0].sha256, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    assert.equal(entries[2].size, 0);
    assert.equal(entries[2].sha256, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    assert.deepEqual(await manifest(root), entries);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Đọc CV nhiều khối qua descriptor và giải phóng tệp sau khi đọc', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-stream-'));
  try {
    const file = join(root, 'cv.pdf');
    const bytes = Buffer.alloc(256 * 1024 + 17, 65);
    bytes[65536] = 66;
    bytes[bytes.length - 1] = 67;
    await writeFile(file, bytes);
    const { createHash } = await import('node:crypto');
    assert.deepEqual(await manifest(root), [{
      path: 'cv.pdf', size: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex')
    }]);
    await rm(file);
    assert.deepEqual(await manifest(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Từ chối liên kết thư mục trung gian trong bản sao CV', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-nested-link-'));
  try {
    const source = join(root, 'source');
    const outside = join(root, 'outside');
    await mkdir(join(source, 'nested'), { recursive: true });
    await mkdir(outside);
    await writeFile(join(outside, 'cv.pdf'), 'fixture');
    await symlink(outside, join(source, 'nested', 'redirect'),
      process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(manifest(source), /không an toàn/);
    await rm(join(source, 'nested', 'redirect'));
    assert.deepEqual(await manifest(source), []);
    assert.equal((await manifest(outside)).length, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('Phân biệt đường dẫn Unicode và nội dung CV trùng nhau', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-unicode-'));
  try {
    await mkdir(join(root, 'Hồ sơ'));
    await writeFile(join(root, 'Hồ sơ', 'Ứng viên.pdf'), 'fixture');
    await writeFile(join(root, 'CV.pdf'), 'fixture');
    const entries = await manifest(root);
    assert.deepEqual(entries.map(entry => entry.path), ['CV.pdf', 'Hồ sơ/Ứng viên.pdf']);
    assert.equal(entries[0].sha256, entries[1].sha256);
    assert.equal(entries[0].size, entries[1].size);
    await rm(join(root, 'CV.pdf'));
    assert.deepEqual(await manifest(root), [entries[1]]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Từ chối tệp gốc thay vì thư mục bản sao CV', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-root-file-'));
  try {
    const file = join(root, 'cv.pdf');
    await writeFile(file, 'fixture');
    await assert.rejects(manifest(file), /Thư mục không an toàn/);
    await assert.rejects(manifest(join(root, 'missing')), { code: 'ENOENT' });
    assert.equal((await manifest(root)).length, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('Từ chối tên tệp chứa dấu phân cách Windows trên POSIX', { skip: process.platform === 'win32' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-separator-'));
  try {
    const unsafe = join(root, 'nested\\cv.pdf');
    await writeFile(unsafe, 'fixture');
    await assert.rejects(manifest(root), /Đường dẫn không an toàn/);
    await rm(unsafe);
    await mkdir(join(root, 'nested'));
    await writeFile(join(root, 'nested', 'cv.pdf'), 'fixture');
    assert.deepEqual((await manifest(root)).map(entry => entry.path), ['nested/cv.pdf']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('Từ chối liên kết tượng trưng trỏ tới tệp CV bên ngoài', { skip: process.platform === 'win32' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-file-link-'));
  try {
    const source = join(root, 'source');
    const outside = join(root, 'outside.pdf');
    await mkdir(source);
    await writeFile(outside, 'fixture ngoài thư mục bản sao');
    await symlink(outside, join(source, 'candidate.pdf'), 'file');
    await assert.rejects(manifest(source), /Loại tệp không an toàn/);
    await rm(join(source, 'candidate.pdf'));
    assert.deepEqual(await manifest(source), []);
    assert.equal((await manifest(root)).some(entry => entry.path === 'outside.pdf'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
