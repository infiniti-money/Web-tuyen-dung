import { randomUUID } from 'node:crypto';
import { cp, lstat, mkdir, open, rename, rm, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { manifest } from './cv-storage-manifest.mjs';

const format = entries => JSON.stringify(entries);
const inside = (parent, child) => child === parent || child.startsWith(parent + sep);

async function exists(path) {
  try { await lstat(path); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

function assertSeparate(source, destination) {
  if (inside(source, destination) || inside(destination, source)) {
    throw new Error('Nguồn và đích sao lưu không được lồng nhau');
  }
}

async function createTemporaryDirectory(destination) {
  const parent = dirname(destination);
  await mkdir(parent, { recursive: true });
  const temporary = join(parent, '.' + basename(destination) + '.tmp-' + randomUUID());
  await mkdir(temporary, { recursive: false });
  return temporary;
}

async function copyAndVerify(source, destination, expected) {
  await cp(source, destination, { recursive: true, force: false, errorOnExist: true, dereference: false, preserveTimestamps: true });
  const actual = await manifest(destination);
  if (format(actual) !== format(expected)) throw new Error('Bản sao không khớp manifest SHA-256');
}

function safeManifestPath(path) {
  return typeof path === 'string' && path.length > 0 && !path.includes('\\') &&
    !path.startsWith('/') && !/^[a-zA-Z]:/.test(path) &&
    path.split('/').every(part => part.length > 0 && part !== '.' && part !== '..');
}

async function readStableMetadata(metadataPath) {
  const pathBefore = await lstat(metadataPath, { bigint: true });
  if (!pathBefore.isFile()) throw new Error('Tệp manifest không an toàn');
  const handle = await open(metadataPath,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const same = (a, b) => b.isFile() && a.dev === b.dev && a.ino === b.ino &&
      a.size === b.size && a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
    const descriptorBefore = await handle.stat({ bigint: true });
    if (!same(pathBefore, descriptorBefore)) {
      throw new Error('Tệp manifest thay đổi trong quá trình đọc');
    }
    const content = await handle.readFile('utf8');
    if (!same(descriptorBefore, await handle.stat({ bigint: true })) ||
        !same(descriptorBefore, await lstat(metadataPath, { bigint: true })) ||
        BigInt(Buffer.byteLength(content, 'utf8')) !== descriptorBefore.size) {
      throw new Error('Tệp manifest thay đổi trong quá trình đọc');
    }
    return content;
  } finally {
    await handle.close();
  }
}

export async function backupDirectory(sourcePath, backupPath) {
  const source = resolve(sourcePath);
  const destination = resolve(backupPath);
  assertSeparate(source, destination);
  const sourceInfo = await lstat(source);
  if (!sourceInfo.isDirectory()) throw new Error('Nguồn CV phải là thư mục thông thường');
  if (await exists(destination)) throw new Error('Thư mục sao lưu đã tồn tại; không ghi đè');

  const expected = await manifest(source);
  const temporary = await createTemporaryDirectory(destination);
  try {
    const files = join(temporary, 'files');
    await copyAndVerify(source, files, expected);
    const afterCopy = await manifest(source);
    if (format(afterCopy) !== format(expected)) throw new Error('Nguồn CV thay đổi trong khi sao lưu');
    await writeFile(join(temporary, 'manifest.json'), JSON.stringify({
      format: 'hyjobs-cv-backup',
      version: 1,
      createdAt: new Date().toISOString(),
      files: expected
    }, null, 2), { flag: 'wx', mode: 0o600 });
    await rename(temporary, destination);
    return { destination, files: expected.length, manifest: expected };
  } catch (error) {
    await rm(temporary, { recursive: true, force: true });
    throw error;
  }
}

export async function verifyBackup(backupPath) {
  const backup = resolve(backupPath);
  const info = await lstat(backup);
  if (!info.isDirectory()) throw new Error('Bản sao lưu không phải thư mục thông thường');
  const metadataPath = join(backup, 'manifest.json');
  const metadataText = await readStableMetadata(metadataPath);
  const metadata = JSON.parse(metadataText);
  if (metadata?.format !== 'hyjobs-cv-backup' || metadata.version !== 1 || !Array.isArray(metadata.files)) {
    throw new Error('Định dạng manifest sao lưu không hợp lệ');
  }
  if (metadata.files.some(file => !file || !safeManifestPath(file.path) ||
      !Number.isSafeInteger(file.size) || file.size < 0 || !/^[a-f0-9]{64}$/.test(file.sha256)) ||
      metadata.files.some((file, index) => index > 0 && metadata.files[index - 1].path >= file.path)) {
    throw new Error('Mục manifest sao lưu không hợp lệ');
  }
  const files = join(backup, 'files');
  const actual = await manifest(files);
  if (format(actual) !== format(metadata.files)) throw new Error('Bản sao lưu bị thiếu hoặc sai nội dung');
  return { backup, files: actual.length, manifest: actual, createdAt: metadata.createdAt };
}

export async function restoreDirectory(backupPath, destinationPath) {
  const backup = resolve(backupPath);
  const destination = resolve(destinationPath);
  assertSeparate(backup, destination);
  const verified = await verifyBackup(backup);
  if (await exists(destination)) throw new Error('Thư mục phục hồi đã tồn tại; không ghi đè');
  const temporary = await createTemporaryDirectory(destination);
  try {
    const staged = join(temporary, 'restored');
    await copyAndVerify(join(backup, 'files'), staged, verified.manifest);
    await rename(staged, destination);
    await rm(temporary, { recursive: true, force: true });
    return { destination, files: verified.files, manifest: verified.manifest };
  } catch (error) {
    await rm(temporary, { recursive: true, force: true });
    throw error;
  }
}

function usage() {
  return [
    'Sử dụng:',
    '  node scripts/cv-storage-backup.mjs backup <thu-muc-nguon> <thu-muc-ban-sao>',
    '  node scripts/cv-storage-backup.mjs verify <thu-muc-ban-sao>',
    '  node scripts/cv-storage-backup.mjs restore <thu-muc-ban-sao> <thu-muc-dich>',
    'Lệnh chỉ xử lý thư mục đã xuất/cô lập; không tự kết nối hoặc thay đổi Supabase Storage.'
  ].join(String.fromCharCode(10));
}

async function main(args) {
  const [command, source, destination] = args;
  if (command === 'backup' && source && destination) return backupDirectory(source, destination);
  if (command === 'verify' && source && !destination) return verifyBackup(source);
  if (command === 'restore' && source && destination) return restoreDirectory(source, destination);
  throw new Error(usage());
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).then(result => {
    process.stdout.write(JSON.stringify(result, null, 2) + String.fromCharCode(10));
  }).catch(error => {
    process.stderr.write(String(error.message || error) + String.fromCharCode(10));
    process.exitCode = 1;
  });
}
