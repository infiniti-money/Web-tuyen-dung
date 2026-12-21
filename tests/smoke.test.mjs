import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const read=p=>readFileSync(p,'utf8');

test('application, schema and public config exist',()=>{
 for(const f of ['index.html','app.html','src/app.js','supabase/schema.sql','config.public.js','scripts/build-pages.mjs'])
  assert.ok(existsSync(f),f);
});
test('only a publishable Supabase key is loaded in the browser',()=>{
 const conf=read('config.public.js'), app=read('app.html');
 assert.match(conf,/sb_publishable_/);
 assert.ok(!conf.includes('service_role'));
 assert.ok(!conf.includes('sb_secret_'));
 assert.match(app,/src="\.\/config\.public\.js"/);
 assert.ok(!app.includes('src="./config.js"'));
});
test('RLS, scoped employer access and private storage configured',()=>{
 const sql=read('supabase/schema.sql');
 for(const table of ['profiles','companies','jobs','applications'])
  assert.ok(sql.includes('alter table public.'+table+' enable row level security'),table);
 assert.ok(sql.includes("values('candidate-cvs','candidate-cvs',false"));
 assert.ok(sql.includes('app_private.employer_applications()'));
 assert.ok(sql.includes('revoke execute on function public.check_job_publication()'));
});
test('production artifact excludes source, database and workflow files',()=>{
 execFileSync('node',['scripts/build-pages.mjs'],{stdio:'pipe'});
 const top=readdirSync('dist').sort();
 assert.deepEqual(top,['.nojekyll','app.html','config.google.js','config.notifications.js','config.public.js','config.turnstile.js','index.html','manifest.webmanifest','release-manifest.json','src','sw.js']);
 assert.deepEqual(readdirSync('dist/src'),['account-features.js','app.css','app.js','bookmarks.js','google-auth.js','interview-workflow.js','marketplace.js','pdf-safety.js','privacy-rights.js','profile-contact.js','push-notifications.js','report-export.js','theme.js','turnstile-auth.js']);
 assert.ok(!existsSync('dist/supabase/schema.sql'));
});


test('Vietnamese statuses are presented without changing database status keys',()=>{
 const js=read('src/app.js');
 for(const [key,value] of [['submitted','Đã nộp'],['reviewing','Đang xem xét'],['shortlisted','Vào vòng tiếp theo'],['hired','Đã tuyển']])
  assert.ok(js.includes(key+":'"+value+"'"),key);
 assert.match(js,/value="'\+x\+'" /);
 assert.match(js,/roleLabels\[profile\?\.role\]/);
});
test('candidate duplicate application is checked before PDF upload',()=>{
 const js=read('src/app.js');
 const start=js.indexOf("async function apply(jobId)");
 const guard=js.indexOf("const existing=await request(db.from('applications')",start);
 const upload=js.indexOf("db.storage.from('candidate-cvs').upload(",start);
 assert.ok(start>=0&&guard>start&&upload>guard);
 assert.match(js,/if\(existing.length\)throw Error/);
 assert.match(js,/btn\.textContent='Đang gửi hồ sơ\.\.\.'/);
});
test('employer and admin changes confirm a persisted Supabase row',()=>{
 const js=read('src/app.js');
 assert.match(js,/update\(\{status:requested\}\).*?select\('id,status'\)\.single\(\)/s);
 assert.match(js,/s\.value=previous;fail\(ex\)/);
 assert.match(js,/update\(\{status:b\.dataset\.newstatus\}\)\.eq\('id',b\.dataset\.company\)\.select\('id,status'\)\.single\(\)/);
 assert.match(js,/update\(\{status:b\.dataset\.newstatus\}\)\.eq\('id',b\.dataset\.job\)\.select\('id,status'\)\.single\(\)/);
});

test('responsive application has dedicated stylesheet, visible navigation and accessible focus styles',()=>{
 const app=read('app.html'), css=read('src/app.css');
 assert.match(app,/href="\.\/src\/app\.css"/);
 assert.match(app,/class="skip-link"/);
 assert.match(app,/aria-label="Điều hướng chính"/);
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/:focus-visible/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
test('shared shell exposes resilient loading, retry and mobile navigation states',()=>{
 const app=read('app.html'),main=read('src/app.js'),css=read('src/app.css');
 assert.match(app,/aria-live="polite" aria-busy="true"/);
 assert.match(main,/root\.setAttribute\('aria-busy','true'\)/);
 assert.match(main,/id="retryRoute"/);
 assert.match(css,/\.loading-panel/);
 assert.match(css,/\.route-error/);
 assert.match(css,/overflow-x:auto/);
});
test('live job search and dashboard rely on actual Supabase records, never demo arrays',()=>{
 const js=read('src/app.js');
 const marketplace=read('src/marketplace.js');
 assert.match(js+marketplace,/\.from\('jobs'\)\.select/);
 assert.match(marketplace,/\.eq\('status','published'\)/);
 assert.match(js,/\.rpc\('employer_applications'\)/);
 assert.match(js,/class="stats-grid"/);
 assert.match(js,/class="table-wrap"/);
 assert.match(js,/data-page/);
});

test('marketplace uses published jobs and approved company profiles only',()=>{
 const m=read('src/marketplace.js');
 assert.match(m,/\.eq\('status','published'\)/);
 assert.match(m,/\.eq\('status','approved'\)/);
 assert.match(m,/async function jobDetail\(id\)/);
 assert.match(m,/async function companyProfile\(id\)/);
 assert.match(m,/const uuid=/);
 assert.match(m,/if\(!uuid\.test\(id\)\)/);
});
test('search offers advanced filters, sorting and bounded pagination',()=>{
 const m=read('src/marketplace.js');
 for(const name of ['search','region','industry','salary','sort','clearFilters','resultCount','pagination'])
   assert.ok(m.includes("'"+name+"'")||m.includes('id="'+name+'"'),name);
 assert.match(m,/pageSize=12/);
 assert.match(m,/for\(let start=0;start<max;start\+=size\)/);
 assert.match(m,/limit\(100\)/);
});
test('application routes to published job and approved company details',()=>{
 const main=read('src/app.js'),m=read('src/marketplace.js');
 assert.match(main,/createMarketplace\(/);
 assert.match(main,/marketplace\.jobDetail/);
 assert.match(main,/marketplace\.companyProfile/);
 assert.match(main,/hashchange/);
 assert.match(m,/href="#job\//);
 assert.match(m,/href="#company\//);
});
test('admin moderation dashboard is search/filter oriented and keeps confirmed writes',()=>{
 const main=read('src/app.js');
 for(const field of ['adminSearch','companyFilter','jobFilter','adminCompanies','adminJobs'])
   assert.ok(main.includes(field),field);
 assert.match(main,/statCard\('Tin chờ duyệt'/);
 assert.match(main,/update\(\{status:b\.dataset\.newstatus\}\).*?\.select\('id,status'\)\.single\(\)/s);
});

test('marketplace JavaScript module parses in Node 22',()=>{
 execFileSync('node',['--check','src/marketplace.js'],{stdio:'pipe'});
});

test('company page renders job cards or empty state without swallowing sidebar markup',()=>{
 const module=read('src/marketplace.js');
 assert.match(module,/companyJobs\.length\?companyJobs\.map\(jobCard\)\.join\(''\):empty\(/);
 assert.match(module,/<button id="viewCompanyJobs"/);
 assert.ok(!module.includes("companyJobs.map(jobCard).join('')||empty("));
});

test('bookmarks persist only validated IDs and reject corrupt or unavailable storage',async()=>{
 const {createBookmarks}=await import('../src/bookmarks.js');
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const saved=createBookmarks(storage);
 const id='6b11db28-62f5-48f3-91d7-404a356cf31d';
 assert.deepEqual(saved.all(),[]);
 assert.equal(saved.toggle(id).saved,true);
 assert.equal(saved.has(id),true);
 assert.equal(saved.count(),1);
 assert.equal(saved.toggle(id).saved,false);
 assert.equal(saved.count(),0);
 assert.equal(saved.toggle('not-a-uuid').ok,false);
 const blocked=createBookmarks({getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}});
 assert.deepEqual(blocked.all(),[]);
 assert.equal(blocked.toggle(id).ok,false);
});
test('chuẩn hóa UUID đã lưu và không ghi kiểu dữ liệu khác chuỗi',async()=>{
 const {createBookmarks}=await import('../src/bookmarks.js');
 const id='6b11db28-62f5-48f3-91d7-404a356cf31d';
 const upper=id.toUpperCase(),other='ba7dd590-1ec5-4a37-9106-5f755ff95338';
 let raw=JSON.stringify([upper,id,other,{},'không phải UUID']);
 const saved=createBookmarks({getItem:()=>raw,setItem:(_key,value)=>{raw=value}});
 assert.deepEqual(saved.all(),[id,other]);
 assert.equal(saved.has(upper),true);
 assert.deepEqual(saved.toggle(upper),{saved:false,ok:true,count:1});
 assert.deepEqual(saved.toggle(upper),{saved:true,ok:true,count:2});
 assert.deepEqual(JSON.parse(raw),[id,other]);
 assert.deepEqual(saved.toggle({toString(){throw Error('không được ép kiểu')}}),{saved:false,ok:false});
 assert.deepEqual(JSON.parse(raw),[id,other]);
});
test('saved jobs, share actions, quick categories and mobile navigation are present',()=>{
 const main=read('src/app.js'),module=read('src/marketplace.js'),shell=read('app.html');
 const css=read('src/app.css');
 assert.match(main,/marketplace\.saved\(\)/);
 assert.match(shell,/href="#saved"/);
 assert.match(module,/data-save=/);
 assert.match(module,/data-share=/);
 assert.match(module,/data-quick=/);
 assert.match(module,/aria-pressed/);
 assert.match(module,/navigator\.share/);
 assert.match(module,/navigator\.clipboard/);
 assert.match(css,/\.saved-grid/);
});
test('recruiter applicant filtering and file upload feedback remain scoped',()=>{
 const main=read('src/app.js');
 for(const id of ['applicantSearch','applicantFilter','applicantCount','candidateCVFile','cvFileHint'])assert.ok(main.includes(id),id);
 assert.match(main,/const match=\(!status\|\|app\.status===status\)/);
 assert.match(app,/createSignedUrl\\(path,60\\)/);assert.match(app,/apps\\.some\\(item=>item\\.cv_path===path\\)/);assert.match(app,/window\\.open\\('about:blank','_blank'\\)/);
});

test('private account features are user-bound and do not request service credentials',()=>{
 const code=read('src/account-features.js');
 for(const table of ['candidate_documents','applications','job_alert_preferences','jobs'])assert.ok(code.includes("'"+table+"'"),table);
 assert.match(code,/\.eq\('user_id',user\.id\)/);
 assert.match(code,/createSignedUrl\(path,60\)/);
 assert.match(code,/getRole\(\)!=='candidate'/);
 assert.ok(!code.includes('service_role'));
});
test('saved jobs are synchronized on login, not shared between accounts',()=>{
 const app=read('src/app.js'),market=read('src/marketplace.js');
 assert.match(app,/from\('saved_jobs'\)/);
 assert.match(app,/ignoreDuplicates:true/);
 assert.match(app,/marketplace\.setCloudSaved\(null,\[\]\)/);
 assert.match(market,/onCloudSave\(id,desired,cloudOwner\)/);
 assert.match(market,/setCloudSaved\(owner,ids\)/);
});
test('company public profile exposes only approved company metadata',()=>{
 const market=read('src/marketplace.js'),app=read('src/app.js');
 for(const prop of ['website','company_size','founded_year','benefits','industry'])assert.ok(market.includes(prop),prop);
 assert.match(market,/\.eq\('status','approved'\)/);
 assert.match(market,/function safeWebsite\(value\)/);
 assert.match(app,/employerProfileForm/);
});

test('notification controls are explicitly opted in by the candidate',()=>{
 const app=read('src/account-features.js'),push=read('src/push-notifications.js');
 assert.match(app,/name="email_opt_in"/);
 assert.match(app,/pref\?\.email_opt_in/);
 assert.match(app,/enableWebPush\(\{db,request,user\}\)/);
 assert.match(app,/disableWebPush\(\{db,request,user\}\)/);
 assert.match(push,/Notification\.requestPermission\(\)/);
 assert.match(push,/userVisibleOnly:true/);
 assert.match(push,/\.eq\("user_id",user\.id\)/);
 assert.ok(!push.includes('SERVICE_ROLE'));
});
test('scoped notifications worker does not handle private applicant information',()=>{
 const sw=read('sw.js'),shell=read('app.html');
 assert.match(shell,/href="\.\/manifest\.webmanifest"/);
 assert.match(shell,/src="\.\/config\.notifications\.js"/);
 assert.match(sw,/self\.registration\.showNotification/);
 assert.match(sw,/candidate\.origin===self\.location\.origin/);
 assert.match(sw,/notificationclick/);
 assert.ok(!sw.includes('cv_path'));
 assert.ok(!sw.includes('service_role'));
});
test('all dispatched messages are opted in, deduplicated and secret protected',()=>{
 const backend=read('supabase/functions/job-alert-dispatch/index.ts');
 const migration=read('supabase/migrations/20261031071529_opt_in_job_email_webpush_foundation.sql');
 const workflow=read('.github/workflows/dispatch-job-alerts.yml');
 assert.match(backend,/equalToken\(req\.headers\.get\("x-alert-job-secret"\)/);
 assert.match(backend,/pref\.email_opt_in!==true/);
 assert.match(backend,/pref\.push_opt_in!==true/);
 assert.match(backend,/job_notification_deliveries/);
 assert.match(backend,/email_confirmed_at/);
 assert.match(backend,/isKnownPushEndpoint/);
 assert.match(migration,/email_opt_in boolean not null default false/);
 assert.match(migration,/push_opt_in boolean not null default false/);
 assert.match(migration,/unique\(user_id,job_id,channel\)/);
 assert.match(migration,/revoke all on public\.job_notification_deliveries from public,anon,authenticated/);
 assert.match(workflow,/HYJOBS_ALERT_DISPATCH_ENABLED/);
 assert.match(workflow,/HYJOBS_ALERT_JOB_SECRET/);
});

test('PDF preflight accepts a real PDF signature and rejects mislabeled uploads',async()=>{
 const {validateCvPdf,MAX_CV_BYTES}=await import('../src/pdf-safety.js');
 const file=(bytes,contentType='application/pdf',name='test.pdf')=>
   Object.assign(new Blob([bytes],{type:contentType}),{name});
 await assert.doesNotReject(validateCvPdf(file('%PDF-1.7\n1 0 obj\n')));
 await assert.doesNotReject(validateCvPdf(file('%PDF-2.0\n', '', 'candidate.PDF')));
 await assert.rejects(validateCvPdf(file('not a PDF')),/chữ ký PDF/);
 await assert.rejects(validateCvPdf(file('%PDF-1.7','image/png')),/Chỉ cho phép/);
 await assert.rejects(validateCvPdf(file('%PDF-1.7','application/pdf','resume.exe')),/\.pdf/);
 await assert.rejects(validateCvPdf(file('')),/phải có nội dung/);
 await assert.rejects(validateCvPdf(file(new Uint8Array(MAX_CV_BYTES+1))),/5 MB/);
});
test('both CV upload entrypoints validate PDF content before writing to private storage',()=>{
 const app=read('src/app.js'),features=read('src/account-features.js');
 for(const [code,context] of [[app,'async function apply(jobId)'],[features,"root.querySelector('#cvLibraryForm').onsubmit"]]){
   const start=code.indexOf(context);
   const validation=code.indexOf('await validateCvPdf(',start);
   const upload=code.indexOf("db.storage.from('candidate-cvs').upload(",start);
   assert.ok(start>=0&&validation>start&&upload>validation,'PDF validation before upload: '+context);
 }
});

test('privacy routes are available in the application and both public website footers',()=>{
 const main=read('src/app.js'),privacy=read('src/privacy-rights.js');
 for(const route of ["p==='privacy'","p==='data-rights'","p==='admin-rights'"])assert.ok(main.includes(route),route);
 assert.match(read('app.html'),/href="#data-rights"/);
 assert.match(read('app.html'),/href="#privacy"/);
 assert.match(read('index.html'),/app\.html#privacy/);
 assert.match(privacy,/Bản mô tả/);
 assert.match(privacy,/chờ đơn vị vận hành rà soát pháp lý/);
});
test('privacy request intake is authenticated, scoped to owner, and never auto-deletes',()=>{
 const privacy=read('src/privacy-rights.js');
 const sql=read('supabase/migrations/20261102000500_v21_data_rights_request_intake.sql');
 assert.match(privacy,/if\(!user\)/);
 assert.match(privacy,/\.eq\('user_id',user\.id\)/);
 assert.match(privacy,/\.insert\(\{user_id:user\.id,request_type,details\}\)/);
 assert.match(privacy,/getRole\(\)!=='admin'/);
 assert.match(sql,/alter table public\.data_rights_requests enable row level security/);
 assert.match(sql,/user_id=\(select auth\.uid\(\)\)/);
 assert.match(sql,/app_private\.is_admin\(\)/);
 assert.match(sql,/create unique index data_rights_requests_one_active_type/);
 assert.match(sql,/15 minutes/);
 assert.match(sql,/revoke all on public\.data_rights_requests from public,anon,authenticated/);
 assert.doesNotMatch(privacy,/db\.auth\.admin\.deleteUser/);
 assert.doesNotMatch(privacy,/storage\.from\('candidate-cvs'\)\.remove/);
});
test('account-data download fetches only user-owned data and never signs CV URLs',()=>{
 const privacy=read('src/privacy-rights.js');
 assert.match(privacy,/data\.get\('kind'\)/);
 for(const table of ['profiles','applications','candidate_documents','saved_jobs','job_alert_preferences'])assert.ok(privacy.includes("'"+table+"'"),table);
 assert.match(privacy,/data-rights/);
 assert.match(privacy,/URL\.createObjectURL/);
 assert.doesNotMatch(privacy,/createSignedUrl/);
});


test('database rate controls guard applications and employer job creation',()=>{
 const sql=read('supabase/migrations/20261102002025_v21_application_and_job_rate_limits.sql');
 assert.match(sql,/create trigger limit_candidate_application_frequency/);
 assert.match(sql,/create trigger limit_employer_job_frequency/);
 assert.match(sql,/pg_advisory_xact_lock/);
 assert.match(sql,/recent>=15/);
 assert.match(sql,/30 minutes/);
 assert.match(sql,/recent>=50/);
 assert.match(sql,/24 hours/);
 assert.match(sql,/app_private\.is_candidate\(\)/);
 assert.match(sql,/app_private\.is_employer\(\)/);
 assert.match(sql,/revoke all on function public\.enforce_candidate_apply_rate/);
 assert.match(sql,/revoke all on function public\.enforce_employer_job_rate/);
 const app=read('src/app.js');
 assert.match(app,/Bạn đã gửi nhiều hồ sơ trong thời gian ngắn/);
 assert.match(app,/đã đạt giới hạn đăng tin trong 24 giờ/);
});

test('Turnstile is enabled when Supabase Auth requires CAPTCHA and uses a public Site Key',async()=>{
 const config=read('config.turnstile.js');
 const shell=read('app.html');
 assert.match(config,/enabled:\s*true/);
 assert.match(config,/siteKey:\s*'0x[A-Za-z0-9]+'/);
 assert.match(shell,/src="\.\/config\.turnstile\.js"/);
 assert.ok(shell.indexOf('config.turnstile.js')<shell.indexOf('src/app.js'));
 const {createAuthTurnstile}=await import('../src/turnstile-auth.js');
 const legacy=createAuthTurnstile({enabled:false});
 assert.deepEqual(legacy.authOptions('login'),{});
 assert.equal(legacy.required(),false);
 const pending=createAuthTurnstile({enabled:true,siteKey:'example-public-site-key-123'});
 assert.equal(pending.required(),true);
 assert.throws(()=>pending.authOptions('login'),/hoàn thành xác minh/);
 const broken=createAuthTurnstile({enabled:true,siteKey:''});
 assert.throws(()=>broken.authOptions('register'),/chưa được cấu hình/);
});
test('Cloudflare Turnstile captcha tokens are present on all Supabase Auth entrypoints',()=>{
 const app=read('src/app.js'),module=read('src/turnstile-auth.js');
 assert.match(app,/authOptions\('login'\)/);
 assert.match(app,/authOptions\('register'\)/);
 assert.match(app,/authOptions\('resendConfirmation'\)/);
 for(const id of ['login','register','resendConfirmation']){
  assert.match(app,new RegExp("captcha\\.reset\\('"+id+"'\\)"));
 }
 assert.match(app,/captcha\.mount\(\['login','register','resendConfirmation'\]\)/);
 assert.match(module,/https:\/\/challenges.cloudflare.com\/turnstile\/v0\/api\.js\?render=explicit/);
 assert.match(module,/expired-callback/);
 assert.match(module,/error-callback/);
 assert.match(module,/captchaToken:token/);
 assert.ok(!module.includes('TURNSTILE_SECRET'));
 assert.ok(!read('config.turnstile.js').includes('sk-'));
});

test('Google OAuth is enabled after provider configuration and never exposes client secret',async()=>{
 const config=read('config.google.js'),app=read('src/app.js'),shell=read('app.html');
 assert.match(config,/enabled:\s*true/);
 assert.match(shell,/src="\.\/config\.google\.js"/);
 assert.match(app,/id="googleLogin"/);
 assert.match(app,/Đăng nhập bằng Google/);
 assert.match(app,/createGoogleSignIn\(\)/);
 for(const file of [config,read('src/google-auth.js')]){
  assert.doesNotMatch(file,/GOOGLE_CLIENT_SECRET|GOTRUE_EXTERNAL_GOOGLE_SECRET|client_secret:/);
 }
 const {createGoogleSignIn}=await import('../src/google-auth.js');
 const off=createGoogleSignIn({enabled:false});
 await assert.rejects(off.signIn({auth:{signInWithOAuth:()=>{throw Error('Must never call OAuth while disabled')}}}),/chưa được kích hoạt/);
});
test('Google OAuth redirects to a clean GitHub Pages URL without leaking query/fragment',async()=>{
 const {createGoogleSignIn}=await import('../src/google-auth.js');
 const google=createGoogleSignIn({enabled:true});
 const location={origin:'https://infiniti-money.github.io',pathname:'/Web-tuyen-dung/app.html',
   search:'?email=test@example.com',hash:'#access_token=never-leak-this'};
 const calls=[];
 await google.signIn({auth:{signInWithOAuth:async input=>{
   calls.push(input);return {data:{url:'https://accounts.google.com/test'},error:null};
 }}},location);
 assert.deepEqual(calls,[{provider:'google',options:{
   redirectTo:'https://infiniti-money.github.io/Web-tuyen-dung/app.html'}}]);
 await assert.rejects(
   google.signIn({auth:{signInWithOAuth:async()=>({data:null,error:new Error('provider_not_enabled')})}},location),
   /provider_not_enabled/);
});

test('contact fields normalize valid phone/date and reject invalid values',async()=>{
 const {normalizePhone,normalizeBirthDate,validateContactProfile}=await import('../src/profile-contact.js');
 assert.equal(normalizePhone(' 0912 345 678 '),'0912345678');
 assert.equal(normalizePhone('+84 912-345-678'),'+84912345678');
 assert.equal(normalizePhone(''),null);
 assert.throws(()=>normalizePhone('123abc'),/Số điện thoại/);
 assert.equal(normalizeBirthDate('2000-02-29',new Date('2026-11-02T00:00:00Z')),'2000-02-29');
 assert.throws(()=>normalizeBirthDate('2001-02-29',new Date('2026-11-02T00:00:00Z')),/không hợp lệ/);
 assert.throws(()=>normalizeBirthDate('1899-12-31',new Date('2026-11-02T00:00:00Z')),/1900/);
 assert.throws(()=>normalizeBirthDate('2030-01-01',new Date('2026-11-02T00:00:00Z')),/hiện tại/);
 assert.deepEqual(validateContactProfile({full_name:'  Nguyễn An ',phone:'',birth_date:''},new Date('2026-11-02T00:00:00Z')),
   {full_name:'Nguyễn An',phone:null,birth_date:null});
});
test('account and registration collect optional private phone and DOB with verified Auth email',()=>{
 const app=read('src/app.js');
 for(const id of ['accountEmail','profilePhone','profileBirthDate','updateProfile','googleLogin'])
   assert.ok(app.includes('id="'+id+'"'),id);
 assert.match(app,/id="accountEmail" type="email"[^>]+readonly/);
 assert.match(app,/user\.email\|\|''/);
 assert.match(app,/name="phone" type="tel"/);
 assert.match(app,/name="birth_date" type="date"/);
 assert.match(app,/validateContactProfile\(\{full_name:f\.get\('name'\),phone:f\.get\('phone'\),birth_date:f\.get\('birth_date'\)\}\)/);
 assert.match(app,/owner=user\?\.id,generation=navigationGeneration/);
 assert.match(app,/\.update\(changes\)\.eq\('id',owner\)\.select\('id,full_name,phone,birth_date'\)\.single\(\)/);
 assert.match(app,/if\(!owner\|\|!current\(\)\|\|btn\.disabled\)return;btn\.disabled=true/);
 assert.match(app,/if\(!current\(\)\)return;profile=\{\.\.\.profile,\.\.\.saved\}/);
 const privacy=read('src/privacy-rights.js');
 assert.match(privacy,/phone,birth_date,role/);
 assert.match(privacy,/email:user\.email\|\|null/);
});
test('SQL migrations keep contact details owner-scoped and prevent privilege escalation',()=>{
 const schema=read('supabase/migrations/20261102134549_v21_google_contact_birth_date.sql');
 const grant=read('supabase/migrations/20261102135014_v21_profile_contact_column_write_grant.sql');
 assert.match(schema,/add column if not exists birth_date date/);
 assert.match(schema,/profiles_birth_date_reasonable/);
 assert.match(schema,/profiles_phone_format/);
 assert.match(schema,/when new\.raw_user_meta_data->>'requested_role'='employer' then 'employer' else 'candidate'/);
 assert.match(grant,/grant update\(full_name,phone,birth_date\)/);
 assert.doesNotMatch(grant,/grant update\(role/);
 const app=read('src/app.js');
 assert.doesNotMatch(app,/\.update\(\{role:/);
});

test('deletion resolution requires prior review, four attestations, and a detailed response',async()=>{
 const {DELETION_CHECKS,validateDeletionResolution}=await import('../src/privacy-rights.js');
 const input={requestType:'deletion',previousStatus:'in_review',nextStatus:'resolved',
   adminResponse:'Đã xác minh và xử lý dữ liệu theo hồ sơ phê duyệt; thông tin cần giữ lại được giải thích cụ thể với người yêu cầu.',
   acknowledgements:[...DELETION_CHECKS]};
 assert.equal(DELETION_CHECKS.length,4);
 assert.equal(validateDeletionResolution(input),null);
 assert.match(validateDeletionResolution({...input,previousStatus:'pending'}),/Đang xem xét/);
 assert.match(validateDeletionResolution({...input,acknowledgements:DELETION_CHECKS.slice(1)}),/bốn bước/);
 assert.match(validateDeletionResolution({...input,adminResponse:'Đã xử lý'}),/80 ký tự/);
 assert.equal(validateDeletionResolution({...input,requestType:'access'}),null);
 assert.equal(validateDeletionResolution({...input,nextStatus:'rejected'}),null);
 const app=read('src/privacy-rights.js');
 for(const key of DELETION_CHECKS)assert.match(app,new RegExp('name="'+key+'"'));
 assert.doesNotMatch(app,/db\.auth\.admin\.deleteUser/);
 assert.doesNotMatch(app,/storage\.from\('candidate-cvs'\)\.remove/);
});
test('database trigger blocks premature deletion resolution without touching CV records',()=>{
 const sql=read('supabase/migrations/20261102211000_v21_deletion_review_resolution_gate.sql');
 assert.match(sql,/old\.request_type='deletion'/);
 assert.match(sql,/old\.status not in \('in_review','resolved'\)/);
 assert.match(sql,/char_length\(btrim\(new\.admin_response\)\) < 80/);
 assert.doesNotMatch(sql,/old\.status is distinct from 'resolved'/);
 assert.match(sql,/before update on public\.data_rights_requests/);
 assert.doesNotMatch(sql,/delete from|drop table|truncate /i);
});

test('Vietnamese job search ignores accents and supports multiple words in any order',async()=>{
 const {normalizeJobSearch,matchesJobKeyword}=await import('../src/marketplace.js');
 const job={title:'Kế toán',location:'Hưng Yên',industry:'Tài chính',requirements:'Excel',companies:{name:'Đông Á'}};
 assert.equal(normalizeJobSearch('  ĐÔNG   Á  '),'dong a');
 for(const q of ['ke toan','Hưng Yên kế toán','excel dong a','tai chinh',''])assert.equal(matchesJobKeyword(job,q),true,q);
 assert.equal(matchesJobKeyword(job,'ke toan ha noi'),false);
 assert.equal(matchesJobKeyword(job,'<script>'),false);
});
test('saved jobs query by validated ID in bounded batches and exclude unapproved companies',async()=>{
 const {loadSavedPublicJobs}=await import('../src/marketplace.js');
 const ids=Array.from({length:102},(_,i)=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0'));
 const calls=[];
 const db={from(table){assert.equal(table,'jobs');const call={filters:[]};calls.push(call);return {select(fields){assert.match(fields,/companies!inner/);return this},eq(key,value){call.filters.push([key,value]);return this},in(key,values){assert.equal(key,'id');call.ids=values;return values.filter(id=>id!==ids[2]).map(id=>({id,companies:{status:id===ids[1]?'pending':'approved'}})).reverse()}}}};
 const result=await loadSavedPublicJobs(db,async value=>value,[...ids,ids[0],'invalid']);
 assert.deepEqual(calls.map(x=>x.ids.length),[100,2]);
 for(const call of calls)assert.deepEqual(call.filters,[['status','published'],['companies.status','approved']]);
 assert.deepEqual(result.map(x=>x.id),ids.filter((_,i)=>i!==1&&i!==2));
 assert.deepEqual(await loadSavedPublicJobs(db,async value=>value,['invalid']),[]);
 assert.equal(calls.length,2);
});

test('local CV builder uses text rendering and explicit printing without automatic upload',()=>{
 const code=read('src/account-features.js'),part=code.slice(code.indexOf('function bindCvBuilder'),code.indexOf('async function cv()'));
 assert.match(part,/body\.textContent=value/);
 assert.match(part,/window\.print\(\)/);
 assert.doesNotMatch(part,/innerHTML|localStorage|\.upload\(|fetch\(/);
 assert.match(read('src/app.css'),/body\.printing-cv/);
});
test('interview calendar creates a private local event without sending invitations',()=>{
 const code=read('src/app.js'),part=code.slice(code.indexOf("if(q('#interviewCalendar'))"),code.indexOf("if(q('#employerProfileForm'))"));
 assert.match(part,/CLASS:PRIVATE/);
 assert.match(part,/text\/calendar/);
 assert.doesNotMatch(part,/\.insert\(|fetch\(|ATTENDEE|full_name/);
});
test('notification click validates same-origin destination and referral privacy',()=>{
 const sw=read('sw.js').split('notificationclick')[1];
 assert.match(sw,/candidate\.origin===fallback\.origin/);
 assert.match(sw,/candidate\.pathname===fallback\.pathname/);
 assert.match(read('app.html'),/name="referrer" content="no-referrer"/);
});

test('admin requests exact counts separately from bounded moderation lists',()=>{
 const code=read('src/app.js').slice(read('src/app.js').indexOf('async function admin()'));
 assert.match(code,/count:'exact',head:true/);
 assert.match(code,/countRows\('jobs','published'\)/);
 assert.match(code,/countRows\('jobs'\)/);
 assert.match(code,/Number\.isSafeInteger\(count\)/);
});
test('offline navigation is network first and does not cache private content',()=>{
 const code=read('sw.js').split('addEventListener("fetch"')[1];
 assert.match(code,/req\.method!=="GET"\|\|req\.mode!=="navigate"/);
 assert.match(code,/url\.origin!==scope\.origin/);
 assert.match(code,/url\.search/);
 assert.match(code,/fetch\(req\)\.catch/);
 assert.match(code,/"Cache-Control":"no-store"/);
 assert.doesNotMatch(code,/caches\.|cache\.put/);
});

test('staging search RPC validates public result and clamps page size',async()=>{
 const {searchJobsOnServer}=await import('../src/marketplace.js');
 let args;const db={rpc(name,p){assert.equal(name,'search_public_jobs_v2');args=p;return {total:0,publicTotal:0,items:[],locations:[],industries:[]}}};
 await searchJobsOnServer(db,async p=>p,{keyword:'kế toán'},-1,'bad');
 assert.equal(args.p_page,1);assert.equal(args.p_size,12);assert.equal(args.p_company,null);
 await assert.rejects(searchJobsOnServer({rpc:()=>({total:1,publicTotal:1,items:[{id:'bad'}],locations:[],industries:[]})},async p=>p,{},1,''),/không hợp lệ/);
});
test('staging features are explicitly gated and CSS-only cache excludes private URLs',()=>{
 const app=read('src/app.js'),sw=read('sw.js');
 assert.match(app,/serverSearch:cfg\.serverSearch===true/);
 assert.match(app,/cfg\.interviews!==true/);
 assert.match(sw,/req\.destination!=="style"/);
 assert.match(sw,/new URL\("\.\/src\/app\.css",scope\)/);
});

test('theme preference stores only an allowlisted display mode',()=>{
 const theme=read('src/theme.js');assert.match(theme,/choices=\['system','light','dark'\]/);assert.match(theme,/localStorage\.setItem\(key,mode\)/);
 assert.doesNotMatch(theme,/user_id|email|fetch\(/);
});

test('interview notifications are recipient-scoped, read only in frontend and staging-gated',()=>{
 const code=read('src/app.js').split('async function renderInterviewPanel')[1].split('async function candidate()')[0];
 assert.match(code,/cfg\.interviews!==true/);
 assert.match(code,/from\('interview_events'\)\.select\('id,application_id,kind,created_at'\)\.eq\('recipient_id',owner\)/);
 assert.doesNotMatch(code,/from\('interview_events'\)\.(insert|update|delete)/);
});

test('in-app notification read receipts stay staging-gated and use invoker RPC',()=>{
 const app=read('src/app.js').split('async function interviewInbox()')[1].split('async function renderInterviewPanel')[0];
 assert.match(app,/cfg\.interviews!==true/);assert.match(app,/eq\('recipient_id',owner\)/);
 assert.match(app,/rpc\('mark_interview_event_read'/);
 const sql=read('docs/sql/application-interviews-staging.sql');
 assert.match(sql,/grant update\(read_at\) on public\.interview_events/);
 assert.match(sql,/volatile security invoker/);
});
test('CSV export contains aggregate counts, not candidate identifiers',()=>{
 const app=read('src/app.js').split("q('#exportReport').onclick")[1].split('function tableRows')[0];
 assert.match(app,/profile\?\.role!=='admin'/);assert.match(app,/periodCounts\[i\]/);assert.doesNotMatch(app,/full_name|cv_path|email|candidate_id/);
});

test('new abuse controls are staging-only and do not publish signals',()=>{
 const sql=read('docs/sql/recruitment-abuse-staging.sql');assert.match(sql,/revoke all on app_private\.job_review_signals from public,anon,authenticated/);assert.match(sql,/security invoker/);assert.doesNotMatch(sql,/update public\.jobs set status/i);
});

test('review center requires admin and explicit feature flag',()=>{
 const a=read('src/app.js').split('async function adminReview()')[1].split('async function admin()')[0];
 assert.match(a,/profile\?\.role!=='admin'/);assert.match(a,/cfg\.reviewSignals!==true/);assert.match(a,/rpc\('admin_job_review_signals'/);assert.doesNotMatch(a,/\.insert\(|\.update\(|\.delete\(/);
});

test('ứng tuyển giữ định danh và ngữ cảnh qua các bước bất đồng bộ',()=>{
 const js=read('src/app.js');
 const part=js.slice(js.indexOf('async function apply(jobId)'),js.indexOf('async function employer()'));
 assert.match(part,/const owner=user\.id,generation=navigationGeneration/);
 assert.match(part,/user\?\.id===owner&&profile\?\.role==='candidate'&&generation===navigationGeneration/);
 assert.match(part,/if\(!current\(\)\)return;/);
 assert.match(part,/!form\.isConnected\|\|btn\.disabled/);
 assert.match(part,/await validateCvPdf\(file\);if\(!active\(\)\)return;/);
 assert.match(part,/if\(!active\(\)\)return;await request\(db\.from\('applications'\)\.insert\(\{candidate_id:owner/);
 assert.match(part,/if\(active\(\)\)\{note\(/);
 assert.doesNotMatch(part,/\.remove\(/);
});

test('lọc ứng viên theo nhiều từ khóa không dấu và trạng thái đã cập nhật',async()=>{
 const {normalizeJobSearch}=await import('../src/marketplace.js');
 const source=read('src/app.js');
 const start=source.indexOf('function drawApplicants(){');
 const end=source.indexOf("\nif(q('#applicantSearch'))",start);
 assert.ok(start>=0&&end>start);
 const apps=[{id:'1',status:'submitted'},{id:'2',status:'reviewing'}];
 const applicantSearchIndex=new Map([['1',normalizeJobSearch('Nguyễn Văn An Kỹ sư')],['2',normalizeJobSearch('Trần Bình Kỹ sư')]]);
 const applicantRows=new Map(apps.map(app=>[app.id,{hidden:false}]));
 const fields={'#applicantSearch':{value:'nguyen ky'},'#applicantFilter':{value:'submitted'},'#applicantCount':{textContent:''}};
 const draw=new Function('current','q','apps','applicantSearchIndex','applicantRows','normalizeJobSearch',source.slice(start,end)+';return drawApplicants;')(()=>true,id=>fields[id],apps,applicantSearchIndex,applicantRows,normalizeJobSearch);
 draw();
 assert.equal(applicantRows.get('1').hidden,false);
 assert.equal(applicantRows.get('2').hidden,true);
 assert.equal(fields['#applicantCount'].textContent,'1 / 2 hồ sơ');
 apps[0].status='reviewing';
 draw();
 assert.equal(applicantRows.get('1').hidden,true);
 assert.equal(fields['#applicantCount'].textContent,'0 / 2 hồ sơ — Không tìm thấy hồ sơ phù hợp.');
 fields['#applicantFilter'].value='reviewing';
 draw();
 assert.equal(applicantRows.get('1').hidden,false);
});


test('đặt lại bộ lọc hồ sơ, trả tiêu điểm và bỏ qua phiên cũ',async()=>{
 const {normalizeJobSearch}=await import('../src/marketplace.js');
 const source=read('src/app.js');
 const start=source.indexOf('function drawApplicants(){');
 const end=source.indexOf('\n}\nasync function adminReview()',start);
 assert.ok(start>=0&&end>start);
 let active=true,focused=0;
 const apps=[{id:'1',status:'submitted'},{id:'2',status:'reviewing'}];
 const index=new Map([['1','nguyen an'],['2','tran binh']]);
 const rows=new Map(apps.map(app=>[app.id,{hidden:false}]));
 const fields={'#applicantSearch':{value:'khong co',focus(){focused++}},'#applicantFilter':{value:'hired'},'#applicantCount':{textContent:''},'#resetApplicantFilters':{}};
 new Function('current','q','apps','applicantSearchIndex','applicantRows','normalizeJobSearch',source.slice(start,end))(()=>active,id=>fields[id],apps,index,rows,normalizeJobSearch);
 assert.equal(fields['#applicantCount'].textContent,'0 / 2 hồ sơ — Không tìm thấy hồ sơ phù hợp.');
 fields['#resetApplicantFilters'].onclick();
 assert.equal(fields['#applicantSearch'].value,'');
 assert.equal(fields['#applicantFilter'].value,'');
 assert.equal(fields['#applicantCount'].textContent,'2 / 2 hồ sơ');
 assert.equal(focused,1);
 assert.ok([...rows.values()].every(row=>!row.hidden));
 active=false;
 fields['#applicantSearch'].value='nguyen';
 fields['#resetApplicantFilters'].onclick();
 assert.equal(fields['#applicantSearch'].value,'nguyen');
 assert.equal(focused,1);
});


test('dashboard ứng viên bỏ phản hồi cũ khi đổi vai trò, tài khoản hoặc điều hướng',async()=>{
 const source=read('src/app.js');
 const start=source.indexOf('async function candidate()');
 const end=source.indexOf('async function apply(jobId)',start);
 assert.ok(start>=0&&end>start);
 for(const change of ['role','owner','navigation','none']){
  let resolve,rendered=0,panels=0;
  const pending=new Promise(r=>{resolve=r});
  const query={select(){return this},eq(key,value){assert.equal(key,'candidate_id');assert.equal(value,'owner');return this},order(){return this}};
  const state={user:{id:'owner'},profile:{role:'candidate'},generation:1};
  const root={set innerHTML(value){rendered++;assert.match(value,/Lịch sử ứng tuyển/)}};
  const run=new Function('state','db','request','root','heading','statCard','renderInterviewPanel',
   'let user=state.user,profile=state.profile,navigationGeneration=state.generation;'+source.slice(start,end)+
   ';return {run:candidate,change(kind){if(kind==="role")profile={role:"employer"};if(kind==="owner")user={id:"other"};if(kind==="navigation")navigationGeneration++}}'
  )(state,{from(){return query}},()=>pending,root,()=>'',()=>'',async()=>{panels++});
  const task=run.run();run.change(change);resolve([]);await task;
  assert.equal(rendered,change==='none'?1:0,change);
  assert.equal(panels,change==='none'?1:0,change);
 }
});


test('lịch sử ứng tuyển có tên truy cập, tiêu đề cột và trạng thái rỗng phù hợp',async()=>{
 const source=read('src/app.js');
 const start=source.indexOf('async function candidate()');
 const end=source.indexOf('async function apply(jobId)',start);
 assert.ok(start>=0&&end>start);
 for(const apps of [[],[{status:'submitted',created_at:'2026-12-15T00:00:00Z',jobs:{title:'Kế toán',companies:{name:'Doanh nghiệp mẫu'}}}]]){
  const root={innerHTML:''};
  const query={select(){return this},eq(){return this},order(){return this}};
  const run=new Function('user','profile','navigationGeneration','db','request','root','heading','statCard','renderInterviewPanel','e','badge',source.slice(start,end)+';return candidate;')(
   {id:'owner'},{role:'candidate'},1,{from(){return query}},async()=>apps,root,()=>'',()=>'',async()=>{},String,String);
  await run();
  assert.match(root.innerHTML,/<h2 id="candidate-history-heading">Lịch sử ứng tuyển<\/h2>/);
  if(apps.length){
   assert.match(root.innerHTML,/<div class="table-wrap" role="region" aria-labelledby="candidate-history-heading" tabindex="0">/);
   assert.match(root.innerHTML,/<table aria-labelledby="candidate-history-heading">/);
   assert.equal((root.innerHTML.match(/<th scope="col">/g)||[]).length,4);
   assert.match(root.innerHTML,/Kế toán/);
  }else{
   assert.match(root.innerHTML,/Chưa có hồ sơ/);
   assert.doesNotMatch(root.innerHTML,/tabindex="0"/);
  }
 }
});


test('Phiên cũ không ghi đè hồ sơ khi truy vấn trả về đảo thứ tự', async()=>{
 const source=read('src/app.js');
 const start=source.indexOf('async function session(){');
 const end=source.indexOf('let navigationGeneration=',start);
 assert.ok(start>=0&&end>start);
 let resolveOld, signalOld;
 const oldProfile=new Promise(resolve=>{resolveOld=resolve});
 const started=new Promise(resolve=>{signalOld=resolve});
 let calls=0, syncs=0;
 const db={auth:{getUser:async()=>({data:{user:{id:++calls===1?'old':'new'}}})},
 from:()=>({select:()=>({eq:(_key,id)=>({single:()=>{if(id==='old'){signalOld();return oldProfile}return Promise.resolve({id})}})})})};
 const nodes={'#accountLink':{},'#logoutBtn':{classList:{toggle(){}}}};
 const harness=new Function('db','request','q','syncSavedAccount',
  'let sessionGeneration=0,user=null,profile=null;'+source.slice(start,end)+';return {session,state:()=>({user,profile})};'
 )(db,p=>p,key=>nodes[key],async()=>{syncs++});
 const old=harness.session();
 await started;
 assert.equal(await harness.session(),true);
 resolveOld({id:'old'});
 assert.equal(await old,false);
 assert.deepEqual(harness.state(),{user:{id:'new'},profile:{id:'new'}});
 assert.equal(syncs,1);
});


test('đồng bộ lại tài khoản A khi chuyển A sang B rồi quay lại A',async()=>{
 const source=read('src/app.js');
 const start=source.indexOf('let syncedAccount=null;');
 const end=source.indexOf('function note(',start);
 assert.ok(start>=0&&end>start);
 let resolveB,startedB;
 const pendingB=new Promise(resolve=>{resolveB=resolve});
 const started=new Promise(resolve=>{startedB=resolve});
 const reads=[],views=[];
 const db={from(table){assert.equal(table,'saved_jobs');return {
  select(){return this},eq(key,id){assert.equal(key,'user_id');this.owner=id;return this},
  order(){return this},limit(){reads.push(this.owner);if(this.owner==='B'){startedB();return pendingB}return Promise.resolve([{job_id:'job-A'}])}
 }}};
 const marketplace={setCloudSaved(owner,ids){views.push([owner,ids])},bookmarks:{all:()=>[],clear(){}}};
 const h=new Function('db','request','marketplace','let user={id:"A"};'+source.slice(start,end)+';return {run:syncSavedAccount,switchTo(id){user={id}}};')(db,p=>p,marketplace);
 await h.run();
 h.switchTo('B');const old=h.run();await started;
 h.switchTo('A');await h.run();
 resolveB([{job_id:'job-B'}]);await old;
 assert.deepEqual(reads,['A','B','A']);
 assert.deepEqual(views.at(-1),['A',['job-A']]);
});
