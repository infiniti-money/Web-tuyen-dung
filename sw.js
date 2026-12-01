/* Notification worker for the /Web-tuyen-dung/ GitHub Pages scope.
   No CV, tokens, cookies or credential details are placed in notification payloads. */
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",event=>event.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("hyjobs-public-style-")&&k!==publicStyleCache).map(k=>caches.delete(k)))).catch(()=>{})])));
self.addEventListener("push",event=>{
 let payload={};
 try{payload=event.data?.json()||{}}catch{payload={}}
 const title=String(payload.title||"Hưng Yên Jobs").slice(0,80);
 const body=String(payload.body||"Có tin tuyển dụng mới phù hợp.").slice(0,150);
 let destination=new URL("./app.html#alerts",self.registration.scope);
 try{
   const candidate=new URL(String(payload.url||""),self.registration.scope);
   const path=new URL("./app.html",self.registration.scope).pathname;
   if(candidate.origin===self.location.origin&&candidate.pathname===path&&!candidate.search&&
     /^#job\/[0-9a-f-]{36}$/i.test(candidate.hash))destination=candidate;
 }catch{}
 const options={body,tag:"hyjobs-"+destination.hash,renotify:false,
   data:{url:destination.href}};
 event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 // Kiểm tra lại URL khi mở thông báo; không tin dữ liệu thông báo cũ.
 const fallback=new URL("./app.html#alerts",self.registration.scope);
 let url=fallback.href;
 try{
   const candidate=new URL(String(event.notification.data?.url||""),self.registration.scope);
   if(candidate.origin===fallback.origin&&candidate.pathname===fallback.pathname&&!candidate.search&&(/^#job\/[0-9a-f-]{36}$/i.test(candidate.hash)||candidate.hash==="#alerts"))url=candidate.href;
 }catch{}
 event.waitUntil((async()=>{
   const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});
   for(const client of clients){
     if(client.url.startsWith(self.registration.scope)){
       await client.navigate(url);return client.focus();
     }
   }
   return self.clients.openWindow(url);
 })());
});

// Chỉ xử lý điều hướng ứng dụng cùng origin, không lưu cache HTML/API/CV/phiên.
self.addEventListener("fetch",event=>{
 const req=event.request;
 if(req.method!=="GET"||req.mode!=="navigate")return;
 const url=new URL(req.url),scope=new URL(self.registration.scope);
 if(url.origin!==scope.origin||url.pathname!==new URL("./app.html",scope).pathname||url.search)return;
 event.respondWith(fetch(req).catch(()=>new Response(
  '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hưng Yên Jobs — Mất kết nối</title><main><h1>Bạn đang ngoại tuyến</h1><p>Kết nối Internet để xem tin mới, CV và hồ sơ ứng tuyển. Dữ liệu cá nhân không được lưu ngoại tuyến.</p><p><a href="./app.html">Thử kết nối lại</a></p></main></html>',
  {status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}}
  )));
});

// Chỉ cache CSS công khai, network-first; tuyệt đối không cache API, HTML hay CV.
const publicStyleCache='hyjobs-public-style-v2';
self.addEventListener("fetch",event=>{
 const req=event.request,scope=new URL(self.registration.scope),url=new URL(req.url);
 if(req.method!=="GET"||req.destination!=="style"||url.href!==new URL("./src/app.css",scope).href)return;
 event.respondWith((async()=>{try{const res=await fetch(req);if(res.ok&&res.type==="basic"&&!res.redirected){try{await (await caches.open(publicStyleCache)).put(req,res.clone())}catch{}}return res}catch(error){try{const saved=await (await caches.open(publicStyleCache)).match(req);if(saved)return saved}catch{}throw error}})());
});
