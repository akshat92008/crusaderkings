import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UI_V2_DIR = path.join(ROOT, 'assets', 'ui-v2');
const MANIFEST_PATH = path.join(UI_V2_DIR, 'manifest.json');
const MAX_ASSET_BYTES = 1_500_000;

function readPngDimensions(buf) {
 if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
 return {width: buf.readUInt32BE(16), height: buf.readUInt32BE(20)};
}

function walkFiles(dir) {
 const out = [];
 for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) out.push(...walkFiles(full));
  else out.push(full);
 }
 return out;
}

function hasExactCasePath(relPath) {
 const parts = relPath.split('/').filter(Boolean);
 let cur = ROOT;
 for (const part of parts) {
  const names = fs.readdirSync(cur);
  if (!names.includes(part)) return false;
  cur = path.join(cur, part);
 }
 return true;
}

export function auditUiV2Assets() {
 const errors = [];
 const warnings = [];
 if (!fs.existsSync(MANIFEST_PATH)) {
  errors.push('Missing assets/ui-v2/manifest.json');
  return {ok: false, errors, warnings, checked: 0};
 }
 let manifest;
 try {
  manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
 } catch (err) {
  errors.push('Invalid manifest JSON: ' + err.message);
  return {ok: false, errors, warnings, checked: 0};
 }
 const entries = Object.entries(manifest.assets || {});
 const referenced = new Set([path.resolve(MANIFEST_PATH)]);
 if (!entries.length) errors.push('Manifest contains no asset entries');

 for (const [key, spec] of entries) {
  if (!spec?.path || typeof spec.path !== 'string') {
   errors.push(`Entry ${key} missing path`);
   continue;
  }
  if (!hasExactCasePath(spec.path)) {
   errors.push(`Missing or case-mismatched asset for ${key}: ${spec.path}`);
   continue;
  }
  const abs = path.resolve(ROOT, spec.path);
  referenced.add(abs);
  const stat = fs.statSync(abs);
  if (stat.size <= 0) errors.push(`Zero-byte asset for ${key}: ${spec.path}`);
  if (stat.size > MAX_ASSET_BYTES) warnings.push(`Oversized asset (${Math.round(stat.size / 1024)}KB): ${spec.path}`);
  const ext = path.extname(abs).toLowerCase();
  const buf = fs.readFileSync(abs);
  if (ext === '.png') {
   const dim = readPngDimensions(buf);
   if (!dim || dim.width <= 0 || dim.height <= 0) errors.push(`Invalid PNG header for ${key}: ${spec.path}`);
   else if (spec.kind === '9slice' && (dim.width < 16 || dim.height < 16)) {
    errors.push(`9-slice texture too small (${dim.width}x${dim.height}): ${spec.path}`);
   }
  } else if (ext === '.svg') {
   const text = buf.toString('utf8');
   if (!text.includes('<svg') || !text.includes('</svg>')) errors.push(`Invalid SVG markup for ${key}: ${spec.path}`);
  } else if (ext === '.webp') {
   if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    errors.push(`Invalid WebP header for ${key}: ${spec.path}`);
   }
  }
  if (!Array.isArray(spec.states) || !spec.states.length) {
   errors.push(`Asset ${key} declares no UI states`);
  }
 }

 const onDisk = walkFiles(UI_V2_DIR).map(p => path.resolve(p));
 for (const abs of onDisk) {
  if (!referenced.has(abs)) {
   errors.push(`Unreferenced file in assets/ui-v2/: ${path.relative(ROOT, abs)}`);
  }
 }

 return {ok: errors.length === 0, errors, warnings, checked: entries.length};
}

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
  if (!Number.isFinite(entry.maxBytes)) continue;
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
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 const res = auditUiV2Assets();
 res.errors.push(...auditUiAssets().errors);
 res.ok = !res.errors.length;
 console.log(`UI-v2 Asset Audit: checked ${res.checked} entries, ${res.errors.length} error(s), ${res.warnings.length} warning(s).`);
 for (const w of res.warnings) console.warn('WARN:', w);
 for (const e of res.errors) console.error('ERROR:', e);
 if (!res.ok) process.exit(1);
}
