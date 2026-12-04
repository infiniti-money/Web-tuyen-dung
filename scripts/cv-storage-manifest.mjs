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
      const hash = createHash('sha256');
      let size = 0;
      for await (const chunk of createReadStream(join(root, relative))) {
        size += chunk.length;
        hash.update(chunk);
      }
      result.push({ path: relative, size, sha256: hash.digest('hex') });
    } else throw new Error('Loại tệp không an toàn');
  }
}
