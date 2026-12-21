import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

const root='dist';
const manifestPath=join(root,'release-manifest.json');
if(!existsSync(manifestPath))throw Error('Missing release manifest');
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
if(!Array.isArray(manifest.assets)||!manifest.assets.includes('app.html')||!manifest.assets.includes('sw.js'))
 throw Error('Release manifest does not contain required public entry points');
for(const asset of manifest.assets)if(!existsSync(join(root,asset)))throw Error('Missing allowlisted asset: '+asset);
const forbidden=new Set(['.env','.git','.github','supabase','node_modules','tests','scripts']);
const walk=(dir)=>{
 for(const name of readdirSync(dir,{withFileTypes:true})){
  if(forbidden.has(name.name)||name.name.endsWith('.map')||name.name.endsWith('.sql'))
   throw Error('Forbidden release artifact: '+join(dir,name.name));
  if(name.isDirectory())walk(join(dir,name.name));
 }
};
walk(root);
console.log('Verified public Pages artifact and release manifest.');
