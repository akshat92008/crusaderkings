import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createGame,advanceMonth,snapshot,restoreGame,raiseRealmLevy,recruitmentQuote} from '../src/simulation.js';
import {openHometown,homeRealm,CAPITAL_KEYS,CAPITAL_SITES,HOME_RESEARCH} from '../src/hometown.js';
import {capitalArt} from '../src/capital-art.js';
import {featuredStartsCatalog} from '../src/expanded-content.js';
import {councilTaskAction} from '../src/council-tasks.js';
import {validatePortableSave} from '../src/portable-save.js';
import {buildHistoricalWorld,expandHistoricalWorld,densifyHistoricalWorld} from '../src/historical-world.js';
import {populateGlobalKingdoms} from '../src/world-kingdoms-1450.js';
const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const w=populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(data('world'),data('historical-polities-1450')))));
test('All featured campaigns and compact research facilities exist on the release map',()=>{
 assert.equal(w.provinces.length,929);
 assert.equal(w.factions.length,122);
 const starts=featuredStartsCatalog();
 assert.equal(new Set(starts.map(x=>x.id)).size,12);
 for(const {id} of starts)assert.ok(w.factions.some(f=>f.id===id),id);
 assert.equal(CAPITAL_KEYS.length,15);
 assert.equal(new Set(CAPITAL_SITES).size,17);
 for(const d of Object.values(HOME_RESEARCH))assert.ok(CAPITAL_KEYS.includes(d.building),d.id);
 const arts=new Set();
 for(const realm of ['ming','france','ottomans','vijayanagara']){
  for(const key of ['town',...CAPITAL_KEYS]){
   const img=capitalArt(realm,key,'',1).match(/src="([^"]+)"/)[1];
   assert.ok(existsSync(img),img);
   arts.add(img);
  }
 }
 assert.equal(arts.size,28);
});
test('Full atlas retains standing orders, paid recruitment and steward projects across saves',()=>{
 const g=createGame(w,'vijayanagara');
 assert.ok(openHometown(g,w).ok);
 const h=homeRealm(g),f=g.factions[g.player];
 h.stock={wood:3000,stone:3000,iron:3000};
 f.treasury=5000;f.food=500;
 const q=recruitmentQuote(g,h.capital,'infantry');
 assert.ok(raiseRealmLevy(g,g.player,h.capital,'infantry').ok);
 assert.equal(f.food,500-q.foodCost);
 assert.ok(recruitmentQuote(g,h.capital,'infantry').manpower<=q.manpower-q.count);
 assert.equal(f.treasury,5000-q.cost);
 assert.ok(councilTaskAction(g,'marshal','toggle-office').ok);
 h.autoBuild=true;
 advanceMonth(g,w);
 assert.ok(h.queue.length===1);
 for(const key of ['gold','food']){
  const receipt=g.monthClose[key];
  assert.equal(receipt.opening+receipt.regular+receipt.other,receipt.closing);
 }
 const raw=snapshot(g);
 validatePortableSave(raw);
 const loaded=restoreGame(raw,w);
 assert.equal(loaded.councilTasks.byOffice[g.player].marshal,true);
 assert.equal(homeRealm(loaded).autoBuild,true);
 assert.equal(homeRealm(loaded).queue[0].key,h.queue[0].key);
 assert.equal(loaded.factions[g.player].treasury,f.treasury);
 assert.equal(loaded.factions[g.player].food,f.food);
 advanceMonth(loaded,w);
 assert.equal(loaded.turn,2);
});

import {deccanOrder,advanceDeccan,deccanPanel} from '../src/deccan.js';
for(const route of ['treaty','defence']){
 test('Deccan '+route+' carries a paid council order through construction, save and succession',()=>{
  let g=createGame(w,'vijayanagara');
  assert.ok(openHometown(g,w).ok);
  assert.ok(deccanOrder(g,w,route).ok);
  assert.equal(deccanOrder(g,w,route).ok,false);
  for(let i=0;i<24&&g.deccan?.stage==='working';i++)advanceMonth(g,w);
  assert.equal(g.deccan?.stage,'build');
  assert.match(deccanPanel(g,w,String),/Upgrade/);
  assert.ok(deccanOrder(g,w,'build').ok);
  const raw=snapshot(g);
  validatePortableSave(raw);
  g=restoreGame(raw,w);
  for(let i=0;i<12&&g.deccan.stage==='building';i++)advanceMonth(g,w);
  assert.equal(g.deccan.stage,'petition');
  const choice=route==='treaty'?'charter':'honour';
  assert.ok(deccanOrder(g,w,choice).ok);
  assert.equal(deccanOrder(g,w,choice).ok,false);
  const court=g.politics.realms[g.player];
  court.ruler=court.council.steward;
  advanceDeccan(g);
  assert.equal(g.deccan.inherited,true);
  const n=g.deccan.lines.length;
  advanceDeccan(g);
  assert.equal(g.deccan.lines.length,n);
 });
}
