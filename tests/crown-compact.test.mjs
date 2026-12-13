import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createGame,restoreGame,snapshot} from '../src/simulation.js';
import {compactCandidates,politicsAction,successionPreview,removePoliticalCharacter,currentSuccessionWarEvent,resolveSuccessionWarEvent} from '../src/dynastic-politics.js';
import {addClaim,claimantCandidates,isImprisoned} from '../src/feudal-systems.js';
import {conflictAction} from '../src/political-conflict.js';
import {renderDynasty} from '../src/kingdom-ui.js';
import {resolveSuccessionBargain} from '../src/succession-pipeline.js';

const world=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const id='vijayanagara';
function court(){
 const g=createGame(world,id),s=g.politics.realms[id],r=g.politics.people[s.ruler];
 const heir=successionPreview(g,id),kin=compactCandidates(g)[0];
 const f=g.factions[id];
 f.legitimacy=100;
 f.treasury=500;
 return {g,s,r,heir,kin,f};
}
const reload=g=>restoreGame(snapshot(g),world);
const answer=(g,action)=>resolveSuccessionWarEvent(g,world,action);

test('Vijayanagara • immediate settlement binds one relative for two years and leaves a record after a second death',()=>{
 const {g,r,heir,kin,f}=court();
 // An experienced adult successor in a solvent realm.
 heir.age=25;
 Object.assign(heir.skills,{diplomacy:8,martial:8,stewardship:8});
 const gold=kin.wealth??0;
 assert.match(renderDynasty(g,String),/compact-now/);
 addClaim(g,kin.id,id,{titleId:'k:'+id});
 assert.ok(politicsAction(g,world,'compact-now',kin.id,heir.id).ok);
 assert.equal(f.treasury,380);
 assert.equal(kin.wealth,gold+120);
 assert.equal(politicsAction(g,world,'compact-now',kin.id,heir.id).ok,false);
 const loaded=reload(g);
 removePoliticalCharacter(loaded,world,r.id);
 const s=loaded.politics.realms[id];
 assert.equal(s.ruler,heir.id);
 assert.equal(s.crownHistory[0].outcome,'smooth_accession');
 assert.equal(currentSuccessionWarEvent(loaded),null);
 assert.ok(!claimantCandidates(loaded,id).some(c=>c.person===kin.id));
 assert.match(renderDynasty(loaded,String),/120 gold before accession/);
 loaded.turn+=24;
 assert.ok(claimantCandidates(loaded,id).some(c=>c.person===kin.id));
 removePoliticalCharacter(loaded,world,heir.id);
 assert.equal(reload(loaded).politics.realms[id].crownHistory[1].from,r.name);
});

test('Vijayanagara • the heir pays once from the inherited treasury',()=>{
 const {g,r,heir,kin,f}=court();
 assert.ok(politicsAction(g,world,'compact-later',kin.id,heir.id).ok);
 assert.equal(f.treasury,500);
 const loaded=reload(g);
 removePoliticalCharacter(loaded,world,r.id);
 assert.equal(loaded.factions[id].treasury,320);
 assert.equal(reload(loaded).factions[id].treasury,320);
 assert.match(renderDynasty(loaded,String),/180 gold at accession/);
});

function broken(){
 const {g,r,heir,kin,f}=court();
 assert.ok(politicsAction(g,world,'compact-later',kin.id,heir.id).ok);
 f.treasury=0;
 removePoliticalCharacter(g,world,r.id);
 assert.equal(currentSuccessionWarEvent(g)?.claimantId,kin.id);
 assert.ok(kin.grievances.some(x=>x.against===heir.id));
 return {g,kin,heir,f};
}

test('Vijayanagara • failed promise can be renegotiated, invalid choices and insufficient funds leave the dispute intact',()=>{
 const {g,kin,f}=broken();
 const before=JSON.stringify(g);
 for(const action of ['invalid','crush_claimant','bribe_claimant'])assert.equal(answer(g,action).ok,false);
 assert.equal(JSON.stringify(g),before);
 f.treasury=160;
 assert.ok(answer(g,'bribe_claimant').ok);
 assert.equal(f.treasury,0);
 assert.equal(answer(g,'bribe_claimant').ok,false);
 assert.ok(!claimantCandidates(g,id).some(x=>x.person===kin.id));
 assert.match(renderDynasty(reload(g),String),/160 gold settlement/);
});

test('Vijayanagara • opposition takes the field and concessions actually transfer the crown',()=>{
 const {g,kin}=broken();
 const v=Object.values(g.politics.holdings).find(h=>h.realm===id);
 v.lord=kin.id;v.loyalty=20;
 assert.ok(answer(g,'confront_foreign').ok);
 const loaded=reload(g);
 assert.equal(answer(loaded,'arrest_claimant').ok,false);
 assert.ok(answer(loaded,'crush_claimant').ok);
 const after=reload(loaded),s=after.politics.realms[id];
 const x=after.conflict.factions[s.crownHistory[0].faction];
 assert.equal(x.status,'civil war');
 assert.equal(after.conflict.wars[x.warId].status,'active');
 assert.ok(Object.values(after.armies).some(a=>a.owner===x.rebelFaction));
 assert.ok(conflictAction(after,world,'accept',x.id).ok);
 assert.equal(s.ruler,kin.id);
 assert.equal(s.crownHistory[0].heirId,kin.id);
 assert.equal(s.crownHistory.find(h=>h.faction===x.id).verdict,'concessions');
 assert.equal(after.successionPipeline.activeBargain[id],undefined);
});

test('imprisonment uses the prison registry and removes the pretender from eligible claims',()=>{
 const {g,kin}=broken();
 assert.ok(answer(g,'arrest_claimant').ok);
 assert.ok(isImprisoned(reload(g),kin.id));
 assert.ok(!claimantCandidates(g,id).some(x=>x.person===kin.id));
});

test('a different successor does not inherit the bill and cannot claim the old coronation',()=>{
 const {g,s,heir,kin,r,f}=court();
 assert.equal(politicsAction(g,world,'compact-now',kin.id,r.id).ok,false);
 assert.ok(politicsAction(g,world,'compact-later',kin.id,heir.id).ok);
 removePoliticalCharacter(g,world,heir.id);
 const inherited=f.treasury;
 g.successionPipeline??={activeBargain:{},history:[]};
 g.successionPipeline.activeBargain[id]={heirId:r.id};
 removePoliticalCharacter(g,world,r.id);
 assert.equal(f.treasury,inherited);
 assert.match(s.crownHistory[0].compactResult,/lapsed/);
 assert.notEqual(g.successionPipeline.activeBargain[id]?.heirId,r.id);
 assert.equal(resolveSuccessionBargain(g,world,id,'constructor').ok,false);
});

import {SUCCESSION_LAWS} from '../src/succession-systems.js';
import {regencyView,needsRegency} from '../src/regency-systems.js';

for(const law of Object.keys(SUCCESSION_LAWS)){
 test('preview, actual crown, regency and archive agree under '+law,()=>{
  const {g,s,r}=court();
  s.law=law;
  const expected=successionPreview(g,id);
  assert.ok(expected);
  removePoliticalCharacter(g,world,r.id);
  assert.equal(s.ruler,expected.id);
  assert.equal(s.crownHistory[0].heirId,expected.id);
  const loaded=reload(g);
  assert.equal(loaded.politics.realms[id].ruler,expected.id);
  assert.equal(regencyView(loaded,id)?.reason??null,needsRegency(loaded,id));
 });
}

test('a living but incapacitated adult inherits under a regent',()=>{
 const {g,heir,r}=court();
 heir.age=26;heir.incapacitated=true;
 removePoliticalCharacter(g,world,r.id);
 assert.equal(regencyView(g,id)?.reason,'incapacitated');
 assert.equal(regencyView(reload(g),id)?.sovereign,heir.id);
});

import {resolvePartitionEvent,currentPartitionEvent} from '../src/dynastic-politics.js';
test('a partition settlement credits the surviving junior heirs exactly once',()=>{
 const id='ottomans',g=createGame(world,id),s=g.politics.realms[id],r=g.politics.people[s.ruler],f=g.factions[id];
 s.law='partition';
 for(const h of Object.values(g.politics.holdings))if(h.realm===id)h.lord=r.id;
 removePoliticalCharacter(g,world,r.id);
 const ev=currentPartitionEvent(g);
 const kin=ev.distributed.filter(d=>d.heirId!==s.ruler).map(d=>g.politics.people[d.heirId]);
 const wealth=()=>kin.reduce((sum,k)=>sum+k.wealth,0);
 const before=wealth(),cash=f.treasury;
 assert.equal(resolvePartitionEvent(g,'invalid').ok,false);
 assert.equal(resolvePartitionEvent(g,'buy_back').ok,true);
 assert.equal(f.treasury,cash-180);
 assert.equal(wealth()-before,180);
 assert.equal(resolvePartitionEvent(g,'buy_back').ok,false);
});

test('a war over a broken promise leaves a grievance in the next generation',()=>{
 const {g,kin,heir}=broken();
 const v=Object.values(g.politics.holdings).find(h=>h.realm===id);
 v.lord=kin.id;
 const child=structuredClone(kin);
 Object.assign(child,{id:'covenantChild',name:'Soma',age:17,children:[],parents:[kin.id],grievances:[],wealth:0,spouse:null});
 g.politics.people[child.id]=child;
 kin.children=[child.id];
 assert.ok(answer(g,'confront_foreign').ok);
 assert.ok(answer(g,'crush_claimant').ok);
 removePoliticalCharacter(g,world,kin.id);
 const saved=reload(g).politics.people[child.id];
 assert.ok(saved.grievances.some(x=>x.against===heir.id&&x.permanent&&x.reason==='unpaid succession compact'));
});

test('without supporters a rejection creates neither an army nor a victory reward',()=>{
 const {g,f}=broken();
 for(const v of Object.values(g.politics.holdings))if(v.realm===id){v.loyalty=95;v.lord=g.politics.realms[id].ruler;}
 const prestige=f.prestige;
 assert.ok(answer(g,'confront_foreign').ok);
 assert.ok(answer(g,'crush_claimant').ok);
 assert.equal(f.prestige,prestige);
 assert.equal(g.politics.realms[id].crownHistory[0].faction,undefined);
});
