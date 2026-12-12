import {tickEconomy} from '../src/economy-systems.js';
import {readFileSync} from 'node:fs';
import {createGame,advanceMonth,empireStats,recruitmentQuote} from '../src/simulation.js';
import {autoResolveInvasion} from '../src/invasions.js';
import {buildHistoricalWorld,expandHistoricalWorld,densifyHistoricalWorld} from '../src/historical-world.js';
import {populateGlobalKingdoms} from '../src/world-kingdoms-1450.js';
const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const world=process.argv.includes('--full')?populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(data('world'),data('historical-polities-1450'))))):data('world');
console.log(JSON.stringify({realms:world.factions.length,provinces:world.provinces.length}));
const g=createGame(world,process.argv[2]||'vijayanagara');
const months=Number(process.argv[3]||120);
g.kingdom.difficulty=process.argv.includes('--hard')?'hard':process.argv.includes('--normal')?'normal':'peaceful';
const marketOnly=process.argv.includes('--markets');
if(marketOnly){
 // Stress the market in isolation with a connected ring of one pact per neighbor.
 const ids=world.factions.map(f=>f.id);
 ids.forEach((id,i)=>{
  const other=ids[(i+1)%ids.length],partners=[id,other].sort();
  g.kingdom.tradePacts[partners.join('|')]={partners,founded:0};
 });
}
let shipments=0,turnover=0;
const gaps=new Map(),longest=new Map();
let recoveries=0;
const aidSeen=new Set();
const support={field:0,logistics:0,defensive:0};

for(let i=0;i<=months;i++){
 if(i&&marketOnly){g.turn=i;tickEconomy(g,world);}else if(i){
  for(const threat of [...g.kingdom.threats])if(threat.status==='ready')autoResolveInvasion(g,world,threat);
  advanceMonth(g,world);
 }
 if(!marketOnly){
  for(const [key,order] of Object.entries(g.diplomacy.aid)){
   if(aidSeen.has(key))continue;
   aidSeen.add(key);
   support[order.army?'field':'logistics']++;
   if(g.conflict.wars[order.war]?.defender===order.realm)support.defensive++;
  }
  const fielded=new Set(Object.values(g.armies).filter(a=>!a.contingent&&a.infantry+a.archers+a.cavalry>0).map(a=>a.owner));
  const landed=new Set(Object.values(g.provinces).map(p=>p.owner));
  for(const id of [...gaps.keys()])if(!landed.has(id))gaps.delete(id);
  for(const id of landed){
   if(id===g.player||id==='independent')continue;
   if(fielded.has(id)){if(gaps.delete(id))recoveries++;continue;}
   gaps.set(id,(gaps.get(id)||0)+1);
   longest.set(id,Math.max(longest.get(id)||0,gaps.get(id)));
  }
 }
 const transfers=Object.values(g.economy.realms).map(s=>s.tradeNet);
 if(transfers.reduce((n,v)=>n+v,0)!==0)throw Error('Unbalanced shipments at month '+i);
 turnover+=transfers.reduce((n,v)=>n+Math.max(0,v),0);
 shipments+=Object.values(g.economy.routes).filter(r=>r.lastVolume>0&&r.status==='active').length;
 if(i%(marketOnly?60:12)&&i!==months)continue;
 const rows=Object.values(g.factions).filter(f=>f.id!=='independent').map(f=>{
  const s=marketOnly?{provinces:Object.values(g.provinces).filter(p=>p.owner===f.id).length}:empireStats(g,f.id);
  return {id:f.id,gold:Math.round(f.treasury),income:s.income,net:s.balance,troops:s.troops,land:s.provinces,leak:s.reserveLeakage};
 }).filter(r=>r.land).sort((a,b)=>a.gold-b.gold);
 const routes=Object.values(g.economy.routes).filter(r=>r.status==='active');
 const net=transfers.reduce((n,v)=>n+v,0);
 if(net!==0||rows.some(r=>!Number.isFinite(r.gold)))throw Error('Invalid monthly cash '+JSON.stringify(rows.filter(r=>!Number.isFinite(r.gold))));
 console.log(JSON.stringify({month:i,marketOnly,support:marketOnly?undefined:support,difficulty:g.kingdom.difficulty,defense:marketOnly?undefined:{recoveries,ongoing:Object.fromEntries(gaps),blockers:[...gaps.keys()].map(id=>({id,stability:g.factions[id].stability,debt:g.causalEconomy.realms[id]?.debt,lastRelief:g.factions[id].lastReliefLoan,gold:g.factions[id].treasury,food:g.factions[id].food,reasons:[...new Set(Object.values(g.provinces).filter(p=>p.owner===id).map(p=>recruitmentQuote(g,p.id,'infantry',id)?.reason))]})),longest:Object.fromEntries(longest)},pacts:Object.keys(g.kingdom.tradePacts).length,shipments,turnover,routes:routes.length,volume:routes.reduce((n,r)=>n+r.lastVolume,0),shortages:Object.values(g.economy.provinces).filter(l=>l.shortage>=4).length,median:rows[Math.floor(rows.length/2)].gold,negative:rows.filter(r=>r.gold<0).length,undefended:marketOnly?undefined:rows.filter(r=>!r.troops).length,top:rows.at(-1),focus:rows.filter(r=>[g.player,'ottomans','ming'].includes(r.id))}));
}
