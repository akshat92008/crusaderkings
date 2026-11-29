import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {workspaceIcons,hometownIcons,paintedIconFor} from '../src/ui/illustrated-panels.js';

test('illustrated navigation uses installed artwork',()=>{
 for(const icon of new Set([...Object.values(workspaceIcons),...Object.values(hometownIcons)])){
  assert.ok(existsSync(new URL('../assets/ui-v2/icons/painted-'+icon+'.png',import.meta.url)),icon);
 }
});
test('illustration matching preserves semantic categories',()=>{
 assert.equal(paintedIconFor('Royal council'),'chancellor');
 assert.equal(paintedIconFor('Propose alliance'),'diplomacy');
 assert.equal(paintedIconFor('Recruit cavalry'),'marshal');
 assert.equal(paintedIconFor('Research technology'),'tech');
 assert.equal(paintedIconFor('Unknown placeholder'),null);
});
