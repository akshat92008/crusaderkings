import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public');
const required = ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js', 'src', 'data', 'assets'];
import {copyRuntime} from './runtime-files.mjs';
for(const rel of required)if(!fs.existsSync(path.join(root,rel)))throw Error('Missing '+rel);
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
copyRuntime(root,out);
for (const rel of ['index.html', 'src/main.js', 'data/world.json']) {
  if (!fs.statSync(path.join(out, rel)).isFile()) throw new Error('Invalid deployment output: ' + rel);
}
console.log('Vercel static game build ready at ' + out);
