import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const result=await build({entryPoints:['preview/deccan.js'],bundle:true,write:false,format:'iife',minify:true,target:'es2022'});
const template=readFileSync('preview/deccan.html','utf8');
mkdirSync('dist',{recursive:true});
writeFileSync('dist/Reign-1450-Deccan.html',template.replace('/* GAME */',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
