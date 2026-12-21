export const INTERVIEW_RESPONSES=Object.freeze(['accepted','declined','reschedule']);

export function validateInterviewSchedule({start,durationMinutes,now=new Date()}){
 const value=String(start??'').trim();
 const parsed=new Date(value);
 const minutes=Number(durationMinutes);
 if(!value||!Number.isFinite(parsed.getTime())||parsed<=now)throw Error('Thời gian phỏng vấn phải ở tương lai.');
 if(!Number.isInteger(minutes)||minutes<15||minutes>240)throw Error('Thời lượng phỏng vấn phải từ 15 đến 240 phút.');
 return {starts_at:parsed.toISOString(),duration_minutes:minutes,status:'scheduled'};
}

export function isInterviewRevisionConflict(error){
 const code=String(error?.code||'');
 const message=String(error?.message||'').toLowerCase();
 return code==='PGRST116'||code==='40001'||code==='23505'||
   message.includes('revision')||message.includes('0 rows')||message.includes('no rows');
}
