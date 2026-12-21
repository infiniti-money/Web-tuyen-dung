import {matches,isKnownPushEndpoint} from "./matching.ts";
const assert=(ok:boolean)=>{if(!ok)throw Error("assertion failed")};
Deno.test("Vietnamese matching and opt-in eligibility",()=>{
 const job={title:"Kế toán",company_name:"Đông Á",location:"Hưng Yên",industry:"Tài chính",salary_max:15};
 assert(matches({enabled:true,keyword:"dong a ke toan",min_salary:10},job));
 assert(!matches({enabled:false,keyword:"ke toan"},job));
 assert(!matches({enabled:true,keyword:"ke toan",min_salary:20},job));
});
Deno.test("push endpoint rejects untrusted URLs",()=>{
 assert(isKnownPushEndpoint("https://fcm.googleapis.com/fcm/send/test"));
 for(const url of ["http://fcm.googleapis.com/x","https://fcm.googleapis.com.evil.invalid/x","https://localhost/x","https://user@fcm.googleapis.com/x"])assert(!isKnownPushEndpoint(url));
});
