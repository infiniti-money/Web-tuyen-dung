import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const appPath = resolve('src/app.js');

async function createHarness({ initialUser, request }) {
  const source = await readFile(appPath, 'utf8');
  const start = source.indexOf('async function syncSavedAccount(){');
  const end = source.indexOf('\nfunction note(', start);
  assert.notEqual(start, -1, 'Không tìm thấy hàm đồng bộ tài khoản');
  assert.notEqual(end, -1, 'Không tìm thấy điểm kết thúc hàm đồng bộ tài khoản');
  const implementation = source.slice(start, end);
  const factory = new Function('db', 'marketplace', 'request', `
    let user = initialUser;
    let syncedAccount = null;
    let syncGeneration = 0;
    ${implementation}
    return {
      syncSavedAccount,
      setUser(value) { user = value; },
      getSyncedAccount() { return syncedAccount; }
    };
  `.replace('let user = initialUser;', 'let user = arguments[3];'));
  const calls = [];
  const db = {
    from(table) {
      const query = {
        select() { return query; },
        in() { return query; },
        eq() { return query; },
        order() { return query; },
        limit() { return query; },
        upsert(rows) { calls.push({ table, rows }); return query; }
      };
      return query;
    }
  };
  const marketplace = {
    setCloudSaved(owner, ids) { calls.push({ owner, ids }); },
    bookmarks: { all: () => [], clear() { calls.push({ cleared: true }); } }
  };
  const app = factory(db, marketplace, request, initialUser);
  return { app, calls };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

test('bỏ qua kết quả đồng bộ cũ khi tài khoản đổi trong lúc truy vấn đang chờ', async () => {
  const pending = deferred();
  const { app, calls } = await createHarness({
    initialUser: { id: 'tai-khoan-a' },
    request: () => pending.promise
  });
  const task = app.syncSavedAccount();
  app.setUser({ id: 'tai-khoan-b' });
  pending.resolve([{ id: 'cong-viec-cu' }]);
  await task;
  assert.deepEqual(calls, []);
  assert.equal(app.getSyncedAccount(), null);
});

test('khi không còn phiên đăng nhập, xóa dữ liệu đã ghim khỏi giao diện', async () => {
  const { app, calls } = await createHarness({
    initialUser: null,
    request: async () => []
  });
  await app.syncSavedAccount();
  assert.deepEqual(calls, [{ owner: null, ids: [] }]);
  assert.equal(app.getSyncedAccount(), null);
});
