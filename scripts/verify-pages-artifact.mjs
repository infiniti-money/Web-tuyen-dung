import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';

const root=resolve(process.env.HYJOBS_ARTIFACT_DIR || 'dist');
const manifestPath=join(root,'release-manifest.json');
if(!existsSync(manifestPath))throw Error('Thiếu release manifest');
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
if(!Array.isArray(manifest.assets)||!manifest.assets.includes('app.html')||!manifest.assets.includes('sw.js'))
 throw Error('Release manifest thiếu điểm vào công khai bắt buộc');
for(const asset of manifest.assets){
 if(typeof asset!=='string'||asset.startsWith('/')||asset.split(/[\\/]/).includes('..')||! /^[a-zA-Z0-9._/-]+$/.test(asset))
  throw Error('Đường dẫn tài nguyên trong release manifest không hợp lệ');
 if(!existsSync(join(root,asset)))throw Error('Thiếu tài nguyên trong danh sách cho phép: '+asset);
}
const allowedFiles=new Set([...manifest.assets,'release-manifest.json','.nojekyll']);
const forbidden=new Set(['.env','.git','.github','supabase','node_modules','tests','scripts']);
const walk=(dir)=>{
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const absolute=join(dir,entry.name),relative=absolute.slice(root.length+1).split(sep).join('/');
  if(forbidden.has(entry.name)||entry.name.endsWith('.map')||entry.name.endsWith('.sql'))
   throw Error('Tệp bị cấm trong gói phát hành: '+relative);
  if(entry.isDirectory()){
   if(!manifest.assets.some(asset=>asset.startsWith(relative+'/')))throw Error('Thư mục không có trong danh sách phát hành: '+relative);
   walk(absolute);
  }else if(!allowedFiles.has(relative)){
   throw Error('Tệp không có trong danh sách phát hành: '+relative);
  }
 }
};
walk(root);
console.log('Đã xác minh gói Pages công khai và release manifest.');
