// Isolate annual political decisions. No monthly income, campaigns or player orders.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,restoreGame,snapshot} from '../src/simulation.js';
import {tickPolitics} from '../src/dynastic-politics.js';
const world=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
let g=createGame(world,'england');
const pledges=new Set(),honored=new Set(),rulers=new Set(),lastGift=new Map();
let weddings=0,maternal=0,settlements=0,gifts=0;
for(let year=1;year<=50;year++){
 g.turn=12*year;g.year=1450+year;
 tickPolitics(g,world);
 const p=g.politics;
 for(const [id,s] of Object.entries(p.realms)){
  assert.ok(Number.isFinite(g.factions[id].treasury)&&p.people[s.ruler]?.alive,id);
  if(id===g.player)continue;
  rulers.add(id+'|'+s.ruler);
  if(s.compact)pledges.add(id+'|'+s.compact.ruler);
  if(s.lastFamilySettlement)honored.add(id+'|'+s.lastFamilySettlement.turn);
 }
 for(const m of p.marriages){
  if(m.turn!==g.turn||m.domestic||m.personal)continue;
  const a=p.people[m.a],b=p.people[m.b];
  if(a.realm===b.realm)continue;
  assert.ok(![a.realm,b.realm].includes(g.player));
  assert.equal(a.spouse,b.id);
  assert.equal(b.spouse,a.id);
  weddings++;
  if(m.lineage==='maternal')maternal++;
  if(m.settlement)settlements++;
  if(m.diplomaticGift){
   assert.equal(m.diplomaticGift,250);
   assert.ok(g.turn-(lastGift.get(a.realm)??-60)>=60);
   lastGift.set(a.realm,g.turn);
   gifts++;
  }
 }
 if(year%10===0){
  console.log(JSON.stringify({year,rulers:rulers.size,pledges:pledges.size,honored:honored.size,weddings,maternal,settlements,gifts}));
  g=restoreGame(snapshot(g),world);
 }
}
