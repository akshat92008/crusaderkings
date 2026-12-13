import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,snapshot,restoreGame,advanceMonth} from '../src/simulation.js';
import {openHometown,homeRealm,homeCapital,issueDistrictOrder,districtQuote,setStewardPlan,tickHometown,resolveCapitalEvent,queueHome,cancelHome} from '../src/hometown.js';

const world={provinces:[{id:'a'},{id:'b'}]};
function setup(){
 const g={player:'r',turn:0,year:1450,month:0,factions:{r:{treasury:1500,food:500,legitimacy:0,stability:0}},
  provinces:{a:{id:'a',owner:'r',development:9,unrest:7,buildings:{market:1,barracks:1}},
   b:{id:'b',owner:'r',development:1,buildings:{}}},armies:{},campaignWar:{occupations:{}},log:[]};
 openHometown(g,world);
 g.hometown.buildings.a={granary:1,palace:1};
 return g;
}
function month(g){g.turn++;tickHometown(g,world);}
test('grain and trade openings lead to different outcomes with a shared three-month cooldown',()=>{
 const relief=setup(),trade=setup();
 assert.ok(issueDistrictOrder(relief,'granary').ok);
 assert.equal(relief.provinces.a.unrest,0);
 assert.equal(relief.factions.r.food,455);
 assert.ok(issueDistrictOrder(trade,'market').ok);
 assert.equal(homeRealm(trade).stock.wood,220);
 for(let i=0;i<3;i++){
  assert.equal(issueDistrictOrder(trade,'palace').ok,false);
  month(relief);month(trade);tickHometown(trade,world);
  assert.equal(trade.factions.r.treasury,1480+16*(i+1));
 }
 assert.ok(issueDistrictOrder(trade,'palace').ok);
 assert.equal(trade.factions.r.legitimacy,4);
 assert.equal(relief.factions.r.treasury,1500);
 assert.equal(trade.provinces.a.unrest,7);
 assert.equal(homeRealm(trade).fair,undefined);
});
test('barracks resupply only the most weary local friendly army and never overfill morale',()=>{
 const g=setup();
 assert.equal(districtQuote(g,'barracks').ok,false);
 g.armies=[['r','a',99],['s','a',1],['r','b',10],['r','a',95]].map(([owner,province,morale],id)=>({owner,province,morale,id}));
 assert.ok(issueDistrictOrder(g,'barracks').ok);
 assert.deepEqual(g.armies.map(a=>a.morale),[99,1,10,100]);
 assert.equal(homeRealm(g).stock.iron,90);
});
test('occupation stops fair income, freezes work and preserves placements through liberation',()=>{
 const g=setup(),h=homeRealm(g);
 h.positions.market=2;
 assert.ok(issueDistrictOrder(g,'market').ok);
 assert.ok(queueHome(g,world,'town','town','a').ok);
 month(g);
 const cash=g.factions.r.treasury,left=h.queue[0].remaining;
 g.campaignWar.occupations.a={by:'s'};
 month(g);
 assert.equal(homeCapital(g,world),null);
 assert.equal(h.queue[0].remaining,left);
 assert.equal(h.fair,undefined);
 assert.equal(g.factions.r.treasury,cash);
 delete g.campaignWar.occupations.a;
 month(g);
 assert.equal(h.queue[0].remaining,left-1);
 assert.equal(h.positions.market,2);
 assert.equal(g.factions.r.treasury,cash);
});
test('steward protects both reserves, follows priorities and records refunds',()=>{
 const g=setup(),h=homeRealm(g);
 h.autoBuild=true;
 assert.ok(setStewardPlan(g,'trade').ok);
 g.factions.r.treasury=400;month(g);
 assert.equal(h.queue.length,0);
 g.factions.r.treasury=1000;g.factions.r.food=49;month(g);
 assert.equal(h.queue.length,0);
 g.factions.r.food=500;month(g);
 assert.equal(h.queue[0].key,'market');
 assert.ok(cancelHome(g,h.queue[0].id).ok);
 assert.equal(g.factions.r.treasury,1000);
 assert.match(h.accounts[0].text,/Refund/);
});
test('invalid, occupied and unaffordable choices cannot spend or award resources',()=>{
 const g=setup(),f=g.factions.r;
 g.hometown.pendingEvent={realm:'r',capital:'a',id:'cap_arms_tournament',title:'Tournament'};
 f.treasury=0;
 assert.equal(resolveCapitalEvent(g,'wrong').ok,false);
 assert.equal(resolveCapitalEvent(g,'fund_tourney').ok,false);
 g.campaignWar.occupations.a={by:'s'};
 assert.equal(resolveCapitalEvent(g,'drill_militia').ok,false);
 assert.equal(f.stability,0);
 delete g.campaignWar.occupations.a;
 assert.ok(resolveCapitalEvent(g,'drill_militia').ok);
 assert.equal(f.stability,3);
});
test('damage and shortages block orders without spending or starting cooldown',()=>{
 const g=setup(),h=homeRealm(g);
 h.damagedBuildings={market:30};
 assert.equal(issueDistrictOrder(g,'market').ok,false);
 h.damagedBuildings={};h.stock.wood=29;
 assert.equal(issueDistrictOrder(g,'market').ok,false);
 assert.equal(g.factions.r.treasury,1500);
 assert.equal(h.nextOrder,undefined);
});
test('real campaign saves retain pending fair, priority, history and cooldown',()=>{
 const w=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
 const g=createGame(w,'england');openHometown(g,w);
 g.provinces[homeCapital(g,w)].buildings.market=1;
 g.factions.england.treasury=1500;
 setStewardPlan(g,'harvest');
 assert.ok(issueDistrictOrder(g,'market').ok);
 const loaded=restoreGame(snapshot(g),w);
 advanceMonth(loaded,w);
 const h=homeRealm(loaded);
 assert.equal(h.plan,'harvest');
 assert.ok(h.accounts.some(row=>row.text.includes('Fair tolls 1/3')));
 assert.equal(issueDistrictOrder(loaded,'market').ok,false);
});
