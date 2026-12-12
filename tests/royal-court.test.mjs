import assert from 'node:assert/strict';
import test from 'node:test';
import {COURT_OFFICES,initRoyalCourt,courtCandidates,courtAction,courtModifiers,tickRoyalCourt,courtLifeView} from '../src/royal-court.js';
function fixture(){const person=(id,skills=5)=>({id,name:id,realm:'a',age:30,alive:true,skills:{martial:skills,stewardship:skills,diplomacy:skills,intrigue:skills,learning:skills}});const g={player:'a',turn:0,year:1450,month:0,log:[],factions:{a:{treasury:1000}},provinces:{p:{owner:'a'}},politics:{people:{r:{...person('r'),civic:{stress:70}},c:person('c'),p:person('p'),q:person('q',3),z:person('z',1)},realms:{a:{ruler:'r',council:{steward:'c'}}}},chronicles:{relationships:{}},feudal:{prisoners:{}}};initRoyalCourt(g);return g;}
test('six household positions reject council members, weak candidates and duplicate appointments',()=>{const g=fixture();assert.equal(Object.keys(COURT_OFFICES).length,6);assert.deepEqual(courtCandidates(g,'a','treasurer').map(p=>p.id),['p','q']);assert.equal(courtAction(g,'a','court-appoint','treasurer','c').ok,false);assert.ok(courtAction(g,'a','court-appoint','treasurer','p').ok);assert.equal(g.factions.a.treasury,945);assert.equal(courtAction(g,'a','court-appoint','envoy','p').ok,false);assert.equal(courtAction(g,'a','court-appoint','treasurer','q').ok,false);assert.equal(courtModifiers(g,'a').tax,1.06);});
test('salary renewal, opinion penalty, imprisonment and insufficient funds affect real bonuses',()=>{let g=fixture();assert.ok(courtAction(g,'a','court-appoint','treasurer','p').ok);g.chronicles.relationships['p|r']={opinion:-50};assert.equal(courtModifiers(g,'a').tax,1.03);g=JSON.parse(JSON.stringify(g));g.turn=3;tickRoyalCourt(g);assert.equal(g.factions.a.treasury,930);assert.equal(courtModifiers(g,'a').tax,1.03);g.feudal.prisoners.p={status:'held'};assert.equal(courtModifiers(g,'a').tax,1);g.turn=4;tickRoyalCourt(g);assert.equal(g.royalCourt.realms.a.offices.treasurer,undefined);assert.ok(courtAction(g,'a','court-appoint','envoy','q').ok);g.factions.a.treasury=0;g.turn=7;tickRoyalCourt(g);assert.equal(g.royalCourt.realms.a.offices.envoy,undefined);assert.equal(g.factions.a.treasury,0);});
test('physician reduces stress and vacancies cannot be refilled immediately',()=>{const g=fixture();assert.ok(courtAction(g,'a','court-appoint','physician','p').ok);g.turn=3;tickRoyalCourt(g);assert.equal(g.politics.people.r.civic.stress,65);assert.ok(courtAction(g,'a','court-dismiss','physician').ok);assert.equal(courtAction(g,'a','court-appoint','physician','q').ok,false);g.turn=9;assert.ok(courtAction(g,'a','court-appoint','physician','q').ok);});
test('AI selects lifestyle office and old saves initialize without changing politics',()=>{const g=fixture();delete g.royalCourt;g.player='b';g.politics.people.r.civic.focus='martial';g.turn=12;tickRoyalCourt(g);assert.equal(g.royalCourt.realms.a.offices.physician.person,'p');g.politics.people.r.civic.stress=20;g.turn=24;tickRoyalCourt(g);assert.equal(g.royalCourt.realms.a.offices.quartermaster.person,'q');assert.equal(g.politics.realms.a.council.steward,'c');});

test('funded court standard and completed patronage affect derived grandeur and records',()=>{const g=fixture();g.factions.a.prestige=0;assert.ok(courtAction(g,'a','court-standard','ceremonial').ok);assert.equal(courtLifeView(g,'a').grandeur,40);assert.ok(courtAction(g,'a','court-project','arts','p').ok);g.turn=6;tickRoyalCourt(g);assert.equal(courtLifeView(g,'a').collection.length,1);assert.ok(courtLifeView(g,'a').reputation>50);assert.equal(g.factions.a.prestige,6);});
test('court audience resolves a living petitioner and cannot be repeated immediately',()=>{const g=fixture();assert.ok(courtAction(g,'a','court-audience','').ok);assert.ok(courtLifeView(g,'a').audience);assert.ok(courtAction(g,'a','court-audience-answer','hear').ok);assert.equal(courtLifeView(g,'a').audience,null);assert.equal(courtLifeView(g,'a').reputation,52);assert.equal(courtAction(g,'a','court-audience','').ok,false);});

test('rivals recheck remaining payroll after each renewal, while sovereigns retain their choices',()=>{
 for(const player of ['a','b']){
  const g=fixture();
  g.player=player;
  g.strategy={plans:{a:{readiness:{reserve:300}}}};
  assert.ok(courtAction(g,'a','court-appoint','treasurer','p').ok);
  assert.ok(courtAction(g,'a','court-appoint','envoy','q').ok);
  g.factions.a.treasury=315;
  g.turn=3;
  tickRoyalCourt(g);
  const offices=g.royalCourt.realms.a.offices;
  assert.equal(offices.treasurer.paidUntil,6);
  assert.equal(Boolean(offices.envoy),player==='a');
  assert.equal(g.factions.a.treasury,player==='a'?285:300);
 }
});
