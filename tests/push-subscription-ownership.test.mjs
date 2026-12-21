import test from 'node:test';
import assert from 'node:assert/strict';
import {isOwnedPushEndpoint} from '../src/push-notifications.js';

test('Chỉ tài khoản sở hữu endpoint thông báo đẩy mới được hủy đăng ký',()=>{
 const rows=[{endpoint:'https://push.example/a'},{endpoint:'https://push.example/b'}];
 assert.equal(isOwnedPushEndpoint('https://push.example/a',rows),true);
 assert.equal(isOwnedPushEndpoint('https://push.example/other',rows),false);
 assert.equal(isOwnedPushEndpoint('',rows),false);
 assert.equal(isOwnedPushEndpoint('https://push.example/a',null),false);
});

test('Quyền sở hữu thông báo đẩy so khớp endpoint chính xác, không dùng tiền tố URL',()=>{
 const rows=[{endpoint:'https://push.example/a'}];
 assert.equal(isOwnedPushEndpoint('https://push.example/a?token=other',rows),false);
 assert.equal(isOwnedPushEndpoint('https://push.example/ab',rows),false);
});
