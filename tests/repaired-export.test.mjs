import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,restoreGame,snapshot,advanceMonth} from '../src/simulation.js';
import {startRoyalProgressAction,currentNarrativeDrama,resolveNarrativeDrama,conveneRoyalAudience} from '../src/narrative-drama.js';
import {composeEmergentDrama} from '../src/campaign-story-engine.js';
const world=JSON.parse(readFileSync('data/world.json'));
test('tour visits the advertised stops across a saved audience',()=>{
 let g=createGame(world,'france',{seed:1450});
 const start=startRoyalProgressAction(g,world,'grand_tour');
 assert.ok(start.ok,start.msg);
 for(const stop of start.progress.stops){
  g=restoreGame(snapshot(g),world);
  const current=currentNarrativeDrama(g,world);
  assert.equal(current.cast.provinceId,stop.provinceId);
  assert.ok(resolveNarrativeDrama(g,world,current.choices[1].id).ok);
  if(stop.index<2){
   for(let i=0;i<3;i++)advanceMonth(g,world);
   const next=conveneRoyalAudience(g,world);
   assert.ok(next.ok,next.msg);
  }
 }
 const progress=g.narrativeDrama.realms.france.progress;
 assert.ok(!progress.active&&progress.stops.every(s=>s.visited));
});
test('turn zero fingerprints count and exhausted variants rotate',()=>{
 const g=createGame(world,'france',{seed:1450});
 const rs={playedArcs:{}},titles=new Set();
 const provinceOverride=Object.values(g.provinces).find(p=>p.owner==='france').id;
 for(let i=0;i<8;i++)titles.add(composeEmergentDrama(g,world,'france',rs,{preferredArchetype:'provincial_petition',provinceOverride}).title);
 assert.equal(titles.size,8);
});
