import {readFileSync} from 'node:fs';
import {createGame,advanceMonth,armySize,recruitmentQuote} from '../src/simulation.js';
import {buildHistoricalWorld,expandHistoricalWorld,densifyHistoricalWorld} from '../src/historical-world.js';
import {populateGlobalKingdoms} from '../src/world-kingdoms-1450.js';
const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const w=populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(data('world'),data('historical-polities-1450')))));
const seed=Number(process.argv[2]||1);
// Leave Venice idle so all four measured powers use AI control.
const g=createGame(w,'venice');
const horizon=Number(process.argv[3]||1200);
if(!Number.isInteger(horizon)||horizon<1)throw Error('Expected a positive month count');
g.seed=1450+seed*97;
g.politics.seed=1450+seed*131;
const majors=w.factions.filter(f=>/france|ming china|^ming$|vijayanagara|ottoman/i.test(f.name)).map(f=>f.id);
console.log(seed,w.provinces.length,w.factions.length,majors);
const zeroMonths={},times=[],windowTimes=[],lastZero=new Set();
const difficulty=process.argv[4]||'normal';
if(!['normal','hard'].includes(difficulty))throw Error('Choose normal or hard');
g.kingdom.difficulty=difficulty;
for(let i=1;i<=horizon;i++){
 const start=performance.now();
 advanceMonth(g,w);
 times.push(performance.now()-start);
 windowTimes.push(times.at(-1));
 const totals={};
 for(const a of Object.values(g.armies))totals[a.owner]=(totals[a.owner]||0)+armySize(a);
 for(const f of Object.values(g.factions)){
  if(f.id==='independent')continue;
  if(![f.food,f.treasury,f.stability,f.legitimacy].every(Number.isFinite))throw Error(f.id+' invalid at '+i);
 }
 for(const id of majors){
  if(totals[id]){lastZero.delete(id);continue;}
  zeroMonths[id]=(zeroMonths[id]||0)+1;
  if(lastZero.has(id))continue;
  lastZero.add(id);
  const f=g.factions[id];
  const holdings=Object.values(g.provinces).filter(p=>p.owner===id);
  const candidates=holdings.map(p=>{
   const q=recruitmentQuote(g,p.id,'infantry',id);
   return {province:p.id,unrest:p.unrest,pool:q.manpower,cost:q.cost,reason:q.reason};
  });
  console.warn(JSON.stringify({event:'army depleted',seed,difficulty,turn:g.turn,id,food:f.food,gold:f.treasury,candidates}));
 }
 if(i%120===0||i===horizon){
  windowTimes.sort((a,b)=>a-b);
  const percentile=p=>Math.round(windowTimes[Math.ceil(windowTimes.length*p)-1]);
  console.warn(JSON.stringify({seed,difficulty,year:g.year,p50ms:percentile(.5),p95ms:percentile(.95)}));
  windowTimes.length=0;
 }
 if(i%120===0||i===horizon)console.log(JSON.stringify({seed,year:g.year,zeroMonths,meanMs:Math.round(times.reduce((a,b)=>a+b)/i),powers: Object.fromEntries(majors.map(id=>[id,{food:g.factions[id].food,gold:g.factions[id].treasury,troops:totals[id]||0,land:Object.values(g.provinces).filter(p=>p.owner===id).length}]))}));
}
