import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,advanceMonth,restoreGame,snapshot,startMarch} from '../src/simulation.js';
import {advanceReign,innerCourtAction,reignPanel,trustedSpy,leakedOrders} from '../src/living-reign.js';
import {intrigueAction} from '../src/intrigue-systems.js';
import {changeOpinion} from '../src/chronicle-systems.js';

const world = JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const game = () => createGame(structuredClone(world),'ottomans');

test('court decisions survive monthly play and saves without duplicate effects',()=>{
  const g = game();
  const id = g.livingReign.ruler;
  assert.ok(innerCourtAction(g,'faith','',id).ok);
  assert.equal(innerCourtAction(g,'guard','',id).ok,false);
  assert.match(intrigueAction(g,world,'start','discredit','unknown').msg,/slander/);
  const spy = g.politics.realms[g.player].council.spymaster;
  changeOpinion(g,spy,id,35);
  assert.ok(innerCourtAction(g,'favor',spy,id).ok);
  assert.ok(trustedSpy(g,g.player));
  assert.equal(innerCourtAction(g,'favor',spy,id).ok,false);
  for(let i=0;i<12;i++) advanceMonth(g,world);
  const restored = restoreGame(snapshot(g),world);
  assert.deepEqual(restored.livingReign,g.livingReign);
  assert.match(reignPanel(restored,String),/THE INNER COURT/);
  delete restored.livingReign;
  const old = restoreGame(snapshot(restored),world);
  assert.equal(old.livingReign.ruler,id);
});

test('rival leaks, private wealth, late pressure and succession',()=>{
  const g = game();
  const court = g.politics.realms[g.player];
  const id = court.ruler;
  const act = kind => assert.ok(innerCourtAction(g,kind,'',id).ok,kind);
  act('guard');
  g.turn = 24;
  advanceReign(g);
  act('snub');
  changeOpinion(g,court.council.chancellor,id,-100);
  g.conflict.wars.example={attacker:'enemy',defender:g.player,status:'active'};
  g.turn = 27;
  advanceReign(g);
  assert.ok(leakedOrders(g,'enemy',g.player));
  delete g.conflict.wars.example;
  g.turn = 96;
  advanceReign(g);
  act('vault');
  const f = g.factions[g.player];
  f.treasury = 1000;
  g.turn = 99;
  advanceReign(g);
  advanceReign(g);
  assert.equal(f.treasury,955);
  g.turn = 360;
  advanceReign(g);
  assert.ok(g.livingReign.pressure>0);
  if (g.livingReign.restless) act('seat');
  act('watch');
  assert.ok(g.politics.people[id].traits.includes('paranoid'));
  court.ruler = court.council.marshal;
  advanceReign(g);
  assert.equal(g.livingReign.oath,undefined);
  assert.equal(innerCourtAction(g,'guard','',id).ok,false);
});

test('an uphill attack is refused before the army moves',()=>{
  const g = game();
  const army = Object.values(g.armies).find(a=>a.owner===g.player);
  const from = army.province;
  const to = Object.keys(g.provinces).find(id=>g.provinces[id].owner!==g.player);
  const map = structuredClone(world);
  const source = map.provinces.find(p=>p.id===from);
  source.neighbors=[to];
  source.terrain='plains';
  map.provinces.find(p=>p.id===to).terrain='highlands';
  const commander = g.politics.realms[g.player].council.marshal;
  g.military.armies[army.id].commander=commander;
  g.politics.people[commander].traits=['coward'];
  assert.match(startMarch(g,map,from,to).msg,/uphill/);
  assert.equal(army.province,from);
});

test('a named court obligation survives succession and save reload',()=>{
  let g = game();
  const court = g.politics.realms[g.player];
  const former = court.ruler;
  assert.ok(innerCourtAction(g,'guard','',former).ok);
  g.turn = 24;
  advanceReign(g);
  assert.ok(innerCourtAction(g,'snub','',former).ok);
  const successor = court.council.marshal;
  court.ruler = successor;
  g.turn = 72;
  advanceReign(g);
  g = restoreGame(snapshot(g),world);
  assert.match(reignPanel(g,String),/The insult returns/);
  assert.ok(innerCourtAction(g,'deny-obligation','',successor).ok);
  assert.equal(g.courtObligations[0].resolved,'deny');
  assert.equal(innerCourtAction(g,'deny-obligation','',successor).ok,false);
});

const grants = g => Array.from(reignPanel(g,String).matchAll(/data-type="(grant-[^"]+)"/g),m=>m[1]);

test('an inherited grant survives a save and cannot be paid twice',()=>{
  let g=game();
  const tick=t=>{g.turn=t;advanceReign(g);};
  const act=k=>innerCourtAction(g,k,'',g.livingReign.ruler).ok;
  tick(6);
  const key=grants(g)[1];
  g.factions[g.player].treasury=0;
  assert.equal(act(key),false);
  g.factions[g.player].treasury=500;
  assert.ok(act(key));
  assert.equal(act(key),false);
  assert.equal(g.factions[g.player].treasury,420);
  g=restoreGame(snapshot(g),world);
  const court=g.politics.realms[g.player];
  court.ruler=court.heir;
  tick(7);
  assert.equal(g.grantLedger[g.player].active.crisis,'succession');
  const revoke=grants(g)[1];
  assert.ok(act(revoke));
  assert.equal(act(revoke),false);
  assert.equal(g.factions[g.player].treasury,450);
  tick(55);
  assert.ok(grants(g).length);
  tick(67);
  assert.equal(grants(g).length,0);
  assert.equal(g.grantLedger[g.player].history.length,2);
});

test('war reopens a contested grant early and sharing prevents a dispute',()=>{
  for(const shared of [true,false]){
    const g=game();
    g.turn=6;
    advanceReign(g);
    g.factions[g.player].treasury=500;
    assert.ok(innerCourtAction(g,grants(g)[shared?2:0],'',g.livingReign.ruler).ok);
    g.conflict.wars.example={attacker:'enemy',defender:g.player,status:'active'};
    g.turn++;
    advanceReign(g);
    assert.equal(g.grantLedger[g.player].active?.crisis,shared?undefined:'war');
  }
});

import {recordGrievance} from '../src/character-agency.js';
const pleas=g=>Array.from(reignPanel(g,String).matchAll(/data-type="(redress-[^"]+)"/g),m=>m[1]);
const decide=(g,key)=>innerCourtAction(g,key,'',g.livingReign.ruler).ok;

test('a grant reversal leads to restitution across a save and a succession',()=>{
  let g=game();
  g.turn=6;
  advanceReign(g);
  g.factions[g.player].treasury=500;
  assert.ok(decide(g,grants(g)[0]));
  const actor=g.grantLedger[g.player].active.pair[0].id;
  const ruler=g.livingReign.ruler;
  g.turn=42;
  advanceReign(g);
  assert.ok(decide(g,grants(g)[1]));
  recordGrievance(g,actor,ruler,'another offence',10);
  g.turn=48;
  advanceReign(g);
  assert.match(reignPanel(g,String),/revoked grant/);
  g=restoreGame(snapshot(g),world);
  const court=g.politics.realms[g.player];
  court.ruler=court.heir;
  g.turn++;
  advanceReign(g);
  const key=pleas(g)[0];
  const p=g.politics.people[actor];
  const before=p.wealth||0;
  const gold=g.factions[g.player].treasury;
  assert.ok(decide(g,key));
  assert.equal(decide(g,key),false);
  assert.equal(p.wealth,before+80);
  assert.equal(g.factions[g.player].treasury,gold-80);
  assert.ok(p.grievances.some(x=>x.reason==='another offence'));
  assert.ok(!p.grievances.some(x=>x.reason==='revoked grant'));
});

test('marriage unlocks mediation and losing the tie invalidates the button',()=>{
  const g=game(), court=g.politics.realms[g.player];
  const a=g.politics.people[court.council.steward], b=g.politics.people[court.council.marshal];
  recordGrievance(g,a.id,b.id,'family lands',60);
  g.turn=12;
  advanceReign(g);
  assert.equal(pleas(g).length,2);
  a.spouse=b.id;
  const key=pleas(g)[1];
  assert.match(key,/mediate/);
  a.spouse=null;
  assert.ok(!decide(g,key));
  a.spouse=b.id;
  g.factions[g.player].treasury=0;
  assert.ok(decide(g,key));
  assert.equal(a.grievances.length,0);
});

test('refusal, silence and death have distinct effects and never repeat',()=>{
  for(const path of ['deny','expire','death']){
    const g=game(), court=g.politics.realms[g.player];
    const h=Object.values(g.politics.holdings).find(x=>x.realm===g.player && x.lord!==court.ruler && g.politics.people[x.lord]?.age>=18);
    const a=g.politics.people[h.lord], b=g.politics.people[court.council.marshal];
    h.loyalty=70;
    recordGrievance(g,a.id,b.id,'lost inheritance',60);
    g.turn=12;
    advanceReign(g);
    const key=pleas(g).at(-1);
    assert.match(key,/deny/);
    if(path==='deny') assert.ok(decide(g,key));
    if(path==='death') b.alive=false;
    g.turn=24;
    advanceReign(g);
    assert.ok(!decide(g,key));
    assert.equal(h.loyalty,{deny:55,expire:62,death:70}[path]);
    assert.equal(a.grievances.some(x=>x.reason==='denied redress'&&x.against===court.ruler),path==='deny');
    g.turn=60;
    advanceReign(g);
    assert.equal(pleas(g).length,0);
  }
});

import {removePoliticalCharacter} from '../src/dynastic-politics.js';
const pledgeButtons=g=>Array.from(reignPanel(g,String).matchAll(/data-type="(pledge-[^"]+)"/g),m=>m[1]);
function pledged(){
 const g=game();
 assert.ok(decide(g,'guard'));
 g.turn=12;
 advanceReign(g);
 const key=pledgeButtons(g)[0];
 assert.ok(key?.endsWith('-sign'));
 assert.ok(decide(g,key));
 assert.ok(!decide(g,key));
 return g;
}
function accession(g){
 const former=g.livingReign.ruler;
 assert.ok(removePoliticalCharacter(g,world,former));
 advanceReign(g);
 assert.notEqual(g.livingReign.ruler,former);
 assert.equal(g.estatePledges[g.player].active.stage,'due');
 return restoreGame(snapshot(g),world);
}
test('estate pledge follows the real crown succession and is paid exactly once',()=>{
 const g=accession(pledged());
 const c=g.estatePledges[g.player].active;
 const p=g.politics.people[g.politics.holdings[c.id].lord];
 const key=pledgeButtons(g)[0],f=g.factions[g.player],before=p.wealth||0;
 f.treasury=c.price-1;
 assert.ok(!decide(g,key));
 f.treasury++;
 assert.ok(decide(g,key));
 assert.ok(!decide(g,key));
 assert.equal(f.treasury,0);
 assert.equal(p.wealth,before+c.price);
});
test('breaking the oath organizes opposition unless the lord is bound',()=>{
 for(const blocked of [false,true]){
  const g=accession(pledged()),c=g.estatePledges[g.player].active;
  const h=g.politics.holdings[c.id],p=g.politics.people[h.lord];
  g.conflict.factions={};
  p.noRebelUntil=blocked?g.turn+24:0;
  const old=h.loyalty;
  assert.ok(decide(g,pledgeButtons(g).at(-1)));
  assert.equal(h.loyalty,Math.max(0,old-30));
  assert.ok(p.grievances.some(x=>x.reason==='broken estate pledge'));
  assert.equal(Object.values(g.conflict.factions).some(x=>x.members.includes(c.id)),!blocked);
 }
});
test('an estate successor may collect but an unrelated replacement cannot',()=>{
 for(const family of [true,false]){
  const g=pledged(),row=g.estatePledges[g.player],c=row.active;
  const h=g.politics.holdings[c.id],p=g.politics.people[g.politics.realms[g.player].council.steward];
  h.lord=p.id;p.house=family?c.house:'Unrelated';
  g.turn++;advanceReign(g);
  if(family){
   assert.equal(c.inheritor,p.id);
   const after=accession(g);
   const key=pledgeButtons(after).find(k=>k.endsWith('-council'));
   assert.ok(decide(after,key));
   assert.equal(after.conflict.council[after.player],'binding');
  }else assert.equal(row.active,undefined);
 }
});
test('ignoring an inherited pledge settles it once at the one-year deadline',()=>{
 const g=accession(pledged()),row=g.estatePledges[g.player];
 g.turn=row.active.deadline;
 advanceReign(g);
 assert.equal(row.active,undefined);
 assert.equal(row.history.length,1);
 g.turn++;advanceReign(g);
 assert.equal(row.history.length,1);
});

import {personalOpinion,relationshipList,vassalOpinionBreakdown,chronicleAction} from '../src/chronicle-systems.js';
import {councilVotes} from '../src/political-conflict.js';
import {characterInteraction,syncCharacterRelationships,characterLifeView} from '../src/character-agency.js';

function opinionCase(){
 const g=game(),court=g.politics.realms[g.player],r=court.ruler,v=court.council.steward;
 const key=[r,v].sort().join('|');
 delete g.chronicles.relationships[key];
 return {g,r,v,key};
}
test('one-sided admiration and hostility stay independent in both views and after loading',()=>{
 const {g,r,v}=opinionCase();
 changeOpinion(g,v,r,125);
 changeOpinion(g,r,v,-80);
 syncCharacterRelationships(g);
 assert.deepEqual([personalOpinion(g,v,r),personalOpinion(g,r,v)],[100,-80]);
 assert.ok(g.politics.people[v].friends.includes(r));
 assert.ok(!g.politics.people[r].friends.includes(v));
 assert.ok(g.politics.people[r].rivals.includes(v));
 assert.ok(!g.politics.people[v].rivals.includes(r));
 const restored=restoreGame(snapshot(g),world);
 const view=relationshipList(restored,g.player).find(x=>x.other===v);
 assert.deepEqual([view.opinion,view.reverseOpinion,view.kind],[-80,100,'rival']);
 const other=characterLifeView(restored,v).relations.find(x=>x.other===r);
 assert.deepEqual([other.opinion,other.reverseOpinion,other.kind],[100,-80,'friend']);
 assert.equal(changeOpinion(g,r,v,NaN),false);
 assert.equal(changeOpinion(g,r,r,20),false);
});

test('legacy pairs retain their old value in both directions until independently changed',()=>{
 for(const first of [true,false]){
  const {g,r,v,key}=opinionCase();
  g.chronicles.relationships[key]={a:r,b:v,opinion:40,kind:'acquaintance',last:-120};
  const restored=restoreGame(snapshot(g),world);
  assert.equal(personalOpinion(restored,v,r),40);
  const [a,b]=first?[r,v]:[v,r];
  changeOpinion(restored,a,b,-40);
  const again=restoreGame(snapshot(restored),world);
  assert.deepEqual([personalOpinion(again,a,b),personalOpinion(again,b,a)],[0,40]);
 }
});

test('a gift changes the recipient and the shared interaction interval survives a zero-score save',()=>{
 const {g,r,v}=opinionCase();
 g.politics.people[r].wealth=100;
 assert.ok(characterInteraction(g,g.player,v,'personal-gift').ok);
 assert.deepEqual([personalOpinion(g,r,v),personalOpinion(g,v,r)],[0,16]);
 changeOpinion(g,v,r,-16);
 const restored=restoreGame(snapshot(g),world);
 assert.equal(chronicleAction(restored,world,'befriend',v).ok,false);
 restored.turn+=12;
 assert.ok(chronicleAction(restored,world,'befriend',v).ok);
 assert.deepEqual([personalOpinion(restored,r,v),personalOpinion(restored,v,r)],[0,25]);
});

test('steward votes from personal opinion and grievances, independently of royal affection',()=>{
 const {g,r,v}=opinionCase();
 const people=g.politics.people;
 for(const id of [r,v]) people[id].traits=[];
 Object.assign(g.factions[g.player],{legitimacy:50,stability:50});
 const estate=Object.values(g.politics.holdings).find(h=>h.realm===g.player);
 Object.assign(estate,{lord:v,tax:0,levy:1,autonomy:1});
 const vote=()=>councilVotes(g,g.player).find(x=>x.id===v);
 changeOpinion(g,v,r,20);
 const first=vote();
 assert.equal(first.yes,true);
 changeOpinion(g,r,v,95);
 assert.deepEqual(vote(),first);
 Object.assign(estate,{tax:2,levy:2,autonomy:0});
 recordGrievance(g,v,r,'lost estate',60);
 assert.equal(vote().yes,false);
 assert.ok(vote().reasons.join(' ').includes('lost estate'));
 assert.ok(vassalOpinionBreakdown(g,g.player,v).total<0);
 assert.equal(personalOpinion(g,r,v),95);
});

import {activeCompact,coalitionPartner,householdPlan} from '../src/household-plans.js';
import {tickAgency,personalPoliticalSupport} from '../src/character-agency.js';

function household(){
 const g=game(),court=g.politics.realms[g.player],people=g.politics.people;
 const [p,q,z,head]=[court.council.marshal,court.council.steward,court.council.scholar,court.ruler].map(id=>people[id]);
 for(const person of [p,q,z]){
  person.traits=['content'];person.personality={};person.wealth=100;
  person.age=35;person.grievances=[];
 }
 return {g,p,q,z,head};
}
test('coalition recruitment respects the recruit, protected lords and changing allegiances',()=>{
 const {g,p,q,z,head}=household(),rows=new Map();
 changeOpinion(g,p.id,q.id,100);
 changeOpinion(g,q.id,head.id,150);
 changeOpinion(g,z.id,head.id,-150);
 changeOpinion(g,z.id,p.id,70);
 const choose=()=>coalitionPartner(g,p,[q,z],rows,head);
 assert.equal(choose(),z);
 z.noRebelUntil=g.turn+6;
 assert.equal(choose(),undefined);
 z.noRebelUntil=0;
 changeOpinion(g,z.id,head.id,200);
 assert.equal(choose(),undefined);
 assert.equal(householdPlan(g,head,[p],rows,head,'seek influence'),null);
});

test('personal priorities respond to wealth, local hardship and a vulnerable crown',()=>{
 const {g,p,head}=household(),estate={loyalty:20,wealth:30},rows=new Map([[p.id,[['seat',estate]]]]);
 const choose=()=>householdPlan(g,p,[],rows,head,'accumulate wealth').kind;
 changeOpinion(g,p.id,head.id,140);
 g.factions[g.player].legitimacy=20;
 assert.equal(choose(),'invest');
 estate.loyalty=80;estate.wealth=80;
 assert.equal(choose(),'aid');
 p.wealth=10;
 assert.equal(choose(),'save');
});

test('autonomous household compacts require reciprocal consent, survive saves and dissolve after betrayal',()=>{
 const {g,p,q,head}=household();
 changeOpinion(g,p.id,q.id,85);
 const choose=()=>householdPlan(g,p,[q],new Map(),head,'seek influence');
 assert.equal(choose(),null);
 changeOpinion(g,q.id,p.id,85);
 assert.equal(choose().target,q.id);
 for(const person of Object.values(g.politics.people))if(person.id!==p.id)(g.agency.people[person.id]??={}).lastAction=6;
 for(let t=1;t<=6&&!activeCompact(g,p.id,q.id);t++){g.turn=t;tickAgency(g);}
 assert.ok(activeCompact(g,p.id,q.id));
 assert.equal(p.wealth+q.wealth,175);
 const saved=restoreGame(snapshot(g),world);
 assert.ok(activeCompact(saved,q.id,p.id));
 assert.match(reignPanel(saved,String),/Household compacts/);
 const support=personalPoliticalSupport(saved,p.id,q.id);
 const end=saved.agency.people[p.id].compact.until;
 saved.turn=end;
 assert.equal(activeCompact(saved,p.id,q.id),false);
 assert.equal(support-personalPoliticalSupport(saved,p.id,q.id),6);
 saved.turn=g.turn+1;
 recordGrievance(saved,q.id,p.id,'betrayal',60);
 tickAgency(saved);
 assert.equal(saved.agency.people[p.id].compact,undefined);
 assert.equal(saved.agency.people[q.id].compact,undefined);
});

import {feudStrength,reviewAmbition} from '../src/family-legacies.js';

test('a house remembers a previous ruler across succession and reload, without reciprocal blame',()=>{
 const {g,p,q,head}=household();
 p.house=q.house='Estate family';
 recordGrievance(g,p.id,head.id,'broken estate pledge',60);
 assert.ok(removePoliticalCharacter(g,world,head.id));
 advanceReign(g);
 const saved=restoreGame(snapshot(g),world),people=saved.politics.people;
 const heir=people[saved.livingReign.ruler],relative=people[q.id];
 assert.equal(heir.house,head.house);
 assert.equal(feudStrength(saved,relative,heir),45);
 assert.equal(feudStrength(saved,heir,relative),0);
 const support=personalPoliticalSupport(saved,q.id,heir.id);
 saved.turn+=12*23;
 assert.equal(feudStrength(saved,relative,heir),0);
 assert.equal(personalPoliticalSupport(saved,q.id,heir.id)-support,6);
});

test('settling a family claim pays once, preserves personal blame and changes coalition consent',()=>{
 const {g,p,q,z,head}=household();
 p.house=q.house='Dispossessed family';
 p.age=49;
 const recruit=()=>coalitionPartner(g,z,[q],new Map(),head);
 assert.equal(recruit(),undefined);
 recordGrievance(g,p.id,head.id,'revoked title',60);
 assert.equal(recruit(),q);
 const key=reignPanel(g,String).match(/data-type="(settle-house-[^"]+)"/)[1];
 const f=g.factions[g.player],prior=p.wealth;
 f.treasury=129;
 assert.ok(!decide(g,key));
 f.treasury++;
 assert.ok(decide(g,key));
 assert.equal(p.wealth,prior+130);
 assert.equal(f.treasury,0);
 assert.ok(!decide(g,key));
 assert.ok(p.grievances.some(x=>x.against===head.id));
 assert.equal(recruit(),undefined);
});

test('long-term ambitions preserve their baseline through losses and reward success once',()=>{
 const {g,p}=household();
 const x=g.agency.people[p.id]??={};
 reviewAmbition(g,p,x,'accumulate wealth');
 p.wealth=10;
 g.turn+=6;
 reviewAmbition(g,p,x,'develop ability');
 assert.equal(x.agenda,'accumulate wealth');
 const copy=restoreGame(snapshot(g),world),c=copy.politics.people[p.id],a=copy.agency.people[p.id];
 assert.equal(a.ambition.baseline,100);
 assert.match(reignPanel(copy,String),/Long-term ambitions/);
 c.wealth=160;
 const before=c.prestige||0;
 assert.match(reviewAmbition(copy,c,a,'develop ability'),/fulfilled/);
 reviewAmbition(copy,c,a,'develop ability');
 assert.equal(c.prestige,before+5);
 copy.turn+=12;
 reviewAmbition(copy,c,a,'build friendships');
 copy.turn+=60;
 assert.match(reviewAmbition(copy,c,a,'build friendships'),/abandoned/);
 assert.equal(c.prestige,before+5);
});

import {openEstateClaim,estateDisputeAction} from '../src/estate-conflicts.js';

test('awarding a contested estate creates political consequences that mediation avoids',()=>{
 for(const resolution of ['mediate','recognize']){
  const {g,p,q,head}=household(),r=g.player,h=g.politics.holdings;
  const local=id=>h[id]?.realm===r&&g.provinces[id].owner===r;
  const origin=world.provinces.find(v=>local(v.id)&&v.neighbors.some(local));
  const target=origin.neighbors.find(local);
  p.house='Claimant';q.house='Defender';p.traits=['ambitious'];
  Object.assign(h[origin.id],{lord:p.id,autonomy:1,wealth:200});
  h[target].lord=q.id;
  Object.assign(g.factions[r],{treasury:500,legitimacy:90});
  assert.ok(openEstateClaim(g,world,r,origin.id,target).ok);
  const id=Object.keys(g.estateConflicts.claims)[0];
  assert.ok(estateDisputeAction(g,r,id,resolution).ok);
  const recognized=resolution==='recognize';
  assert.equal(feudStrength(g,q,p)>0,recognized);
  assert.equal(feudStrength(g,q,head)>0,recognized);
  const vote=councilVotes(g,r).find(v=>v.id===q.id);
  assert.equal(vote.reasons.some(s=>s.includes('Family dispute')),recognized);
  if(recognized){
   const key=reignPanel(g,String).match(/data-type="(settle-house-[^"]+)"[^>]*>Mediate/)[1];
   assert.ok(decide(g,key));
   assert.equal(feudStrength(g,q,p),0);
   assert.ok(feudStrength(g,q,head)>0);
  }
 }
});

import {claimantSupport} from '../src/claimant-support.js';
import {addClaim} from '../src/feudal-systems.js';
import {tickConflict,pressCrownChallenge} from '../src/political-conflict.js';

function disputedCrown(){
 const {g,p,q,z,head}=household(),realm=g.player;
 const rows=Object.entries(g.politics.holdings).filter(([id,h])=>h.realm===realm&&g.provinces[id].owner===realm);
 for(const [,h] of rows)Object.assign(h,{lord:head.id,loyalty:90});
 for(const [,h] of rows.slice(0,2))Object.assign(h,{lord:p.id,loyalty:30});
 for(const person of [p,q,z])person.house=person.id;
 addClaim(g,q.id,realm);addClaim(g,z.id,realm);
 g.factions[realm].legitimacy=30;
 changeOpinion(g,p.id,z.id,85);
 changeOpinion(g,q.id,p.id,90);
 return {g,p,q,z,head,realm,rows};
}

test('one lord moves both estates between rival claims, with independent preferences and protected periods',()=>{
 const {g,p,q,z,head,realm,rows}=disputedCrown();
 const votes=()=>claimantSupport(g,realm,rows);
 assert.equal(votes().length,1);
 assert.equal(votes()[0].claimant,z.id);
 assert.equal(votes()[0].members.length,2);
 assert.match(reignPanel(g,String),/Support for rival claimants/);
 p.noRebelUntil=6;
 assert.deepEqual(votes(),[]);
 g.turn=6;
 changeOpinion(g,p.id,z.id,-150);
 assert.equal(votes()[0].claimant,q.id);
 changeOpinion(g,p.id,head.id,100);
 assert.deepEqual(votes(),[]);
 assert.equal(pressCrownChallenge(g,world,realm,q.id),null);
});

test('quarterly organizing follows the preferred pretender and collapses when the last backer leaves',()=>{
 const {g,p,z,head,realm}=disputedCrown();
 g.turn=3;
 tickConflict(g,world);
 const x=Object.values(g.conflict.factions).find(x=>x.realm===realm&&x.kind==='claimant');
 assert.equal(x?.claimant,z.id);
 assert.deepEqual(x.memberLords,[p.id]);
 const saved=restoreGame(snapshot(g),world);
 changeOpinion(saved,p.id,z.id,-150);
 changeOpinion(saved,p.id,head.id,100);
 saved.turn=6;
 tickConflict(saved,world);
 assert.equal(saved.conflict.factions[x.id].status,'dissolved');
});

import {conflictAction} from '../src/political-conflict.js';

test('a last-minute change of heart can avert a civil war even after an ultimatum',()=>{
 const {g,p,z,realm}=disputedCrown();
 g.turn=3;
 tickConflict(g,world);
 const x=Object.values(g.conflict.factions).find(x=>x.realm===realm&&x.kind==='claimant');
 x.status='ultimatum';
 changeOpinion(g,p.id,z.id,-150);
 assert.ok(conflictAction(g,world,'refuse',x.id).ok);
 assert.equal(x.status,'dissolved');
 assert.ok(!x.warId);
});

import {createHash} from 'node:crypto';
const fingerprint=g=>createHash('sha256').update(snapshot(g)).digest('hex');
test('campaign seeds vary courts and independent streams and reproduce a fresh start',()=>{
 const start=seed=>createGame(structuredClone(world),'ottomans',seed);
 const a=start(0),b=start(4294967295);
 assert.equal(fingerprint(a),fingerprint(start(0)));
 assert.notDeepEqual(Object.values(a.politics.people).map(p=>p.traits),Object.values(b.politics.people).map(p=>p.traits));
 for(const k of ['politics','economy','conflict','military','intrigue','civic','living','chronicles'])assert.notEqual(a[k].seed,b[k].seed);
 assert.equal(restoreGame(snapshot(a),world).campaignSeed,0);
 for(const bad of [-1,4294967296,1.1,NaN])assert.throws(()=>start(bad),RangeError);
});
test('seeded saves match uninterrupted play every month including births and memories',()=>{
 const a=createGame(structuredClone(world),'ottomans',951);
 for(let i=0;i<6;i++)advanceMonth(a,world);
 const b=restoreGame(snapshot(a),world);
 for(let i=0;i<18;i++){
  advanceMonth(a,world);
  advanceMonth(b,world);
  if(fingerprint(a)!==fingerprint(b)){
   const left=JSON.parse(snapshot(a)),right=JSON.parse(snapshot(b));
   assert.fail('Month '+a.turn+' diverged in '+Object.keys(left).filter(k=>JSON.stringify(left[k])!==JSON.stringify(right[k])).join(', '));
  }
 }
});

import {factionCandidates as projectedFactions} from '../src/character-agency.js';
test('a grievance uses the same preferred heir in faction planning and court projections',()=>{
 const {g,p,z,realm,head}=disputedCrown();
 recordGrievance(g,p.id,head.id,'lost estate',60);
 const plan=projectedFactions(g,realm).find(row=>row.person===p.id);
 assert.equal(plan.preferredClaimant,z.id);
 assert.equal(plan.preferredKind,'claimant');
 assert.ok(reignPanel(g,String).includes(p.name+' would back '+z.name));
});

import {reviewHouses,houseAccount,houseAlliance,marriageInterest,sponsorMarriage,counterplot} from '../src/house-strategy.js';
import {plotOdds} from '../src/intrigue-systems.js';

function alliedFamilies(){
 const {g,p,q,z,head}=household();
 p.house=z.house='River';q.house='Hill';
 const other=g.politics.people[g.politics.realms[g.player].council.chancellor];
 other.house=q.house;
 for(const person of [p,q,z,other]){
  person.wealth=150;person.age=32;person.traits=[];
 }
 p.spouse=q.id;q.spouse=p.id;
 g.turn=12;
 reviewHouses(g);
 return {g,p,q,z,other,head};
}

test('family contributions conserve gold, survive a death and cannot be collected twice',()=>{
 const {g,p,z,head}=alliedFamilies(),h=houseAccount(g,p.house);
 const gold=head.wealth;
 assert.equal(h.gold,24);
 assert.equal(p.wealth+z.wealth+h.gold,300);
 reviewHouses(g);
 assert.equal(h.gold,24);
 assert.equal(head.wealth,gold);
 assert.ok(removePoliticalCharacter(g,world,p.id));
 const saved=restoreGame(snapshot(g),world);
 assert.equal(houseAccount(saved,z.house).gold,24);
 assert.match(reignPanel(saved,String),/Family funds and ambitions/);
});

test('a funded marriage changes the next generation’s political interests until expiry or feud',()=>{
 const {g,p,q,z,other}=alliedFamilies();
 const before=personalPoliticalSupport(g,z.id,other.id),interest=marriageInterest(g,z,other);
 assert.ok(sponsorMarriage(g,p,q));
 assert.equal(sponsorMarriage(g,p,q),false);
 assert.equal(houseAccount(g,p.house).gold,9);
 assert.equal(houseAccount(g,q.house).gold,9);
 assert.equal(personalPoliticalSupport(g,z.id,other.id),before+4);
 assert.ok(marriageInterest(g,z,other)<interest);
 const copy=restoreGame(snapshot(g),world);
 copy.turn+=144;
 assert.ok(!houseAlliance(copy,z,other));
 recordGrievance(g,z.id,other.id,'lost title',60);
 assert.ok(!houseAlliance(g,z,other));
});

test('an allied courtier can discover a plot and pays only once for countermeasures',()=>{
 const {g,p,q,z,head}=alliedFamilies();
 sponsorMarriage(g,p,q);
 z.skills.intrigue=5;
 houseAccount(g,z.house).gold=35;
 changeOpinion(g,z.id,q.id,95);
 const plot={target:q.id,actor:head.id,realm:g.player,targetRealm:g.player,kind:'discredit',started:10,due:16,agents:[p.id]};
 const before=plotOdds(g,plot).chance;
 counterplot(g,plot,()=>0);
 assert.equal(plot.counteredBy,z.id);
 assert.equal(plot.discoveredAt,12);
 assert.ok(plotOdds(g,plot).chance<before);
 counterplot(g,plot,()=>0);
 assert.equal(houseAccount(g,z.house).gold,15);
});

import {electionView as crownBallot} from '../src/succession-systems.js';
import {seekConspiracySponsor} from '../src/character-agency.js';
import {exposeSponsor} from '../src/intrigue-systems.js';

test('a lord bargains for autonomy, votes for the pledged heir and collects only the agreed balance',()=>{
 const g=game();
 assert.ok(decide(g,'guard'));
 g.turn=12;advanceReign(g);
 const c=g.estatePledges[g.player].active,h=g.politics.holdings[c.id],people=g.politics.people;
 h.autonomy=1;
 people[c.patron].traits=['ambitious'];
 people[c.heir].age=25;
 const price=c.price,offer=pledgeButtons(g).find(k=>k.includes('-charter-'));
 assert.ok(decide(g,offer));
 assert.ok(!decide(g,offer));
 assert.equal(h.autonomy,2);
 assert.equal(c.price,price-60);
 changeOpinion(g,c.patron,c.heir,-200);
 const ballot=crownBallot(g,g.player).electors.find(e=>e.id===c.patron);
 assert.equal(ballot.pledged,true);
 assert.equal(ballot.vote,c.heir);
 const next=accession(g),f=next.factions[next.player],gold=f.treasury;
 assert.ok(decide(next,pledgeButtons(next)[0]));
 assert.equal(f.treasury,gold-price+60);
});

test('foreign backing needs a willing solvent sponsor and discovery unwinds pressure exactly once',()=>{
 const {g,p,head}=household(),realm=g.player;
 const group=g.conflict.factions.test={id:'test',realm,status:'organizing',kind:'liberty',pressure:25};
 const plot={target:head.id,faction:group.id};
 for(const id of Object.keys(g.politics.realms))g.factions[id].relations[realm]=0;
 const f=g.factions.france;
 f.stability=80;f.treasury=100;
 delete f.treaties[realm];
 g.factions[realm].relations.france=-90;
 assert.equal(seekConspiracySponsor(g,p,plot),undefined);
 f.relations[realm]=-90;
 assert.equal(seekConspiracySponsor(g,p,plot),undefined);
 f.treasury=5000;
 const scheme=g.intrigue.plots.link={id:'link',realm:'france',targetRealm:realm,target:head.id,kind:'discredit',status:'active'};
 const prior=p.wealth;
 assert.equal(seekConspiracySponsor(g,p,plot),'france');
 assert.equal(f.treasury,4920);
 assert.equal(p.wealth,prior+80);
 assert.equal(group.pressure,41);
 assert.equal(seekConspiracySponsor(g,p,plot),undefined);
 assert.equal(exposeSponsor(g,scheme),false);
 scheme.discoveredAt=g.turn;
 assert.ok(exposeSponsor(g,scheme));
 assert.equal(group.pressure,25);
 assert.equal(exposeSponsor(g,scheme),false);
});

import {petitionTerms,requestVassalPetition,tickVassalCourts} from '../src/vassal-courts.js';

function petitionCase(){
 const {g,p,q,head}=household();
 const rows=Object.entries(g.politics.holdings).filter(([id,h])=>h.realm===g.player&&g.provinces[id].owner===g.player);
 for(const [,h] of rows)h.lord=head.id;
 const [[id,estate],[,peer]]=rows;
 Object.assign(estate,{lord:p.id,tax:2,loyalty:40,wealth:30});
 Object.assign(peer,{lord:q.id,tax:2,loyalty:40,wealth:30});
 changeOpinion(g,q.id,head.id,-personalOpinion(g,q.id,head.id));
 changeOpinion(g,q.id,p.id,10-personalOpinion(g,q.id,p.id));
 changeOpinion(g,p.id,q.id,-personalOpinion(g,p.id,q.id));
 g.factions[g.player].treasury=300;
 assert.ok(requestVassalPetition(g,g.player,p.id,id,'tax').ok);
 const x=Object.values(g.vassalCourts.petitions).find(x=>x.person===p.id);
 return {g,p,q,head,estate,peer,x};
}
test('a separate estate settlement changes the coalition and invalidates the old price',()=>{
 const {g,p,q,estate,peer,x}=petitionCase();
 assert.equal(petitionTerms(g,x).price,90);
 const key='petition/separate/'+x.id+'/'+q.id;
 assert.ok(reignPanel(g,String).includes(key));
 assert.ok(decide(g,key));
 assert.ok(!decide(g,key));
 assert.equal(peer.wealth,70);
 assert.equal(personalOpinion(g,p.id,q.id),-15);
 assert.ok(!decide(g,'petition/compromise/'+x.id+'/90'));
 assert.ok(decide(g,'petition/compromise/'+x.id+'/75'));
 assert.equal(estate.wealth,105);
 assert.equal(g.factions[g.player].treasury,185);
});
test('an inherited estate guarantee remembers its signer and punishes a breach once',()=>{
 const {g,p,head,x}=petitionCase();
 assert.ok(decide(g,'petition/accept/'+x.id));
 assert.ok(removePoliticalCharacter(g,world,head.id));
 advanceReign(g);
 const saved=restoreGame(snapshot(g),world);
 const newRuler=saved.politics.realms[saved.player].ruler;
 const estate=saved.politics.holdings[x.province];
 assert.equal(estate.tax,1);
 assert.match(reignPanel(saved,String),/Estate guarantees/);
 estate.tax=2;
 const before=estate.loyalty;
 saved.turn++;tickVassalCourts(saved);
 saved.turn++;tickVassalCourts(saved);
 assert.equal(estate.loyalty,before-20);
 assert.ok(saved.politics.people[p.id].grievances.some(row=>row.against===newRuler&&row.reason.includes('broken tax')));
 assert.equal(Object.keys(saved.vassalCourts.guarantees).length,0);
});

test('a rejected petition organizes disloyal signatories and respects a protected lord',()=>{
 for(const protectedLord of [false,true]){
  const {g,p,q,x}=petitionCase();
  if(protectedLord)q.noRebelUntil=12;
  assert.ok(decide(g,'petition/reject/'+x.id));
  if(protectedLord)assert.equal(x.faction,undefined);
  else assert.deepEqual(g.conflict.factions[x.faction].memberLords,[p.id,q.id]);
 }
});

import {backsLeader} from '../src/estate-blocs.js';

test('petition blocs carry into succession, expire and lose support over a family dispute',()=>{
 const {g,p,q,x}=petitionCase();
 assert.ok(decide(g,'petition/accept/'+x.id));
 const saved=restoreGame(snapshot(g),world);
 const leader=saved.politics.people[p.id],ally=saved.politics.people[q.id];
 assert.ok(backsLeader(saved,ally,leader));
 assert.match(reignPanel(saved,String),/Political blocs/);
 addClaim(saved,leader.id,saved.player);
 const estates=Object.entries(saved.politics.holdings).filter(([,h])=>h.lord===ally.id);
 estates[0][1].loyalty=5;
 const vote=claimantSupport(saved,saved.player,estates).find(v=>v.lord===ally.id);
 assert.equal(vote?.factors['political bloc'],15);
 recordGrievance(saved,ally.id,leader.id,'lost estate',55);
 assert.equal(backsLeader(saved,ally,leader),false);
 saved.turn++;
 tickVassalCourts(saved);
 assert.equal(saved.vassalCourts.blocs[p.id],undefined);
 g.turn+=48;
 tickVassalCourts(g);
 assert.equal(backsLeader(g,q,p),false);
});

test('an excluded landholder can support a capable council candidate or pursue their own seat',()=>{
 const {g,p,q,x}=petitionCase();
 const council=g.politics.realms[g.player].council;
 delete council.marshal;
 delete council.steward;
 x.kind='council';
 p.skills.martial=5;
 p.house='River';q.house='Hill';
 q.personality={};q.traits=['content'];
 if(g.agency.people[q.id])g.agency.people[q.id].agenda='maintain estates';
 assert.equal(petitionTerms(g,x).backers[0]?.reason,'representation on council');
 q.traits=['ambitious'];
 assert.equal(petitionTerms(g,x).backers.length,0);
 q.traits=[];
 g.vassalCourts.petitions.rival={...x,id:'rival',person:q.id};
 assert.equal(petitionTerms(g,x).backers.length,0);
});

test('a cash-constrained AI can split a joint petition while keeping its treasury reserve',()=>{
 const {g,x,peer,q}=petitionCase();
 const realm=g.player;
 g.player='france';
 g.factions[realm].treasury=165;
 g.strategy.plans[realm]={readiness:{reserve:120}};
 g.turn=6;
 tickVassalCourts(g);
 assert.equal(x.withdrawn,q.id);
 assert.equal(x.status,'reject');
 assert.equal(x.faction,undefined);
 assert.equal(g.factions[realm].treasury,125);
 assert.ok(peer.wealth>=70);
});
