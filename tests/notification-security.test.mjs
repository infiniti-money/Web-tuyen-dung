import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=p=>readFileSync(p,'utf8');
const fn=read('supabase/functions/job-alert-dispatch/index.ts')+'\n'+read('supabase/functions/job-alert-dispatch/matching.ts')+'\n'+read('supabase/functions/job-alert-dispatch/delivery.ts');
const dispatch=read('.github/workflows/dispatch-job-alerts.yml');
const sql=read('supabase/migrations/20261031071529_opt_in_job_email_webpush_foundation.sql');
const publicKey=read('config.notifications.js');
const front=read('src/account-features.js');
const push=read('src/push-notifications.js');

test('no credentials or production push keys are exposed to public web files',()=>{
 for(const x of [publicKey,front,push]){
  assert.ok(!/sb_secret_[A-Za-z0-9]+/.test(x));
  assert.ok(!/sk_(?:live|test|proj)_[A-Za-z0-9]+/.test(x));
  assert.ok(!x.includes('VAPID_PRIVATE_KEY'));
  assert.ok(!x.includes('SERVICE_ROLE_KEY'));
 }
 assert.match(publicKey,/HYJOBS_VAPID_PUBLIC_KEY = ''/);
});

test('outbound dispatcher rejects requests without a full-length shared secret before privileged client creation',()=>{
 const guard=fn.indexOf('await equalToken(req.headers.get("x-alert-job-secret")');
 const client=fn.indexOf('const db=createClient(');
 assert.ok(guard>=0&&client>guard);
 assert.match(fn,/a.length<32\|\|b.length<32/);
 assert.match(fn,/return json\(\{error:"unauthorized"\},401\)/);
 assert.match(fn,/if\(req.method!=="POST"\)/);
 assert.match(fn,/if\(!configured.email&&!configured.push\)/);
});

test('delivery is opt-in and unique per user job and channel',()=>{
 assert.match(sql,/email_opt_in boolean not null default false/);
 assert.match(sql,/push_opt_in boolean not null default false/);
 assert.match(sql,/unique\(user_id,job_id,channel\)/);
 assert.match(sql,/revoke all on public.job_notification_deliveries from public,anon,authenticated/);
 assert.match(fn,/pref\.email_opt_in!==true/);
 assert.match(fn,/pref\.push_opt_in!==true/);
 assert.match(fn,/email_confirmed_at/);
 assert.match(fn,/isKnownPushEndpoint/);
 assert.match(fn,/status:"processing"/);
 assert.match(fn,/23505/);
});

test('disabled by default and no secrets printed by hourly scheduler',()=>{
 assert.match(dispatch,/if \[\[ "\$ENABLED" != "true" \]\]/);
 assert.match(dispatch,/HYJOBS_ALERT_DISPATCH_ENABLED/);
 assert.match(dispatch,/HYJOBS_ALERT_JOB_SECRET/);
 assert.ok(!dispatch.includes('echo "$SHARED_SECRET"'));
 assert.match(dispatch,/curl --fail-with-body/);
});

test('push needs user gesture and records unsubscribe ahead of browser unsubscribe',()=>{
 assert.match(push,/Notification.requestPermission\(\)/);
 assert.match(push,/userVisibleOnly:true/);
 const start=push.indexOf('export async function disableWebPush');
 const revoke=push.indexOf('push_opt_in:false',start);
 const unsub=push.indexOf('await subscription.unsubscribe()',start);
 assert.ok(start>=0&&revoke>start&&unsub>revoke);
 assert.match(front,/name="email_opt_in"/);
});

test('notification matching normalizes Vietnamese accents and multiple terms',()=>{
 assert.match(fn,/normalize\("NFD"\)/);
 assert.match(fn,/replace\(\/đ\/g,"d"\)/);
 assert.match(fn,/term\.split\(" "\)\.every/);
});

// Gọi các handler thật của service worker với mạng và Cache Storage giả.
function loadOfflineWorker(fetch, caches) {
 const handlers=[];
 runInNewContext(read('sw.js'), {
  self:{registration:{scope:'https://example.test/Web-tuyen-dung/'},
   addEventListener(type,handler){if(type==='fetch')handlers.push(handler)}},
  URL, Response, fetch, caches,
 });
 return request=>{
  const responses=[];
  for(const handle of handlers)handle({request,respondWith(value){responses.push(value)}});
  assert.ok(responses.length<=1, 'Chỉ một handler được phép trả lời mỗi yêu cầu');
  return responses[0];
 };
}

const qaScope='https://example.test/Web-tuyen-dung/';
const qaRequest=(path, overrides={})=>({
 url:new URL(path,qaScope).href,method:'GET',mode:'same-origin',destination:'',...overrides,
});

test('PWA khi mất mạng: điều hướng trả trang 503, không lưu hoặc đọc HTML riêng tư', async()=>{
 const dispatch=loadOfflineWorker(async()=>{throw Error('mất kết nối')},{
  open(){assert.fail('Không được mở cache cho điều hướng ứng dụng')},
 });
 const response=await dispatch(qaRequest('app.html',{mode:'navigate',destination:'document'}));
 assert.equal(response.status,503);
 assert.equal(response.headers.get('cache-control'),'no-store');
 assert.match(await response.text(),/Bạn đang ngoại tuyến/);
});

test('PWA loại trừ API, HTML có query, CSS sai origin và các yêu cầu ghi',()=>{
 const dispatch=loadOfflineWorker(()=>assert.fail('Không được tự fetch'),{
  open(){assert.fail('Không được mở cache')},
 });
 for(const request of [
  qaRequest('/rest/v1/jobs'),
  qaRequest('app.html?qa=fixture',{mode:'navigate',destination:'document'}),
  qaRequest('https://other.example.test/Web-tuyen-dung/src/app.css',{destination:'style'}),
  qaRequest('src/app.css',{destination:'style',method:'POST'}),
  qaRequest('src/app.css?v=fixture',{destination:'style'}),
  qaRequest('app.html',{mode:'navigate',destination:'document',method:'POST'}),
 ]){
  assert.equal(dispatch(request),undefined,request.url);
 }
});

test('PWA chỉ ghi CSS công khai không bị chuyển hướng và dùng bản đó khi mất mạng',async()=>{
 const request=qaRequest('src/app.css',{destination:'style'});
 const saved=new Map();
 let network={ok:true,type:'basic',redirected:false,clone(){return 'css-mẫu'}};
 const dispatch=loadOfflineWorker(async()=>{
  if(network===null)throw Error('mất kết nối');
  return network;
 },{
  async open(name){
   assert.match(name,/^hyjobs-public-style-/);
   return {
    async put(req,value){saved.set(req.url,value)},
    async match(req){return saved.get(req.url)},
   };
  },
 });
 await dispatch(request);
 assert.equal(saved.get(request.url),'css-mẫu');
 for(const patch of [{redirected:true},{type:'opaque'},{ok:false}]){
  let cloned=0;
  network={ok:true,type:'basic',redirected:false,...patch,clone(){cloned++;return 'css-không-hợp-lệ'}};
  assert.equal(await dispatch(request),network);
  assert.equal(cloned,0);
  assert.equal(saved.get(request.url),'css-mẫu');
 }
 network=null;
 assert.equal(await dispatch(request),'css-mẫu');
});
