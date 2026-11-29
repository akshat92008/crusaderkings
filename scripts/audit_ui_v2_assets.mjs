import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function webpDimensions(b){
 if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')throw Error('Invalid WebP');
 for(let i=12;i+8<=b.length;){const kind=b.toString('ascii',i,i+4),n=b.readUInt32LE(i+4),p=i+8;if(p+n>b.length)throw Error('Truncated WebP chunk');
  if(kind==='VP8X'&&n>=10)return [1+b.readUIntLE(p+4,3),1+b.readUIntLE(p+7,3)];
  if(kind==='VP8L'&&n>=5){const bits=b.readUInt32LE(p+1);return [1+(bits&0x3fff),1+((bits>>>14)&0x3fff)]}
  if(kind==='VP8 '&&n>=10)return [b.readUInt16LE(p+6)&0x3fff,b.readUInt16LE(p+8)&0x3fff];
  i=p+n+(n&1);
 }
 throw Error('Missing WebP dimension chunk');
}
export function auditUiAssets(root=ROOT){
 const m=JSON.parse(fs.readFileSync(path.join(root,'assets/ui-v2/manifest.json'),'utf8')),errors=[],records=[];
 const css=['tokens','primitives','shell','screens'].map(n=>fs.readFileSync(path.join(root,'src/ui/v2',n+'.css'),'utf8')).join('\n');
 for(const [key,entry] of Object.entries(m.assets)){
  try{
   let resolved=root;for(const part of entry.path.split('/')){if(!fs.readdirSync(resolved).includes(part))throw Error('Missing path or case mismatch: '+entry.path);resolved=path.join(resolved,part)}
   const b=fs.readFileSync(resolved), record={key,path:entry.path,bytes:b.length};
   if(b.length>entry.maxBytes)throw Error('Over budget '+b.length);
   if(entry.path.endsWith('.webp')){const [width,height]=webpDimensions(b);record.width=width;record.height=height;if(entry.width&&entry.width!==width||entry.height&&entry.height!==height)throw Error('Unexpected dimensions '+width+'×'+height);}
   if(entry.format==='woff2'&&b.toString('ascii',0,4)!=='wOF2')throw Error('Invalid WOFF2');
   if(!css.includes(entry.path))throw Error('No UI stylesheet reference');
   records.push(record);
  }catch(e){errors.push(key+': '+e.message)}
 }
 for(const [key,c] of Object.entries(m.components)){
  if(key.startsWith('button.'))for(const state of ['default','hover','pressed','selected','focus','disabled'])if(!c.states.includes(state))errors.push(key+': missing '+state);
  for(const name of [c.asset,...Object.values(c.assetStates||{})].filter(Boolean))if(!m.assets[name])errors.push(key+': unknown semantic asset '+name);
 }
 const fontDir=path.join(root,'assets/ui-v2/fonts');
 const unreferenced=fs.existsSync(fontDir)?fs.readdirSync(fontDir).filter(n=>n.endsWith('.woff2')&&!records.some(r=>r.path.endsWith('/'+n))):[];
 for(const name of unreferenced)errors.push('Unreferenced runtime font: '+name);
 return {assets:records,errors};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=auditUiAssets();console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;
}
