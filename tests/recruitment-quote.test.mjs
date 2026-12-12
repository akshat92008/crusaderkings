import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createGame,recruit,recruitmentQuote} from '../src/simulation.js';
const world=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
function setup(){
 const g=createGame(world,'ottomans');
 const p=Object.values(g.provinces).find(p=>p.owner===g.player);
 const f=g.factions[g.player];
 f.treasury=10000;
 return {g,p,f};
}
test('displayed recruitment quote exactly matches gold and troops charged',()=>{
 const {g,p,f}=setup();
 p.population=100;
 for(const type of ['infantry','archers','cavalry']){
  const count=()=>Object.values(g.armies).filter(a=>a.owner===g.player).reduce((n,a)=>n+a[type],0);
  const gold=f.treasury,food=f.food,troops=count(),q=recruitmentQuote(g,p.id,type);
  assert.ok(q.available);
  assert.ok(recruit(g,p.id,type,q).ok);
  assert.equal(gold-f.treasury,q.cost);
  assert.equal(food-f.food,q.foodCost);
  assert.equal(count()-troops,q.count);
  assert.equal(recruit(g,p.id,type,q).ok,false);
  assert.equal(gold-f.treasury,q.cost);
 }
});
test('depleted manpower blocks a third order without charging the treasury or food',()=>{
 const {g,p,f}=setup();
 for(const t of ['infantry','archers'])assert.ok(recruit(g,p.id,t).ok);
 const q=recruitmentQuote(g,p.id,'cavalry');
 assert.match(q.reason,/manpower depleted/);
 const before=[f.food,f.treasury,p.conscripted];
 assert.equal(recruit(g,p.id,'cavalry').ok,false);
 assert.deepEqual([f.food,f.treasury,p.conscripted],before);
});
