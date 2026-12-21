import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.75.0';
import {createMarketplace,normalizeJobSearch} from './marketplace.js';
import {createAccountFeatures} from './account-features.js';
import {validateCvPdf} from './pdf-safety.js';
import {createPrivacyFeatures} from './privacy-rights.js';
import {createAuthTurnstile} from './turnstile-auth.js';
import {createGoogleSignIn} from './google-auth.js';
import {validateContactProfile} from './profile-contact.js';
import {toCsv} from './report-export.js';
import {validateInterviewSchedule,isInterviewRevisionConflict,INTERVIEW_RESPONSES} from './interview-workflow.js';
const cfg=window.HYJOBS_CONFIG||{},valid=/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cfg.url||'')&&!String(cfg.anonKey||'').includes('YOUR_');
const db=valid?createClient(cfg.url,cfg.anonKey):null;
const captcha=createAuthTurnstile();
const googleAuth=createGoogleSignIn();
const root=document.querySelector('#root'), e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let user=null,profile=null,page='jobs';
const q=s=>document.querySelector(s),money=n=>n==null?'Thỏa thuận':new Intl.NumberFormat('vi-VN').format(n)+' triệu';
const roleLabels={candidate:'Ứng viên',employer:'Nhà tuyển dụng',admin:'Quản trị viên'};
const statusLabels={draft:'Bản nháp',pending:'Chờ duyệt',approved:'Đã duyệt',published:'Đang tuyển',submitted:'Đã nộp',reviewing:'Đang xem xét',shortlisted:'Vào vòng tiếp theo',hired:'Đã tuyển',rejected:'Không phù hợp',closed:'Đã đóng'};
const badge=status=>'<span class="badge '+e(status)+'">'+e(statusLabels[status]||status)+'</span>';
const heading=(eyebrow,title,subtitle)=>'<div class="page-heading"><span class="eyebrow">✦ '+e(eyebrow)+'</span><h1>'+e(title)+'</h1><p>'+e(subtitle)+'</p></div>';
const statCard=(title,value,note)=>'<div class="stat-card"><span class="stat-label">'+e(title)+'</span><strong>'+e(value)+'</strong><small>'+e(note)+'</small></div>';
const marketplace=createMarketplace({db,root,request,e,heading,serverSearch:cfg.serverSearch===true,onApply:apply,onMessage:note,onCloudSave:async(id,saved,owner)=>{
  if(!user||user.id!==owner)throw Error('Phiên đăng nhập đã thay đổi. Hãy tải lại trang.');
  if(saved)await request(db.from('saved_jobs').insert({user_id:owner,job_id:id}));
  else await request(db.from('saved_jobs').delete().eq('user_id',owner).eq('job_id',id));
}});
const accountFeatures=createAccountFeatures({db,root,request,e,heading,note,getUser:()=>user,getRole:()=>profile?.role});
const privacyFeatures=createPrivacyFeatures({db,root,request,e,heading,note,getUser:()=>user,getRole:()=>profile?.role});
let syncedAccount=null;
let syncGeneration=0;
async function syncSavedAccount(){
  const generation=++syncGeneration, owner=user?.id;
  const current=()=>generation===syncGeneration&&user?.id===owner;
  if(!owner){marketplace.setCloudSaved(null,[]);syncedAccount=null;return}
  if(owner===syncedAccount)return;
  // Vô hiệu dấu đồng bộ trước khi chuyển tài khoản, kể cả khi truy vấn mới thất bại.
  syncedAccount=null;
  marketplace.setCloudSaved(owner,[]);
  const pending=marketplace.bookmarks.all();
  if(pending.length){
    const stillPublished=await request(db.from('jobs').select('id').in('id',pending).eq('status','published').limit(100));
    if(!current())return;
    const rows=stillPublished.map(({id:job_id})=>({user_id:owner,job_id}));
    if(rows.length)await request(db.from('saved_jobs').upsert(rows,{onConflict:'user_id,job_id',ignoreDuplicates:true}));
    if(!current())return;
  }
  const saved=await request(db.from('saved_jobs').select('job_id').eq('user_id',owner).order('created_at',{ascending:false}).limit(1000));
  if(!current())return;
  marketplace.setCloudSaved(owner,saved.map(x=>x.job_id));
  if(pending.length)marketplace.bookmarks.clear();
  syncedAccount=owner;
}
function note(x){let n=q('#alert');n.textContent=x;n.classList.add('show');setTimeout(()=>n.classList.remove('show'),4500)}
function fail(err){if(!err)return;const msg=err.message||String(err);
 if(err.code==='PGRST116')note('Dữ liệu đã thay đổi hoặc không còn quyền truy cập. Hãy tải lại trang.');
 else if(err.code==='22023'&&msg.includes('recruitment_content_invalid'))note('Nội dung tuyển dụng chưa hợp lệ hoặc vượt giới hạn.');
 else if(err.code==='23P01'||msg.includes('interview_slot_unavailable'))note('Khung giờ đã có lịch. Vui lòng chọn thời gian khác.');
 else if(msg.includes('Application rate limit: try again later'))note('Bạn đã gửi nhiều hồ sơ trong thời gian ngắn. Vui lòng thử lại sau 30 phút.');
 else if(msg.includes('Job posting rate limit: contact administrator'))note('Doanh nghiệp đã đạt giới hạn đăng tin trong 24 giờ. Hãy liên hệ quản trị viên.');
 else if(err.code)note('Không thể hoàn tất thao tác. Hãy kiểm tra kết nối và quyền truy cập.');
 else note(msg)}
async function request(p){const {data,error}=await p;if(error)throw error;return data}
let sessionGeneration=0;
async function session(){
  const generation=++sessionGeneration;
  const {data}=await db.auth.getUser();
  if(generation!==sessionGeneration)return false;
  const nextUser=data?.user||null;
  const nextProfile=nextUser?await request(db.from('profiles').select('*').eq('id',nextUser.id).single()):null;
  if(generation!==sessionGeneration)return false;
  user=nextUser;profile=nextProfile;
  q('#accountLink').textContent=user?'Tài khoản':'Đăng nhập';
  q('#logoutBtn').classList.toggle('hidden',!user);
  await syncSavedAccount();
  return generation===sessionGeneration;
}
let navigationGeneration=0;
async function navigate(p){
 const generation=++navigationGeneration;
 const current=()=>generation===navigationGeneration;
 page=p;
 const shouldFocus=document.activeElement===document.body;
 document.querySelectorAll('.nav-link').forEach(a=>{let active=a.dataset.page===p||((p.startsWith('job/')||p.startsWith('company/'))&&a.dataset.page==='jobs');a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 root.setAttribute('aria-busy','true');
 root.innerHTML='<div class="panel loading-panel" role="status"><div class="loading-shimmer" aria-hidden="true"></div><p class="muted">Đang tải nội dung...</p></div>';
 if(!db){root.removeAttribute('aria-busy');root.innerHTML='<div class="panel route-error"><div><h1>Chưa kết nối cơ sở dữ liệu</h1><p class="muted">Kiểm tra cấu hình Supabase publishable key của website.</p></div></div>';return}
 try{
  if(!await session()||!current())return;
  if(p==='jobs')await jobs();else if(p==='saved')await marketplace.saved();else if(p==='alerts')await accountFeatures.alerts();else if(p==='interviews')await interviewInbox();else if(p==='cv')await accountFeatures.cv();else if(p==='privacy')privacyFeatures.privacy();else if(p==='data-rights')await privacyFeatures.requests();else if(p==='admin-rights')await privacyFeatures.adminQueue();else if(p==='admin-review')await adminReview();else if(p==='account')await account();else if(p==='dashboard')await dashboard();else if(/^job\/[0-9a-f-]{36}$/i.test(p))await marketplace.jobDetail(p.slice(4));else if(/^company\/[0-9a-f-]{36}$/i.test(p))await marketplace.companyProfile(p.slice(8));else await jobs();
  if(!current())return;
  root.removeAttribute('aria-busy');
  if(shouldFocus)q('#main')?.focus({preventScroll:true});
 }catch(ex){
  if(!current())return;
  fail(ex);root.removeAttribute('aria-busy');
  root.innerHTML='<div class="panel route-error"><div><h1>Chưa thể tải nội dung</h1><p class="muted">Kiểm tra kết nối rồi thử lại. Dữ liệu riêng tư vẫn được bảo vệ.</p></div><button type="button" id="retryRoute">Thử lại</button></div>';
  q('#retryRoute').onclick=()=>navigate(p);
 }
}
async function jobs(){await marketplace.jobs()}
async function account(){if(user){root.innerHTML=heading('Tài khoản cá nhân','Thông tin của tôi','Cập nhật hồ sơ và quản lý thông tin đăng nhập.')+'<div class="account-layout"><div class="panel"><div class="account-profile"><div class="account-avatar" aria-hidden="true">'+e(String(profile?.full_name||user.email||'H').charAt(0).toUpperCase())+'</div><div><strong>'+e(profile?.full_name||'Thành viên Hưng Yên Jobs')+'</strong><div class="muted">'+e(user.email)+'</div></div></div><p>Vai trò: <strong>'+e(roleLabels[profile?.role]||profile?.role)+'</strong></p><p class="small-note">Email lấy từ tài khoản xác thực (Google hoặc email/mật khẩu). Chỉ bạn và quản trị viên được phân quyền xem chi tiết hồ sơ.</p><label for="accountEmail">Email tài khoản</label><input id="accountEmail" type="email" value="'+e(user.email||'')+'" readonly autocomplete="email" aria-describedby="accountEmailHelp"><small id="accountEmailHelp" class="small-note">Email được quản lý qua Supabase Auth; không thay đổi bằng cách sửa hồ sơ.</small><label for="fullName">Họ và tên</label><input id="fullName" maxlength="100" autocomplete="name" value="'+e(profile?.full_name)+'"><label for="profilePhone">Số điện thoại (tự nguyện)</label><input id="profilePhone" type="tel" maxlength="22" autocomplete="tel" inputmode="tel" placeholder="Ví dụ: 0912345678" value="'+e(profile?.phone||'')+'"><label for="profileBirthDate">Ngày sinh (tự nguyện)</label><input id="profileBirthDate" type="date" autocomplete="bday" min="1900-01-01" value="'+e(profile?.birth_date||'')+'"><p class="small-note">Thông tin liên hệ và ngày sinh không hiển thị công khai hoặc tự gửi đến nhà tuyển dụng. Bạn có thể cập nhật hoặc để trống.</p><button id="updateProfile">Lưu thông tin cá nhân</button></div><aside class="panel soft"><h2>Trung tâm nghề nghiệp</h2><p class="muted">Theo dõi tin tuyển dụng, hồ sơ của bạn và các cập nhật mới nhất.</p><button class="secondary" id="goToDashboard" type="button">Đến bảng điều khiển →</button>'+(profile?.role==='candidate'?'<div class="account-quick-links"><a href="#cv">▤ Thư viện CV</a><a href="#alerts">♧ Thông báo việc làm</a></div>':'')+'<div class="account-quick-links"><a href="#data-rights">Yêu cầu quyền dữ liệu cá nhân</a><a href="#privacy">Thông tin quyền riêng tư</a></div></aside></div>';q('#goToDashboard').onclick=()=>navigate('dashboard');q('#updateProfile').onclick=async()=>{const btn=q('#updateProfile'),owner=user?.id,generation=navigationGeneration;const current=()=>user?.id===owner&&generation===navigationGeneration&&page==='account'&&q('#updateProfile')===btn;if(!owner||!current()||btn.disabled)return;btn.disabled=true;try{const changes=validateContactProfile({full_name:q('#fullName').value,phone:q('#profilePhone').value,birth_date:q('#profileBirthDate').value});const saved=await request(db.from('profiles').update(changes).eq('id',owner).select('id,full_name,phone,birth_date').single());if(!current())return;profile={...profile,...saved};note('Đã lưu thông tin cá nhân')}catch(ex){if(current())fail(ex)}finally{if(current())btn.disabled=false}};return}
root.innerHTML=heading('Đồng hành cùng bạn','Truy cập tài khoản','Quản lý tin tuyển dụng, hồ sơ ứng tuyển và thông tin nghề nghiệp của bạn.')+'<div class="auth-layout"><div class="panel"><div class="auth-icon" aria-hidden="true">↗</div><h2>Đăng nhập</h2><form id="login"><label>Email</label><input type="email" name="email" required autocomplete="email"><label>Mật khẩu</label><input type="password" name="password" required autocomplete="current-password" minlength="8"><button>Đăng nhập</button></form><div class="auth-separator"><span>hoặc</span></div><button id="googleLogin" type="button" class="google-signin"><span class="google-mark" aria-hidden="true">G</span><span>Đăng nhập bằng Google</span></button><p id="googleLoginStatus" class="small-note" role="status" aria-live="polite">'+(googleAuth.enabled?'Sử dụng tài khoản Google đã xác minh để đăng nhập.':'Đăng nhập Google sẽ hoạt động sau khi quản trị viên kích hoạt tại Supabase.')+'</p></div><div class="panel"><div class="auth-icon" aria-hidden="true">✦</div><h2>Tạo tài khoản</h2><form id="register"><label>Họ tên</label><input name="name" required maxlength="100"><label>Email</label><input type="email" name="email" required><label>Mật khẩu (ít nhất 8 ký tự)</label><input type="password" name="password" required minlength="8"><label>Số điện thoại (tùy chọn)</label><input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="22" placeholder="0912345678"><label>Ngày sinh (tùy chọn)</label><input name="birth_date" type="date" autocomplete="bday" min="1900-01-01"><p class="small-note">Thông tin này lưu trong hồ sơ riêng tư, không tự động chia sẻ cho nhà tuyển dụng.</p><label>Đăng ký với vai trò</label><select name="role"><option value="candidate">Ứng viên</option><option value="employer">Nhà tuyển dụng</option></select><button>Tạo tài khoản</button></form><p class="auth-help">Xác minh email để bảo vệ tài khoản và bắt đầu sử dụng dịch vụ.</p><form class="sub-form" id="resendConfirmation"><h3>Chưa nhận được email xác minh?</h3><label>Email đã đăng ký</label><input type="email" name="email" autocomplete="email" required><button type="submit">Gửi lại email xác minh</button><p id="resendStatus" role="status" aria-live="polite" class="muted"></p></form></div></div>';
q('#googleLogin').onclick=async()=>{
  const button=q('#googleLogin');
  const status=q('#googleLoginStatus');
  button.disabled=true;
  status.textContent='Đang kết nối với Google...';
  try{
    await googleAuth.signIn(db);
    if(googleAuth.enabled)status.textContent='Đang chuyển sang Google để xác minh tài khoản...';
  }catch(error){
    status.textContent=error.message||'Không thể bắt đầu đăng nhập Google.';
    fail(error);
    button.disabled=false;
  }
  if(!googleAuth.enabled)button.disabled=false;
};
q('#login').onsubmit=async ev=>{ev.preventDefault();const f=new FormData(ev.target);try{await request(db.auth.signInWithPassword({email:f.get('email'),password:f.get('password'),options:captcha.authOptions('login')}));note('Đăng nhập thành công');navigate('dashboard')}catch(ex){fail(ex)}finally{captcha.reset('login')}};
q('#register').onsubmit=async ev=>{ev.preventDefault();const f=new FormData(ev.target);try{const details=validateContactProfile({full_name:f.get('name'),phone:f.get('phone'),birth_date:f.get('birth_date')});await request(db.auth.signUp({email:f.get('email'),password:f.get('password'),options:{emailRedirectTo:window.location.origin+window.location.pathname,data:{...details,requested_role:f.get('role')},...captcha.authOptions('register')}}));note('Đăng ký thành công. Kiểm tra email để xác nhận.')}catch(ex){fail(ex)}finally{captcha.reset('register')}}
q('#resendConfirmation').onsubmit=async ev=>{ev.preventDefault();const btn=ev.target.querySelector('button');btn.disabled=true;const email=new FormData(ev.target).get('email');const status=q('#resendStatus');status.textContent='Đang yêu cầu gửi email...';try{await request(db.auth.resend({type:'signup',email:String(email).trim(),options:{emailRedirectTo:window.location.origin+window.location.pathname,...captcha.authOptions('resendConfirmation')}}));status.textContent='Nếu tài khoản đang chờ xác minh, hệ thống đã gửi email xác nhận. Kiểm tra Hộp thư đến và Spam.'}catch(ex){status.textContent='Không thể gửi lại email. Vui lòng kiểm tra cấu hình SMTP hoặc thử lại sau.';fail(ex)}finally{btn.disabled=false;captcha.reset('resendConfirmation')}};
// Chỉ hiển thị CAPTCHA khi đã cấu hình khóa công khai của trang và secret CAPTCHA phía Supabase.
// Khi được bật, authOptions() từ chối gửi yêu cầu nếu chưa có token tiện ích đã xác minh.
captcha.mount(['login','register','resendConfirmation']).catch(error=>note(error.message));}
async function dashboard(){if(!user){await account();return}if(profile?.role==='candidate')await candidate();else if(profile?.role==='employer')await employer();else if(profile?.role==='admin')await admin();else root.innerHTML='<p>Vai trò không hợp lệ.</p>'}
async function interviewInbox(){
 if(cfg.interviews!==true){root.innerHTML=heading('Thông báo','Chức năng đang nghiệm thu','Thông báo phỏng vấn chưa được kích hoạt.');return}
 if(!user){root.innerHTML=heading('Thông báo','Cần đăng nhập','Đăng nhập để xem thông báo riêng tư.')+'<a class="button" href="#account">Đăng nhập</a>';return}
 const owner=user.id,generation=navigationGeneration;
 const events=await request(db.from('interview_events').select('id,kind,created_at,read_at').eq('recipient_id',owner).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(100));
 if(generation!==navigationGeneration||user?.id!==owner||page!=='interviews')return;
 const labels={scheduled:'Có lịch phỏng vấn mới',rescheduled:'Lịch đã thay đổi',cancelled:'Lịch đã hủy',accepted:'Ứng viên xác nhận',declined:'Ứng viên từ chối',reschedule:'Ứng viên đề nghị đổi lịch'};
 root.innerHTML=heading('Trung tâm thông báo','Thông báo phỏng vấn','Chỉ hiển thị 100 sự kiện gần nhất của bạn; không gửi ra email hoặc Web Push.')+'<section class="panel"><div class="inline-actions"><label for="interviewFilter">Hiển thị</label><select id="interviewFilter"><option value="all">Tất cả</option><option value="unread">Chưa đọc</option></select><a href="#dashboard" class="button secondary">Xem lịch phỏng vấn</a><button type="button" id="refreshInterviewInbox" class="secondary">Làm mới</button></div><p id="inboxCount" role="status"></p><div id="inboxEvents" class="interview-inbox"></div></section>';
 const list=q('#inboxEvents'),filter=q('#interviewFilter');
 const current=()=>generation===navigationGeneration&&user?.id===owner&&page==='interviews'&&list.isConnected;
 function draw(){
  if(!current())return;
  const visible=events.filter(ev=>filter.value!=='unread'||!ev.read_at);
  q('#inboxCount').textContent=visible.length+' thông báo trong danh sách';
  list.innerHTML=visible.length?'<ul>'+visible.map(ev=>'<li><div><strong>'+e(labels[ev.kind]||'Cập nhật lịch')+'</strong><span>'+e(new Date(ev.created_at).toLocaleString('vi-VN'))+'</span></div>'+(ev.read_at?'<span>Đã đọc</span>':'<button type="button" class="secondary" data-read-event="'+e(ev.id)+'">Đánh dấu đã đọc</button>')+'</li>').join('')+'</ul>':'<p>Không có thông báo phù hợp.</p>';
  list.querySelectorAll('[data-read-event]').forEach(btn=>btn.onclick=async()=>{
   if(!current()||btn.disabled)return;btn.disabled=true;
   try{const ok=await request(db.rpc('mark_interview_event_read',{p_event:btn.dataset.readEvent}));if(!current())return;if(ok!==true){note('Thông báo đã thay đổi. Hãy tải lại trang.');return}const ev=events.find(x=>x.id===btn.dataset.readEvent);if(ev)ev.read_at=new Date().toISOString();draw();note('Đã đánh dấu đọc')}catch(err){if(current())fail(err)}finally{btn.disabled=false}
  });
 }
 filter.onchange=draw;q('#refreshInterviewInbox').onclick=()=>{if(current())navigate('interviews')};draw();
}
async function renderInterviewPanel(apps,employerMode){
 if(cfg.interviews!==true||!apps.length)return;
 const owner=user?.id,generation=navigationGeneration,role=profile?.role,anchor=document.createElement('section');anchor.className='panel interview-panel';anchor.innerHTML='<h2>Lịch phỏng vấn đồng bộ</h2><p role="status">Đang tải lịch…</p>';root.append(anchor);
 const current=()=>generation===navigationGeneration&&user?.id===owner&&profile?.role===role&&anchor.isConnected;
 const labels={accepted:'Đã xác nhận',declined:'Từ chối',reschedule:'Đề nghị đổi lịch'};
 try{
 const ids=apps.map(x=>x.id).slice(0,100);
 const [rows,responses,events]=await Promise.all([
 request(db.from('application_interviews').select('application_id,starts_at,duration_minutes,status,revision').in('application_id',ids)),
 request(db.from('interview_responses').select('application_id,revision,response').in('application_id',ids)),
 request(db.from('interview_events').select('id,application_id,kind,created_at').eq('recipient_id',owner).in('application_id',ids).order('created_at',{ascending:false}).limit(20))]);
 if(!current())return;
 const eventLabels={scheduled:'Có lịch phỏng vấn mới',rescheduled:'Lịch đã thay đổi',cancelled:'Lịch đã hủy',accepted:'Ứng viên xác nhận',declined:'Ứng viên từ chối',reschedule:'Ứng viên đề nghị đổi lịch'};
 const inbox='<section class="interview-inbox" aria-label="Thông báo phỏng vấn"><h3>Thông báo phỏng vấn gần đây</h3><p><a href="#interviews">Mở trung tâm thông báo →</a></p>'+(events.length?'<ul>'+events.map(ev=>'<li><strong>'+e(eventLabels[ev.kind]||'Cập nhật lịch')+'</strong><span>'+e(new Date(ev.created_at).toLocaleString('vi-VN'))+'</span></li>').join('')+'</ul>':'<p class="muted">Chưa có thông báo.</p>')+'<p class="small-note">20 sự kiện gần nhất trong các hồ sơ đang hiển thị; không gửi email hoặc Web Push.</p></section>';
 anchor.innerHTML='<h2>Lịch phỏng vấn đồng bộ</h2>'+inbox+apps.slice(0,100).filter(x=>!employerMode||x.status==='shortlisted'||rows.some(r=>r.application_id===x.id)).map(x=>{
 const row=rows.find(r=>r.application_id===x.id),response=responses.find(r=>r.application_id===x.id&&r.revision===row?.revision);
 const actionable=row?.status==='scheduled'&&new Date(row.starts_at)>new Date();
 return '<article class="panel interview-card"><strong>'+e(employerMode?x.full_name:x.jobs?.title)+'</strong><p>'+e(row?new Date(row.starts_at).toLocaleString('vi-VN')+' · '+row.duration_minutes+' phút · '+(row.status==='cancelled'?'Đã hủy':'Đã hẹn'):'Chưa có lịch')+'</p>'+
 (row?'<p class="small-note" role="status">'+e(row.status==='cancelled'?'Lịch đã hủy. Không cần phản hồi.':'Phản hồi: '+(labels[response?.response]||'Chưa phản hồi'))+'</p>':'')+
 (employerMode?'<form data-interview="'+e(x.id)+'"><label>Giờ phỏng vấn (giờ thiết bị)<input name="start" type="datetime-local" required></label><label>Thời lượng (phút)<input name="minutes" type="number" min="15" max="240" value="30" required></label><button>Lưu lịch</button></form>'+(actionable?'<button type="button" class="secondary" data-cancel-interview="'+e(x.id)+'">Hủy lịch</button>':''):
 actionable?'<form data-response="'+e(x.id)+'"><label>Phản hồi lịch<select name="response"><option value="accepted">Xác nhận tham dự</option><option value="reschedule">Đề nghị đổi lịch</option><option value="declined">Từ chối</option></select></label><button>Lưu phản hồi</button></form>':'')+'</article>'}).join('');
 anchor.querySelectorAll('[data-interview]').forEach(form=>form.onsubmit=async ev=>{ev.preventDefault();const f=new FormData(form),btn=form.querySelector('button');if(!current())return;let values;try{values=validateInterviewSchedule({start:f.get('start'),durationMinutes:f.get('minutes')})}catch(error){note(error.message);return}btn.disabled=true;try{const previous=rows.find(r=>r.application_id===form.dataset.interview);const query=previous?db.from('application_interviews').update(values).eq('application_id',form.dataset.interview).eq('revision',previous.revision):db.from('application_interviews').insert({application_id:form.dataset.interview,...values});await request(query.select('application_id').single());if(current()){note('Đã lưu lịch phỏng vấn');await navigate('dashboard')}}catch(err){if(current()){if(isInterviewRevisionConflict(err)){note('Lịch vừa được người khác cập nhật. Đang tải lại dữ liệu mới nhất.');await navigate('dashboard')}else fail(err)}}finally{btn.disabled=false}});
 anchor.querySelectorAll('[data-cancel-interview]').forEach(btn=>btn.onclick=async()=>{
 const row=rows.find(r=>r.application_id===btn.dataset.cancelInterview);
 if(!current()||!row||row.status!=='scheduled'||!window.confirm('Hủy lịch phỏng vấn này?'))return;
 btn.disabled=true;
 try{await request(db.from('application_interviews').update({status:'cancelled'}).eq('application_id',row.application_id).eq('revision',row.revision).select('application_id').single());if(current()){note('Đã hủy lịch; ứng viên sẽ thấy trạng thái mới trong bảng điều khiển');await navigate('dashboard')}}catch(err){if(current()){if(isInterviewRevisionConflict(err)){note('Lịch vừa thay đổi. Đang tải lại dữ liệu mới nhất.');await navigate('dashboard')}else fail(err)}}finally{btn.disabled=false}
 });
 anchor.querySelectorAll('[data-response]').forEach(form=>form.onsubmit=async ev=>{ev.preventDefault();const row=rows.find(r=>r.application_id===form.dataset.response),response=new FormData(form).get('response'),btn=form.querySelector('button');if(!current()||!row||!INTERVIEW_RESPONSES.includes(response))return;btn.disabled=true;try{const existing=responses.find(r=>r.application_id===row.application_id&&r.revision===row.revision);const query=existing?db.from('interview_responses').update({response}).eq('application_id',row.application_id).eq('revision',row.revision):db.from('interview_responses').insert({application_id:row.application_id,revision:row.revision,response});await request(query.select('application_id').single());if(current()){note('Đã lưu phản hồi');await navigate('dashboard')}}catch(err){if(current()){if(isInterviewRevisionConflict(err)){note('Lịch vừa thay đổi. Đang tải lại dữ liệu mới nhất.');await navigate('dashboard')}else fail(err)}}finally{btn.disabled=false}});
 }catch(err){if(current()){anchor.replaceChildren();const title=document.createElement('h2');title.textContent='Lịch phỏng vấn đồng bộ';const msg=document.createElement('p');msg.textContent='Chưa thể tải lịch phỏng vấn.';anchor.append(title,msg)}}
}
async function candidate(){const generation=navigationGeneration,owner=user.id;let apps=await request(db.from('applications').select('id,status,created_at,job_id,jobs(title,companies(name))').eq('candidate_id',owner).order('created_at',{ascending:false}));if(generation!==navigationGeneration||user?.id!==owner||profile?.role!=='candidate')return;root.innerHTML=heading('Dành cho ứng viên','Hồ sơ ứng tuyển của tôi','Theo dõi tiến trình xét tuyển và cơ hội nghề nghiệp của bạn.')+'<div class="stats-grid">'+statCard('Hồ sơ đã gửi',apps.length,'Tổng hồ sơ ứng tuyển')+statCard('Đang xem xét',apps.filter(a=>a.status==='reviewing').length,'Doanh nghiệp đang đánh giá')+statCard('Vào vòng tiếp theo',apps.filter(a=>a.status==='shortlisted').length,'Các hồ sơ được chọn')+'</div><div class="candidate-shortcuts"><a href="#saved" class="shortcut-card">♡ <strong>Việc làm đã lưu</strong><span>Xem các cơ hội bạn quan tâm →</span></a><a href="#jobs" class="shortcut-card">⌕ <strong>Tìm việc mới</strong><span>Khám phá công việc tại Hưng Yên →</span></a><a href="#cv" class="shortcut-card">▤ <strong>Quản lý CV</strong><span>Tải lên và sử dụng CV cá nhân →</span></a><a href="#alerts" class="shortcut-card">♧ <strong>Thông báo việc làm</strong><span>Thiết lập nghề nghiệp bạn quan tâm →</span></a></div><div class="panel"><h2 id="candidate-history-heading">Lịch sử ứng tuyển</h2>'+(apps.length?'<div class="table-wrap" role="region" aria-labelledby="candidate-history-heading" tabindex="0"><table aria-labelledby="candidate-history-heading"><thead><tr><th scope="col">Công việc</th><th scope="col">Doanh nghiệp</th><th scope="col">Ngày nộp</th><th scope="col">Trạng thái</th></tr></thead><tbody>'+apps.map(a=>'<tr><td>'+e(a.jobs?.title)+'</td><td>'+e(a.jobs?.companies?.name)+'</td><td>'+new Date(a.created_at).toLocaleDateString('vi-VN')+'</td><td>'+badge(a.status)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty-state"><strong>Chưa có hồ sơ</strong><p>Khi bạn ứng tuyển một công việc, tiến trình xét tuyển sẽ hiển thị tại đây.</p></div>')+'</div><button onclick="location.hash=\'jobs\'">Xem việc làm</button>';await renderInterviewPanel(apps,false)}
async function apply(jobId){if(!user){note('Vui lòng đăng nhập để ứng tuyển');navigate('account');return}if(profile?.role!=='candidate'){note('Chỉ tài khoản ứng viên có thể nộp hồ sơ');return}
const owner=user.id,generation=navigationGeneration;const current=()=>user?.id===owner&&profile?.role==='candidate'&&generation===navigationGeneration;
const myDocs=await request(db.from('candidate_documents').select('file_path,original_name').eq('user_id',owner).order('created_at',{ascending:false}).limit(50));
if(!current())return;
root.innerHTML=heading('Nộp hồ sơ trực tuyến','Ứng tuyển công việc','Gửi thông tin giới thiệu và CV PDF đến nhà tuyển dụng một cách an toàn.')+'<div class="panel"><h2>Thông tin ứng tuyển</h2><form id="applyForm"><label>Thư giới thiệu</label><textarea name="cover" maxlength="5000" required placeholder="Giới thiệu kinh nghiệm và lý do ứng tuyển"></textarea><label for="reuseCV">Sử dụng CV trong thư viện</label><select id="reuseCV" name="reuseCV"><option value="">Không sử dụng CV đã lưu</option>'+myDocs.map(d=>'<option value="'+e(d.file_path)+'">'+e(d.original_name)+'</option>').join('')+'</select>'+'<label>CV PDF (tối đa 5MB, tùy chọn)</label><input id="candidateCVFile" type="file" name="cv" accept="application/pdf,.pdf" aria-describedby="cvFileHint"><div class="cv-file-hint" id="cvFileHint" role="status">Chọn tệp PDF nếu bạn muốn gửi CV kèm hồ sơ.</div><button>Gửi hồ sơ</button></form></div>';
q('#candidateCVFile').onchange=ev=>{const file=ev.target.files?.[0];q('#cvFileHint').textContent=file?file.name+' · '+(file.size/1024/1024).toFixed(2)+' MB':'Chưa chọn tệp CV'};
q('#applyForm').onsubmit=async ev=>{ev.preventDefault();const form=ev.currentTarget,btn=form.querySelector('button');if(!current()||!form.isConnected||btn.disabled)return;const active=()=>current()&&form.isConnected;btn.disabled=true;btn.textContent='Đang gửi hồ sơ...';let filePath=null,uploadedPath=null,applicationCreated=false;try{const f=new FormData(form),file=f.get('cv');const existing=await request(db.from('applications').select('id').eq('candidate_id',owner).eq('job_id',jobId).limit(1));if(!active())return;if(existing.length)throw Error('Bạn đã ứng tuyển công việc này. Hãy xem trạng thái trong Bảng điều khiển.');if(file?.name){await validateCvPdf(file);if(!active())return;filePath=owner+'/'+crypto.randomUUID()+'.pdf';await request(db.storage.from('candidate-cvs').upload(filePath,file,{contentType:'application/pdf',upsert:false}));uploadedPath=filePath}else if(f.get('reuseCV')){const candidateFile=String(f.get('reuseCV'));const found=myDocs.find(d=>d.file_path===candidateFile);if(!found)throw Error('CV đã chọn không hợp lệ');filePath=candidateFile}if(!active())return;await request(db.from('applications').insert({candidate_id:owner,job_id:jobId,cover_letter:f.get('cover').trim(),cv_path:filePath}));applicationCreated=true;if(uploadedPath&&active()){try{await request(db.from('candidate_documents').insert({user_id:owner,file_path:uploadedPath,original_name:file.name.slice(0,180),file_size:file.size}))}catch(error){console.warn('Không thể lập chỉ mục CV vừa tải lên thư viện',error.code)}}if(active()){note('Đã gửi hồ sơ thành công');navigate('dashboard')}}catch(ex){// Không xóa CV khi kết quả ghi hồ sơ chưa xác định; cần đối soát phía máy chủ.
if(uploadedPath&&!applicationCreated)console.warn('CV upload requires reconciliation');if(active())fail(ex)}finally{if(active()){btn.disabled=false;btn.textContent='Gửi hồ sơ'}}}}
async function employer(){const generation=navigationGeneration,owner=user.id;const current=()=>generation===navigationGeneration&&user?.id===owner&&profile?.role==='employer';let companies=await request(db.from('companies').select('*').eq('owner_id',owner));if(!current())return;let company=companies[0];if(!company){root.innerHTML=heading('Dành cho doanh nghiệp','Đăng ký doanh nghiệp','Tạo hồ sơ doanh nghiệp để bắt đầu quy trình đăng tuyển chuyên nghiệp.')+'<div class="panel"><h2>Thông tin doanh nghiệp</h2><p class="muted">Doanh nghiệp cần được quản trị viên xác minh trước khi đăng tuyển.</p><form id="companyForm"><label>Tên doanh nghiệp</label><input name="name" minlength="2" required maxlength="150"><label>Khu vực</label><input name="location" value="Hưng Yên" required><label>Giới thiệu</label><textarea name="description"></textarea><button>Gửi xét duyệt</button></form></div>';q('#companyForm').onsubmit=async ev=>{ev.preventDefault();const form=ev.currentTarget,btn=form.querySelector('button');if(!current()||!form.isConnected||btn.disabled)return;btn.disabled=true;const f=new FormData(form);try{await request(db.from('companies').insert({owner_id:owner,name:f.get('name').trim(),location:f.get('location').trim(),description:f.get('description').trim()}));if(!current()||!form.isConnected)return;note('Đã gửi hồ sơ doanh nghiệp');navigate('dashboard')}catch(ex){if(current()&&form.isConnected)fail(ex)}finally{if(current()&&form.isConnected)btn.disabled=false}};return}
let jobs=await request(db.from('jobs').select('*').eq('company_id',company.id).order('created_at',{ascending:false}));if(!current())return;let apps=jobs.length?await request(db.rpc('employer_applications')):[];if(!current())return;
const companyProfileForm='<section class="panel"><h2>Thông tin doanh nghiệp công khai</h2>'+
 '<p class="muted">Bạn có thể bổ sung lĩnh vực, quy mô, website và phúc lợi. Với doanh nghiệp đã duyệt, việc đổi địa chỉ và phần giới thiệu cần Admin xem xét.</p>'+
 '<form id="employerProfileForm"><div class="form-row"><div><label for="employerIndustry">Lĩnh vực hoạt động</label><input id="employerIndustry" name="industry" maxlength="120" value="'+e(company.industry||'')+'" placeholder="Ví dụ: Sản xuất"></div>'+
 '<div><label for="employerSize">Quy mô công ty</label><input id="employerSize" name="company_size" maxlength="60" value="'+e(company.company_size||'')+'" placeholder="Ví dụ: 50–200 nhân viên"></div></div>'+
 '<div class="form-row"><div><label for="employerFounded">Năm thành lập</label><input id="employerFounded" name="founded_year" type="number" min="1800" max="2100" value="'+e(company.founded_year??'')+'"></div>'+
 '<div><label for="employerWebsite">Website (HTTPS)</label><input id="employerWebsite" name="website" type="url" maxlength="240" placeholder="https://doanhnghiep.vn" value="'+e(company.website||'')+'"></div></div>'+
 '<label for="employerLocation">Địa điểm doanh nghiệp</label><input id="employerLocation" name="location" maxlength="200" required '+(company.status==='approved'?'readonly':'')+' value="'+e(company.location||'')+'">'+
 '<label for="employerDescription">Giới thiệu doanh nghiệp</label><textarea id="employerDescription" name="description" maxlength="5000" '+(company.status==='approved'?'readonly':'')+'>'+e(company.description||'')+'</textarea>'+
 '<label for="employerBenefits">Phúc lợi và môi trường làm việc</label><textarea id="employerBenefits" name="benefits" maxlength="2500">'+e(company.benefits||'')+'</textarea>'+
 '<button type="submit">Lưu thông tin doanh nghiệp</button></form></section>';
const applicantJobTitles=new Map(jobs.map(job=>[job.id,job.title]));
 root.innerHTML=heading('Không gian nhà tuyển dụng','Bảng điều khiển tuyển dụng','Đăng tin, quản lý doanh nghiệp và theo dõi các ứng viên đang quan tâm.')+'<div class="stats-grid">'+statCard('Tin tuyển dụng',jobs.length,'Tổng vị trí đã tạo')+statCard('Đang tuyển',jobs.filter(j=>j.status==='published').length,'Tin đã được duyệt')+statCard('Hồ sơ ứng tuyển',apps.length,'Ứng viên gửi hồ sơ')+'</div><div class="panel"><h2>'+e(company.name)+'</h2><p>Trạng thái xác minh: '+badge(company.status)+'</p>'+(company.status==='approved'?'<a class="text-link" href="#company/'+e(company.id)+'">Xem hồ sơ doanh nghiệp công khai →</a>':'')+(company.status!=='approved'?'<p class="muted">Đang chờ quản trị viên duyệt. Chưa thể đăng tin mới.</p>':'')+'</div>'+companyProfileForm+'<section class="panel"><h2>Lịch phỏng vấn cá nhân</h2><p class="muted">Tạo sự kiện lịch trên thiết bị. Không gửi lời mời hay lưu lịch vào máy chủ; không nhập thông tin ứng viên.</p><form id="interviewCalendar"><div class="form-row"><div><label for="interviewStart">Ngày và giờ (giờ trên thiết bị)</label><input id="interviewStart" type="datetime-local" required></div><div><label for="interviewMinutes">Thời lượng (phút)</label><input id="interviewMinutes" type="number" min="15" max="240" step="15" value="30" required></div></div><button type="submit">Tải lịch phỏng vấn (.ics)</button></form></section>'+(company.status==='approved'?'<div class="panel"><h2>Đăng tin tuyển dụng</h2><form id="jobForm"><label for="jobTitle">Tên vị trí</label><input id="jobTitle" name="title" required minlength="5" maxlength="180"><label for="jobIndustry">Ngành nghề</label><input id="jobIndustry" name="industry" required maxlength="120"><label for="jobLocation">Khu vực</label><input id="jobLocation" name="location" required maxlength="150" value="Hưng Yên"><div class="form-row"><div><label>Lương từ (triệu)</label><input type="number" name="min" min="0"></div><div><label>Lương đến (triệu)</label><input type="number" name="max" min="0"></div></div><label for="jobDescription">Mô tả</label><textarea id="jobDescription" name="description" required maxlength="10000"></textarea><label for="jobRequirements">Yêu cầu</label><textarea id="jobRequirements" name="requirements" maxlength="5000"></textarea><p class="small-note">Không yêu cầu ứng viên chuyển tiền, cung cấp mật khẩu hoặc OTP. Tin sẽ được kiểm duyệt.</p><button>Gửi duyệt tin</button></form></div>':'')+'<div class="panel"><h2>Tin tuyển dụng của tôi</h2>'+(jobs.length?'<div class="table-wrap"><table><tr><th>Tiêu đề</th><th>Khu vực</th><th>Trạng thái</th><th>Hành động</th></tr>'+jobs.map(j=>'<tr><td>'+e(j.title)+'</td><td>'+e(j.location)+'</td><td>'+badge(j.status)+'</td><td>'+(j.status==='published'?'<button data-close="'+e(j.id)+'">Đóng tin</button>':'')+'</td></tr>').join('')+'</table></div>':'<div class="empty-state"><strong>Chưa có tin tuyển dụng</strong><p>Hãy đăng vị trí đầu tiên để tiếp cận ứng viên.</p></div>')+'</div><div class="panel"><h2>Hồ sơ nhận được</h2>'+(apps.length?'<div class="applicant-toolbar"><div><label for="applicantSearch">Tìm ứng viên hoặc vị trí</label><input id="applicantSearch" type="search" placeholder="Tên ứng viên, vị trí tuyển dụng..."></div><div><label for="applicantFilter">Trạng thái xét tuyển</label><select id="applicantFilter"><option value="">Tất cả hồ sơ</option><option value="submitted">Đã nộp</option><option value="reviewing">Đang xem xét</option><option value="shortlisted">Vào vòng tiếp theo</option><option value="hired">Đã tuyển</option><option value="rejected">Không phù hợp</option></select></div><span id="applicantCount" class="result-count" role="status"></span><button type="button" id="resetApplicantFilters" class="secondary">Đặt lại bộ lọc</button></div>'+'<div class="table-wrap"><table><tr><th>Ứng viên</th><th>Vị trí</th><th>Thư giới thiệu</th><th>CV</th><th>Trạng thái</th></tr>'+apps.map(a=>'<tr data-app-row="'+e(a.id)+'"><td>'+e(a.full_name)+'</td><td>'+e(applicantJobTitles.get(a.job_id))+'</td><td>'+e(a.cover_letter)+'</td><td>'+(a.cv_path?'<button data-cv="'+e(a.cv_path)+'">Xem CV</button>':'—')+'</td><td><select data-status="'+e(a.id)+'" data-saved="'+e(a.status)+'" aria-label="Trạng thái hồ sơ">'+['submitted','reviewing','shortlisted','rejected','hired'].map(x=>'<option value="'+x+'" '+(x===a.status?'selected':'')+'>'+e(statusLabels[x]||x)+'</option>').join('')+'</select></td></tr>').join('')+'</table></div>':'<div class="empty-state"><strong>Chưa có hồ sơ ứng tuyển</strong><p>Hồ sơ của ứng viên sẽ xuất hiện ở đây khi họ nộp đơn.</p></div>')+'</div>';
await renderInterviewPanel(apps,true);if(!current())return;
if(q('#interviewCalendar'))q('#interviewCalendar').onsubmit=ev=>{
 ev.preventDefault();if(!current()||!ev.currentTarget.isConnected)return;
 const start=new Date(q('#interviewStart').value),minutes=Number(q('#interviewMinutes').value);
 if(!Number.isFinite(start.getTime())||start.getTime()<=Date.now()||!Number.isInteger(minutes)||minutes<15||minutes>240){note('Chọn lịch tương lai và thời lượng hợp lệ');return}
 const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const end=new Date(start.getTime()+minutes*60000);
 const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hung Yen Jobs//Lich phong van//VI','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@hyjobs','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:Phỏng vấn tuyển dụng','CLASS:PRIVATE','END:VEVENT','END:VCALENDAR',''].join('\r\n');
 const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='lich-phong-van.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);note('Đã tạo tệp lịch; mở tệp để thêm vào ứng dụng lịch.');
};
if(q('#employerProfileForm'))q('#employerProfileForm').onsubmit=async ev=>{
 ev.preventDefault();const form=ev.currentTarget,btn=form.querySelector('button');if(!current()||!form.isConnected||btn.disabled)return;const data=new FormData(form);
 const website=String(data.get('website')||'').trim();
 if(website&&!/^https:\/\/[a-z0-9][^\s]*$/i.test(website)){note('Website phải bắt đầu bằng https://');return}
 const founded=data.get('founded_year')?Number(data.get('founded_year')):null;
 btn.disabled=true;
 try{
   const changes={industry:String(data.get('industry')||'').trim(),company_size:String(data.get('company_size')||'').trim(),
     founded_year:founded,website,benefits:String(data.get('benefits')||'').trim()};
   if(company.status!=='approved'){
      changes.location=String(data.get('location')||'').trim();
      changes.description=String(data.get('description')||'').trim();
   }
   await request(db.from('companies').update(changes).eq('id',company.id).eq('owner_id',owner).select('id').single());
   if(!current()||!form.isConnected)return;
   note('Đã cập nhật hồ sơ doanh nghiệp');await navigate('dashboard');
 }catch(error){if(current()&&form.isConnected)fail(error)}finally{if(current()&&form.isConnected)btn.disabled=false}
};
if(q('#jobForm'))q('#jobForm').onsubmit=async ev=>{ev.preventDefault();const form=ev.currentTarget,btn=form.querySelector('button');if(!current()||!form.isConnected||btn.disabled)return;btn.disabled=true;let f=new FormData(form);try{if(String(f.get('title')).trim().length<5||!String(f.get('description')).trim())throw Error('Vui lòng nhập tiêu đề và mô tả hợp lệ');const min=f.get('min')===''?null:Number(f.get('min')),max=f.get('max')===''?null:Number(f.get('max'));if(min!==null&&max!==null&&max<min)throw Error('Khoảng lương không hợp lệ');await request(db.from('jobs').insert({company_id:company.id,title:f.get('title').trim(),industry:f.get('industry').trim(),location:f.get('location').trim(),description:f.get('description').trim(),requirements:f.get('requirements').trim(),salary_min:min,salary_max:max,status:'pending'}));if(current()&&form.isConnected){note('Tin đã gửi quản trị viên duyệt');navigate('dashboard')}}catch(ex){if(current()&&form.isConnected)fail(ex)}finally{if(current()&&form.isConnected)btn.disabled=false}};
root.querySelectorAll('[data-close]').forEach(b=>b.onclick=async()=>{if(!current()||!b.isConnected||b.disabled)return;b.disabled=true;try{await request(db.from('jobs').update({status:'closed'}).eq('id',b.dataset.close).eq('company_id',company.id).select('id,status').single());if(current()&&b.isConnected)navigate('dashboard')}catch(ex){if(current()&&b.isConnected)fail(ex)}finally{if(current()&&b.isConnected)b.disabled=false}});
root.querySelectorAll('[data-status]').forEach(s=>s.onchange=async()=>{if(!current()||!s.isConnected||s.disabled)return;const previous=s.dataset.saved,requested=s.value;s.disabled=true;try{const updated=await request(db.from('applications').update({status:requested}).eq('id',s.dataset.status).select('id,status').single());if(!current()||!s.isConnected)return;s.dataset.saved=updated.status;const record=applicantRecordsById.get(s.dataset.status);if(record)record.status=updated.status;drawApplicants();note('Đã cập nhật trạng thái: '+(statusLabels[updated.status]||updated.status))}catch(ex){if(current()&&s.isConnected){s.value=previous;fail(ex)}}finally{if(current()&&s.isConnected)s.disabled=false}});
root.querySelectorAll('[data-cv]').forEach(b=>b.onclick=async()=>{const viewer=window.open('about:blank','_blank');if(!viewer){note('Trình duyệt đã chặn cửa sổ xem CV. Hãy cho phép mở cửa sổ bật lên rồi thử lại.');return}viewer.opener=null;try{const path=b.dataset.cv;if(!path||!apps.some(item=>item.cv_path===path))throw Error('CV không thuộc danh sách hồ sơ được cấp quyền.');const {data,error}=await db.storage.from('candidate-cvs').createSignedUrl(path,60);if(error||!data?.signedUrl)throw error||Error('Không thể mở CV');viewer.location.replace(data.signedUrl)}catch(ex){viewer.close();fail(ex)}});
// Chỉ lập chỉ mục tên và vị trí trong phiên dashboard hiện tại.
const applicantRecordsById=new Map(apps.map(app=>[app.id,app]));
const applicantSearchIndex=new Map(apps.map(app=>[app.id,normalizeJobSearch([app.full_name,applicantJobTitles.get(app.job_id)].join(' '))]));
const applicantRows=new Map(Array.from(root.querySelectorAll('[data-app-row]'),row=>[row.dataset.appRow,row]));
function drawApplicants(){
  if(!current()||!q('#applicantSearch'))return;
  const keywords=normalizeJobSearch(q('#applicantSearch').value).split(' ').filter(Boolean),status=q('#applicantFilter').value;
  let shown=0;
  for(const app of apps){
    const searchable=applicantSearchIndex.get(app.id)||'';
    const match=(!status||app.status===status)&&keywords.every(word=>searchable.includes(word));
    const row=applicantRows.get(String(app.id));
    if(row)row.hidden=!match;
    if(match)shown++;
  }
  q('#applicantCount').textContent=shown+' / '+apps.length+' hồ sơ'+(shown===0?' — Không tìm thấy hồ sơ phù hợp.':'');
}
if(q('#applicantSearch')){q('#applicantSearch').oninput=drawApplicants;q('#applicantFilter').onchange=drawApplicants;q('#resetApplicantFilters').onclick=()=>{if(!current())return;q('#applicantSearch').value='';q('#applicantFilter').value='';drawApplicants();q('#applicantSearch').focus()};drawApplicants()}
}
async function adminReview(){
 if(!user||profile?.role!=='admin'){root.innerHTML=heading('Kiểm duyệt','Không có quyền truy cập','Chỉ quản trị viên được xem tín hiệu kiểm duyệt.');return}
 if(cfg.reviewSignals!==true){root.innerHTML=heading('Kiểm duyệt','Chức năng đang nghiệm thu','Tín hiệu kiểm duyệt chưa được kích hoạt.');return}
 const owner=user.id,generation=navigationGeneration;
 const current=()=>generation===navigationGeneration&&user?.id===owner&&profile?.role==='admin'&&page==='admin-review';
 const items=await request(db.rpc('admin_job_review_signals',{p_limit:100}));
 if(!current())return;
 if(!Array.isArray(items)||items.length>100)throw Error('Danh sách kiểm duyệt không hợp lệ');
 const labels={advance_payment:'Yêu cầu thanh toán trước',credential_request:'Yêu cầu thông tin đăng nhập'};
 root.innerHTML=heading('Trung tâm quản trị','Tín hiệu kiểm duyệt tuyển dụng','Tín hiệu từ khóa có thể nhầm lẫn. Cần kiểm tra nội dung và ngữ cảnh trước khi quyết định.')+'<section class="panel"><div class="inline-actions"><label for="reviewSignal">Loại tín hiệu</label><select id="reviewSignal"><option value="">Tất cả</option><option value="advance_payment">Thanh toán trước</option><option value="credential_request">Thông tin đăng nhập</option></select><label for="reviewState">Trạng thái xem xét</label><select id="reviewState"><option value="all">Tất cả</option><option value="pending">Chưa xem xét</option><option value="reviewed">Đã xem xét</option></select><a class="button secondary" href="#dashboard">Về xét duyệt tin</a></div><p id="reviewCount" role="status"></p><div id="reviewItems"></div><p class="small-note">Tối đa 100 tin có tín hiệu gần nhất. Không tự động khóa tài khoản, từ chối hoặc xuất bản tin.</p></section>';
 const filter=q('#reviewSignal'),state=q('#reviewState'),list=q('#reviewItems');
 function draw(){
  if(!current()||!list.isConnected)return;
  const visible=items.filter(x=>Array.isArray(x.signals)&&(!filter.value||x.signals.includes(filter.value))&&(state.value==='all'||(state.value==='reviewed'?Boolean(x.reviewed_at):!x.reviewed_at)));
  q('#reviewCount').textContent=visible.length+' tin cần xem xét';
  list.innerHTML=visible.length?visible.map(x=>'<article class="review-signal-card"><h3>'+e(x.title)+'</h3><p>'+e(x.company_name)+' · '+e(statusLabels[x.job_status]||x.job_status)+'</p><ul>'+x.signals.filter(k=>Object.hasOwn(labels,k)).map(k=>'<li>'+e(labels[k])+'</li>').join('')+'</ul><p class="small-note">Mã tin: '+e(x.job_id)+'</p>'+(x.reviewed_at?'<p>Đã xem xét · '+e(new Date(x.reviewed_at).toLocaleString('vi-VN'))+'</p>':x.revision?'<button type="button" class="secondary" data-review-ack="'+e(x.job_id)+'">Ghi nhận đã xem xét</button>':'')+'</article>').join(''):'<p>Không có tín hiệu phù hợp.</p>';
  list.querySelectorAll('[data-review-ack]').forEach(btn=>btn.onclick=async()=>{
   if(!current()||!list.isConnected||btn.disabled)return;
   const item=items.find(x=>x.job_id===btn.dataset.reviewAck);
   if(!item?.revision||!window.confirm('Ghi nhận đã xem xét tín hiệu? Thao tác này không phê duyệt hay từ chối tin.'))return;
   btn.disabled=true;
   try{const ok=await request(db.rpc('admin_ack_job_review',{p_job:item.job_id,p_revision:item.revision}));if(!current()||!list.isConnected)return;if(ok!==true){note('Tín hiệu đã thay đổi. Hãy tải lại trang.');return}await navigate('admin-review')}catch(err){if(current()&&list.isConnected)fail(err)}finally{btn.disabled=false}
  });
 }
 filter.onchange=draw;state.onchange=draw;draw();
}
async function admin(){
  const owner=user?.id,generation=navigationGeneration;
  const current=()=>Boolean(owner)&&generation===navigationGeneration&&user?.id===owner&&profile?.role==='admin'&&page==='dashboard';
  if(!current())return;
  // Các chính sách hiện tại chỉ cho phép quản trị viên thực hiện kiểm duyệt đầy đủ.
  const companies=await request(db.from('companies').select('*').order('created_at',{ascending:false}).limit(100));
  if(!current())return;
  const jobs=await request(db.from('jobs').select('*,companies(name,status)').order('created_at',{ascending:false}).limit(100));
  if(!current())return;
  // RLS vẫn áp dụng: chỉ yêu cầu số đếm, không tải toàn bộ dữ liệu.
  const countRows=async(table,status,range)=>{
    let query=db.from(table).select('id',{count:'exact',head:true});
    if(status)query=query.eq('status',status);
    if(range)query=query.gte('created_at',range[0]).lt('created_at',range[1]);
    const {count,error}=await query;
    if(error)throw error;
    if(!Number.isSafeInteger(count)||count<0)throw Error('Không thể xác minh thống kê');
    return count;
  };
  const [totalCompanies,companyPending,jobPending,jobPublished,totalJobs]=await Promise.all([
    countRows('companies'),countRows('companies','pending'),countRows('jobs','pending'),countRows('jobs','published'),countRows('jobs')
  ]);
  if(!current())return;
  const stages=[['submitted','Đã nộp'],['reviewing','Đang xem xét'],['shortlisted','Vào vòng tiếp theo'],['hired','Đã tuyển'],['rejected','Không phù hợp']];
  const [applicationTotal,...stageCounts]=await Promise.all([countRows('applications'),...stages.map(([status])=>countRows('applications',status))]);
  if(!current())return;
  // Ba khoảng 7 ngày theo UTC, chỉ đếm hồ sơ, không tải dữ liệu cá nhân.
  const endDay=new Date();endDay.setUTCHours(0,0,0,0);
  const windows=Array.from({length:3},(_,i)=>[new Date(endDay.getTime()-(3-i)*7*86400000),new Date(endDay.getTime()-(2-i)*7*86400000)]);
  const activity=await Promise.all(windows.map(([start,end])=>countRows('applications',null,[start.toISOString(),end.toISOString()])));
  if(!current())return;
  const dateFmt=new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',timeZone:'UTC'}),peak=Math.max(1,...activity);
  const monthStart=new Date(Date.UTC(endDay.getUTCFullYear(),endDay.getUTCMonth(),1));
  const yesterday=new Date(endDay.getTime()-86400000),weekStart=new Date(endDay.getTime()-7*86400000),previousMonth=new Date(Date.UTC(endDay.getUTCFullYear(),endDay.getUTCMonth()-1,1));
  const periods=[['Hôm qua',yesterday,endDay],['7 ngày hoàn tất',weekStart,endDay],['Tháng trước',previousMonth,monthStart]];
  const periodCounts=await Promise.all(periods.map(([,start,end])=>countRows('applications',null,[start.toISOString(),end.toISOString()])));
  if(!current())return;
  const reports='<section class="panel" aria-label="Báo cáo thời gian"><h2>Báo cáo ngày, tuần, tháng</h2><p class="muted">Khoảng thời gian đã hoàn tất theo UTC; số hồ sơ tạo mới, các khoảng có thể giao nhau.</p><div class="inline-actions"><label for="reportPeriod">Khoảng báo cáo</label><select id="reportPeriod"><option value="all">Tất cả</option><option value="0">Ngày</option><option value="1">Tuần</option><option value="2">Tháng</option></select><button id="exportReport" type="button" class="secondary">Tải CSV tổng hợp</button></div><div id="reportCards" class="stats-grid"></div><div id="reportChart" role="group" aria-label="Biểu đồ báo cáo đã chọn"></div></section>';
  const trend='<section class="panel" aria-label="Xu hướng hồ sơ"><h2>Xu hướng hồ sơ theo tuần</h2><p class="muted">Ba tuần 7 ngày đã hoàn tất, giờ UTC; số hồ sơ mới theo ngày tạo, không phải số tuyển thành công.</p>'+windows.map(([start,end],i)=>'<div class="pipeline-row"><span>'+e(dateFmt.format(start)+' – '+dateFmt.format(new Date(end.getTime()-86400000)))+'</span><strong>'+activity[i]+'</strong><progress aria-label="'+e(dateFmt.format(start))+'" value="'+activity[i]+'" max="'+peak+'"></progress></div>').join('')+'</section>';
  const pipeline='<section class="panel" aria-label="Thống kê hồ sơ tuyển dụng"><h2>Hồ sơ tuyển dụng theo trạng thái</h2><p class="muted">Tổng '+applicationTotal+' hồ sơ theo quyền quản trị. Không tải CV hoặc dữ liệu cá nhân.</p>'+stages.map(([,label],i)=>'<div class="pipeline-row"><span>'+e(label)+'</span><strong>'+stageCounts[i]+'</strong><progress aria-label="'+e(label)+'" value="'+Math.min(applicationTotal,stageCounts[i])+'" max="'+Math.max(1,applicationTotal)+'"></progress></div>').join('')+'</section>';
  root.innerHTML=heading('Trung tâm quản trị','Bảng điều khiển quản trị','Theo dõi tình trạng tuyển dụng và xử lý các doanh nghiệp, tin đăng đang chờ phê duyệt.')+
    '<div class="panel"><a class="button secondary" href="#admin-rights">Xem yêu cầu dữ liệu cá nhân →</a>'+(cfg.reviewSignals===true?'<a class="button secondary" href="#admin-review">Tín hiệu kiểm duyệt →</a>':'')+'<p class="small-note">Yêu cầu xóa được xét duyệt thủ công, không tự động xóa CV.</p></div><div class="stats-grid admin-stat-grid">'+
      statCard('Doanh nghiệp',totalCompanies,'Tổng doanh nghiệp theo quyền quản trị')+
      statCard('Doanh nghiệp chờ duyệt',companyPending,'Cần kiểm tra thông tin')+
      statCard('Tin chờ duyệt',jobPending,'Chưa xuất bản công khai')+
      statCard('Tin đang tuyển',jobPublished,'Tổng tin đã xuất bản')+'</div>'+
    '<div class="admin-overview panel"><div><span class="eyebrow">TỔNG QUAN KIỂM DUYỆT</span><h2>Tiến độ xử lý tin tuyển dụng</h2><p class="muted">Số đếm toàn hệ thống theo quyền quản trị; danh sách xét duyệt hiển thị tối đa 100 mục mới nhất mỗi loại.</p></div>'+
    '<div class="status-bars" aria-label="Biểu đồ trạng thái tuyển dụng"><div><span>Tổng tin</span><strong>'+totalJobs+'</strong></div><div><span>Đã xuất bản</span><strong>'+jobPublished+'</strong></div>'+
    '<div class="status-track"><span style="width:'+(totalJobs?Math.min(100,Math.round(jobPublished/totalJobs*100)):0)+'%"></span></div>'+
    '<div><span>Đang chờ duyệt</span><strong>'+jobPending+'</strong></div>'+
    '<div class="status-track warning"><span style="width:'+(totalJobs?Math.min(100,Math.round(jobPending/totalJobs*100)):0)+'%"></span></div></div></div>'+
    pipeline+reports+trend+'<div class="panel moderation-panel"><div class="moderation-header"><h2>Trung tâm xét duyệt</h2><p class="muted">Chỉ tài khoản quản trị được phê duyệt dữ liệu. Những mục chưa được duyệt sẽ không xuất hiện công khai. Kiểm tra yêu cầu đặt cọc, chuyển tiền và thông tin đăng nhập trước khi duyệt.</p>'+
    '<div class="admin-controls"><div><label for="adminSearch">Tìm doanh nghiệp hoặc vị trí</label><input id="adminSearch" type="search" placeholder="Tên công ty, vị trí tuyển dụng..."></div>'+
    '<div><label for="companyFilter">Lọc doanh nghiệp</label><select id="companyFilter"><option value="pending">Chờ duyệt</option><option value="">Tất cả</option><option value="approved">Đã duyệt</option><option value="rejected">Từ chối</option></select></div>'+
    '<div><label for="jobFilter">Lọc tin tuyển dụng</label><select id="jobFilter"><option value="pending">Chờ duyệt</option><option value="">Tất cả</option><option value="published">Đang tuyển</option><option value="rejected">Từ chối</option><option value="closed">Đã đóng</option></select></div></div></div>'+
    '<section class="moderation-group"><div class="section-heading"><h3>Hồ sơ doanh nghiệp</h3><span class="result-count" id="adminCompanyCount"></span></div><div id="adminCompanies"></div></section>'+
    '<section class="moderation-group"><div class="section-heading"><h3>Tin tuyển dụng</h3><span class="result-count" id="adminJobCount"></span></div><div id="adminJobs"></div></section></div>';
  const reportPeriod=q('#reportPeriod'),reportCards=q('#reportCards');
  const reportIndices=()=>reportPeriod.value==='all'?[0,1,2]:[0,1,2].filter(i=>String(i)===reportPeriod.value);
  const renderReports=()=>{
   if(!current()||!reportCards.isConnected)return;
   const indices=reportIndices(),max=Math.max(1,...indices.map(i=>periodCounts[i]));
   reportCards.innerHTML=indices.map(i=>{const [label,start,end]=periods[i];return statCard(label,periodCounts[i],dateFmt.format(start)+' – '+dateFmt.format(new Date(end.getTime()-86400000)))}).join('');
   q('#reportChart').innerHTML=indices.map(i=>'<div class="pipeline-row"><span>'+e(periods[i][0])+'</span><strong>'+periodCounts[i]+'</strong><progress aria-label="'+e(periods[i][0])+'" value="'+periodCounts[i]+'" max="'+max+'"></progress></div>').join('');
  };
  reportPeriod.onchange=renderReports;renderReports();
  q('#exportReport').onclick=()=>{
   if(profile?.role!=='admin'||!current()||!reportCards.isConnected)return;
   const rows=[['Khoảng','Bắt đầu UTC','Kết thúc loại trừ UTC','Số hồ sơ mới'],...reportIndices().map(i=>[periods[i][0],periods[i][1].toISOString(),periods[i][2].toISOString(),periodCounts[i]])];
   const csv=toCsv(rows);
   const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');
   link.href=url;link.download='bao-cao-tuyen-dung.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  function tableRows(head,body,emptyMessage){
    if(!body.length)return '<div class="empty-state"><strong>'+e(emptyMessage)+'</strong><p>Hãy điều chỉnh bộ lọc để xem các mục khác.</p></div>';
    return '<div class="table-wrap"><table><thead><tr>'+head.map(t=>'<th>'+e(t)+'</th>').join('')+'</tr></thead><tbody>'+body.join('')+'</tbody></table></div>';
  }
  function draw(){
    if(!current())return;
    const needle=normalizeJobSearch(q('#adminSearch').value);
    const cf=q('#companyFilter').value,jf=q('#jobFilter').value;
    const cs=companies.filter(c=>(!cf||c.status===cf)&&normalizeJobSearch(c.name+' '+c.location).includes(needle));
    const js=jobs.filter(j=>(!jf||j.status===jf)&&normalizeJobSearch(j.title+' '+j.companies?.name).includes(needle));
    q('#adminCompanyCount').textContent=cs.length+' doanh nghiệp';
    q('#adminJobCount').textContent=js.length+' tin tuyển dụng';
    q('#adminCompanies').innerHTML=tableRows(['Doanh nghiệp','Khu vực','Trạng thái','Kiểm duyệt'],
      cs.map(c=>'<tr><td><strong class="table-title">'+e(c.name)+'</strong>'+(c.status==='approved'?'<div><a href="#company/'+e(c.id)+'">Xem trang công khai</a></div>':'')+'</td><td>'+e(c.location)+'</td><td>'+badge(c.status)+'</td>'+
        '<td><div class="table-actions">'+['approved','rejected'].filter(x=>x!==c.status).map(x=>
          '<button type="button" class="'+(x==='rejected'?'secondary danger':'')+'" data-company="'+e(c.id)+'" data-newstatus="'+x+'">'+(x==='approved'?'Phê duyệt':'Từ chối')+'</button>').join('')+'</div></td></tr>'),
      'Không có doanh nghiệp trong bộ lọc');
    q('#adminJobs').innerHTML=tableRows(['Vị trí','Doanh nghiệp','Trạng thái','Kiểm duyệt'],
      js.map(j=>'<tr><td><strong class="table-title">'+e(j.title)+'</strong><div class="small-note">'+e(j.location)+'</div></td>'+
        '<td>'+e(j.companies?.name)+'</td><td>'+badge(j.status)+'</td><td><div class="table-actions">'+
        ['published','rejected','closed'].filter(x=>x!==j.status).map(x=>
          '<button type="button" class="'+(x!=='published'?'secondary':'')+'" data-job="'+e(j.id)+'" data-newstatus="'+x+'" '+
          (x==='published'&&j.companies?.status!=='approved'?'disabled title="Doanh nghiệp chưa được duyệt"':'')+'>'+
          (x==='published'?'Xuất bản':x==='rejected'?'Từ chối':'Đóng tin')+'</button>').join('')+'</div></td></tr>'),
      'Không có tin tuyển dụng trong bộ lọc');
    root.querySelectorAll('[data-company]').forEach(b=>b.onclick=async()=>{
      if(!current()||!b.isConnected||b.disabled)return;
      b.disabled=true;
      try{await request(db.from('companies').update({status:b.dataset.newstatus}).eq('id',b.dataset.company).select('id,status').single());
        if(!current()||!b.isConnected)return;
        note('Đã cập nhật doanh nghiệp');await navigate('dashboard')}catch(ex){if(current()&&b.isConnected){b.disabled=false;fail(ex)}}
    });
    root.querySelectorAll('[data-job]').forEach(b=>b.onclick=async()=>{
      if(!current()||!b.isConnected||b.disabled)return;
      b.disabled=true;
      try{await request(db.from('jobs').update({status:b.dataset.newstatus}).eq('id',b.dataset.job).select('id,status').single());
        if(!current()||!b.isConnected)return;
        note('Đã cập nhật tin');await navigate('dashboard')}catch(ex){if(current()&&b.isConnected){b.disabled=false;fail(ex)}}
    });
  }
  q('#adminSearch').oninput=draw;
  q('#companyFilter').onchange=draw;
  q('#jobFilter').onchange=draw;
  draw();
}
document.querySelectorAll('[data-page]').forEach(a=>a.onclick=ev=>{ev.preventDefault();const next=a.dataset.page;if(location.hash.slice(1)===next)navigate(next);else location.hash=next});
q('#logoutBtn').onclick=async()=>{await db?.auth.signOut();note('Đã đăng xuất');navigate('jobs')};
navigate(location.hash.slice(1)||'jobs');

window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)||'jobs'));
// Liên kết bỏ qua nội dung không được làm thay đổi tuyến hoặc hash của SPA.
q('.skip-link')?.addEventListener('click',ev=>{ev.preventDefault();q('#main')?.focus();});

// Đăng ký worker để cung cấp thông báo mất mạng; quyền Push vẫn cần thao tác người dùng.
if('serviceWorker' in navigator&&window.isSecureContext){navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});}
