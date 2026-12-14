import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,recruit,recruitmentQuote,advanceMonth,startMarch,concludeBattle,snapshot,restoreGame} from '../src/simulation.js';
import {deccanOrder,advanceDeccan,deccanPanel} from '../src/deccan.js';
import {openHometown,homeCapital,queueHomeProject} from '../src/hometown.js';
import {investmentSlots} from '../src/kingdom-depth.js';

const w=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const game=()=>createGame(structuredClone(w),'vijayanagara');
test('muster quote is bound to the province, turn, unit and sequence',()=>{
 const g=game(),id=homeCapital(g,w),f=g.factions[g.player];
 const q=recruitmentQuote(g,id),gold=f.treasury,food=f.food;
 for(const patch of [{provinceId:'x'},{turn:-1},{type:'archers'},{sequence:4},{cost:0}]){
  assert.ok(!recruit(g,id,'infantry',{...q,...patch}).ok);
 }
 assert.ok(recruit(g,id,'infantry',q).ok);
 assert.ok(!recruit(g,id,'infantry',q).ok);
 assert.equal(f.treasury,gold-q.cost);
 assert.equal(f.food,food-q.foodCost);
 g.provinces[id].conscripted=1e6;
 assert.ok(!recruit(g,id,'infantry').ok);
 assert.equal(f.treasury,gold-q.cost);
});

test('AI protects reserves, scales investment and remusters without infantry manpower',()=>{
 assert.equal(investmentSlots(100,200,10),0);
 assert.equal(investmentSlots(9000,-1,10),1);
 assert.equal(investmentSlots(9000,130,10),4);
 const g=game(),r='bahmani',f=g.factions[r];
 for(const a of Object.values(g.armies))if(a.owner===r)delete g.armies[a.id];
 f.treasury=2000;f.food=700;
 for(const p of Object.values(g.provinces).filter(p=>p.owner===r)){
  p.population=40;p.conscripted=88;
 }
 advanceMonth(g,w);
 assert.equal(f.lastMuster?.type,'cavalry');
 assert.ok(f.lastMuster.count<=35);
});

for(const route of ['treaty','defence'])test(route+' reaches a single succession reward through capital construction',()=>{
 let g=game();
 const act=k=>deccanOrder(g,w,k);
 assert.ok(act(route).ok);
 assert.match(deccanPanel(g,w,String),/progress/);
 assert.ok(!act(route).ok);
 for(let i=0;i<20&&g.deccan.stage==='working';i++)advanceMonth(g,w);
 assert.equal(g.deccan.stage,'build');
 if(route==='treaty'){
  openHometown(g,w);
  assert.ok(queueHomeProject(g,w,g.player,'building','market',homeCapital(g,w)).ok);
 }else assert.ok(act('build').ok);
 for(let i=0;i<10&&g.deccan.stage!=='petition';i++)advanceMonth(g,w);
 assert.equal(g.deccan.stage,'petition');
 g=restoreGame(snapshot(g),w);
 const court=g.politics.realms[g.player],f=g.factions[g.player];
 const reward=route==='treaty'?'charter':'honour';
 assert.ok(act(reward).ok);
 assert.ok(!act(reward).ok);
 court.ruler=court.heir;
 f.stability=f.legitimacy=50;
 advanceDeccan(g);advanceDeccan(g);
 assert.equal(f[reward==='charter'?'stability':'legitimacy'],53);
});

test('regional field losses create a single saved family relief claim',()=>{
 let g=game();
 deccanOrder(g,w,'treaty');
 const from=homeCapital(g,w);
 const to=w.provinces.find(p=>p.id===from).neighbors.find(id=>g.provinces[id].owner==='gujarat');
 const b=startMarch(g,w,from,to);
 assert.equal(b.type,'battle');
 const result={fieldBattle:true,victory:false,attackerRemaining:.7,enemyRemaining:.9};
 assert.ok(concludeBattle(g,b,result,w).ok);
 assert.ok(!concludeBattle(g,b,result,w).ok);
 g=restoreGame(snapshot(g),w);
 assert.equal(g.deccan.campaigns.length,1);
 assert.equal(g.deccan.battle.enemy,'gujarat');
 const f=g.factions[g.player],gold=f.treasury,cost=g.deccan.battle.cost;
 assert.ok(cost>0);
 assert.ok(deccanOrder(g,w,'relief').ok);
 assert.ok(!deccanOrder(g,w,'relief').ok);
 assert.equal(f.treasury,gold-cost);
});
