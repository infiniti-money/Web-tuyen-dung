import test from 'node:test';
import assert from 'node:assert/strict';
import {isOwnedPushEndpoint} from '../src/push-notifications.js';

test('only the account that owns a push endpoint may unsubscribe it',()=>{
 const rows=[{endpoint:'https://push.example/a'},{endpoint:'https://push.example/b'}];
 assert.equal(isOwnedPushEndpoint('https://push.example/a',rows),true);
 assert.equal(isOwnedPushEndpoint('https://push.example/other',rows),false);
 assert.equal(isOwnedPushEndpoint('',rows),false);
 assert.equal(isOwnedPushEndpoint('https://push.example/a',null),false);
});

test('push ownership compares exact endpoints, not URL prefixes',()=>{
 const rows=[{endpoint:'https://push.example/a'}];
 assert.equal(isOwnedPushEndpoint('https://push.example/a?token=other',rows),false);
 assert.equal(isOwnedPushEndpoint('https://push.example/ab',rows),false);
});
