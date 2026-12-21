import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { backupDirectory, verifyBackup, restoreDirectory } from '../scripts/cv-storage-backup.mjs';
import { manifest } from '../scripts/cv-storage-manifest.mjs';

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-cv-backup-'));
  const source = join(root, 'source');
  await mkdir(join(source, 'candidate-a'), { recursive: true });
  await writeFile(join(source, 'candidate-a', 'cv.pdf'), '%PDF-1.7\\nsynthetic fixture\\n%%EOF');
  return { root, source, backup: join(root, 'backup'), restored: join(root, 'restored') };
}

test('sao lưu, xác minh và phục hồi CV fixture theo SHA-256', async () => {
  const f = await fixture();
  try {
    const saved = await backupDirectory(f.source, f.backup);
    assert.equal(saved.files, 1);
    const checked = await verifyBackup(f.backup);
    assert.equal(checked.files, 1);
    const restored = await restoreDirectory(f.backup, f.restored);
    assert.equal(restored.files, 1);
    assert.deepEqual(await manifest(f.restored), checked.manifest);
    assert.equal(await readFile(join(f.restored, 'candidate-a', 'cv.pdf'), 'utf8'), '%PDF-1.7\\nsynthetic fixture\\n%%EOF');
  } finally {
    await rm(f.root, { recursive: true, force: true });
  }
});

test('không ghi đè bản sao hoặc thư mục phục hồi đã tồn tại', async () => {
  const f = await fixture();
  try {
    await backupDirectory(f.source, f.backup);
    await assert.rejects(backupDirectory(f.source, f.backup), /đã tồn tại/);
    await mkdir(f.restored);
    await assert.rejects(restoreDirectory(f.backup, f.restored), /đã tồn tại/);
  } finally {
    await rm(f.root, { recursive: true, force: true });
  }
});

test('phát hiện bản sao CV bị thay đổi nội dung sau khi sao lưu', async () => {
  const f = await fixture();
  try {
    await backupDirectory(f.source, f.backup);
    await writeFile(join(f.backup, 'files', 'candidate-a', 'cv.pdf'), 'tampered');
    await assert.rejects(verifyBackup(f.backup), /thiếu hoặc sai nội dung/);
    await assert.rejects(restoreDirectory(f.backup, f.restored), /thiếu hoặc sai nội dung/);
    assert.equal(await readFile(join(f.source, 'candidate-a', 'cv.pdf'), 'utf8'), '%PDF-1.7\\nsynthetic fixture\\n%%EOF');
  } finally {
    await rm(f.root, { recursive: true, force: true });
  }
});

test('từ chối nguồn và đích lồng nhau hoặc chứa liên kết tượng trưng', async () => {
  const f = await fixture();
  try {
    await assert.rejects(backupDirectory(f.source, join(f.source, 'nested-backup')), /không được lồng nhau/);
    await symlink(tmpdir(), join(f.source, 'unsafe'), process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(backupDirectory(f.source, f.backup), /không an toàn/);
  } finally {
    await rm(f.root, { recursive: true, force: true });
  }
});

test('manifest sao lưu bị thay bằng liên kết tượng trưng bị từ chối', async () => {
  const f = await fixture();
  try {
    await backupDirectory(f.source, f.backup);
    await rm(join(f.backup, 'manifest.json'));
    await symlink(process.platform === 'win32' ? f.source : join(f.source, 'candidate-a', 'cv.pdf'), join(f.backup, 'manifest.json'), process.platform === 'win32' ? 'junction' : 'file');
    await assert.rejects(verifyBackup(f.backup), /manifest không an toàn/);
  } finally {
    await rm(f.root, { recursive: true, force: true });
  }
});

test('từ chối manifest có đường dẫn thoát thư mục hoặc mục trùng lặp', async () => {
  const f = await fixture();
  try {
    await backupDirectory(f.source, f.backup);
    const manifestPath = join(f.backup, 'manifest.json');
    const metadata = JSON.parse(await readFile(manifestPath, 'utf8'));
    metadata.files[0].path = '../ngoai-thu-muc/cv.pdf';
    await writeFile(manifestPath, JSON.stringify(metadata));
    await assert.rejects(verifyBackup(f.backup), /Mục manifest sao lưu không hợp lệ/);
    await assert.rejects(restoreDirectory(f.backup, f.restored), /Mục manifest sao lưu không hợp lệ/);
    assert.equal(await import('node:fs/promises').then(fs => fs.stat(f.restored).then(() => true).catch(() => false)), false);

    metadata.files[0].path = 'candidate-a/cv.pdf';
    metadata.files.push({ ...metadata.files[0] });
    await writeFile(manifestPath, JSON.stringify(metadata));
    await assert.rejects(verifyBackup(f.backup), /Mục manifest sao lưu không hợp lệ/);
  } finally {
    await rm(f.root, { recursive: true, force: true });
  }
});
