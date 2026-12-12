import {checkRuntime} from './check-runtime.mjs';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
export function copyRuntime(ROOT,WWW){
const topFiles = [
 'index.html', 'styles.css', 'manifest.webmanifest', 'sw.js', 'LICENSE', 'THIRD_PARTY_LICENSES.txt',
 'docs/HISTORICAL_CONTEXT.md', 'docs/COMMERCIAL_LICENSING.md', 'docs/HOMETOWN.md',
 'docs/production/ASSET_LICENSE_REGISTER.md',
 'docs/production/MOD_ASSET_LEGAL_AUDIT.md',
 'docs/production/AUDIO_RIGHTS_LEDGER.md',
 'docs/production/0ad_asset_provenance.json'
];

const copyDirs = [
 'src', 'data', 'assets/branding', 'assets/game-art', 'assets/hometown',
 'assets/battle/sprites', 'assets/battle/characters',
 'assets/battle/arenas', 'assets/ui/parchment', 'assets/ui-v2', 'assets/three/basis',
 'assets/audio/sfx/kenney', 'assets/score', 'assets/capital',
 'assets/icons',
 'assets/terrain'
];

const explicitAssets = [
 'assets/favicon.svg', 'assets/court-theme.css', 'assets/hometown.css',
 'assets/court-compass.svg', 'assets/monarch-crest.svg',
 'assets/audio/sfx/kenney_impact-sounds-LICENSE.txt',
 'assets/audio/sfx/kenney_interface-sounds-LICENSE.txt',
 'assets/archery_range.png', 'assets/barracks.png', 'assets/blacksmith.png', 'assets/castle.png',
 'assets/stable.png', 'assets/watchtower_wooden_full_size.png', 'assets/house1.png', 'assets/house1b.png', 'assets/house1c.png'
];

function copyFileRel(rel) {
 const url=rel.split(path.sep).join('/');
 if(/(^|\/)(0ad|packs|sources?|characters_3d)\/|\.(mp3|glb|gltf|zip|7z|blend|psd)$|^src\/(three-battle[^/]*|battlefield-art|hometown-3d)\.js$/i.test(url))return 0;
 if(/\.png$/i.test(url)&&fs.existsSync(path.join(ROOT,rel))&&fs.statSync(path.join(ROOT,rel)).size>8000000)return 0;
 const src = path.join(ROOT, rel);
 if (!fs.existsSync(src)) return 0;
 const dst = path.join(WWW, rel);
 fs.mkdirSync(path.dirname(dst), { recursive: true });
 fs.copyFileSync(src, dst);
 return 1;
}

function walkCopy(dirRel) {
 const base = path.join(ROOT, dirRel);
 if (!fs.existsSync(base)) return 0;
 let count = 0;
 for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
  const rel = path.join(dirRel, entry.name);
  if (entry.isDirectory()) count += walkCopy(rel);
  else count += copyFileRel(rel);
 }
 return count;
}

let copied = 0;
for (const f of [...topFiles, ...explicitAssets]) copied += copyFileRel(f);
for (const d of copyDirs) copied += walkCopy(d);

const page=fs.readFileSync(path.join(WWW,'index.html'),'utf8');
fs.writeFileSync(path.join(WWW,'demo.html'),page.replace('<html lang="en">','<html lang="en" data-demo>'));
const meta={product:'Reign 1450',version:'0.1.0-playtest'};
try{
 meta.commit=execFileSync('git',['rev-parse','--short','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
 meta.branch=execFileSync('git',['branch','--show-current'],{cwd:ROOT,encoding:'utf8'}).trim();
}catch{}
fs.writeFileSync(path.join(WWW,'data/build-metadata.json'),JSON.stringify(meta));
checkRuntime(WWW);
return copied;
}
