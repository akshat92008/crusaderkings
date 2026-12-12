import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {unitPoseFrame,unitFacingRow} from '../src/banner-renderer.js';
const manifest=JSON.parse(readFileSync('assets/battle/sprites/manifest.json'));
test('all campaign miniature sheets have a complete compass of lossless frames',()=>{
 assert.equal(Object.keys(manifest.cultures).length,19);
 for(const roster of [...Object.values(manifest.cultures),manifest.units]){
  assert.ok(Object.keys(roster).length>=10);
  for(const {url,frames,frameW,frameH,rows} of Object.values(roster)){
   const bytes=readFileSync(url);
   assert.equal(bytes.toString('ascii',12,16),'VP8L',url);
   const dims=bytes.readUInt32LE(21);
   assert.equal((dims&16383)+1,frameW*frames,url);
   assert.equal(((dims>>>14)&16383)+1,frameH*rows,url);
   assert.equal(frames,12,url);assert.equal(rows,8,url);
  }
 }
});
test('march, clash and retreat use distinct poses',()=>{
 const frame=g=>unitPoseFrame(g,0,0);
 assert.equal(frame({}),0);
 assert.deepEqual(Array.from({length:8},(_,i)=>unitPoseFrame({moving:true},i/10,0)),manifest.poses.march);
 assert.deepEqual([.35,.1].map(attackPulse=>frame({moving:true,attackPulse})),manifest.poses.attack);
 assert.equal(frame({hitFlash:.1,attackPulse:.1}),10);
 assert.equal(frame({routed:true,hitFlash:.1}),11);
});
test('world heading selects the correct row for both cameras, withdrawal and attack',()=>{
 assert.deepEqual(manifest.directions,'S SE E NE N NW W SW'.split(' '));
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,g={facingX:Math.sin(a),facingZ:Math.cos(a)};
  assert.equal(unitFacingRow(g),i);
  assert.equal(unitFacingRow(g,-1),(12-i)%8);
 }
 const g={side:'attacker',moving:true,vx:2,vz:0,facingZ:-1};
 assert.equal(unitFacingRow(g),2);
 assert.equal(unitFacingRow({...g,attackPulse:.2}),4);
 assert.equal(unitFacingRow({...g,routed:true}),0);
 assert.equal(unitFacingRow({...g,routed:true},-1),4);
});
test('each starting realm resolves to a regional army and a small map sprite',async()=>{
 const {spriteCultureGroup}=await import('../src/game-art.js');
 for(const f of JSON.parse(readFileSync('data/world.json')).factions){
  const key=spriteCultureGroup(f.id);
  assert.ok(manifest.cultures[key]?.infantry,f.id);
  assert.ok(readFileSync('assets/battle/sprites/markers/'+key+'.webp').length>0);
 }
 assert.notEqual(spriteCultureGroup('vijayanagara'),spriteCultureGroup('bahmani'));
});
