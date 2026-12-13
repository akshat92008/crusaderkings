import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,restoreGame,snapshot} from '../src/simulation.js';
import {politicsAction,removePoliticalCharacter,reviewFamilyCompact,successionPreview,tickPolitics} from '../src/dynastic-politics.js';
import {marriageTerms,marriageContract} from '../src/dynastic-ties.js';
import {marriageLineage} from '../src/succession-systems.js';
import {addClaim,claimantCandidates} from '../src/feudal-systems.js';
import {renderCharacter,renderDiplomacyFacing} from '../src/kingdom-ui.js';

const world=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const reload=g=>restoreGame(snapshot(g),world);
function courts(){
 const g=createGame(world,'england'),p=g.politics;
 const ruler=id=>p.people[p.realms[id].ruler];
 const child=(realm,sex)=>ruler(realm).children.map(id=>p.people[id]).find(k=>k.sex===sex);
 const a=child('england','female'),b=child('france','male');
 a.age=b.age=22;
 const f=g.factions.england;
 f.treasury=600;f.relations.france=12;g.factions.france.relations.england=0;
 return {g,a,b,f};
}
test('a neutral court requires an actual settlement and the contract controls the house',()=>{
 const {g,a,b,f}=courts(),before=b.wealth;
 const act=type=>politicsAction(g,world,type,a.id,b.id);
 assert.match(renderCharacter(g,world,a.id,String),/Settlement required/);
 assert.equal(act('marry-maternal').ok,false);
 assert.equal(f.treasury,600);
 assert.ok(act('marry-maternal-settlement').ok);
 assert.equal(b.wealth,before+100);
 assert.equal(f.treasury,320);
 assert.equal(f.relations.france,32);
 assert.equal(marriageLineage(a,b).id,a.id);
 assert.equal(marriageContract(reload(g),a.id).settlement,100);
 assert.equal(act('marry-maternal-settlement').ok,false);
});
test('a settlement cannot bypass war, hostility, insufficient funds or religious law',()=>{
 const {g,a,b,f}=courts();
 const quote=()=>marriageTerms(g,a,b,'paternal_settlement');
 assert.ok(quote().accepted);
 f.treasury=279;
 assert.equal(politicsAction(g,world,'marry-settlement',a.id,b.id).ok,false);
 assert.equal(f.treasury,279);
 g.conflict.wars.block={status:'active',attacker:'france',defender:'england'};
 assert.equal(quote().accepted,false);
 delete g.conflict.wars.block;
 g.factions.france.relations.england=-1;
 assert.equal(quote().accepted,false);
 g.factions.france.relations.england=0;
 g.politics.realms.france.marriagePolicy='same_faith';b.civic.faith='another';
 assert.equal(quote().accepted,false);
});
test('a betrothal reserves the settlement and rechecks diplomacy before paying',()=>{
 const {g,a,b,f}=courts();
 a.age=b.age=17;
 assert.equal(politicsAction(g,world,'betroth',a.id,b.id).ok,false);
 assert.ok(politicsAction(g,world,'betroth-maternal-settlement',a.id,b.id).ok);
 assert.equal(f.treasury,540);
 a.age=b.age=18;
 f.relations.france=0;g.turn=1;tickPolitics(g,world);
 assert.equal(f.treasury,540);
 assert.ok(!a.spouse);
 f.relations.france=10;g.turn++;tickPolitics(g,world);
 assert.equal(f.treasury,260);
 assert.equal(marriageContract(g,a.id).lineage,'maternal');
});

function rival(){
 const g=createGame(world,'england'),realm='vijayanagara',p=g.politics,s=p.realms[realm],r=p.people[s.ruler],f=g.factions[realm];
 const heir=successionPreview(g,realm);
 const kin=Object.values(p.people).find(k=>k.house===r.house&&k.realm===realm&&k.age>=18&&k.id!==r.id&&k.id!==heir.id);
 addClaim(g,kin.id,realm,{titleId:'k:'+realm});
 r.age=58;f.treasury=700;
 g.strategy.plans[realm]={readiness:{reserve:500}};
 return {g,realm,r,f,kin,heir,s};
}

test('an AI court secures a claimant once, reports it abroad and honors the deal after reload',()=>{
 const {g,realm,r,f,kin,heir,s}=rival(),before=kin.wealth;
 assert.equal(reviewFamilyCompact(g,g.player),false);
 assert.ok(reviewFamilyCompact(g,realm));
 assert.equal(s.compact.kin,kin.id);
 assert.equal(reviewFamilyCompact(g,realm),false);
 assert.equal(f.treasury,580);assert.equal(kin.wealth,before+120);
 assert.ok(renderDiplomacyFacing(g,realm,String).includes(kin.name));
 const loaded=reload(g);
 removePoliticalCharacter(loaded,world,r.id);
 assert.equal(loaded.politics.realms[realm].ruler,heir.id);
 assert.ok(!claimantCandidates(loaded,realm).some(c=>c.person===kin.id));
 assert.match(renderDiplomacyFacing(loaded,realm,String),/recognized/);
});
test('rivals keep their reserves and avoid fresh family commitments during war or debt',()=>{
 const {g,realm,f,s}=rival();
 f.treasury=619;
 assert.equal(reviewFamilyCompact(g,realm),false);
 f.treasury=700;
 g.conflict.wars.test={attacker:realm,defender:'france',status:'active'};
 assert.equal(reviewFamilyCompact(g,realm),false);
 delete g.conflict.wars.test;
 g.economy.loans.test={realm,status:'defaulted'};
 assert.equal(reviewFamilyCompact(g,realm),false);
 delete g.economy.loans.test;
 g.causalEconomy.realms[realm].debt=240;
 assert.equal(reviewFamilyCompact(g,realm),false);
 assert.ok(!s.compact);assert.equal(f.treasury,700);
});

import {negotiate} from '../src/simulation.js';
test('the shared diplomatic gift moves 250 gold and rejects an unfunded repeat',()=>{
 const {g,f}=courts(),other=g.factions.france,initial=other.treasury;
 f.treasury=250;
 assert.ok(negotiate(g,'france','gift',world).ok);
 assert.equal(f.treasury,0);
 assert.equal(other.treasury,initial+250);
 assert.equal(other.relations.england,20);
 assert.equal(negotiate(g,'france','gift',world).ok,false);
 assert.equal(other.treasury,initial+250);
});
test('rival courts pay for a neighboring wedding and leave player marriages untouched',()=>{
 const g=createGame(world,'england');
 const player=g.factions.england.treasury;
 for(let year=1;year<=4;year++){
  g.turn=12*year;g.year=1450+year;tickPolitics(g,world);
 }
 const matches=g.politics.marriages.filter(m=>m.diplomaticGift);
 assert.ok(matches.length>0);
 for(const match of matches){
  assert.equal(match.diplomaticGift,250);
  const a=g.politics.people[match.a],b=g.politics.people[match.b];
  assert.notEqual(a.realm,g.player);assert.notEqual(b.realm,g.player);
  assert.ok(world.provinces.some(v=>v.owner===a.realm&&v.neighbors.some(n=>g.provinces[n]?.owner===b.realm)));
 }
 assert.ok(g.factions.england.treasury>=player);
});
