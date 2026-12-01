import {deliverEmail,deliverPush,claimDelivery} from "./delivery.ts";
const assert=(x:boolean)=>{if(!x)throw Error("assert failed")};
Deno.test("email mocked provider success and failure",async()=>{
 let calls=0;await deliverEmail(async()=>{calls++;return {ok:true,status:200}});assert(calls===1);
 let failed=false;try{await deliverEmail(async()=>({ok:false,status:429}))}catch(e){failed=String(e).includes("429")}assert(failed);
});
Deno.test("push skips invalid and handles expired subscription",async()=>{
 const calls:string[]=[],errors:unknown[]=[];
 const count=await deliverPush(["invalid","expired","ok"],s=>s!=="invalid",async s=>{calls.push(s);if(s==="expired")throw {statusCode:410}},e=>errors.push(e));
 assert(count===1&&calls.join(",")==="expired,ok"&&errors.length===1);
 let failed=false;try{await deliverPush(["invalid"],()=>false,async()=>{},()=>{})}catch{failed=true}assert(failed);
});

Deno.test("concurrent duplicate claims send only once",async()=>{
 let claimed=false,sent=0;
 const run=async()=>{const row=await claimDelivery(async()=>{if(claimed)return {data:null,error:{code:"23505"}};claimed=true;return {data:{id:"fixture"},error:null}});if(row)await deliverEmail(async()=>{sent++;return {ok:true,status:200}})};
 await Promise.all(Array.from({length:20},run));assert(sent===1);
 let failed=false;try{await claimDelivery(async()=>({data:null,error:{code:"42501"}}))}catch{failed=true}assert(failed);
});
