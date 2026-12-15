import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';

// 1. Syntax check every non-bundle application JS file.
for (const entry of readdirSync('src', {recursive: true})) {
 if (!entry.endsWith('.js') || entry.endsWith('.bundle.js')) continue;
 const result = spawnSync(process.execPath, ['--check', path.join('src', entry)], {stdio: 'inherit'});
 if (result.status !== 0) process.exit(result.status || 1);
}

// 2. Static asset integrity check: verify every literal assets/... webp/png/jpg/svg/css reference exists on disk.
const missingAssets = [];
const literalRe = /(['"`])((?:\.\.\/)*assets\/[A-Za-z0-9_./-]+\.(?:webp|png|jpg|jpeg|svg|mp3|ogg|wav|json|webmanifest))\1/g;
const scanFiles = ['index.html', 'assets/court-theme.css'];
for (const entry of readdirSync('src', {recursive: true})) {
 if (entry.endsWith('.bundle.js')) continue;
 if (entry.endsWith('.js') || entry.endsWith('.css')) scanFiles.push(path.join('src', entry));
}
for (const file of scanFiles) {
 if (!existsSync(file)) continue;
 const content = readFileSync(file, 'utf8');
 let m;
 while ((m = literalRe.exec(content)) !== null) {
  const raw = m[2];
  // Skip template prefixes or manifest runtime fetches handled conditionally
  if (raw.includes('${') || raw.endsWith('/manifest.json')) continue;
  const resolved = raw.startsWith('../')
   ? path.normalize(path.join(path.dirname(file), raw))
   : raw;
  if (!existsSync(resolved)) {
   missingAssets.push(`${file} -> ${raw} (resolved: ${resolved})`);
  }
 }
}
if (missingAssets.length) {
 console.error(`Missing static assets referenced in code (${missingAssets.length}):`);
 for (const item of missingAssets.slice(0, 30)) console.error('  -', item);
 process.exit(1);
}

console.log('All application source files passed syntax & static asset integrity checks.');

// Link the whole campaign graph. Syntax checks alone miss absent named exports.
const link=spawnSync(process.execPath,['--experimental-vm-modules','scripts/link-campaign.mjs'],{stdio:'inherit'});
if(link.status!==0)process.exit(1);
