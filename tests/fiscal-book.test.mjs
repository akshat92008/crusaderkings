import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildMonthlyLedger} from '../src/economy-ledger.js';
import {advanceMonth,createGame,empireStats,recruitmentQuote,recruit,setEarlyRelief,taxOutlook,setPolicy,snapshot,restoreGame} from '../src/simulation.js';
import {economyAction} from '../src/economy-systems.js';
import {renderRoyalEconomy} from '../src/ui/royal-economy.js';
import {formatTreasuryTooltip} from '../src/campaign-hud.js';
const world=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const start=()=>createGame(world,'vijayanagara');

test('a century of fixed output preserves small reserves and bounds large surpluses',()=>{
 for(const taxIncome of [60,800,4300,10000]){
  let treasury=2200;
  for(let i=0;i<1200;i++){
   const b=buildMonthlyLedger({treasury,taxIncome,provinces:1,militaryPay:15});
   assert.equal(b.entries.reduce((s,e)=>s+e.amount,0),b.balance);
   if(treasury<=b.safeReserve)assert.equal(b.summary.relief,0);
   assert.ok(b.summary.relief<=Math.max(0,b.balance+b.summary.relief));
   treasury+=b.balance;
   assert.ok(treasury<=b.safeReserve+Math.max(600,6*b.income));
  }
 }
 const stressed=buildMonthlyLedger({treasury:100000,taxIncome:50,militaryPay:100});
 assert.equal(stressed.summary.relief,0);
});
test('tax preview includes approval, stability and decree fee without mutating the campaign',()=>{
 for(const policy of [0,1,2]){
  const g=start(),f=g.factions[g.player],before=JSON.stringify(g),stability=f.stability;
  const quote=taxOutlook(g,policy);
  assert.equal(JSON.stringify(g)===before,true);
  if(policy!==1)assert.ok(setPolicy(g,'tax',policy).ok);
  const s=empireStats(g,g.player);
  assert.equal(quote.cash,f.treasury+s.balance);
  assert.equal(quote.stability,f.stability-stability);
  f.treasury=0;
  assert.equal(taxOutlook(g,(policy+1)%3),null);
 }
});
test('monthly receipt reconciles, keeps note accrual separate and survives save/load',()=>{
 const g=start(),id=g.player;
 g.causalEconomy.realms[id].debt=400;
 assert.ok(economyAction(g,world,'loan','300').ok);
 const cap=Object.values(g.provinces).find(p=>p.owner===id).id;
 g.kingdom.courts[id].capital=cap;
 g.provinces[cap].buildings.palace=2;
 const s=empireStats(g,id),sum=s.ledger.summary;
 assert.equal(sum.debt_service,6);
 assert.equal(sum.palace,8);
 assert.match(formatTreasuryTooltip(g.factions[id],s),new RegExp('Mil −'+(sum.military_pay+sum.logistics+sum.naval_upkeep)+','));
 const html=renderRoyalEconomy(g,world,String,s);
 for(const term of ['Court expenses','Palace upkeep','Merchant interest','due in 24 mo','Tax decrees'])assert.ok(html.includes(term),term);
 advanceMonth(g,world);
 assert.equal(g.causalEconomy.realms[id].interestPaidLastMonth,6);
 const m=g.monthClose;
 for(const k of ['gold','food']){
  const other=m.changes.reduce((n,c)=>n+c[k],0);
  assert.equal(other,m[k].other);
  assert.equal(m[k].opening+m[k].regular+other,m[k].closing);
 }
 assert.equal(m.changes.find(c=>c.label==='Markets and politics')?.gold||0,0);
 assert.deepEqual(restoreGame(snapshot(g),world).monthClose,m);
});
test('unaffordable and foreign recruitment quotes cannot charge the crown',()=>{
 const g=start(),f=g.factions[g.player],p=Object.values(g.provinces).find(p=>p.owner===g.player);
 const foreign=Object.values(g.provinces).find(p=>p.owner!==g.player);
 assert.equal(recruitmentQuote(g,foreign.id).available,false);
 f.treasury=0;
 const q=recruitmentQuote(g,p.id),food=f.food;
 assert.match(q.reason,/gold/);
 assert.equal(recruit(g,p.id,'infantry',q).ok,false);
 assert.deepEqual([f.food,f.treasury],[food,0]);
});
test('early relief trades surplus for order, pauses in deficit and persists',()=>{
 const g=start(),p=Object.values(g.provinces).find(p=>p.owner===g.player);
 p.unrest=5;
 const before=empireStats(g,g.player);
 assert.ok(setEarlyRelief(g,true).ok);
 const after=empireStats(g,g.player),spent=after.ledger.summary.relief;
 assert.ok(spent>0&&spent<=before.balance/4);
 assert.equal(before.balance-after.balance,spent);
 assert.equal(restoreGame(snapshot(g),world).factions[g.player].earlyRelief,true);
 p.unrest=0;
 assert.equal(empireStats(g,g.player).ledger.summary.relief,0);
 p.unrest=10;
 g.factions[g.player].treasury=-2;
 assert.equal(empireStats(g,g.player).ledger.summary.relief,0);
});


test('shared district offices reduce fixed costs, retain a floor and stop scaling at full staffing',()=>{
 const ledger=population=>buildMonthlyLedger({population,provinces:8,taxIncome:22,militaryPay:22});
 const empty=ledger(0),sparse=ledger(52),dense=ledger(160);
 assert.equal(empty.staffing.staffed,2);
 assert.equal(sparse.staffing.staffed,3.95);
 assert.equal(dense.staffing.staffed,8);
 assert.equal(ledger(500).staffing.staffed,8);
 assert.ok(sparse.administration<dense.administration&&sparse.court<dense.court);
 assert.equal(sparse.balance,-29);
 assert.equal(sparse.entries.reduce((n,e)=>n+e.amount,0),sparse.balance);
 assert.equal(buildMonthlyLedger({landed:false,provinces:0}).upkeep,0);
});

test('oversight charges only excess receipts and is included once in the ledger',()=>{
 const book=(taxIncome,stewardship=0)=>buildMonthlyLedger({taxIncome,stewardship,provinces:30,population:600});
 const base=book(600),larger=book(700);
 assert.equal(base.staffing.fee,0);
 assert.equal(larger.staffing.fee,40);
 assert.equal(larger.administration-base.administration,40);
 assert.equal(larger.balance-base.balance,44);
 assert.ok(book(700,5).staffing.fee<40);
 const g=start();
 assert.match(renderRoyalEconomy(g,world,String,empireStats(g,g.player)),/How administration is funded/);
});
