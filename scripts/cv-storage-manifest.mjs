import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readdir, lstat } from 'node:fs/promises';
import { join } from 'node:path';

// Chỉ dùng thư mục fixture hoặc bản sao ngoại tuyến đã được cô lập.
export async function manifest(root) {
  if (!(await lstat(root)).isDirectory()) throw new Error('Thư mục gốc không an toàn');
  const result = [];
  await walk(root, '', result);
  return result.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

async function walk(root, prefix, result) {
  for (const entry of await readdir(join(root, prefix), { withFileTypes: true })) {
    const name = entry.name;
    if (name.includes('\\') || name === '.' || name === '..') throw new Error('Đường dẫn không an toàn');
    const relative = prefix ? prefix + '/' + name : name;
    if (entry.isDirectory()) await walk(root, relative, result);
    else if (entry.isFile()) {
      const path = join(root, relative);
      const before = await lstat(path, { bigint: true });
      if (!before.isFile()) throw new Error('Loại tệp không an toàn');
      const hash = createHash('sha256');
      let size = 0;
      for await (const chunk of createReadStream(path)) {
        size += chunk.length;
        hash.update(chunk);
      }
      const after = await lstat(path, { bigint: true });
      // Phát hiện thay đổi quan sát được trong lúc đọc bản sao ngoại tuyến.
      if (!after.isFile() || before.dev !== after.dev || before.ino !== after.ino ||
          before.size !== after.size || before.mtimeNs !== after.mtimeNs ||
          before.ctimeNs !== after.ctimeNs || BigInt(size) !== before.size) {
        throw new Error('Tệp thay đổi trong quá trình tạo manifest');
      }
      result.push({ path: relative, size, sha256: hash.digest('hex') });
    } else throw new Error('Loại tệp không an toàn');
  }
}
