import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Pass a checkout of the reference implementation for a paired Hard-vs-Hard
// run. Without one, compare the release's Normal and Hard settings.
const [referenceArg, monthsArg='36', map='legacy', challenge] = process.argv.slice(2);
const months=Number(monthsArg);
if(!Number.isInteger(months)||months<1||!['legacy','atlas'].includes(map)){
 throw new Error('Usage: node scripts/benchmark_competitive_ai.mjs [reference checkout or -] [months] [legacy or atlas] [exposed]');
}
const scenarios=[
 {realm:'england',seed:1450},
 {realm:'vijayanagara',seed:1907},
 {realm:'ottomans',seed:2789}
];
const current=resolve('.');
const reference=referenceArg&&referenceArg!=='-'?resolve(referenceArg):current;
const modes=[{label:'reference',root:reference,difficulty:reference===current?'normal':'hard'},
 {label:'competitive',root:current,difficulty:'hard'}];

function average(numbers){return Number((numbers.reduce((n,x)=>n+x,0)/Math.max(1,numbers.length)).toFixed(1));}
for(const {label,root,difficulty} of modes){
 const before=performance.now();
 const read=file=>JSON.parse(readFileSync(resolve(root,'data',file),'utf8'));
 const load=file=>import(pathToFileURL(resolve(root,'src',file)).href);
 const {createGame,advanceMonth,empireStats}=await load('simulation.js');
 const {autoResolveInvasion}=await load('invasions.js');
 let world=read('world.json');
 if(map==='atlas'){
  const {buildHistoricalWorld,expandHistoricalWorld,densifyHistoricalWorld}=await load('historical-world.js');
  const {populateGlobalKingdoms}=await load('world-kingdoms-1450.js');
  world=populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(world,read('historical-polities-1450.json')))));
 }
 const results=[];
 for(const {realm,seed} of scenarios){
  const g=createGame(world,realm);
  g.seed=seed;
  g.kingdom.difficulty=difficulty;
  let debtMonths=0,famineMonths=0,contestedAttacks=0;
  const wars=new Map();
  const initial=g.factions[realm].treasury;
  for(let month=0;month<months;month++){
   if(challenge==='exposed'&&month===Math.floor(months/3)){
    // Model the aftermath of a lost campaign in both builds.
    for(const a of Object.values(g.armies).filter(a=>a.owner===realm)){
     for(const type of ['infantry','archers','cavalry'])a[type]=Math.round(a[type]*.32);
    }
    g.factions[realm].stability=42;
    g.factions[realm].legitimacy=44;
    g.politics.realms[realm].successionDispute=true;
   }
   advanceMonth(g,world);
   const rivals=Object.values(g.factions).filter(f=>f.id!==realm&&f.id!=='independent'&&Object.values(g.provinces).some(p=>p.owner===f.id));
   debtMonths+=rivals.filter(f=>f.treasury<0).length;
   famineMonths+=rivals.filter(f=>f.food<0).length;
   for(const w of Object.values(g.conflict.wars))if(!w.civilWar)wars.set(w.id,{status:w.status,defender:w.defender});
   const threat=g.kingdom.threats.find(t=>t.status==='ready');
   if(threat&&autoResolveInvasion(g,world,threat).ok)contestedAttacks++;
  }
  const domains=Object.values(g.provinces),landed=new Set(domains.map(p=>p.owner));
  const rivals=Object.values(g.factions).filter(f=>f.id!==realm&&f.id!=='independent'&&landed.has(f.id));
  const economy=rivals.map(f=>empireStats(g,f.id));
  const warsDeclared=[...wars.values()];
  const result={realm,seed,avgIncome:average(economy.map(x=>x.income)),avgBalance:average(economy.map(x=>x.balance)),
   avgTroops:average(economy.map(x=>x.troops)),avgDevelopment:average(domains.filter(p=>p.owner!==realm&&p.owner!=='independent').map(p=>p.development)),
   debtMonths,famineMonths,wars:warsDeclared.length,wins:warsDeclared.filter(w=>w.status==='claim enforced').length,
   warsAgainstPlayer:warsDeclared.filter(w=>w.defender===realm).length,contestedAttacks,playerTreasuryChange:g.factions[realm].treasury-initial,
   playerLand:domains.filter(p=>p.owner===realm).length};
  results.push(result);
  console.log(JSON.stringify({label,difficulty,...result}));
 }
 console.log(JSON.stringify({label,difficulty,map,months,challenge:challenge??'idle',averageIncome:average(results.map(r=>r.avgIncome)),
  averageBalance:average(results.map(r=>r.avgBalance)),averageTroops:average(results.map(r=>r.avgTroops)),
  averageDevelopment:average(results.map(r=>r.avgDevelopment)),wins:results.reduce((n,r)=>n+r.wins,0),
  debtMonths:results.reduce((n,r)=>n+r.debtMonths,0),famineMonths:results.reduce((n,r)=>n+r.famineMonths,0),
  millisecondsPerMonth:Math.round((performance.now()-before)/(scenarios.length*months))}));
}
