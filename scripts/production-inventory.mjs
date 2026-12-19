// Run after build:preview. The manifest identifies shipped files, never rights.
import {execFileSync} from 'node:child_process';
import {readFileSync, mkdirSync, writeFileSync, existsSync} from 'node:fs';
import {posix as path} from 'node:path';
import {runEventAudit} from './audit_events.mjs';

const git = (...args)=>execFileSync('git', args, {encoding:'utf8',maxBuffer:8e6}).trimEnd();
const root='dist/desktop-app/www/';
const runtime=JSON.parse(readFileSync(root+'data/runtime-asset-manifest.json'));
const build=JSON.parse(readFileSync(root+'data/build-metadata.json'));
const commit=git('rev-parse','HEAD');
if(!build.commit || !commit.startsWith(build.commit)) throw Error('Build preview from this commit first');
const shipped=new Map(runtime.files.map(f=>[f.file,f]));
const inventory=git('ls-tree','-rz','HEAD').split('\0').filter(Boolean).map(line=>{
 const [record,file]=line.split('\t');
 const [mode,type,object]=record.split(' ');
 const entry=shipped.get(file);
 return {file,object,mode,type,inPreview:!!entry||file==='data/runtime-asset-manifest.json',bytes:entry?.bytes};
});
const modules={};
for(const {file} of inventory) {
 if(!file.startsWith('src/')||!file.endsWith('.js'))continue;
 const source=readFileSync(file,'utf8');
 const imports=Array.from(source.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+\.js)['"]/g),
                          m=>path.join(path.dirname(file),m[1]));
 const exports=Array.from(source.matchAll(/\bexport\s+(?:async\s+)?(?:function|class|const|let)\s+(\w+)/g),m=>m[1]);
 modules[file]={imports:[...new Set(imports)],exports,lines:source.split('\n').length};
}
const reachable=new Set();
function visit(file) {
 if(reachable.has(file)||!modules[file])return;
 reachable.add(file);
 for(const dependency of modules[file].imports)visit(dependency);
}
visit('src/main.js');
const approvals='docs/production/commercial-approvals.json';
const approved=existsSync(approvals)?JSON.parse(readFileSync(approvals)):{};
const rights=inventory.filter(e=>e.file.startsWith('assets/')).map(({file,inPreview,object})=>{
 const ref=approved['www/'+file],sha256=shipped.get(file)?.sha256;
 const signedOff=!!(sha256&&ref?.licenseEvidence&&sha256===ref.sha256);
 return {file,object,inPreview,sha256,source:ref?.source??null,author:ref?.author??null,
  license:ref?.licenseEvidence??null,attribution:ref?.attribution??null,modified:ref?.modified??null,
  commercial:signedOff?'evidence recorded':'hold'};
});
const report={commit,environment:[process.platform,process.arch,process.version],build,
 tracked:inventory.length,modules:Object.keys(modules).length,reachable:reachable.size,
 outsideMainGraph:Object.keys(modules).filter(f=>!reachable.has(f)),
 runtime:runtime.runtimeFileCount,runtimeBytes:runtime.runtimeTotalBytes,
 assets: rights.length,previewAssets:rights.filter(x=>x.inPreview).length,
 previewHolds:rights.filter(x=>x.inPreview&&x.commercial==='hold').length};
const out='dist/production/';
mkdirSync(out,{recursive:true});
for(const [file,data] of Object.entries({summary:report,inventory,modules,rights,events:runEventAudit({simulateHorizons:false})})){
 writeFileSync(out+file+'.json',JSON.stringify({commit,environment:report.environment,data},null,2)+'\n');
}
console.log(JSON.stringify(report,null,2));
