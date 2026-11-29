import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist', 'web');
const required = ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js', 'src', 'data', 'assets'];
const notices = ['LICENSE', 'THIRD_PARTY_LICENSES.txt', 'docs/HISTORICAL_CONTEXT.md', 'docs/COMMERCIAL_LICENSING.md', 'docs/production/ASSET_LICENSE_REGISTER.md', 'docs/production/AUDIO_RIGHTS_LEDGER.md', 'docs/production/0ad_asset_provenance.json'];

for (const rel of required) {
  if (!fs.existsSync(path.join(root, rel))) throw new Error('Missing runtime path: ' + rel);
}
fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(out, {recursive: true});
for (const rel of [...required, ...notices]) {
  const source = path.join(root, rel);
  if (!fs.existsSync(source)) continue;
  const destination = path.join(out, rel);
  fs.mkdirSync(path.dirname(destination), {recursive: true});
  fs.cpSync(source, destination, {recursive: true});
}
for (const rel of ['index.html', 'src/main.js', 'data/world.json']) {
  if (!fs.statSync(path.join(out, rel)).isFile()) throw new Error('Invalid deployment output: ' + rel);
}
console.log('Vercel static game build ready at ' + out);
