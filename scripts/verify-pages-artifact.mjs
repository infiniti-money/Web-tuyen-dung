import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';

const root=resolve('dist');
const manifestPath=join(root,'release-manifest.json');
if(!existsSync(manifestPath))throw Error('Missing release manifest');
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
if(!Array.isArray(manifest.assets)||!manifest.assets.includes('app.html')||!manifest.assets.includes('sw.js'))
 throw Error('Release manifest does not contain required public entry points');
for(const asset of manifest.assets){
 if(typeof asset!=='string'||asset.startsWith('/')||asset.split(/[\\/]/).includes('..')||! /^[a-zA-Z0-9._/-]+$/.test(asset))
  throw Error('Invalid asset path in release manifest');
 if(!existsSync(join(root,asset)))throw Error('Missing allowlisted asset: '+asset);
}
const allowedFiles=new Set([...manifest.assets,'release-manifest.json','.nojekyll']);
const forbidden=new Set(['.env','.git','.github','supabase','node_modules','tests','scripts']);
const walk=(dir)=>{
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const absolute=join(dir,entry.name),relative=absolute.slice(root.length+1).split(sep).join('/');
  if(forbidden.has(entry.name)||entry.name.endsWith('.map')||entry.name.endsWith('.sql'))
   throw Error('Forbidden release artifact: '+relative);
  if(entry.isDirectory()){
   if(!manifest.assets.some(asset=>asset.startsWith(relative+'/')))throw Error('Unlisted release directory: '+relative);
   walk(absolute);
  }else if(!allowedFiles.has(relative)){
   throw Error('Unlisted release file: '+relative);
  }
 }
};
walk(root);
console.log('Verified public Pages artifact and release manifest.');
