import './package_desktop.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/desktop-app/',import.meta.url));
fs.copyFileSync(fileURLToPath(new URL('launch-preview.py',import.meta.url)),path.join(root,'launch.py'));
for(const [label,option] of [['Play',''],['Demo',' --demo']]){
 fs.writeFileSync(path.join(root,label+'.command'),'#!/bin/sh\ncd "$(dirname "$0")"\npython3 launch.py'+option+'\n',{mode:0o755});
 fs.writeFileSync(path.join(root,label+'.bat'),'@echo off\r\ncd /d "%~dp0"\r\npy -3 launch.py'+option+'\r\npause\r\n');
}
fs.copyFileSync(fileURLToPath(new URL('../docs/PLAYTEST.md',import.meta.url)),path.join(root,'READ-ME.md'));
