import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { readdir, lstat, open } from 'node:fs/promises';
import { join } from 'node:path';

// Chỉ dùng thư mục fixture hoặc bản sao ngoại tuyến đã được cô lập.
export async function manifest(root) {
  const result = [];
  await walk(root, '', result);
  return result.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

async function walk(root, prefix, result) {
  const directory = join(root, prefix);
  const beforeDirectory = await lstat(directory, { bigint: true });
  if (!beforeDirectory.isDirectory()) throw new Error('Thư mục không an toàn');
  for (const entry of await readdir(directory, { withFileTypes: true })) {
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
      const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
      try {
        const same = (a, b) => b.isFile() && a.dev === b.dev && a.ino === b.ino &&
          a.size === b.size && a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
        // Đối chiếu chính descriptor được đọc, không mở lại đường dẫn.
        if (!same(before, await handle.stat({ bigint: true }))) {
          throw new Error('Tệp thay đổi trong quá trình tạo manifest');
        }
        for await (const chunk of handle.createReadStream({ autoClose: false })) {
          size += chunk.length;
          hash.update(chunk);
        }
        if (!same(before, await handle.stat({ bigint: true })) ||
            !same(before, await lstat(path, { bigint: true })) || BigInt(size) !== before.size) {
          throw new Error('Tệp thay đổi trong quá trình tạo manifest');
        }
      } finally {
        await handle.close();
      }
      result.push({ path: relative, size, sha256: hash.digest('hex') });
    } else throw new Error('Loại tệp không an toàn');
  }
  // Phát hiện thay đổi định danh hoặc danh mục trong lúc duyệt; không phải snapshot nguyên tử.
  const afterDirectory = await lstat(directory, { bigint: true });
  if (!afterDirectory.isDirectory() || beforeDirectory.dev !== afterDirectory.dev ||
      beforeDirectory.ino !== afterDirectory.ino || beforeDirectory.mtimeNs !== afterDirectory.mtimeNs ||
      beforeDirectory.ctimeNs !== afterDirectory.ctimeNs) {
    throw new Error('Thư mục thay đổi trong quá trình tạo manifest');
  }
}
