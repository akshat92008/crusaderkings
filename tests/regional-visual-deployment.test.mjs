import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {freeDeploymentCell,arrangeCardArmy} from '../src/simple-card-battle.js';
import {detailedRegionalFamilyForRealm} from '../src/three-battle.bundle.js';
import {hometownRegionalFamily} from '../src/hometown-3d.js';

test('free field deployment preserves arbitrary legal coordinates and rejects overlap or opposing side',()=>{
 const g={id:'a',side:'attacker',x:0,z:20};
 const ally={id:'b',side:'attacker',x:15,z:20};
 assert.deepEqual(freeDeploymentCell([g,ally],g,3.25,21.75,1),{x:3.25,z:21.75});
 assert.equal(freeDeploymentCell([g,ally],g,15,20,1),null);
 assert.equal(freeDeploymentCell([g,ally],g,0,-20,1),null);
 assert.deepEqual(freeDeploymentCell([g],g,-8.3,-18.2,-1),{x:-8.3,z:-18.2});
});
test('Ottoman troop roster is Persian and its runtime files exist',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../assets/battle/0ad/manifest.json',import.meta.url),'utf8'));
 assert.equal(detailedRegionalFamilyForRealm('ottomans'),'ottoman');
 for(const role of Object.values(manifest.families.ottoman.roles)){
  assert.match(role.assetId,/persians/);
  assert.ok(existsSync(new URL('../'+role.path,import.meta.url)),role.path);
 }
});
test('capital families select regional building sets with existing runtime files',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../assets/hometown/0ad/manifest.json',import.meta.url),'utf8'));
 for(const [realm,family] of [['ottomans','persia'],['vijayanagara','india'],['ming','east_asia'],['mali','africa'],['england','europe']]){
  assert.equal(hometownRegionalFamily(realm),family);
  for(const key of ['townHall','barracks','farm','market','church','fort']){
   const path=manifest.families[family][key];
   assert.ok(existsSync(new URL('../'+path,import.meta.url)),path);
  }
 }
});
