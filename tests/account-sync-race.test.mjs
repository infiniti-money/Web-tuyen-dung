import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

async function createHarness(initialUser, request) {
  const source = await readFile(resolve('src/app.js'), 'utf8');
  const start = source.indexOf('async function syncSavedAccount(){');
  const end = source.indexOf('\nfunction note(', start);
  assert.notEqual(start, -1, 'Không tìm thấy hàm đồng bộ tài khoản');
  assert.notEqual(end, -1, 'Không tìm thấy điểm kết thúc hàm đồng bộ tài khoản');
  const implementation = source.slice(start, end);
  const factory = new Function('db', 'marketplace', 'request', 'initialUser', `
    let user = initialUser;
    let syncedAccount = null;
    let syncGeneration = 0;
    ${implementation}
    return {
      syncSavedAccount,
      setUser(value) { user = value; },
      getSyncedAccount() { return syncedAccount; }
    };
  `);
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
  return { app: factory(db, marketplace, request, initialUser), calls };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

test('bỏ qua kết quả truy vấn cũ sau khi chuyển từ tài khoản A sang B', async () => {
  const pending = deferred();
  const { app, calls } = await createHarness({ id: 'tai-khoan-a' }, () => pending.promise);
  const task = app.syncSavedAccount();
  app.setUser({ id: 'tai-khoan-b' });
  pending.resolve([{ job_id: 'cong-viec-cua-a' }]);
  await task;
  assert.deepEqual(calls, [{ owner: 'tai-khoan-a', ids: [] }]);
  assert.equal(app.getSyncedAccount(), null);
});

test('bỏ qua kết quả đang chờ sau khi đăng xuất', async () => {
  const pending = deferred();
  const { app, calls } = await createHarness({ id: 'tai-khoan-a' }, () => pending.promise);
  const task = app.syncSavedAccount();
  app.setUser(null);
  pending.resolve([{ job_id: 'cong-viec-rieng-tu' }]);
  await task;
  assert.deepEqual(calls, [{ owner: 'tai-khoan-a', ids: [] }]);
  assert.equal(app.getSyncedAccount(), null);
});

test('phiên đã đăng xuất luôn xóa danh sách đã ghim trên giao diện', async () => {
  const { app, calls } = await createHarness(null, async () => []);
  await app.syncSavedAccount();
  assert.deepEqual(calls, [{ owner: null, ids: [] }]);
  assert.equal(app.getSyncedAccount(), null);
});
