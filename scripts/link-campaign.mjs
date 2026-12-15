import {SourceTextModule} from 'node:vm';
import {readFileSync} from 'node:fs';
const modules=new Map();
function read(url){
 if(!modules.has(url.href)){
  const source=readFileSync(url,'utf8');
  if(!source.trim())throw Error('Empty campaign module '+url);
  modules.set(url.href,new SourceTextModule(source,{identifier:url.href}));
 }
 return modules.get(url.href);
}
await read(new URL('../src/main.js',import.meta.url)).link((name,parent)=>read(new URL(name,parent.identifier)));
console.log('Linked '+modules.size+' campaign modules.');
