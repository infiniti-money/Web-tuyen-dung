function normalize(s:unknown){return String(s??"").normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("vi").replace(/đ/g,"d").replace(/\s+/g," ").trim()}
export function matches(pref:Record<string,unknown>,job:Record<string,unknown>){
  if(pref.enabled!==true)return false;
  const term=normalize(pref.keyword),location=normalize(pref.location),industry=normalize(pref.industry);
  const searchable=normalize([job.title,job.industry,job.company_name,job.location].join(" "));
  if(term&&!term.split(" ").every(word=>searchable.includes(word)))return false;
  if(location&&!normalize(job.location).includes(location))return false;
  if(industry&&!normalize(job.industry).includes(industry))return false;
  if(pref.min_salary!==null&&pref.min_salary!==undefined
      &&Number(job.salary_max??job.salary_min??0)<Number(pref.min_salary))return false;
  return true;
}
export function isKnownPushEndpoint(raw:string){
  try{
    const u=new URL(raw);
    if(u.protocol!=="https:"||u.username||u.password||u.port)return false;
    return u.hostname==="fcm.googleapis.com"||
      u.hostname==="updates.push.services.mozilla.com"||
      u.hostname==="web.push.apple.com"||
      u.hostname.endsWith(".push.apple.com")||
      u.hostname.endsWith(".notify.windows.com");
  }catch{return false}
}
