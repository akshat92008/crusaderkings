import {invasionReserved} from './invasion-reservations.js';
import {campaignArmyPower,automaticDefense} from './border-battle.js';
import {applyFieldForceLosses} from './field-forces.js';
import {nonAggression,fieldContingentsAt,hasHostageBar} from './diplomacy-systems.js';
import {captureCommander} from './feudal-systems.js';
import {campaignReadiness,campaignAssaultPower,objectiveApproaches,openStrategicWar,recordStrategicBattle,warOpportunities,minimumAssaultRatio} from './strategic-ai.js';
import {controller,captureProvince,occupation} from './campaign-war.js';
import {embarked} from './naval-systems.js';
import {armyReadiness,onArmyMarch,syncRegiments,applyFortDamage,resolveBattleCommanders,retreatArmy} from './military-systems.js';
import {hasTruce,recordCampaignBattle,activeWar} from './political-conflict.js';
import {playerHegemonProfile} from './hegemon-rival-ai.js';

/**
 * Enemy-initiated wars for the existing Crown of Nations campaign.
 * Bound to real rival treasury, armies, connected provinces and three-month
 * warnings; never spawns an army or spends the human player's resources.
 */
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const troops=a=>Math.max(0,(a?.infantry||0)+(a?.archers||0)+(a?.cavalry||0));
const armyPower=(g,a)=>campaignArmyPower(a,armyReadiness(g,a));
const armiesOf=(g,id)=>Object.values(g.armies).filter(a=>a.owner===id&&!a.contingent&&!embarked(g,a.id));

export function nativeInvasionArmies(g,threat){
 const primary=g.armies[threat.army];
 if(!primary)return [];
 return [...new Set([threat.army,...(threat.armies||[])])].map(id=>g.armies[id]).filter(a=>a&&a.owner===threat.by&&a.province===primary.province&&!a.contingent&&!embarked(g,a.id)&&troops(a)>0);
}

const mayStage=(g,id,realm,war)=>controller(g,id)===realm&&(g.provinces[id]?.owner===realm||(war&&occupation(g,id)?.war===war.id));

const trace=(byId,start,goal,owner,g,war)=>{
 if(start===goal)return [start];
 const queue=[[start]],seen=new Set([start]);
 while(queue.length){
  const path=queue.shift();if(path.length>=7)continue;
  for(const next of byId.get(path.at(-1))?.neighbors||[]){
   if(seen.has(next)||!mayStage(g,next,owner,war))continue;
   if(next===goal)return [...path,next];
   seen.add(next);queue.push([...path,next]);
  }
 }
 return null;
};

function treatyBlocked(g,rival,player){
 return nonAggression(g,rival,player)||hasTruce(g,rival,player)||hasHostageBar(g,rival,player)||
  [g.factions[rival]?.treaties?.[player],g.factions[player]?.treaties?.[rival]].some(t=>t==='alliance'||t==='marriage');
}

export function findInvasionOptions(g,world,stagedOnlyInPeace=false){
 const player=g.player,candidates=[];
 const byId=new Map(world.provinces.map(p=>[p.id,p]));
 const wars=new Map(Object.values(g.conflict?.wars||{}).filter(w=>w.status==='active'&&
   (w.attacker===player||w.defender===player)).map(w=>[w.attacker===player?w.defender:w.attacker,w]));
 const groups=new Map();
 for(const a of Object.values(g.armies)){
  if(a.owner===player||a.owner==='independent'||a.contingent||embarked(g,a.id)||troops(a)<=0||
     invasionReserved(g,a.id)||a.supplyStatus==='cut_off'||!mayStage(g,a.province,a.owner,wars.get(a.owner)))continue;
  if(!groups.has(a.owner))groups.set(a.owner,new Map());
  const origins=groups.get(a.owner);
  if(!origins.has(a.province))origins.set(a.province,[]);
  origins.get(a.province).push(a);
 }
 const approaches=new Map();
 for(const target of world.provinces){
  const province=g.provinces[target.id];
  if(!province||controller(g,target.id)!==player)continue;
  for(const staging of target.neighbors||[]){
   const rival=controller(g,staging),war=wars.get(rival);
   if(!groups.has(rival)||!mayStage(g,staging,rival,war)||treatyBlocked(g,rival,player))continue;
   if(province.owner!==player&&!(war&&province.owner===rival))continue;
   if(occupation(g,target.id)&&occupation(g,target.id).war!==war?.id)continue;
   if((g.factions[rival]?.treasury??0)<90)continue;
   if(war&&!approaches.has(rival))approaches.set(rival,objectiveApproaches(g,byId,rival,player,war.goal));
   const goalDistance=approaches.get(rival)?.get(target.id);
   for(const [origin,group] of groups.get(rival)){
    if(stagedOnlyInPeace&&!war&&origin!==staging)continue;
    if(group.reduce((n,a)=>n+troops(a),0)<65)continue;
    if(war?.attacker===rival&&origin===war.goal&&province.owner!==rival)continue;
    const path=trace(byId,origin,staging,rival,g,war);
    if(!path)continue;
    const forces=[...group,...fieldContingentsAt(g,rival,origin,player)];
    const {ratio}=campaignAssaultPower(g,province,target.terrain,rival,player,forces);
    const army=group.slice().sort((a,b)=>armyPower(g,b)-armyPower(g,a)||a.id.localeCompare(b.id))[0];
    const distance=path.length-1;
    const relief=province.owner===rival?2:0;
    const objective=goalDistance===undefined?0:3-goalDistance;
    candidates.push({by:rival,army:army.id,armies:group.map(a=>a.id),province:target.id,staging,
      path:path.slice(1),eta:3+distance,status:'approaching',war:war?.id??null,advantage:ratio,
      threatScore:Math.min(4,ratio)*1.8-distance*.65+objective+relief+(province.development||0)*.06});
   }
  }
 }
 return candidates.sort((a,b)=>b.threatScore-a.threatScore||a.by.localeCompare(b.by)||
   a.province.localeCompare(b.province)||a.army.localeCompare(b.army));
}

export function planEnemyInvasion(g,world,fiscal=null){
 const diff=g.kingdom.difficulty||'normal';
 if(diff==='peaceful')return null;
 const profile=playerHegemonProfile(g,world,g.player);
 const maxThreats=Math.max(1,profile.maxSimultaneousThreats||1);
 const existing=g.kingdom.threats||[];
 if(existing.length>=maxThreats)return null;
 // Respect global cooldown unless a second/third distinct coalition/wartime front is joining a multi-front dogpile
 const allowMultiFront=maxThreats>1&&existing.length>0;
 if(!allowMultiFront&&(g.kingdom.nextInvasionTurn||0)>g.turn)return null;
 const busyRivals=new Set(existing.map(t=>t.by));
 const byId=new Map(world.provinces.map(p=>[p.id,p])),openings=new Map();
 const choices=findInvasionOptions(g,world,true);
 const hard=diff==='hard'||diff==='ruthless';
 const ruthless=diff==='ruthless';
 const eligible=[];
 for(const choice of choices){
  if(busyRivals.has(choice.by))continue;
  if((g.kingdom.rivalInvasionCooldowns?.[choice.by]||0)>g.turn)continue;
  const risk=Math.max(0.86,minimumAssaultRatio(g,choice.by,g.player)+(ruthless?-.12:hard?0:.06));
  if(choice.advantage<risk)continue;
  if(choice.war){
   eligible.push({choice,score:choice.threatScore+18+(ruthless?6:0)});
   continue;
  }
  if(choice.path.length)continue;
  if(fiscal&&campaignReadiness(g,choice.by,fiscal.get(choice.by),g.strategy?.plans?.[choice.by]?.profile).reason)continue;
  if(!openings.has(choice.by))openings.set(choice.by,warOpportunities(g,world,choice.by,g.player,byId));
  const opening=openings.get(choice.by).find(o=>o.ready&&o.province===choice.province&&o.staging===choice.staging);
  if(opening)eligible.push({choice,opening,score:choice.threatScore+opening.score*.12});
 }
 eligible.sort((a,b)=>b.score-a.score||a.choice.by.localeCompare(b.choice.by)||a.choice.province.localeCompare(b.choice.province));
 for(const {choice,opening} of eligible){
  if(opening){
   const declared=openStrategicWar(g,world,choice.by,opening);
   if(!declared)continue;
   choice.war=declared.id;
   choice.cb=declared.cb;
   choice.reason=opening.reasons[0]||'favorable ground and an available army';
   choice.motive=opening.motive;
  }else{
   const war=g.conflict.wars[choice.war];
   choice.cb=war.cb;
   choice.reason=war.coalitionWar?'a coordinated Anti-Hegemon Coalition punitive strike':war.goal===choice.province?'the declared war objective':g.provinces[choice.province].owner===choice.by?'recapture of occupied land':'an exposed approach to the war front';
  }
  g.kingdom.threats.push(choice);
  g.factions[choice.by].treasury=Math.max(0,(g.factions[choice.by].treasury||0)-90);
  return choice;
 }
 return null;
}

function validInvasionTarget(g,threat){
 const province=g.provinces[threat.province];
 if(!province||controller(g,province.id)!==g.player)return false;
 if(!threat.war)return province.owner===g.player; // Mobilizations saved before formal war IDs.
 const war=activeWar(g,threat.by,g.player);
 return war?.id===threat.war&&(province.owner===g.player||province.owner===threat.by)&&
   (!occupation(g,province.id)||occupation(g,province.id).war===war.id);
}

// Revalidate a pending battle against authoritative campaign state. A saved or
// previously displayed alert is not permission to attack from another province.
export function validReadyInvasion(g,world,threat){
 if(!threat||threat.status!=='ready')return false;
 const enemy=g.armies[threat.army],target=g.provinces[threat.province];
 if(!g.factions[threat.by]||threat.by===g.player||!enemy||enemy.owner!==threat.by||enemy.contingent||troops(enemy)<1||embarked(g,enemy.id))return false;
 if(!target||!validInvasionTarget(g,threat))return false;
 const staging=threat.staging??enemy.province;
 if(enemy.province!==staging||!mayStage(g,staging,threat.by,g.conflict?.wars?.[threat.war]))return false;
 if(!world.provinces.find(p=>p.id===staging)?.neighbors?.includes(threat.province))return false;
 return !treatyBlocked(g,threat.by,g.player);
}

function pendingInvasion(g,threat){
 return g.kingdom?.threats?.find(t=>t.army===threat?.army&&t.province===threat?.province);
}

export function progressEnemyInvasions(g,world){
 const remaining=[];
 for(const threat of g.kingdom.threats||[]){
  const enemy=g.armies[threat.army];
  if(!enemy||enemy.owner!==threat.by||!validInvasionTarget(g,threat)||embarked(g,enemy.id)||troops(enemy)<1||treatyBlocked(g,threat.by,g.player))continue;
  if(threat.status==='ready'){
   // If the user advances time again instead of defending, allow an
   // automated resolution. Never leave an invisible permanent siege.
   if(!validReadyInvasion(g,world,threat))continue;
   if(g.turn>(threat.readyTurn??g.turn)){autoResolveInvasion(g,world,threat);continue;}
   remaining.push(threat);continue;
  }
  if(threat.path?.length&&enemy.province!==threat.staging){
   const next=threat.path.shift();
   if(!mayStage(g,next,threat.by,g.conflict?.wars?.[threat.war])||!world.provinces.find(p=>p.id===enemy.province)?.neighbors.includes(next))continue;
   for(const unit of [...nativeInvasionArmies(g,threat),...fieldContingentsAt(g,threat.by,enemy.province,g.player)]){onArmyMarch(g,unit);unit.province=next;}
  }
  threat.eta=Math.max(0,threat.eta-1);
  if(threat.eta===0){
   if(enemy.province!==threat.staging)continue;
   threat.status='ready';threat.readyTurn=g.turn;
   if(!validReadyInvasion(g,world,threat))continue;
   if(threat.war&&invasionPower(g,world,threat).ratio<1.12){
    threat.status='withdrawn';
    g.kingdom.rivalInvasionCooldowns??={};
    g.kingdom.rivalInvasionCooldowns[threat.by]=g.turn+3;
    if(Array.isArray(g.log)){
     g.log.unshift({date:g.year+' · month '+(g.month+1),text:`${g.factions[threat.by].name} called off its assault on ${threat.province} after reassessing the defenses.`});
     g.log=g.log.slice(0,45);
    }
    continue;
   }
  }
  remaining.push(threat);
 }
 g.kingdom.threats=remaining;
 return remaining.find(t=>t.status==='ready')||null;
}

function trimArmy(a,fraction){
 if(!a)return;
 for(const unit of ['infantry','archers','cavalry'])a[unit]=Math.max(0,Math.round(a[unit]*clamp(fraction,0,1)));
}

export function resolveInvasion(g,world,threat,result){
 if(!result||typeof result.victory!=='boolean')return {ok:false,msg:'Invalid invasion battle result.'};
 const found=pendingInvasion(g,threat);
 if(!found||found.status!=='ready')return {ok:false,msg:'No active invasion at that province'};
 const province=g.provinces[found.province],attacker=g.armies[found.army];
 if(!validReadyInvasion(g,world,found))return {ok:false,msg:'The invasion is no longer valid'};
 found.status='resolved';
 const human=[...armiesOf(g,g.player).filter(a=>a.province===found.province),...fieldContingentsAt(g,g.player,found.province,found.by)];
 const invaders=[...nativeInvasionArmies(g,found),...fieldContingentsAt(g,found.by,attacker.province,g.player)];
 const playerRatio=clamp(Number.isFinite(result.attackerRemaining)?result.attackerRemaining:.5,0,1);
 const enemyRatio=clamp(Number.isFinite(result.enemyRemaining)?result.enemyRemaining:(result.victory?.45:.78),0,1);
 if(result.fieldBattle)applyFieldForceLosses(human,result,'attacker',playerRatio);
 for(const a of human){if(!result.fieldBattle)trimArmy(a,playerRatio);syncRegiments(g,a);}
 if(result.fieldBattle)applyFieldForceLosses(invaders,result,'defender',enemyRatio);
 for(const a of invaders){onArmyMarch(g,a);if(!result.fieldBattle)trimArmy(a,enemyRatio);syncRegiments(g,a);}
 applyFortDamage(g,found.province,result);
 const defended=Boolean(result.victory);
 const war=activeWar(g,found.by,g.player);
 if(defended){
  resolveBattleCommanders(g,g.player,invaders,{loserRemaining:enemyRatio,fieldBattle:!!result.fieldBattle});
  if(enemyRatio<.3)for(const a of invaders)captureCommander(g,g.player,a);
  for(const a of invaders)if(troops(a)<=0)delete g.armies[a.id];
  g.factions[g.player].prestige+=8;
  g.factions[found.by].prestige=Math.max(0,g.factions[found.by].prestige-4);
 }else{
  captureProvince(g,war,found.by,found.province,attacker.province);province.unrest=clamp(province.unrest+27,0,100);
  if(!result.fieldBattle&&!result.fortBreached&&province.buildings.fort>0)province.buildings.fort--;
  for(const a of invaders)a.province=found.province;
  resolveBattleCommanders(g,found.by,human,{loserRemaining:playerRatio,fieldBattle:!!result.fieldBattle});
  for(const a of human){
   if(playerRatio<.3)captureCommander(g,found.by,a);
   if(!retreatArmy(g,world,a,found.province)){captureCommander(g,found.by,a);delete g.armies[a.id];}
  }
  g.factions[found.by].prestige+=8;
 }
 recordCampaignBattle(g,found.by,g.player,found.province,!defended);recordStrategicBattle(g,found.by,g.player,!defended,1-enemyRatio);recordStrategicBattle(g,g.player,found.by,defended,1-playerRatio);
 g.kingdom.threats=g.kingdom.threats.filter(t=>t!==found);
 const diff=g.kingdom.difficulty||'normal';
 const isRuthless=diff==='ruthless';
 const isHard=diff==='hard'||isRuthless;
 g.kingdom.nextInvasionTurn=g.turn+(isRuthless?2:isHard?4:6);
 g.kingdom.rivalInvasionCooldowns??={};
 g.kingdom.rivalInvasionCooldowns[found.by]=g.turn+(isRuthless?5:isHard?9:12);
 const msg=defended?'Your defenders repelled '+g.factions[found.by].name+' at '+found.province:
  g.factions[found.by].name+' captured '+found.province+' after a successful assault';
 return {ok:true,defended,msg};
}

function invasionPower(g,world,threat){
 const army=g.armies[threat.army],target=g.provinces[threat.province];
 const terrain=world.provinces.find(p=>p.id===target.id)?.terrain;
 const forces=[...nativeInvasionArmies(g,threat),...fieldContingentsAt(g,threat.by,army.province,g.player)];
 return campaignAssaultPower(g,target,terrain,threat.by,g.player,forces);
}

export function autoResolveInvasion(g,world,threat){
 threat=pendingInvasion(g,threat);
 if(!validReadyInvasion(g,world,threat))return {ok:false,msg:'Invasion no longer active'};
 const {attack,defense}=invasionPower(g,world,threat);
 return resolveInvasion(g,world,threat,automaticDefense(attack,defense));
}
