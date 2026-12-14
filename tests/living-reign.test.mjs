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
