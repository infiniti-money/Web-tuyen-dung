import {existsSync,readdirSync,lstatSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';

const root=resolve(process.env.HYJOBS_ARTIFACT_DIR || 'dist');
for(const entry of ['index.html','app.html','sw.js']) {
 if(!existsSync(join(root,entry))) throw Error('Artifact rollback thiếu điểm vào: '+entry);
}
const forbidden=new Set(['.env','.git','.github','supabase','node_modules','tests','scripts']);
function walk(dir) {
 for(const entry of readdirSync(dir,{withFileTypes:true})) {
  const absolute=join(dir,entry.name),relative=absolute.slice(root.length+1).split(sep).join('/');
  if(forbidden.has(entry.name)||entry.name.endsWith('.map')||entry.name.endsWith('.sql')) {
   throw Error('Artifact rollback chứa tệp bị cấm: '+relative);
  }
  if(entry.isSymbolicLink()) throw Error('Artifact rollback không chấp nhận liên kết tượng trưng: '+relative);
  if(entry.isDirectory()) walk(absolute);
  else if(!entry.isFile()) throw Error('Artifact rollback chứa mục không phải tệp: '+relative);
 }
}
if(!lstatSync(root).isDirectory()) throw Error('Artifact rollback không phải thư mục');
walk(root);
process.stdout.write('Đã xác minh artifact rollback cũ: điểm vào công khai đủ, không có tệp riêng tư.\n');
