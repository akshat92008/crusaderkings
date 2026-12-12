import {declareCasusBelliWar} from '../src/campaign-war.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {chooseCompetitiveOrder} from '../src/competitive-economy.js';
import {advanceMonth,createGame,snapshot,restoreGame} from '../src/simulation.js';
import {tickStrategy} from '../src/strategic-ai.js';
import {coalitionAgainst} from '../src/diplomacy-systems.js';

const world=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const basics={gold:700,food:500,goldFlow:20,foodFlow:10,reserve:120,capability:0,militaryValue:8};
const market={id:'market',gold:260,goldFlow:13,foodFlow:0,capability:0};
const farm={id:'farm',gold:180,goldFlow:4,foodFlow:8,capability:0,strategicValue:30};
const levy={id:'levy',gold:120,goldFlow:-4,foodFlow:-2,capability:50};

test('forecast compares investment returns, famine prevention and mobilization',()=>{
 assert.equal(chooseCompetitiveOrder(basics,[market,farm,levy]).id,'market');
 assert.equal(chooseCompetitiveOrder({...basics,food:10,foodFlow:-5},[levy,market,farm]).id,'farm');
 assert.equal(chooseCompetitiveOrder({...basics,capability:90,militaryValue:11},[market,farm,levy]).id,'levy');
});

test('a costly army that will exhaust its provisions cannot outrank productive investments',()=>{
 assert.equal(chooseCompetitiveOrder({...basics,food:20,foodFlow:0,capability:100,militaryValue:100},[market,levy]).id,'market');
 assert.equal(chooseCompetitiveOrder({...basics,gold:230,goldFlow:-12,capability:100,militaryValue:100},[levy]),null);
});

test('saving for a much better investment can beat immediate spending',()=>{
 const expansion={id:'expand',gold:600,goldFlow:42,foodFlow:0,capability:0};
 const repair={id:'repair',gold:120,goldFlow:4,foodFlow:0,capability:0};
 const saving={...basics,gold:660,goldFlow:25,reserve:120};
 assert.equal(chooseCompetitiveOrder(saving,[repair,expansion]),null);
 assert.equal(chooseCompetitiveOrder({...saving,gold:735},[repair,expansion]).id,'expand');
});

test('a Hard rival invests following the campaign clock and its order survives a save',()=>{
 const map={...world,provinces:['england','france','burgundy'].map(id=>{
  const p=world.provinces.find(x=>x.owner===id);
  return {...p,neighbors:[],development:8,population:140};
 }),factions:world.factions.filter(f=>['england','france','burgundy'].includes(f.id))};
 const g=createGame(map,'england');
 g.kingdom.difficulty='hard';
 Object.assign(g.factions.france,{treasury:850,food:950,stability:75,relations:{burgundy:30}});
 const a=Object.values(g.armies).find(a=>a.owner==='france');
 a.infantry=460;
 const before=g.provinces[a.province].buildings.market;
 for(let i=0;i<3;i++)advanceMonth(g,map);
 const spending=g.strategy.plans.france.spending;
 assert.ok(spending?.monthlyGold>0);
 assert.ok(g.provinces[a.province].buildings.market>before||Object.keys(g.kingdom.tradePacts).includes('burgundy|france'));
 assert.deepEqual(restoreGame(snapshot(g),map).strategy.plans.france.spending,spending);
});

test('Hard courts contain a hostile regional power even before it has high infamy',()=>{
 const picked=['england','france','burgundy'].map(id=>world.provinces.find(p=>p.owner===id));
 const [player,rival,other]=picked;
 const extra=world.provinces.filter(p=>!picked.includes(p)).slice(0,5).map(p=>({...p,owner:'england',neighbors:[]}));
 const map={...world,provinces:[
  {...player,neighbors:[rival.id,other.id]},{...rival,neighbors:[player.id]},{...other,neighbors:[player.id]},...extra
 ],factions:world.factions.filter(f=>['england','france','burgundy'].includes(f.id))};
 const g=createGame(map,'england');
 g.kingdom.difficulty='hard';
 Object.assign(g.factions.france,{relations:{england:-8},prestige:5});
 Object.assign(g.factions.burgundy,{relations:{england:-8},prestige:5});
 Object.values(g.armies).find(a=>a.owner==='england').infantry=650;
 g.turn=6;
 tickStrategy(g,map);
 const coalition=coalitionAgainst(g,'england');
 assert.ok(coalition?.members.includes('france'));
 assert.ok(coalition?.members.includes('burgundy'));

 // An actual player declaration must activate the league without an alliance.
 g.factions.england.prestige=100;
 g.factions.burgundy.treasury=950;
 g.conflict.claims['england:'+rival.id]={realm:'england',province:rival.id,expires:24};
 const result=declareCasusBelliWar(g,map,'england','france','county_claim',rival.id);
 assert.ok(result.ok,result.msg);
 assert.deepEqual(result.war.allies.defender,['burgundy']);
 const response=g.diplomacy.aid[result.war.id+':burgundy'];
 assert.equal(response.realm,'france');
 assert.ok(response.strength>0,'no overland route through hostile England');
 assert.equal(g.factions.burgundy.treasury,750);
});
