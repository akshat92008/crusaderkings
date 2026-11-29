import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {paintedIconFor} from '../src/ui/illustrated-panels.js';
import {buildingRoleForKey} from '../src/hometown-3d.js';
import {HOME_BUILDINGS} from '../src/hometown.js';
test('campaign illustrations map meaningful categories to existing icons',()=>{
 for(const [label,icon] of [['Military recruitment','marshal'],['War score','war'],['Dynastic succession','crown'],['Research','tech'],['Food reserve','food'],['Treasury','gold'],['Court','chancellor']]){
  assert.equal(paintedIconFor(label),icon);
  assert.ok(existsSync(new URL('../assets/ui-v2/icons/painted-'+icon+'.png',import.meta.url)));
 }
 assert.equal(paintedIconFor('unrelated'),null);
});
test('all capital building types are assigned a model role and scenery is local',()=>{
 const m=JSON.parse(readFileSync(new URL('../assets/hometown/0ad/manifest.json',import.meta.url),'utf8'));
 for(const key of Object.keys(HOME_BUILDINGS))assert.ok(buildingRoleForKey(key)!=='house'||key==='house',key);
 for(const [family,props] of Object.entries(m.regionalScenery)){assert.ok(m.families[family]);for(const p of Object.values(props))assert.ok(existsSync(new URL('../'+p,import.meta.url)),p);}
});
