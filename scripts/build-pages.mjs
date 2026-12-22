import {cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';

const target='dist';
const publicAssets=['index.html','app.html','src/app.js','src/marketplace.js','src/bookmarks.js','src/account-features.js','src/push-notifications.js','src/pdf-safety.js','src/privacy-rights.js','src/turnstile-auth.js','src/google-auth.js','src/profile-contact.js','src/interview-workflow.js','src/report-export.js','src/theme.js','src/app.css','config.public.js','config.notifications.js','config.turnstile.js','config.google.js','manifest.webmanifest','sw.js'];
rmSync(target,{recursive:true,force:true});
for(const file of publicAssets){
  if(!existsSync(file)) throw Error('Thiếu tài nguyên phát hành: '+file);
  mkdirSync(dirname(target+'/'+file),{recursive:true});
  cpSync(file,target+'/'+file);
}
const config=readFileSync('config.public.js','utf8');
const match=config.match(/window\.HYJOBS_CONFIG\s*=\s*(\{[\s\S]*?\});/);
if(!match)throw Error('Tệp config.public.js không hợp lệ');
const data=JSON.parse(match[1]);
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(data.url||''))throw Error('URL Supabase công khai không hợp lệ');
if(!String(data.anonKey||'').startsWith('sb_publishable_'))throw Error('Phải sử dụng khóa Supabase publishable');
if(readFileSync('app.html','utf8').includes('src="./config.js"'))throw Error('app.html đang tham chiếu đường dẫn config.js cũ');
if(!readFileSync('app.html','utf8').includes('src="./config.public.js"'))throw Error('app.html phải tải cấu hình công khai');
if(!readFileSync('app.html','utf8').includes('href="./src/app.css"'))throw Error('app.html phải tải biểu định kiểu responsive');
writeFileSync(target+'/.nojekyll','');
writeFileSync(target+'/release-manifest.json',JSON.stringify({commit:process.env.GITHUB_SHA||null,builtAt:new Date().toISOString(),assets:publicAssets},null,2));
console.log('Đã tạo gói GitHub Pages chỉ gồm tài nguyên công khai trong danh sách cho phép; không phát hành migration cơ sở dữ liệu hoặc tệp riêng tư.');
