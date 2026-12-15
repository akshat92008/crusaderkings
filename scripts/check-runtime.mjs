import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
export function checkRuntime(root){
 const get=file=>fs.readFileSync(path.join(root,file),'utf8');
 const files=fs.readdirSync(root,{recursive:true}).filter(f=>fs.statSync(path.join(root,f)).isFile()).map(f=>f.split(path.sep).join('/'));
 const paths=new Set(files);
 const missing=new Set();
 function expect(name){
  const rel=path.posix.normalize(name);
  if(rel!=='.'&&!paths.has(rel))missing.add(rel);
 }
 for(const file of files){
  if(!fs.statSync(path.join(root,file)).size)throw Error('Empty runtime file '+file);
  if(/(^|\/)(0ad|packs|sources?|characters_3d)\/|\.(mp3|glb|gltf|zip|7z|blend|psd)$|three-battle|hometown-3d/i.test(file))throw Error('Blocked runtime file '+file);
 }
 const queue=['src/main.js'],seen=new Set();
 while(queue.length){
  const file=queue.pop();
  if(seen.has(file)||!paths.has(file))continue;
  seen.add(file);
  for(const [,mod] of get(file).matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+\.js)['"]/g)){
   const target=path.posix.join(path.posix.dirname(file),mod);
   expect(target);
   queue.push(target);
  }
 }
 for(const [,file] of get('sw.js').matchAll(/'\.\/([^']+)'/g))expect(file);
 for(const [,file] of get('index.html').matchAll(/(?:src|href)="((?:src|assets|data)\/[^"]+)"/g))expect(file.split('?')[0]);
 for(const [,file] of get('assets/battle/sprites/manifest.json').matchAll(/"(assets\/[^"]+\.webp)"/g))expect(file);
 for(const file of ['menu','europe','india','eastAsia','general','war','intrigue','succession'])expect('assets/score/'+file+'.ogg');
 if(missing.size)throw Error('Missing runtime files '+[...missing].join(', '));
 const hash=filename=>createHash('sha256').update(fs.readFileSync(path.join(root,filename))).digest('hex');
 const manifest=files.filter(f=>f!=='data/runtime-asset-manifest.json').sort().map(file=>({file,bytes:fs.statSync(path.join(root,file)).size,sha256:hash(file)}));
 const total=manifest.reduce((n,f)=>n+f.bytes,0);
 if(total>=400e6)throw Error('Playtest exceeds 400 MB');
 fs.writeFileSync(path.join(root,'data/runtime-asset-manifest.json'),JSON.stringify({runtimeFileCount:manifest.length,runtimeTotalBytes:total,files:manifest},null,2));
 console.log('Checked',seen.size,'modules and',manifest.length,'runtime files.',(total/1e6).toFixed(2),'MB');
}
