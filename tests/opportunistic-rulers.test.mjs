import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {advanceMonth,createGame,restoreGame,snapshot} from '../src/simulation.js';
import {evaluateWarViability,strategicPlan,tickStrategy,warOpportunities} from '../src/strategic-ai.js';
import {endWar} from '../src/political-conflict.js';
import {planEnemyInvasion,progressEnemyInvasions,validReadyInvasion} from '../src/invasions.js';

const fullWorld=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const realm='burgundy',human='england',other='france',ally='castile';
const ids=[realm,human,other,ally];

function scenario(){
 const provinces=ids.map(owner=>structuredClone(fullWorld.provinces.find(p=>p.owner===owner)));
 const [home,target,rival,guarantor]=provinces;
 const port={...structuredClone(target),id:'english-reserve',centroid:[target.centroid[0]+5,target.centroid[1]],neighbors:[]};
 provinces.push(port);
 home.neighbors=[target.id,rival.id];
 target.neighbors=[home.id];
 rival.neighbors=[home.id];
 guarantor.neighbors=[];
 for(const p of provinces)Object.assign(p,{development:7,fort:0,terrain:'plains',unrest:5});
 const world={...fullWorld,provinces,factions:fullWorld.factions.filter(f=>ids.includes(f.id))};
 const g=createGame(world,human);
 for(const id of ids){
  Object.assign(g.factions[id],{treasury:900,prestige:70,food:480,legitimacy:75,stability:80,relations:{},treaties:{}});
 }
 g.politics.people[g.politics.realms[realm].ruler].traits=['ambitious','brave'];
 const army=id=>Object.values(g.armies).find(a=>a.owner===id);
 const setTroops=(id,count)=>Object.assign(army(id),{infantry:count,archers:0,cavalry:0,morale:80});
 setTroops(realm,480);
 setTroops(human,170);
 setTroops(other,170);
 setTroops(ally,100);
 g.factions[realm].relations[human]=-25;
 g.factions[realm].relations[other]=-25;
 return {g,world,home:home.id,target:target.id,rival:rival.id,port:port.id,army,setTroops};
}

test('a contested succession and a second front change which rival is worth attacking',()=>{
 const {g,world,target,rival}=scenario();
 const option=id=>warOpportunities(g,world,realm).find(o=>o.objective===id);
 const original=option(target).score;
 g.politics.realms[human].regent=g.politics.realms[human].ruler;
 g.factions[human].stability=40;
 g.conflict.wars.other={id:'other',attacker:other,defender:human,goal:target,status:'active'};
 g.turn=3;
 const opening=option(target);
 assert.ok(opening.ready);
 assert.ok(opening.score>original);
 assert.ok(opening.score>option(rival).score);
 assert.deepEqual(opening.reasons,['forces committed to another war','contested succession or regency','strained reserves or low stability']);
 tickStrategy(g,world);
 const plan=strategicPlan(g,realm);
 assert.equal(plan.target,human);
 assert.equal(plan.objective.province,target);
 const restored=restoreGame(snapshot(g),world);
 assert.equal(strategicPlan(restored,realm).objective.id,plan.objective.id);
});

test('moving a strong defending army away from the frontier exposes a real opening',()=>{
 const {g,world,port,army,setTroops}=scenario();
 setTroops(realm,430);
 setTroops(human,480);
 const protectedFront=evaluateWarViability(g,world,realm,human);
 assert.equal(protectedFront.viable,false);
 assert.equal(planEnemyInvasion(g,world),null);

 army(human).province=port;
 const exposed=evaluateWarViability(g,world,realm,human);
 assert.equal(exposed.viable,true);
 assert.ok(exposed.defPower<protectedFront.defPower);
 assert.ok(exposed.weakness.reasons.includes('frontier army deployed elsewhere'));
 assert.ok(planEnemyInvasion(g,world),'the same army totals now present a favorable attack');
});

test('wars respect allies, truces, peaceful difficulty, and defensive calls to arms',()=>{
 const {g,world,setTroops}=scenario();
 g.factions[human].treaties[realm]='alliance';
 assert.equal(warOpportunities(g,world,realm,human).length,0);
 delete g.factions[human].treaties[realm];
 g.conflict.truces[[realm,human].sort().join('|')]=12;
 assert.equal(warOpportunities(g,world,realm,human).length,0);
 delete g.conflict.truces[[realm,human].sort().join('|')];
 g.kingdom.difficulty='peaceful';
 assert.equal(warOpportunities(g,world,realm,human).length,0);
 assert.equal(planEnemyInvasion(g,world),null);
 g.kingdom.difficulty='normal';
 setTroops(realm,300);
 assert.equal(evaluateWarViability(g,world,realm,human).viable,true);
 setTroops(ally,1800);
 g.factions[human].treaties[ally]='alliance';
 g.factions[ally].treaties[human]='alliance';
 const result=evaluateWarViability(g,world,realm,human);
 assert.equal(result.viable,false);
 assert.match(result.reason,/likely allies/);
});

test('a mobilizing rival calls off a losing attack after the player reinforces',()=>{
 const {g,world,setTroops}=scenario();
 g.turn=1;
 const initial=Object.keys(g.armies).length,attackerGold=g.factions[realm].treasury;
 const threat=planEnemyInvasion(g,world);
 assert.ok(threat);
 assert.equal(g.conflict.wars[threat.war].defender,human);
 assert.equal(g.factions[realm].treasury,attackerGold-90);
 assert.equal(Object.keys(g.armies).length,initial);
 setTroops(human,1600);
 const eta=threat.eta;
 for(let i=0;i<eta+1;i++){
  g.turn++;
  progressEnemyInvasions(g,world);
 }
 assert.equal(g.kingdom.threats.length,0);
 assert.ok(g.kingdom.rivalInvasionCooldowns[realm]>g.turn);
 assert.equal(validReadyInvasion(g,world,threat),false);
 assert.ok(g.log.some(x=>x.text.includes('called off its assault')));
});

test('peace clears the route to a pending attack and bars rapid redeclaration',()=>{
 const {g,world}=scenario();
 const threat=planEnemyInvasion(g,world);
 assert.ok(threat);
 endWar(g,g.conflict.wars[threat.war],'white peace');
 assert.equal(g.kingdom.threats.length,0);
 g.turn+=8;
 assert.equal(planEnemyInvasion(g,world),null);
});

test('advancing the campaign opens a real war and gives time to defend',()=>{
 const {g,world,target}=scenario();
 advanceMonth(g,world);
 const warning=g.kingdom.threats[0];
 assert.ok(warning);
 assert.equal(warning.province,target);
 assert.equal(g.conflict.wars[warning.war].status,'active');
 assert.ok(g.log.some(x=>x.text.includes('INVASION WARNING')));
 for(let i=0;i<3;i++)advanceMonth(g,world);
 assert.equal(g.kingdom.threats[0]?.status,'ready');
 assert.ok(validReadyInvasion(g,world,g.kingdom.threats[0]));
});
