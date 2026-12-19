import {crownCharges,fiscalCrisisAction} from '../src/causal-economy.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {advanceMonth,createGame,recruitmentQuote,restoreGame,snapshot} from '../src/simulation.js';
import {aiRecruitmentBudget} from '../src/campaign-balance.js';
import {changeOpinion} from '../src/chronicle-systems.js';
import {campaignAssaultPower,choosePlan,rulerMotive,warOpportunities} from '../src/strategic-ai.js';
import {createSiegeState,equipSiegeEngine} from '../src/military-systems.js';
import {fleetStats,tickNaval} from '../src/naval-systems.js';
import {coordinateCardBattleAI,stepCardBattle} from '../src/simple-card-battle.js';

const atlas=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));

function neighbors(){
 const factionIds=['england','france','burgundy'];
 const provinces=factionIds.map(id=>structuredClone(atlas.provinces.find(p=>p.owner===id)));
 const [england,france,burgundy]=provinces;
 england.neighbors=[france.id];
 france.neighbors=[england.id,burgundy.id];
 burgundy.neighbors=[france.id];
 for(const p of provinces)Object.assign(p,{fort:0,development:6,unrest:0,terrain:'plains'});
 const world={...atlas,provinces,factions:atlas.factions.filter(f=>factionIds.includes(f.id))};
 const g=createGame(world,'england');
 for(const id of factionIds){
  Object.assign(g.factions[id],{treasury:1800,prestige:95,stability:80,food:600,legitimacy:75,relations:{},treaties:{}});
 }
 return {world,g,england,france,burgundy};
}

test('Hard and Normal share levy prices, quantities and recruitment budgets',()=>{
 const {g,france}=neighbors();
 const normal=recruitmentQuote(g,france.id,'infantry','france');
 g.kingdom.difficulty='hard';
 assert.deepEqual(recruitmentQuote(g,france.id,'infantry','france'),normal);
 const reserve={treasury:900,food:200,population:670,armySize:180,goal:'defend',provinces:3};
 assert.deepEqual(aiRecruitmentBudget({...reserve,difficulty:'hard'}),aiRecruitmentBudget({...reserve,difficulty:'normal'}));
});

test('a wealthy wartime rival funds real levies and appoints a qualified commander',()=>{
 const {world,g,france,burgundy}=neighbors();
 g.conflict.wars.rival={id:'rival',attacker:'france',defender:'burgundy',goal:burgundy.id,status:'active',score:0,started:0};
 const army=Object.values(g.armies).find(a=>a.owner==='france');
 Object.assign(army,{infantry:60,archers:0,cavalry:0,morale:80});
 g.turn=2;
 g.factions.france.treasury=2400;
 const before=g.provinces[france.id].unrest;
 advanceMonth(g,world);
 const troops=Object.values(g.armies).filter(a=>a.owner==='france').reduce((n,a)=>n+a.infantry+a.archers+a.cavalry,0);
 assert.ok(troops>60,'surplus was converted into troops');
 assert.ok(g.provinces[france.id].unrest>before,'the same levy unrest cost applies');
 const officer=g.politics.people[g.military.armies[army.id]?.commander];
 assert.ok(officer?.alive&&officer.realm==='france'&&officer.age>=18);
});

test('siege engineers require the same materials and research for a rival',()=>{
 const {g,france,burgundy}=neighbors();
 const a=Object.values(g.armies).find(a=>a.owner==='france'),stock=g.economy.provinces[france.id].stock;
 const target=g.provinces[burgundy.id];
 target.buildings.fort=2;
 const intact=campaignAssaultPower(g,target,'plains','france','burgundy',[a]).defense;
 stock.tools=0;
 stock.timber=0;
 const before=g.factions.france.treasury;
 assert.equal(equipSiegeEngine(g,'france',a.id,'catapult').ok,false);
 assert.equal(g.factions.france.treasury,before);
 stock.tools=100;
 stock.timber=100;
 assert.ok(equipSiegeEngine(g,'france',a.id,'catapult').ok);
 assert.ok(stock.tools<100&&stock.timber<100);
 assert.equal(g.military.armies[a.id].engines.catapult,1);
 assert.ok(campaignAssaultPower(g,target,'plains','france','burgundy',[a]).defense<intact);
});

test('a grudge changes target valuation and a dynastic objective outlives its ruler',()=>{
 const {world,g,france,england}=neighbors();
 const realm='france',peer='england';
 const r=g.politics.people[g.politics.realms[realm].ruler],other=g.politics.realms[peer].ruler;
 r.traits=['ambitious','wrathful','proud'];
 const army=Object.values(g.armies).find(a=>a.owner===realm);
 army.infantry=600;
 const before=warOpportunities(g,world,realm,peer)[0];
 assert.ok(before?.ready);
 assert.ok(changeOpinion(g,r.id,other,-70));
 assert.match(rulerMotive(g,realm,peer).reason,/personal grievance/);
 const after=warOpportunities(g,world,realm,peer)[0];
 assert.ok(after.score>before.score);
 const first=choosePlan(g,world,realm);
 assert.equal(first.dynasty.province,england.id);
 const heir={...r,id:'new-sovereign',name:'The successor',traits:['cautious','patient']};
 g.politics.people[heir.id]=heir;
 g.politics.realms[realm].ruler=heir.id;
 g.turn=6;
 const next=choosePlan(g,world,realm,first);
 assert.equal(next.dynasty.started,first.dynasty.started);
 assert.equal(next.dynasty.province,england.id);
 assert.notEqual(next.ruler,first.ruler);
 const restored=restoreGame(snapshot(g),world);
 assert.equal(restored.strategy.dynasticAims[realm].province,england.id);
 assert.equal(g.provinces[france.id].owner,realm);
});

test('a rival shipyard uses real stores to intercept an approaching blockade',()=>{
 const {world,g,england,france}=neighbors();
 const war={id:'sea',status:'active',attacker:'england',defender:'france',goal:france.id,started:0,score:0};
 g.conflict.wars[war.id]=war;
 const enemy={id:'english-galley',realm:'england',port:england.id,target:france.id,status:'approach',remaining:1,ships:{transport:0,galley:1,warship:0}};
 g.naval.fleets[enemy.id]=enemy;
 const stock=g.economy.provinces[france.id].stock;
 stock.tools=30;
 stock.timber=60;
 const before=g.factions.france.treasury;
 g.turn=1;
 tickNaval(g,world);
 const guard=Object.values(g.naval.fleets).find(f=>f.realm==='france'&&f.port===france.id);
 assert.ok(guard&&fleetStats(guard).power>=26);
 assert.equal(g.naval.blockades[france.id],undefined);
 assert.equal(g.factions.france.treasury,before-260);
 assert.equal(stock.timber,40);
});

test('siege artillery fires from standoff range while mounted reserves hold for a breach',()=>{
 const unit=(id,side,kind,z)=>({
  id,side,kind,type:kind,x:0,z,life:100,troopCount:80,troops:80,range:kind==='archers'?16:3,morale:75,
  formationId:'shield_wall',homeDirection:side==='attacker'?1:-1
 });
 const cavalry=unit('horse','defender','cavalry',28);
 const bombardiers=unit('crew','defender','archers',0);
 const infantry=unit('screen','defender','infantry',15);
 const guards=unit('guard','attacker','infantry',-30);
 const siege=createSiegeState(2,true);
 siege.defenderEngines={ram:0,catapult:0,bombard:1};
 const state={groups:[cavalry,bombardiers,infantry,guards],siege,elapsed:4,fieldTime:4,effects:[],projectiles:[]};
 assert.equal(coordinateCardBattleAI(state),'Screening the siege crews');
 assert.equal(cavalry.siegeHold,true);
 stepCardBattle(state,.1);
 assert.equal(cavalry.z,28,'the cavalry did not rush the intact defenses');
 assert.ok(infantry.z<15,'the screening infantry advances while cavalry waits');
 assert.ok(state.projectiles.some(p=>p.kind==='shot'&&p.sz===0),'bombard fires beyond ordinary archer range');
});

import {campaignReadiness,tickStrategy} from '../src/strategic-ai.js';
test('rival reserve horizons account for deficits, maturing loans and personality',()=>{
 const {g,world}=neighbors(),f=g.factions.france;
 f.treasury=400;f.food=65;
 const flow={balance:-10,foodDelta:-6};
 g.economy.loans.test={realm:'france',status:'active',due:6,remaining:300,rate:1,interest:0};
 const cautious=campaignReadiness(g,'france',flow,'cautious');
 assert.equal(cautious.reserve,528);
 assert.match(cautious.reason,/grain/);
 assert.equal(campaignReadiness(g,'france',flow,'martial').reason,'');
 f.food=500;
 assert.match(campaignReadiness(g,'france',flow,'cautious').reason,/creditors/);
 g.turn=3;tickStrategy(g,world,new Map([['france',{balance:-120,foodDelta:0}]]));
 assert.equal(g.strategy.plans.france.goal,'recover');
 assert.equal(g.strategy.plans.france.opening,null);
});
test('a disarmed rival uses real credit and manpower once, including on Hard',()=>{
 for(const difficulty of ['normal','hard']){
  const {g,world,france}=neighbors();
  g.kingdom.difficulty=difficulty;
  const f=g.factions.france;f.treasury=0;
  for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];
  advanceMonth(g,world);
  assert.ok(f.lastMuster?.count>0);
  assert.equal(g.provinces[france.id].conscripted,f.lastMuster.count);
  assert.equal(g.causalEconomy.realms.france.debt,240);
  const loaded=restoreGame(snapshot(g),world);
  assert.equal(loaded.factions.france.lastReliefLoan,1);
  assert.deepEqual(loaded.factions.france.lastMuster,f.lastMuster);
 }
});
test('no emergency debt without a viable muster',()=>{
 const {g,world,france}=neighbors();
 for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];
 g.factions.france.treasury=0;g.provinces[france.id].conscripted=9999;
 advanceMonth(g,world);
 assert.equal(g.causalEconomy.realms.france.debt,0);
 assert.equal(g.factions.france.lastMuster,undefined);
});
test('deep deficits require real political costs and cannot trigger repeated rescue financing',()=>{
 const {g,world,france}=neighbors(),f=g.factions.france;
 const disarm=()=>{for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];};
 disarm();f.treasury=-210;
 advanceMonth(g,world);
 assert.ok(f.lastMuster);
 assert.ok(g.provinces[france.id].unrest>=9);
 assert.equal(g.causalEconomy.realms.france.debt,240);
 disarm();f.treasury=-40;
 advanceMonth(g,world);
 assert.equal(f.lastMuster.turn,1);
 assert.equal(g.causalEconomy.realms.france.debt,240);
});

import {tickConflict} from '../src/political-conflict.js';
test('a fully occupied court waits for relief and only concedes an isolated AI war',()=>{
 for(const variant of ['alone','reinforced','player']){
  const {g,world,france}=neighbors();
  const w=g.conflict.wars.isolated={id:'isolated',attacker:'burgundy',defender:'france',status:'active',score:0,started:0,goal:france.id};
  if(variant==='player')g.player='france';
  g.campaignWar.occupations[france.id]={war:w.id,owner:'france',by:'burgundy'};
  for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];
  for(g.turn=3;g.turn<=6;g.turn++){
   if(variant==='reinforced'&&g.turn===5)w.allies={defender:['england']};
   tickConflict(g,world);
   if(g.turn<6)assert.equal(w.status,'active');
  }
  assert.equal(w.status,variant==='alone'?'claim enforced':'active');
 }
});
test('a court unable to pay for a levy does not sell privileges for nothing',()=>{
 const {g,world}=neighbors();
 for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];
 g.factions.france.treasury=-1000;
 advanceMonth(g,world);
 assert.equal(g.factions.france.lastMuster,undefined);
 assert.equal(g.factions.france.lastReliefLoan,undefined);
 assert.equal(g.causalEconomy.realms.france.debt,0);
});
test('a long disarmament permits a costly currency rescue without free soldiers',()=>{
 const {g,world}=neighbors(),f=g.factions.france;
 for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];
 Object.assign(f,{treasury:0,stability:10,legitimacy:20,disarmedSince:0});
 const book=g.causalEconomy.realms.france;
 book.debt=720;
 g.turn=3;
 advanceMonth(g,world);
 assert.ok(f.lastMuster?.count>0);
 assert.ok(book.inflation>.1);
 assert.equal(book.debt,720);
 assert.equal(f.disarmedSince,undefined);
 assert.equal(f.lastReliefLoan,4);
});

import {tickUnifiedAiPlanner} from '../src/ai-planner.js';

test('a rival in fiscal distress demobilizes surplus troops and preserves its committed army',()=>{
 const {g,world,france}=neighbors(),f=g.factions.france;
 const army=Object.values(g.armies).find(a=>a.owner==='france');
 Object.assign(army,{infantry:160,archers:60,cavalry:40});
 const relief={...army,id:'reserved-force',infantry:200,archers:0,cavalry:0};
 g.armies[relief.id]=relief;
 g.kingdom.threats=[{by:'france',army:relief.id,armies:[relief.id],status:'ready'}];
 const total=()=>army.infantry+army.archers+army.cavalry;
 f.treasury=-30;
 g.turn=6;
 g.strategy.plans.france={lastPolicyTurn:0};
 tickUnifiedAiPlanner(g,world,new Map([['france',{balance:-20}]]));
 assert.ok(total()<260);
 assert.equal(relief.infantry,200);
 assert.deepEqual(g.military.armies[army.id].counts,{infantry:army.infantry,archers:army.archers,cavalry:army.cavalry});
 assert.equal(g.causalEconomy.realms.france.debt,240);
 assert.equal(f.treasury,190);
 assert.equal(army.province,france.id);
});

import {initEmergent,tickEmergent} from '../src/emergent-content.js';

test('an unfunded rival petition waits without granting prestige and later buys only the affordable branch',()=>{
 const {g,world}=neighbors(),f=g.factions.france;
 const court=initEmergent(g).realms.france;
 const petition={id:'emergent_bastard_legitimacy',started:0,expires:12};
 court.active=petition;
 const prestige=f.prestige;
 f.treasury=20;
 g.turn=3;
 tickEmergent(g,world);
 assert.equal(court.active,petition);
 assert.equal(f.prestige,prestige);
 assert.equal(f.treasury,20);
 g.strategy.plans.france={readiness:{reserve:350}};
 f.treasury=420;
 g.turn=6;
 tickEmergent(g,world);
 assert.equal(court.active.id,'emergent_bastard_legitimacy_cadet');
 assert.equal(f.prestige,prestige+3);
 assert.equal(f.treasury,350);
});

test('rival romance takes the free branch when the next campaign needs the cash',()=>{
 const {g,world}=neighbors();
 const court=initEmergent(g).realms.france;
 court.active={id:'emergent_court_romance',started:0,expires:12};
 g.factions.france.treasury=170;
 g.turn=3;
 tickEmergent(g,world);
 assert.equal(court.active.id,'emergent_court_romance_spurned');
 assert.equal(g.factions.france.treasury,170);
});

test('deficit recovery uses a real provincial market, respects reserves and leaves the player in control',()=>{
 for(const cash of [250,1200]){
  const {g,world,france,england}=neighbors();
  for(const id of ['france','england']){
   g.factions[id].treasury=cash;
   const a=Object.values(g.armies).find(a=>a.owner===id);
   Object.assign(a,{infantry:200,archers:0,cavalry:0});
  }
  const province=g.provinces[france.id];
  Object.assign(province,{population:6,development:4,unrest:0});
  province.buildings.market=0;
  const original=g.provinces[england.id].buildings.market;
  advanceMonth(g,world);
  assert.equal(g.provinces[england.id].buildings.market,original);
  assert.equal(province.buildings.market,cash===1200?1:0);
  if(cash===1200)assert.ok(g.factions.france.treasury<1000);
 }
});

test('recovery avoids unrest and poor returns even with cash available',()=>{
 for(const [tax,unrest] of [[0,25],[1,75]]){
  const {g,world,france}=neighbors();
  const f=g.factions.france;
  f.policies.tax=tax;
  const army=Object.values(g.armies).find(a=>a.owner==='france');
  Object.assign(army,{infantry:200,archers:0,cavalry:0});
  const p=g.provinces[france.id];
  Object.assign(p,{population:6,development:4,unrest});
  p.buildings.market=0;
  advanceMonth(g,world);
  assert.equal(p.buildings.market,0);
 }
});

test('a small emergency levy uses the remaining district manpower at proportional cost',()=>{
 const {g,world,france}=neighbors(), f=g.factions.france, province=g.provinces[france.id];
 for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];
 province.population=40;
 province.conscripted=103;
 assert.equal(recruitmentQuote(g,province.id,'cavalry','france').available,false);
 advanceMonth(g,world);
 const muster=f.lastMuster;
 assert.ok(muster);
 const normal=recruitmentQuote(g,province.id,muster.type,'france');
 assert.equal(muster.count,20);
 assert.ok(muster.cost<normal.cost);
 assert.equal(province.conscripted,120);
});

test('a prolonged disarmed court restructures arrears without creating reserves or erasing the debt',()=>{
 const {g,world,france}=neighbors(), f=g.factions.france;
 for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];
 Object.assign(f,{treasury:-850,disarmedSince:0});
 g.turn=36;
 const economy=g.causalEconomy.realms.france;
 economy.debt=1400;
 advanceMonth(g,world);
 assert.equal(economy.debtWorkout,true);
 assert.ok(economy.debt>1400);
 assert.equal(crownCharges(g,'france').debtService,0);
 assert.ok(f.treasury<80);
 assert.equal(fiscalCrisisAction(g,'france','merchant_loan').ok,false);
 assert.equal(fiscalCrisisAction(g,'france','restructure_arrears').ok,false);
 const saved=restoreGame(snapshot(g),world);
 assert.equal(saved.causalEconomy.realms.france.debtWorkout,true);
 for(let i=0;i<24&&!f.lastMuster;i++)advanceMonth(g,world);
 assert.ok(f.lastMuster?.count>0);
});

test('a disarmed solvent court buys grain before mustering, without a free levy or emergency loan',()=>{
 for(const difficulty of ['normal','hard']){
  const {g,world,france}=neighbors();
  g.kingdom.difficulty=difficulty;
  const f=g.factions.france;
  Object.assign(f,{food:-80,treasury:900});
  for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];
  advanceMonth(g,world);
  assert.ok(f.lastMuster?.count>0);
  assert.equal(g.provinces[france.id].conscripted,f.lastMuster.count);
  assert.equal(g.causalEconomy.realms.france.debt,0);
  assert.ok(g.economy.history.some(x=>x.realm==='france'&&x.message.includes('grain shipments')));
  assert.equal(f.lastGrainImport,1);
  assert.ok(f.food>0&&f.food<160);
  const loaded=restoreGame(snapshot(g),world);
  assert.equal(loaded.factions.france.lastGrainImport,1);
  assert.deepEqual(loaded.factions.france.lastMuster,f.lastMuster);
 }
});

test('a disarmed court cannot borrow or spend its last reserves on an unaffordable grain shipment',()=>{
 const {g,world}=neighbors();
 const f=g.factions.france;
 Object.assign(f,{food:-100,treasury:0});
 for(const a of Object.values(g.armies))if(a.owner==='france')delete g.armies[a.id];
 advanceMonth(g,world);
 assert.equal(f.lastGrainImport,undefined);
 assert.equal(f.lastMuster,undefined);
 assert.equal(g.causalEconomy.realms.france.debt,0);
});
