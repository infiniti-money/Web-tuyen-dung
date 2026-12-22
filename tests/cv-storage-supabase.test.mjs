import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  backupStorageBucket, verifyStorageBackup, restoreStorageBucket, createStorageAdminClient, validateStagingEnvironment
} from '../scripts/cv-storage-supabase.mjs';

const pdf = Buffer.from('%PDF-1.7\nsynthetic staging CV\n%%EOF');
const sha = value => import('node:crypto').then(({createHash}) => createHash('sha256').update(value).digest('hex'));

function fakeClient() {
  const buckets = new Map([
    ['candidate-cvs', new Map([
      ['00000000-0000-4000-8000-000000000001/cv.pdf', Buffer.from(pdf)],
      ['00000000-0000-4000-8000-000000000001/archive/old.pdf', Buffer.from(pdf)]
    ])],
    ['candidate-cvs-restore', new Map()]
  ]);
  const metadata = rows => [...rows].map(([path, bytes]) => ({
    path, size: bytes.length, contentType: 'application/pdf', updatedAt: '2026-12-22T00:00:00Z', etag: null
  }));
  return {
    buckets,
    async listObjects(bucket) { return metadata(buckets.get(bucket) || new Map()); },
    async download(bucket, path) {
      const bytes = buckets.get(bucket)?.get(path);
      if (!bytes) throw new Error('HTTP 404');
      return { bytes: Buffer.from(bytes), contentType: 'application/pdf', etag: null };
    },
    async upload(bucket, path, bytes) {
      const rows = buckets.get(bucket);
      if (!rows || rows.has(path)) throw new Error('HTTP 409');
      rows.set(path, Buffer.from(bytes));
    }
  };
}

test('sao lưu Storage đệ quy, tạo manifest SHA-256 và xác minh nội dung PDF', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-storage-'));
  try {
    const client = fakeClient(), destination = join(root, 'backup');
    const result = await backupStorageBucket({ client, bucket: 'candidate-cvs', destination });
    assert.equal(result.objectCount, 2);
    const verified = await verifyStorageBackup(destination);
    assert.equal(verified.objectCount, 2);
    const metadata = JSON.parse(await readFile(join(destination, 'manifest.json'), 'utf8'));
    assert.equal(metadata.format, 'hyjobs-supabase-storage-backup');
    assert.equal(metadata.objects[0].sha256, await sha(pdf));
    assert.equal(metadata.objects[0].contentType, 'application/pdf');
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('phục hồi chỉ vào bucket staging rỗng và xác minh lại dữ liệu tải lên', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-storage-'));
  try {
    const client = fakeClient(), destination = join(root, 'backup');
    await backupStorageBucket({ client, bucket: 'candidate-cvs', destination });
    const result = await restoreStorageBucket({
      client, backupPath: destination, targetBucket: 'candidate-cvs-restore', confirm: true
    });
    assert.equal(result.verified, true);
    assert.equal(result.objectCount, 2);
    assert.deepEqual([...client.buckets.get('candidate-cvs-restore').keys()].sort(),
      ['00000000-0000-4000-8000-000000000001/archive/old.pdf','00000000-0000-4000-8000-000000000001/cv.pdf']);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('từ chối bucket đích có dữ liệu, trùng nguồn hoặc thiếu xác nhận', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-storage-'));
  try {
    const client = fakeClient(), destination = join(root, 'backup');
    await backupStorageBucket({ client, bucket: 'candidate-cvs', destination });
    await assert.rejects(restoreStorageBucket({ client, backupPath: destination, targetBucket: 'candidate-cvs-restore' }));
    await assert.rejects(restoreStorageBucket({ client, backupPath: destination, targetBucket: 'candidate-cvs', confirm: true }), /bucket nguồn/);
    client.buckets.get('candidate-cvs-restore').set('existing.pdf', pdf);
    await assert.rejects(restoreStorageBucket({ client, backupPath: destination, targetBucket: 'candidate-cvs-restore', confirm: true }), /không rỗng/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('phát hiện CV bị sửa hoặc manifest có đường dẫn traversal', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-storage-'));
  try {
    const client = fakeClient(), destination = join(root, 'backup');
    await backupStorageBucket({ client, bucket: 'candidate-cvs', destination });
    await writeFile(join(destination, 'files', '00000000-0000-4000-8000-000000000001', 'cv.pdf'), 'tampered');
    await assert.rejects(verifyStorageBackup(destination), /SHA-256/);
    const second = join(root, 'backup-2');
    await backupStorageBucket({ client, bucket: 'candidate-cvs', destination: second });
    const metadata = JSON.parse(await readFile(join(second, 'manifest.json'), 'utf8'));
    metadata.objects[0].path = '../outside.pdf';
    await writeFile(join(second, 'manifest.json'), JSON.stringify(metadata));
    await assert.rejects(verifyStorageBackup(second), /manifest Storage không hợp lệ|Mục manifest Storage không hợp lệ/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('Storage REST client dùng service key qua header, không ghi key vào URL', async () => {
  const calls = [];
  const client = createStorageAdminClient({
    url: 'https://stage123456789012345.supabase.co', serviceKey: 'fixture-secret',
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      return new Response(JSON.stringify([{id:'object-id',name:'cv.pdf',metadata:{size:pdf.length,mimetype:'application/pdf'}}]), {status:200});
    }
  });
  const rows = await client.listObjects('candidate-cvs');
  assert.equal(rows.length, 1);
  assert.equal(calls[0].options.headers.apikey, 'fixture-secret');
  assert.equal(calls[0].url.includes('fixture-secret'), false);
});

test('chặn project production, URL không an toàn và bucket ngoài danh sách staging', () => {
  const base = {
    HYJOBS_STORAGE_ENV: 'staging',
    HYJOBS_STORAGE_STAGING_PROJECT_REF: 'stage123456789012345',
    HYJOBS_SUPABASE_URL: 'https://stage123456789012345.supabase.co',
    HYJOBS_SUPABASE_SERVICE_ROLE_KEY: 'fixture-secret',
    HYJOBS_CV_STORAGE_BUCKET: 'candidate-cvs',
    HYJOBS_CV_STORAGE_RESTORE_BUCKET: 'candidate-cvs-restore',
    HYJOBS_CV_STORAGE_FIXTURE_PREFIX: '00000000-0000-4000-8000-000000000001/'
  };
  assert.equal(validateStagingEnvironment(base).projectRef, base.HYJOBS_STORAGE_STAGING_PROJECT_REF);
  assert.throws(() => validateStagingEnvironment({...base, HYJOBS_STORAGE_STAGING_PROJECT_REF:'lxarzbxymgjomsztftqj', HYJOBS_SUPABASE_URL:'https://lxarzbxymgjomsztftqj.supabase.co'}), /production/);
  assert.throws(() => validateStagingEnvironment({...base, HYJOBS_SUPABASE_URL:'http://stage123456789012345.supabase.co'}), /HTTPS/);
  assert.throws(() => validateStagingEnvironment({...base, HYJOBS_CV_STORAGE_BUCKET:'public'}), /candidate-cvs/);
  assert.throws(() => validateStagingEnvironment({...base, HYJOBS_CV_STORAGE_RESTORE_BUCKET:'candidate-cvs'}), /candidate-cvs-restore/);
  assert.throws(() => validateStagingEnvironment({...base, HYJOBS_CV_STORAGE_FIXTURE_PREFIX:'real-user/'}), /fixture/);
});

test('từ chối sao lưu nếu bucket có CV ngoài tài khoản fixture', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hyjobs-storage-'));
  try {
    const client = fakeClient();
    client.buckets.get('candidate-cvs').set('99999999-0000-4000-8000-000000000099/real.pdf', Buffer.from(pdf));
    await assert.rejects(backupStorageBucket({ client, bucket: 'candidate-cvs', destination: join(root, 'backup') }), /CV fixture/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
