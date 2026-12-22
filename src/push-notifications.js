// Chỉ đăng ký Web Push khi người dùng chủ động bật bằng thao tác nhấn.
export function supportedPush(){
 return typeof window!=="undefined"&&window.isSecureContext&&
   "serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
}
export function isOwnedPushEndpoint(endpoint,ownedRows){
 return Boolean(endpoint)&&Array.isArray(ownedRows)&&ownedRows.some(row=>row?.endpoint===endpoint);
}
const keyBytes=key=>{
 const base64=key.replace(/-/g,"+").replace(/_/g,"/");
 const padded=base64+"=".repeat((4-base64.length%4)%4);
 return Uint8Array.from(atob(padded),c=>c.charCodeAt(0));
};
const publicKey=()=>String(window.HYJOBS_VAPID_PUBLIC_KEY||"").trim();
export function isPushConfigured(){return /^[A-Za-z0-9_-]{80,110}$/.test(publicKey())}
export async function enableWebPush({db,request,user}){
 if(!user?.id)throw Error("Cần đăng nhập trước khi bật thông báo.");
 if(!supportedPush())throw Error("Thiết bị hoặc trình duyệt chưa hỗ trợ thông báo đẩy.");
 if(!isPushConfigured())throw Error("Máy chủ chưa cấu hình khóa Web Push. Chức năng sẽ sẵn sàng sau khi kích hoạt.");
 const allowed=await Notification.requestPermission();
 if(allowed!=="granted")throw Error("Bạn chưa cấp quyền nhận thông báo.");
 const registration=await navigator.serviceWorker.register("./sw.js",{scope:"./"});
 await navigator.serviceWorker.ready;
 let subscription=await registration.pushManager.getSubscription();
 let created=false;
 if(subscription){
   const owned=await request(db.from("web_push_subscriptions").select("id")
     .eq("user_id",user.id).eq("endpoint",subscription.endpoint).limit(1));
   if(!owned.length){await subscription.unsubscribe();subscription=null}
 }
 if(!subscription){
   subscription=await registration.pushManager.subscribe({
     userVisibleOnly:true,applicationServerKey:keyBytes(publicKey())
   });
   created=true;
 }
 const data=subscription.toJSON(),keys=data.keys||{};
 if(!data.endpoint||!keys.p256dh||!keys.auth){
   if(created)await subscription.unsubscribe().catch(()=>{});
   throw Error("Trình duyệt không cung cấp đủ thông tin đăng ký Push.");
 }
 let stored=false;
 try{
   await request(db.from("web_push_subscriptions").upsert({
     user_id:user.id,endpoint:data.endpoint,p256dh:keys.p256dh,auth_key:keys.auth,
     updated_at:new Date().toISOString()
   },{onConflict:"endpoint"}).select("id").single());
   stored=true;
   await request(db.from("job_alert_preferences").upsert({
     user_id:user.id,push_opt_in:true,enabled:true,updated_at:new Date().toISOString()
   },{onConflict:"user_id"}).select("user_id").single());
 }catch(error){
   if(stored)await request(db.from("web_push_subscriptions").delete()
     .eq("user_id",user.id).eq("endpoint",data.endpoint)).catch(()=>{});
   if(created)await subscription.unsubscribe().catch(()=>{});
   throw error;
 }
}
export async function disableWebPush({db,request,user}){
 if(!user?.id)throw Error("Cần đăng nhập để thay đổi thông báo.");
 const owned=await request(db.from("web_push_subscriptions").select("endpoint")
   .eq("user_id",user.id));
 const existing=await request(db.from("job_alert_preferences").select("user_id")
   .eq("user_id",user.id).limit(1));
 if(existing.length)await request(db.from("job_alert_preferences").update({push_opt_in:false})
    .eq("user_id",user.id).select("user_id").single());
 await request(db.from("web_push_subscriptions").delete().eq("user_id",user.id));
 if(supportedPush()){
   const registration=await navigator.serviceWorker.getRegistration("./");
   const subscription=await registration?.pushManager.getSubscription();
   // Trình duyệt dùng chung có thể đang giữ endpoint của tài khoản khác.
   // Không hủy endpoint đó khi tắt thông báo của tài khoản hiện tại.
   if(subscription&&isOwnedPushEndpoint(subscription.endpoint,owned))
     await subscription.unsubscribe();
 }
}
