import { createHash, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, mkdir, open, realpath, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { manifest } from './cv-storage-manifest.mjs';

const FORMAT = 'hyjobs-supabase-storage-backup';
const VERSION = 1;
const MAX_OBJECTS = 50000;
const MAX_CV_BYTES = 5 * 1024 * 1024;
const PRODUCTION_PROJECT_REF = 'lxarzbxymgjomsztftqj';
const FIXTURE_CV_PREFIX = '00000000-0000-4000-8000-000000000001/';
const inside = (parent, child) => child === parent || child.startsWith(parent + sep);
const digest = value => createHash('sha256').update(value).digest('hex');
const safePath = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 1024 && !value.includes('\\') && !value.startsWith('/') &&
  !/[\u0000-\u001f\u007f]/.test(value) &&
  value.split('/').every(part => part && part !== '.' && part !== '..');

function objectUrl(base, bucket, path = '') {
  const suffix = path ? '/' + path.split('/').map(encodeURIComponent).join('/') : '';
  return new URL('/storage/v1/object/' + bucket + suffix, base).toString();
}

export function createStorageAdminClient({ url, serviceKey, fetchImpl = fetch }) {
  const base = new URL(url);
  if (!['https:', 'http:'].includes(base.protocol) || !serviceKey) {
    throw new Error('Thiếu URL Supabase hoặc khóa truy cập máy chủ');
  }
  const headers = { apikey: serviceKey, authorization: 'Bearer ' + serviceKey };
  async function checked(response, operation) {
    if (!response.ok) throw new Error(operation + ' thất bại (HTTP ' + response.status + ')');
    return response;
  }
  async function listPage(bucket, prefix, offset, limit) {
    const response = await checked(await fetchImpl(new URL('/storage/v1/object/list/' + encodeURIComponent(bucket), base), {
      method: 'POST', headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ prefix, limit, offset, sortBy: { column: 'name', order: 'asc' } })
    }), 'Liệt kê đối tượng Storage');
    return response.json();
  }
  async function listObjects(bucket) {
    const found = [], seen = new Set();
    async function walk(prefix) {
      for (let offset = 0;; offset += 1000) {
        const rows = await listPage(bucket, prefix, offset, 1000);
        if (!Array.isArray(rows)) throw new Error('Phản hồi danh sách Storage không hợp lệ');
        for (const row of rows) {
          if (!row || typeof row.name !== 'string' || row.name.includes('/')) {
            throw new Error('Tên mục Storage không hợp lệ');
          }
          const path = prefix + row.name;
          if (!safePath(path)) throw new Error('Đường dẫn Storage không an toàn');
          if (row.id == null || row.metadata == null) {
            await walk(path + '/');
            continue;
          }
          if (seen.has(path)) throw new Error('Storage trả về đường dẫn trùng lặp');
          seen.add(path);
          const size = Number(row.metadata.size);
          const contentType = String(row.metadata.mimetype || row.metadata.contentType || '');
          if (!Number.isSafeInteger(size) || size < 0 || size > MAX_CV_BYTES ||
              !path.toLowerCase().endsWith('.pdf') || contentType.toLowerCase() !== 'application/pdf') {
            throw new Error('Đối tượng CV không đúng giới hạn PDF 5 MB');
          }
          found.push({
            path, size, contentType: 'application/pdf',
            updatedAt: row.updated_at || row.created_at || null,
            etag: row.metadata.eTag || row.metadata.etag || row.eTag || row.etag || null
          });
          if (found.length > MAX_OBJECTS) throw new Error('Vượt giới hạn số lượng CV cho một lượt sao lưu');
        }
        if (rows.length < 1000) break;
      }
    }
    await walk('');
    return found.sort((a, b) => a.path.localeCompare(b.path));
  }
  async function download(bucket, path) {
    const response = await checked(await fetchImpl(objectUrl(base, 'authenticated/' + bucket, path), { headers }), 'Tải đối tượng CV');
    const bytes = Buffer.from(await response.arrayBuffer());
    return { bytes, contentType: response.headers.get('content-type') || 'application/pdf', etag: response.headers.get('etag') };
  }
  async function upload(bucket, path, bytes, contentType) {
    await checked(await fetchImpl(objectUrl(base, bucket, path), {
      method: 'POST',
      headers: { ...headers, 'content-type': contentType, 'x-upsert': 'false', 'cache-control': '3600' },
      body: bytes
    }), 'Khôi phục đối tượng CV');
  }
  return { listObjects, download, upload };
}

async function readStableJson(path) {
  const before = await lstat(path, { bigint: true });
  if (!before.isFile()) throw new Error('Tệp manifest Storage không an toàn');
  const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const same = (a, b) => b.isFile() && a.dev === b.dev && a.ino === b.ino &&
      a.size === b.size && a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
    const opened = await handle.stat({ bigint: true });
    if (!same(before, opened)) throw new Error('Manifest Storage thay đổi trong khi đọc');
    const content = await handle.readFile('utf8');
    if (!same(opened, await handle.stat({ bigint: true })) ||
        !same(opened, await lstat(path, { bigint: true })) ||
        BigInt(Buffer.byteLength(content)) !== opened.size) {
      throw new Error('Manifest Storage thay đổi trong khi đọc');
    }
    return JSON.parse(content);
  } finally { await handle.close(); }
}

function validateMetadata(metadata) {
  if (metadata?.format !== FORMAT || metadata.version !== VERSION ||
      typeof metadata.sourceBucket !== 'string' || !Array.isArray(metadata.objects) ||
      metadata.objects.length === 0 || metadata.objects.length > MAX_OBJECTS) throw new Error('Định dạng manifest Storage không hợp lệ');
  let previous = '';
  for (const item of metadata.objects) {
    if (!item || !safePath(item.path) || item.path <= previous ||
        !Number.isSafeInteger(item.size) || item.size < 0 || item.size > MAX_CV_BYTES ||
        item.contentType !== 'application/pdf' || !/^[a-f0-9]{64}$/.test(item.sha256)) {
      throw new Error('Mục manifest Storage không hợp lệ');
    }
    previous = item.path;
  }
  return metadata;
}

export async function backupStorageBucket({ client, bucket, destination, fixturePrefix = FIXTURE_CV_PREFIX, now = () => new Date() }) {
  if (!client || !bucket || !destination) throw new Error('Thiếu cấu hình sao lưu Storage');
  const target = resolve(destination), cwd = resolve(process.cwd());
  if (inside(cwd, target)) throw new Error('Bản sao CV phải nằm ngoài thư mục mã nguồn');
  try { await lstat(target); throw new Error('Thư mục sao lưu đã tồn tại; không ghi đè'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const sortPaths = rows => [...rows].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const inventory = sortPaths(await client.listObjects(bucket));
  if (!inventory.length) throw new Error('Bucket CV rỗng; từ chối tạo bản sao không có dữ liệu');
  if (fixturePrefix !== FIXTURE_CV_PREFIX || inventory.some(item => !item.path.startsWith(FIXTURE_CV_PREFIX))) {
    throw new Error('Chỉ sao lưu CV fixture thuộc tài khoản tổng hợp được chỉ định');
  }
  const parent = dirname(target);
  await mkdir(parent, { recursive: true });
  const [realParent, realCwd] = await Promise.all([realpath(parent), realpath(cwd)]);
  if (inside(realCwd, join(realParent, basename(target)))) {
    throw new Error('Bản sao CV phải nằm ngoài thư mục mã nguồn, kể cả qua liên kết thư mục');
  }
  const temporary = join(parent, '.' + basename(target) + '.tmp-' + randomUUID());
  await mkdir(temporary, { recursive: false, mode: 0o700 });
  try {
    const filesRoot = join(temporary, 'files');
    await mkdir(filesRoot, { recursive: false, mode: 0o700 });
    const objects = [];
    for (const item of inventory) {
      const { bytes, contentType, etag } = await client.download(bucket, item.path);
      if (bytes.length !== item.size || contentType.toLowerCase().split(';')[0] !== 'application/pdf' ||
          !item.path.toLowerCase().endsWith('.pdf')) {
        throw new Error('Kích thước hoặc MIME CV thay đổi trong khi sao lưu');
      }
      const file = join(filesRoot, ...item.path.split('/'));
      await mkdir(dirname(file), { recursive: true, mode: 0o700 });
      await writeFile(file, bytes, { flag: 'wx', mode: 0o600 });
      objects.push({ ...item, sha256: digest(bytes), etag: etag || item.etag || null });
    }
    const after = sortPaths(await client.listObjects(bucket));
    const fingerprint = rows => JSON.stringify(rows.map(x => [x.path, x.size, x.updatedAt, x.etag]));
    if (fingerprint(inventory) !== fingerprint(after)) {
      throw new Error('Danh sách CV Storage thay đổi trong khi sao lưu; cần chạy lại');
    }
    const createdAt = now().toISOString();
    await writeFile(join(temporary, 'manifest.json'), JSON.stringify({
      format: FORMAT, version: VERSION, sourceBucket: bucket, createdAt,
      completedAt: now().toISOString(), objectCount: objects.length,
      totalBytes: objects.reduce((sum, item) => sum + item.size, 0), objects
    }, null, 2), { flag: 'wx', mode: 0o600 });
    await rename(temporary, target);
    return { destination: target, objectCount: objects.length, totalBytes: objects.reduce((sum, item) => sum + item.size, 0) };
  } catch (error) {
    await rm(temporary, { recursive: true, force: true });
    throw error;
  }
}

export async function verifyStorageBackup(backupPath) {
  const backup = resolve(backupPath);
  if (!(await lstat(backup)).isDirectory()) throw new Error('Bản sao Storage không phải thư mục thông thường');
  const metadata = validateMetadata(await readStableJson(join(backup, 'manifest.json')));
  const actual = await manifest(join(backup, 'files'));
  const expected = metadata.objects.map(({ path, size, sha256 }) => ({ path, size, sha256 }));
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error('Bản sao Storage bị thiếu hoặc sai SHA-256');
  return { backup, objectCount: actual.length, totalBytes: actual.reduce((sum, item) => sum + item.size, 0), sourceBucket: metadata.sourceBucket };
}

async function readVerifiedObject(root, item) {
  const path = join(root, ...item.path.split('/'));
  const before = await lstat(path, { bigint: true });
  if (!before.isFile()) throw new Error('Tệp CV phục hồi không an toàn');
  const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const opened = await handle.stat({ bigint: true });
    if (!opened.isFile() || opened.dev !== before.dev || opened.ino !== before.ino ||
        opened.size !== before.size || opened.size !== BigInt(item.size)) throw new Error('Tệp CV thay đổi trước khi phục hồi');
    const bytes = await handle.readFile();
    const after = await handle.stat({ bigint: true });
    if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size ||
        after.mtimeNs !== opened.mtimeNs || after.ctimeNs !== opened.ctimeNs ||
        digest(bytes) !== item.sha256) throw new Error('Tệp CV thay đổi hoặc sai SHA-256');
    return bytes;
  } finally { await handle.close(); }
}

export async function restoreStorageBucket({ client, backupPath, targetBucket, confirm = false }) {
  if (!client || !targetBucket || confirm !== true) throw new Error('Phục hồi Storage cần xác nhận đích staging rỗng');
  const verified = await verifyStorageBackup(backupPath);
  if (targetBucket === verified.sourceBucket) throw new Error('Không phục hồi đè lên bucket nguồn');
  const existing = await client.listObjects(targetBucket);
  if (existing.length) throw new Error('Bucket đích không rỗng; từ chối ghi đè');
  const metadata = validateMetadata(await readStableJson(join(resolve(backupPath), 'manifest.json')));
  const filesRoot = join(resolve(backupPath), 'files');
  for (const item of metadata.objects) {
    const bytes = await readVerifiedObject(filesRoot, item);
    await client.upload(targetBucket, item.path, bytes, item.contentType);
  }
  const restored = await client.listObjects(targetBucket);
  if (restored.length !== metadata.objects.length) throw new Error('Số lượng CV sau phục hồi không khớp');
  for (const item of metadata.objects) {
    const found = restored.find(row => row.path === item.path);
    if (!found || found.size !== item.size) throw new Error('Metadata CV sau phục hồi không khớp');
    const downloaded = await client.download(targetBucket, item.path);
    if (downloaded.bytes.length !== item.size || digest(downloaded.bytes) !== item.sha256) {
      throw new Error('CV sau phục hồi không khớp SHA-256');
    }
  }
  return { targetBucket, objectCount: restored.length, totalBytes: verified.totalBytes, verified: true };
}

export function validateStagingEnvironment(env = process.env) {
  if (env.HYJOBS_STORAGE_ENV !== 'staging') throw new Error('Chỉ cho phép thao tác Storage khi HYJOBS_STORAGE_ENV=staging');
  const projectRef = String(env.HYJOBS_STORAGE_STAGING_PROJECT_REF || '');
  if (!/^[a-z0-9]{20}$/.test(projectRef) || projectRef === PRODUCTION_PROJECT_REF) {
    throw new Error('Project ref staging không hợp lệ hoặc trùng project production');
  }
  const url = String(env.HYJOBS_SUPABASE_URL || '');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.hostname !== projectRef + '.supabase.co') {
    throw new Error('URL phải dùng HTTPS và khớp project staging đã khai báo');
  }
  if ((env.HYJOBS_CV_STORAGE_BUCKET || 'candidate-cvs') !== 'candidate-cvs') {
    throw new Error('Chỉ cho phép bucket CV nguồn candidate-cvs');
  }
  if (env.HYJOBS_CV_STORAGE_RESTORE_BUCKET &&
      env.HYJOBS_CV_STORAGE_RESTORE_BUCKET !== 'candidate-cvs-restore') {
    throw new Error('Chỉ cho phép bucket đích candidate-cvs-restore');
  }
  if (env.HYJOBS_CV_STORAGE_FIXTURE_PREFIX !== FIXTURE_CV_PREFIX) {
    throw new Error('Thiếu tiền tố CV fixture tổng hợp được cho phép');
  }
  if (!env.HYJOBS_SUPABASE_SERVICE_ROLE_KEY) throw new Error('Thiếu khóa truy cập máy chủ staging');
  return { url, projectRef, serviceKey: env.HYJOBS_SUPABASE_SERVICE_ROLE_KEY, fixturePrefix: FIXTURE_CV_PREFIX };
}

function stagingClientFromEnvironment() {
  const config = validateStagingEnvironment();
  return { client: createStorageAdminClient({ url: config.url, serviceKey: config.serviceKey }), fixturePrefix };
}

function usage() {
  return [
    'Sử dụng:',
    '  HYJOBS_STORAGE_ENV=staging HYJOBS_STORAGE_STAGING_PROJECT_REF=<ref> HYJOBS_SUPABASE_URL=<url> HYJOBS_SUPABASE_SERVICE_ROLE_KEY=<secret> HYJOBS_CV_STORAGE_BUCKET=candidate-cvs HYJOBS_CV_STORAGE_FIXTURE_PREFIX=00000000-0000-4000-8000-000000000001/ node scripts/cv-storage-supabase.mjs backup <thu-muc-ngoai-repo>',
    '  node scripts/cv-storage-supabase.mjs verify <thu-muc-ban-sao>',
    '  HYJOBS_STORAGE_ENV=staging ... HYJOBS_CV_STORAGE_RESTORE_BUCKET=candidate-cvs-restore HYJOBS_STORAGE_RESTORE_CONFIRM=RESTORE_TO_EMPTY_STAGING_BUCKET node scripts/cv-storage-supabase.mjs restore <thu-muc-ban-sao>',
    'Không sử dụng project production; không ghi đè đối tượng và không xóa nguồn.'
  ].join('\n');
}

async function main(args) {
  const [command, path] = args;
  if (command === 'verify' && path && !args[2]) return verifyStorageBackup(path);
  const { client, fixturePrefix } = stagingClientFromEnvironment();
  if (command === 'backup' && path && !args[2]) {
    return backupStorageBucket({ client, bucket: process.env.HYJOBS_CV_STORAGE_BUCKET || 'candidate-cvs', destination: path, fixturePrefix: config.fixturePrefix });
  }
  if (command === 'restore' && path && !args[2]) {
    if (process.env.HYJOBS_STORAGE_RESTORE_CONFIRM !== 'RESTORE_TO_EMPTY_STAGING_BUCKET') {
      throw new Error('Thiếu xác nhận phục hồi bucket staging rỗng');
    }
    return restoreStorageBucket({
      client, backupPath: path, targetBucket: process.env.HYJOBS_CV_STORAGE_RESTORE_BUCKET,
      confirm: true
    });
  }
  throw new Error(usage());
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).then(result => {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  }).catch(error => {
    process.stderr.write(String(error.message || error) + '\n');
    process.exitCode = 1;
  });
}
