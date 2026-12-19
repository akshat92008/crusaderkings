import {enactRealmPolicy} from './simulation.js';
import {invasionReserved} from './invasion-reservations.js';
import {humanControlsRealm} from './player-career.js';
import {campaignArmyPower,campaignGarrison,terrainCombatModifiers} from './border-battle.js';
import {hometownModifiers} from './hometown.js';
import {allianceTerms,nonAggressionTerms} from './ck2-deep-systems.js';
import {personalOpinion} from './chronicle-systems.js';
import {nearestOwnedRoute} from './campaign-balance.js';
import {
 nonAggression,aidStrength,diplomaticSupport,fieldContingentsAt,
 hasHostageBar,coalitionAgainst,joinCoalition,diplomaticThreat,demandTribute,callToArmsOptions,callToArms,willAnswerCall
} from './diplomacy-systems.js';
import {
 controller,availableCasusBelli,buildCasusBelliContext,declareCasusBelliWar,validateCasusBelli,realmFaith
} from './campaign-war.js';
import {councilPermission,hasTruce} from './political-conflict.js';
import {embarked} from './naval-systems.js';
import {armyReadiness,onArmyMarch} from './military-systems.js';

// Deterministic strategic planning with 8 ruler personality profiles, persistent objectives,
// dedicated budgets, multi-front defense, core protection, coalition response, and threat avoidance.
const cap=(n,a,b)=>Math.max(a,Math.min(b,n)),pair=(a,b)=>[a,b].sort().join('|');
const size=a=>(a.infantry||0)+(a.archers||0)+(a.cavalry||0);
const land=(g,id)=>Object.values(g.provinces).filter(p=>p.owner===id&&controller(g,p.id)===id);
const ruler=(g,id)=>g.politics?.people?.[g.politics?.realms?.[id]?.ruler];
const relation=(g,a,b)=>g.factions[a]?.relations?.[b]||0;
const war=(g,a,b)=>Object.values(g.conflict?.wars||{}).find(w=>w.status==='active'&&((w.attacker===a&&w.defender===b)||(w.attacker===b&&w.defender===a)));
const truce=(g,a,b)=>(g.conflict?.truces?.[pair(a,b)]||0)>g.turn;
const alliance=(g,a,b)=>[g.factions[a]?.treaties?.[b],g.factions[b]?.treaties?.[a]].some(t=>t==='alliance'||t==='marriage');
const armyPower=(g,a)=>campaignArmyPower(a,armyReadiness(g,a));
const activeWars=g=>Object.values(g.conflict?.wars||{}).filter(w=>w.status==='active');
const onSide=(w,id)=>w.attacker===id||w.defender===id;
const committedTo=(w,id)=>onSide(w,id)||w.allies?.attacker?.includes(id)||w.allies?.defender?.includes(id);
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const aiJitter=(g,realm,key,span=16)=>{const h=hash(`${g?.seed??1450}:${realm}:${key}:${Math.floor((g?.turn||0)/12)}`);return ((h%1001)/500-1)*span;};

export const PERSONALITY_PROFILES={
 ambitious:{id:'ambitious',label:'Ambitious Expansionist',taxPreference:1,levyPreference:2,expansionThreshold:0.85,defenseReserve:0.20,raidBias:0.08},
 cautious:{id:'cautious',label:'Cautious Guardian',taxPreference:1,levyPreference:1,expansionThreshold:1.30,defenseReserve:0.45,raidBias:-0.14},
 greedy:{id:'greedy',label:'Greedy Magnate',taxPreference:2,levyPreference:0,expansionThreshold:1.10,defenseReserve:0.30,raidBias:-0.05},
 zealous:{id:'zealous',label:'Zealous Crusader',taxPreference:1,levyPreference:2,expansionThreshold:0.88,defenseReserve:0.25,raidBias:0.06},
 just:{id:'just',label:'Just Sovereign',taxPreference:0,levyPreference:1,expansionThreshold:1.12,defenseReserve:0.35,raidBias:-0.10},
 cruel:{id:'cruel',label:'Cruel Warlord',taxPreference:2,levyPreference:2,expansionThreshold:0.78,defenseReserve:0.15,raidBias:0.12},
 diplomatic:{id:'diplomatic',label:'Diplomatic Statesman',taxPreference:0,levyPreference:0,expansionThreshold:1.18,defenseReserve:0.30,raidBias:-0.12},
 martial:{id:'martial',label:'Martial Commander',taxPreference:1,levyPreference:2,expansionThreshold:0.82,defenseReserve:0.20,raidBias:0.09}
};

export function initStrategy(g,world){
 if(g.strategy?.version===1){
  g.strategy.lessons??={};
  g.strategy.abandoned??=[];
  g.strategy.lastWarDeclared??={};
  g.strategy.dynasticAims??={};
  return g.strategy;
 }
 return g.strategy={version:1,plans:{},pacts:{},history:[],lessons:{},abandoned:[],lastWarDeclared:{},dynasticAims:{},lastTick:-1};
}

function note(g,realm,message){
 const s=g.strategy;
 s.history.unshift({realm,turn:g.turn,message});
 s.history=s.history.slice(0,180);
 if(realm===g.player&&Array.isArray(g.log)){
  g.log.unshift({date:g.year+' · month '+(g.month+1),text:message});
  g.log=g.log.slice(0,45);
 }
}

export function personalityProfile(g,realm){
 const r=ruler(g,realm),t=r?.traits||[],has=x=>t.includes(x)?1:0,k=r?.skills||{};
 const scores={
  ambitious:18+44*has('ambitious')+10*has('proud')+10*has('brave')-30*has('content')+((k.martial||3)-2)*3+((k.intrigue||3)-2)*2,
  cautious:20+46*has('cautious')+22*has('content')+16*has('patient')+12*has('reserved')-20*has('brave')-20*has('wrathful'),
  greedy:16+48*has('greedy')+12*has('avaricious')+10*has('diligent')-25*has('generous')+((k.stewardship||3)-2)*5,
  zealous:14+52*has('zealous')+25*has('pious')+25*has('devout')-25*has('cynical')+((k.learning||3)-2)*4,
  just:16+48*has('just')+22*has('honest')+16*has('fair')-28*has('arbitrary')-20*has('deceitful')+((k.diplomacy||3)-2)*3,
  cruel:14+50*has('cruel')+38*has('wrathful')+24*has('arbitrary')+18*has('deceitful')+18*has('sadistic')-25*has('generous')-20*has('just')+((k.intrigue||3)-2)*3,
  diplomatic:16+46*has('gregarious')+34*has('generous')+34*has('diplomatic')+16*has('kind')-22*has('reserved')-18*has('wrathful')+((k.diplomacy||3)-2)*5,
  martial:18+38*has('brave')+30*has('diligent')+40*has('strategist')+((k.martial||3)>=4?20:0)+((k.martial||3)-2)*6-18*has('indolent')
 };
 const ordered=Object.entries(scores).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const key=ordered[0][0];
 return {...PERSONALITY_PROFILES[key],scores};
}

export function temperament(g,realm){
 const r=ruler(g,realm),t=r?.traits||[],has=x=>t.includes(x)?1:0,k=r?.skills||{};
 const prof=personalityProfile(g,realm);
 const aggression=cap(45+25*has('ambitious')+18*has('brave')+12*has('wrathful')+14*has('cruel')+10*has('zealous')-25*has('content')-20*has('cautious')+3*((k.martial||3)-3),10,95);
 const prudence=cap(50+25*has('cautious')+15*has('patient')+12*has('just')-20*has('wrathful')-15*has('cruel')-12*has('brave'),10,95);
 const commerce=cap(45+22*has('greedy')+12*has('diligent')+7*((k.stewardship||3)-3),10,95);
 const diplomacy=cap(45+20*has('gregarious')+15*has('generous')+10*has('just')-15*has('reserved')-15*has('cruel')+7*((k.diplomacy||3)-3),10,95);
 const legacyName=aggression>=65?'Expansionist':prudence>=65?'Cautious guardian':commerce>=62?'Commercial ruler':diplomacy>=62?'Diplomatic ruler':'Pragmatist';
 return {
  aggression,prudence,commerce,diplomacy,
  name:legacyName,
  profile:prof.id,
  label:prof.label,
  scores:prof.scores,
  taxPreference:prof.taxPreference,
  levyPreference:prof.levyPreference,
  expansionThreshold:prof.expansionThreshold,
  defenseReserve:prof.defenseReserve
 };
}

const lessonKey=(r,o)=>r+'|'+o;
export function battleLesson(g,r,o){const x=g.strategy?.lessons?.[lessonKey(r,o)];return x&&g.turn-x.last<=36?x:null;}

export function recordStrategicBattle(g,r,o,won,loss=0){
 if(!g.factions[r]||!g.factions[o]||r===o)return;
 const s=initStrategy(g),old=battleLesson(g,r,o);
 s.lessons[lessonKey(r,o)]={wins:(old?.wins||0)+(won?1:0),losses:(old?.losses||0)+(won?0:1),streak:won?0:Math.min(5,(old?.streak||0)+1),last:g.turn,loss:cap(loss,0,1),result:won?'victory':'defeat'};
 if(!won&&s.plans[r])s.plans[r].review=Math.min(s.plans[r].review??g.turn+3,g.turn+3);
}

export function localCampaignForces(g,army){
 return Object.values(g.armies).filter(a=>a.owner===army.owner&&!a.contingent&&a.province===army.province&&size(a)>0&&!embarked(g,a.id)&&!invasionReserved(g,a.id)).sort((a,b)=>a.id.localeCompare(b.id));
}

export function localCampaignPower(g,army){
 return localCampaignForces(g,army).reduce((n,a)=>n+campaignArmyPower(a,armyReadiness(g,a)),0);
}

export function militaryStrength(g,realm){
 return Object.values(g.armies).filter(a=>a.owner===realm&&!a.contingent&&!embarked(g,a.id)).reduce((n,a)=>n+campaignArmyPower(a,armyReadiness(g,a)),0);
}

export function borderRealms(g,world,realm){
 const set=new Set();
 for(const p of world.provinces){
  if(controller(g,p.id)!==realm)continue;
  for(const id of p.neighbors||[]){
   const other=controller(g,id);
   if(other&&other!==realm&&other!=='independent'&&g.factions[other])set.add(other);
  }
 }
 return [...set];
}

export {defensivePartners} from './diplomacy-systems.js';

export function threatAssessment(g,world,realm,other,forecast=null){
 const mine=forecast?.strength.get(realm)??militaryStrength(g,realm),theirs=forecast?.strength.get(other)??militaryStrength(g,other),hostility=Math.max(0,-relation(g,realm,other)),t=forecast?.rulers.get(other)??temperament(g,other),active=war(g,realm,other),occupied=Object.values(g.campaignWar?.occupations||{}).filter(o=>o.by===other&&o.owner===realm).length;
 const infamy=diplomaticThreat(g,other)*.4;
 return Math.round(cap(12+theirs/Math.max(80,mine)*18+hostility*.36+t.aggression*.20+infamy+(active?28:0)+occupied*12-(alliance(g,realm,other)?50:0)-(truce(g,realm,other)||nonAggression(g,realm,other)?35:0),0,100));
}

export function defenseSupport(g,defender,aggressor){
 // Once war begins, credit only funded logistics. Marching allies are
 // counted separately at their actual province after arrival.
 return war(g,defender,aggressor)?aidStrength(g,defender,aggressor):diplomaticSupport(g,defender,aggressor);
}

function warBars(g,attacker,defender){
 if(!g.factions[attacker]||!g.factions[defender]||attacker===defender||defender==='independent')return 'Invalid target';
 if(g.kingdom?.difficulty==='peaceful'&&(defender===g.player||humanControlsRealm(g,defender)))return 'Peaceful campaign';
 if(alliance(g,attacker,defender)||nonAggression(g,attacker,defender)||hasTruce(g,attacker,defender)||hasHostageBar(g,attacker,defender))return 'Treaty, truce, or hostage bars war';
 return '';
}

function warReserve(profile){
 return profile.id==='cautious'?340:230;
}

function openingBar(g,attacker,profile,wars){
 const f=g.factions[attacker];
 if(wars.some(w=>committedTo(w,attacker)))return 'Already committed to a war';
 const last=g.strategy?.lastWarDeclared?.[attacker];
 const diff=g.kingdom?.difficulty||'normal';
 const cd=diff==='ruthless'?7:diff==='hard'?12:18;
 if(last!==undefined&&g.turn-last<cd)return 'Campaign cooldown while rebuilding after the last declaration';
 if((f.treasury??0)<(diff==='ruthless'?Math.round(warReserve(profile)*0.75):warReserve(profile))||(f.food??0)<20||(f.stability??0)<35||
    Object.values(g.conflict?.factions||{}).some(x=>x.realm===attacker&&x.status==='civil war'))return 'Domestic crisis or insufficient campaign reserves';
 return '';
}

function signsOfWeakness(g,defender,wars){
 const f=g.factions[defender],court=g.politics?.realms?.[defender];
 const fronts=wars.filter(w=>committedTo(w,defender)).length;
 const succession=Boolean(court?.regent||court?.claimantCrisis?.active||court?.successionDispute||(ruler(g,defender)?.age??25)<18);
 const revolt=Object.values(g.conflict?.factions||{}).some(x=>x.realm===defender&&x.status==='civil war');
 const strained=f.stability<48||Object.values(g.economy?.crises||{}).some(c=>g.provinces[c.province]?.owner===defender&&c.severity>=45);
 const reasons=[];
 if(fronts)reasons.push('forces committed to another war');
 if(revolt)reasons.push('civil war');
 if(succession)reasons.push('contested succession or regency');
 if(strained)reasons.push('strained reserves or low stability');
 return {fronts,revolt,succession,strained,reasons};
}

function defensiveCalls(g,attacker,defender){
 const proposed={attacker,defender,status:'active'};
 return callToArmsOptions(g,defender,proposed)
  .filter(id=>willAnswerCall(g,defender,proposed,id))
  .reduce((n,id)=>n+Math.min(240,militaryStrength(g,id)*.25),0);
}

function frontierDefense(g,byId,attacker,defender,wars){
 const distance=new Map(),queue=[];
 for(const [id,p] of byId){
  if(controller(g,id)!==defender||!p.neighbors?.some(n=>controller(g,n)===attacker))continue;
  queue.push(id);
  distance.set(id,0);
 }
 for(let i=0;i<queue.length;i++){
  const id=queue[i],steps=distance.get(id);
  if(steps===4)continue;
  for(const n of byId.get(id)?.neighbors||[]){
   if(distance.has(n)||controller(g,n)!==defender)continue;
   distance.set(n,steps+1);
   queue.push(n);
  }
 }
 if(!queue.length)return {power:militaryStrength(g,defender),exposed:false};
 let power=0,total=0,remote=0;
 for(const a of Object.values(g.armies)){
  if(a.owner!==defender||a.contingent||embarked(g,a.id))continue;
  const strength=armyPower(g,a);
  const steps=distance.get(a.province);
  const fightingElsewhere=wars.some(w=>onSide(w,defender)&&!onSide(w,attacker)&&
    g.provinces[a.province]?.owner===(w.attacker===defender?w.defender:w.attacker));
  const arrival=steps===undefined?(fightingElsewhere ? .46 : .64):1-steps*.09;
  total+=strength;
  power+=strength*arrival;
  if(steps===undefined||steps>=3)remote+=strength;
 }
 return {power,exposed:total>=60&&remote>total*.5};
}

export function evaluateWarViability(g,world,attacker,defender,byId=new Map((world?.provinces||[]).map(p=>[p.id,p]))){
 const blocked=warBars(g,attacker,defender);
 if(blocked)return {viable:false,ratio:0,reason:blocked};
 const prof=personalityProfile(g,attacker),wars=activeWars(g);
 const bar=openingBar(g,attacker,prof,wars);
 if(bar)return {viable:false,ratio:0,reason:bar};
 const weakness=signsOfWeakness(g,defender,wars);
 const defenses=frontierDefense(g,byId,attacker,defender,wars);
 if(defenses.exposed)weakness.reasons.push('frontier army deployed elsewhere');
 const ownPower=Object.values(g.armies).filter(a=>a.owner===attacker&&!a.contingent&&!embarked(g,a.id)&&
    !invasionReserved(g,a.id)&&a.supplyStatus!=='cut_off'&&controller(g,a.province)===attacker)
    .reduce((n,a)=>n+armyPower(g,a),0);
 const allies=Math.max(defensiveCalls(g,attacker,defender),defenseSupport(g,defender,attacker));
 const defPower=defenses.power*Math.max(.68,1-weakness.fronts*.12-(weakness.revolt ? .14 : 0))+allies;
 const ratio=ownPower/Math.max(1,defPower);
 const losses=battleLesson(g,attacker,defender)?.streak||0;
 const minRatio=Math.max(.95,prof.expansionThreshold)+losses*.18;
 const viable=ownPower>=65&&ratio>=minRatio;
 return {viable,ratio,ownPower,defPower,minRatio,weakness,exposed:defenses.exposed,reason:viable?'':'Insufficient deployable strength against defenders and likely allies'};
}

// Use the same terrain, garrison, contingent and logistical support values in
// the campaign forecast and in the automatic resolution.
export function campaignAssaultPower(g,target,terrain,attacker,defender,forces){
 const terrainDefense=terrainCombatModifiers(terrain||target.terrain).defense;
 const native=Object.values(g.armies).filter(a=>a.owner===defender&&!a.contingent&&a.province===target.id&&!embarked(g,a.id));
 const defenders=[...native,...fieldContingentsAt(g,defender,target.id,attacker)];
 let siege=0;
 const attack=forces.reduce((n,a)=>{
  const readiness=armyReadiness(g,a);
  siege+=readiness.siege||0;
  return n+campaignArmyPower(a,readiness);
 },0)+aidStrength(g,attacker,defender);
 // Engines reduce the protection of walls. They never erase defending troops.
 const walls=Math.max(0,target.buildings?.fort||0)*45;
 const siegeRelief=Math.min(walls*.35,siege*.75);
 const garrisonBoost=(defender===g.player&&(g.hegemonAI?.garrisonMobilizedUntil??-1)>g.turn)?1.14:1;
 const defense=((campaignGarrison(target)-siegeRelief)*hometownModifiers(g,defender).defense*garrisonBoost+
    defenders.reduce((n,a)=>n+armyPower(g,a),0))*terrainDefense+defenseSupport(g,defender,attacker);
 return {attack,defense,ratio:attack/Math.max(1,defense),defenders};
}

export function minimumAssaultRatio(g,realm,enemy){
 return 1.10+raidThreshold(g,realm,enemy)*.32+(battleLesson(g,realm,enemy)?.streak||0)*.12;
}

// List staging provinces on the objective's approach. Reverse breadth-first
// search keeps distant claims from outscoring provinces reachable by land.
export function objectiveApproaches(g,byId,realm,enemy,objective){
 const routes=new Map([[objective,0]]),queue=[objective];
 for(let i=0;i<queue.length;i++){
  const id=queue[i],distance=routes.get(id);
  if(distance>=3||controller(g,id)===realm)continue;
  for(const n of byId.get(id)?.neighbors||[]){
   if(routes.has(n)||![realm,enemy].includes(controller(g,n)))continue;
   routes.set(n,distance+1);
   queue.push(n);
  }
 }
 return routes;
}

function borderExpeditions(g,world,realm,defender,byId){
 const groups=new Map();
 for(const a of Object.values(g.armies)){
  if(a.owner!==realm||a.contingent||size(a)<=0||embarked(g,a.id)||invasionReserved(g,a.id)||
      a.supplyStatus==='cut_off'||controller(g,a.province)!==realm)continue;
  if(!groups.has(a.province))groups.set(a.province,[]);
  groups.get(a.province).push(a);
 }
 const borders=[];
 for(const [id,p] of byId){
  if(controller(g,id)!==realm)continue;
  for(const target of p.neighbors||[]){
   if(controller(g,target)!==defender||g.provinces[target]?.owner!==defender)continue;
   borders.push({staging:id,province:target});
  }
 }
 return borders.flatMap(({staging,province})=>{
  const routes=[];
  for(const [origin,units] of groups){
   const path=nearestOwnedRoute(world,origin,[staging],id=>controller(g,id)===realm,byId);
   if(path&&path.length<=6)routes.push({path,units});
  }
  if(!routes.length)return [];
  routes.sort((a,b)=>a.path.length-b.path.length||a.path[0].localeCompare(b.path[0]));
  const staged=routes.find(r=>r.path.length===1)?.units||[];
  const forecast=campaignAssaultPower(g,g.provinces[province],byId.get(province)?.terrain,realm,defender,staged);
  return [{
   staging,province,routes,
   defense:forecast.defense,
   power:routes.reduce((n,r)=>n+r.units.reduce((x,a)=>x+armyPower(g,a),0)*Math.pow(.86,r.path.length-1),0)
  }];
 });
}

const territorialClaims=new Set(['county_claim','duchy_claim','kingdom_claim','dejure_claim','liberation']);
const cbValue={county_claim:15,duchy_claim:23,kingdom_claim:24,dejure_claim:23,liberation:15,subjugation:16,
 religious_war:14,succession_dispute:15,deposition:6,tribute_enforcement:11,independence:19};

export function rulerMotive(g,realm,other){
 const lord=ruler(g,realm),peer=ruler(g,other);
 if(!lord||!peer)return {weight:0,reason:''};
 const traits=lord.traits||[],opinion=personalOpinion(g,lord.id,peer.id);
 const stance=relation(g,realm,other);
 if(opinion<=-45||stance<=-35){
  if(traits.some(t=>['wrathful','proud','cruel'].includes(t)))return {weight:18,reason:`${lord.name} wants to settle a personal grievance`};
  return {weight:6,reason:`${lord.name} distrusts the rival court`};
 }
 if(opinion>=45&&traits.some(t=>['just','honest','kind','gregarious'].includes(t))){
  return {weight:-26,reason:`${lord.name} values a personal friendship`};
 }
 if(traits.includes('zealous')&&realmFaith(g,realm)!==realmFaith(g,other)){
  return {weight:7,reason:`${lord.name} values a religious campaign`};
 }
 return {weight:0,reason:''};
}

function inheritDynasticAim(g,realm,opening,goal,target){
 const aims=g.strategy.dynasticAims,lord=ruler(g,realm);
 if(!lord?.house)return null;
 let aim=aims[realm];
 if(aim&&(aim.house!==lord.house||aim.expires<=g.turn||aim.province&&g.provinces[aim.province]?.owner===realm)){
  if(aim.house===lord.house&&aim.province&&g.provinces[aim.province]?.owner===realm)note(g,realm,`House ${lord.house} achieved its long-term aim in ${aim.province}.`);
  delete aims[realm];
  aim=null;
 }
 if(!aim){
  const kind=opening?'secure_claim':goal==='diplomacy'?'gather_allies':goal==='defend'?'protect_heartland':'build_prosperity';
  aim=aims[realm]={house:lord.house,kind,realm:opening?.defender??target,
   province:opening?.objective??null,started:g.turn,expires:g.turn+120};
 }else if(opening&&!aim.province&&(aim.kind==='build_prosperity'||aim.kind==='secure_claim')){
  aim.kind='secure_claim';
  aim.province=opening.objective;
  aim.realm=opening.defender;
 }
 return aim;
}

export function warOpportunities(g,world,realm,onlyTarget=null,index=null,preCbCtx=null){
 const f=g.factions[realm],profile=personalityProfile(g,realm),wars=activeWars(g);
 if(!f||openingBar(g,realm,profile,wars))return [];
 const byId=index||new Map(world.provinces.map(p=>[p.id,p]));
 const borders=onlyTarget?[onlyTarget]:borderRealms(g,world,realm);
 const cbCtx=preCbCtx||(borders.length?buildCasusBelliContext(g):null);
 const opportunities=[];
 const diff=g.kingdom?.difficulty||'normal';
 const hard=diff==='hard'||diff==='ruthless';
 const ruthless=diff==='ruthless';
 for(const defender of borders){
  if(warBars(g,realm,defender))continue;
  const friendship=relation(g,realm,defender),motive=rulerMotive(g,realm,defender);
  const aim=g.strategy?.dynasticAims?.[realm];
  if(friendship>=(ruthless?48:35)&&profile.id!=='cruel')continue;
  const military=evaluateWarViability(g,world,realm,defender,byId);
  if(!military.weakness||military.ratio<military.minRatio*(ruthless ? .48 : hard ? .58 : .72))continue;
  const fronts=borderExpeditions(g,world,realm,defender,byId);
  if(!fronts.length)continue;
  const {weakness}=military;
  const isJust=profile.id==='just';
  const options=availableCasusBelli(g,world,realm,defender,cbCtx).filter(c=>
   (f.prestige||0)>=c.prestigeCost&&(!isJust||territorialClaims.has(c.cb))&&validateCasusBelli(g,world,c).valid);
  const playerBias=defender===g.player?(ruthless?-0.10:hard?0:.10):0;
  const minLocal=Math.max(0.88,minimumAssaultRatio(g,realm,defender)+playerBias);
  const vultureScale=ruthless?1.45:hard?1.2:1;
  const favor=Math.round((weakness.fronts*11+(weakness.revolt?16:0)+(weakness.succession?12:0)+(weakness.strained?10:0)+(military.exposed?17:0))*vultureScale);
  const minScore=(profile.id==='cautious'?54:profile.id==='diplomatic'||isJust?49:41)-(ruthless?9:0);

  for(const option of [...options,null]){
   const approach=option?objectiveApproaches(g,byId,realm,defender,option.goal):null;
   for(const front of fronts){
    const depth=approach?.get(front.province)??0;
    if(option&&!approach.has(front.province))continue;
    const ratio=front.power/Math.max(1,front.defense);
    if(ratio<minLocal*(ruthless ? .45 : hard&&option?.cb?.includes('claim') ? .50 : .74))continue;
    const p=g.provinces[front.province];
    const claim=option?cbValue[option.cb]+(tPreferredCb(profile.id,option.cb)?10:0):0;
    const rival=cap(-friendship*.26,-12,24);
    const forceFit=cap((military.ratio/military.minRatio-1)*23,-9,27)+cap((ratio/minLocal-1)*23,-9,29);
    const intended=aim?.expires>g.turn&&aim.house===ruler(g,realm)?.house&&aim.province===(option?.goal??front.province);
    const objectiveProvince=g.provinces[option?.goal]||p;
    const reinforcements=Math.ceil(Math.max(0,military.defPower*military.minRatio-military.ownPower,front.defense*minLocal-front.power));
    // Rank the actual district the war can secure. Penalize the time and
    // financing required to make an attractive claim feasible.
    const payoff=hard?Math.min(19,objectiveProvince.population*.10+objectiveProvince.development*.52+
      (objectiveProvince.buildings.market||0)*3)-Math.min(17,reinforcements*.075):0;
    const value=(p.development||0)*1.1+claim+favor+rival+forceFit+payoff+motive.weight*(hard ? .55 : 1)
     +(intended?12:0)+(ruthless?12:hard?6:0)
     +(front.routes[0].path.length===1?6:0)-depth*7-Math.min(14,diplomaticThreat(g,realm)*.14);
    if(value<minScore&&(option||value<minScore-17))continue;
    const leading=front.routes.find(r=>r.path.length===1);
    const staged=leading?.units.reduce((n,a)=>n+armyPower(g,a),0)||0;
    const ready=Boolean(option&&military.viable&&staged>=65&&staged/Math.max(1,front.defense)>=minLocal);
    opportunities.push({defender,cb:option?.cb||null,target:option?.target||null,objective:option?.goal||front.province,
      province:front.province,staging:front.staging,score:value,ready,reinforcements,reasons:weakness.reasons,motive:motive.reason});
   }
  }
 }
 return opportunities.sort((a,b)=>Number(b.ready)-Number(a.ready)||b.score-a.score||
   a.defender.localeCompare(b.defender)||a.objective.localeCompare(b.objective)||a.staging.localeCompare(b.staging));
}

export function openStrategicWar(g,world,realm,opening){
 if(!opening?.ready||humanControlsRealm(g,realm)||!councilPermission(g,realm,'war')||
    !evaluateWarViability(g,world,realm,opening.defender).viable)return null;
 const target=g.provinces[opening.province],defender=opening.defender;
 if(!target||controller(g,opening.staging)!==realm||controller(g,target.id)!==defender||
    !world.provinces.find(p=>p.id===opening.staging)?.neighbors?.includes(target.id))return null;
 const forces=localCampaignForces(g,{owner:realm,province:opening.staging}).filter(a=>a.supplyStatus!=='cut_off');
 const terrain=world.provinces.find(p=>p.id===target.id)?.terrain;
 const {attack,ratio}=campaignAssaultPower(g,target,terrain,realm,defender,forces);
 const diff=g.kingdom?.difficulty||'normal';
 const playerBias=defender===g.player?(diff==='ruthless'?-0.10:diff==='hard'?0:.10):0;
 if(attack<65||ratio<Math.max(0.88,minimumAssaultRatio(g,realm,defender)+playerBias))return null;
 const res=declareCasusBelliWar(g,world,realm,opening.defender,opening.cb,opening.target);
 if(!res.ok)return null;
 initStrategy(g).lastWarDeclared[realm]=g.turn;
 for(const ally of callToArmsOptions(g,realm,res.war)){
  if(willAnswerCall(g,realm,res.war,ally)&&!activeWars(g).some(w=>committedTo(w,ally)))
   callToArms(g,world,realm,res.war,ally);
 }
 const reasons=opening.reasons.length?opening.reasons.join(', '):'a favorable opening on the frontier';
 note(g,realm,`${g.factions[realm].name} saw ${reasons} and opened a campaign against ${g.factions[opening.defender].name}.`+
  (opening.motive?' '+opening.motive+'.':''));
 return res.war;
}

export function strategicTargetScore(g,world,army,p,combinedPower=null,forecast=null){
 const realm=army.owner,other=controller(g,p.id),t=temperament(g,realm),w=war(g,realm,other);
 const claim=Object.values(g.conflict?.claims||{}).some(c=>c.realm===realm&&c.province===p.id&&c.expires>g.turn);
 const defense=forecast?.defense??campaignAssaultPower(g,p,p.terrain,realm,other,[]).defense;
 const ratio=forecast?.ratio??(((combinedPower??armyPower(g,army))+aidStrength(g,realm,other)+
    fieldContingentsAt(g,realm,army.province,other).reduce((n,a)=>n+armyPower(g,a),0))/Math.max(1,defense));
 const faithBonus=(t.profile==='zealous'&&realmFaith(g,realm)&&realmFaith(g,other)&&realmFaith(g,realm)!==realmFaith(g,other))?18:0;
 const crisisBonus=(g.politics?.realms?.[other]?.claimantCrisis?.active||(ruler(g,other)?.age??25)<18||Object.values(g.conflict?.factions||{}).some(fx=>fx.realm===other&&fx.status==='civil war'))?25:0;
 const jitter=aiJitter(g,realm,'tgt:'+p.id,14);
 return Math.round((Math.min(4,ratio)-1)*55+p.development*2+(w?24:0)+(w?.goal===p.id?55:0)+(claim?22:0)+(p.owner===realm?65:0)+faithBonus+crisisBonus-relation(g,realm,other)*.30+(t.aggression-50)*.7-(t.prudence-50)*.35-(g.strategy?.plans[realm]?.goal==='recover'?20:0)-(battleLesson(g,realm,other)?.streak||0)*12+jitter);
}

export function raidThreshold(g,realm,defender){
 const t=temperament(g,realm),w=war(g,realm,defender),prof=PERSONALITY_PROFILES[t.profile];
 return cap(.48+(t.prudence-50)*.006-(t.aggression-50)*.005-(prof?.raidBias||0)-(w?.attacker===realm?0.10:0)+(battleLesson(g,realm,defender)?.streak||0)*.06,.18,.88);
}

// Rank active wars by actual danger, occupation and strategic pressure, not declaration date.
const warSignature=(g,r)=>Object.values(g.conflict?.wars||{}).filter(w=>w.status==='active'&&[w.attacker,w.defender].includes(r)).map(w=>w.id+':'+w.goal+':'+controller(g,w.goal)).sort().join('|');

export function strategicFronts(g,world,r,forecast=null){
 return Object.values(g.conflict?.wars||{}).filter(w=>w.status==='active'&&[w.attacker,w.defender].includes(r)).map(w=>{
  const defending=w.defender===r,other=defending?w.attacker:w.defender,control=controller(g,w.goal),occupied=defending&&control===other;
  const score=Number.isFinite(w.score)?(defending?-w.score:w.score):0,threat=threatAssessment(g,world,r,other,forecast);
  const priority=Math.round((defending?50:15)+(occupied?40:0)+Math.max(0,-score)*.35+threat*.4+(control===other?10:0));
  return {war:w.id,target:other,goal:defending?'defend':'conquer',objective:w.goal,occupied,priority,started:w.started||0,enemyPower:forecast?.strength.get(other)??militaryStrength(g,other)};
 }).sort((a,b)=>b.priority-a.priority||a.started-b.started||a.war.localeCompare(b.war));
}

export function coreProvinces(g,world,realm){
 const owned=land(g,realm),seat=world?.factions?.find(f=>f.id===realm)?.capital;
 const ids=new Set(owned.map(p=>p.id));
 const distances=new Map();
 if(seat){
  for(const p of world.provinces||[]){
   if(ids.has(p.id)&&p.centroid)distances.set(p.id,Math.hypot(p.centroid[0]-seat[0],p.centroid[1]-seat[1]));
  }
 }
 return owned.sort((a,b)=>(distances.get(a.id)??999)-(distances.get(b.id)??999)||
    b.development-a.development||a.id.localeCompare(b.id)).slice(0,3).map(p=>p.id);
}

function threatenedCoreProvinces(g,world,realm,forecast){
 const cores=new Set(coreProvinces(g,world,realm));
 const threatened=[];
 for(const wp of world?.provinces||[]){
  if(!cores.has(wp.id))continue;
  const p=g.provinces[wp.id];
  if(!p||p.owner!==realm)continue;
  if(controller(g,wp.id)!==realm){threatened.push(wp.id);continue;}
  const hostileNeighbor=wp.neighbors?.some(nid=>{
   const other=controller(g,nid);
   return other&&other!==realm&&other!=='independent'&&(war(g,realm,other)||threatAssessment(g,world,realm,other,forecast)>=70);
  });
  if(hostileNeighbor)threatened.push(wp.id);
 }
 return threatened;
}

function objectiveBudget(f){
 return Math.max(0,Math.min(450,Math.floor(Math.max(0,f.treasury)*0.35)));
}

function shouldAbandonObjective(g,world,realm,old,fronts){
 const obj=old?.objective;
 if(!obj||obj.status!=='active')return null;
 const f=g.factions[realm];
 if(g.turn>=obj.deadline)return 'deadline expired';
 if(old.ruler!==ruler(g,realm)?.id)return 'succession';
 if(f.food<0||f.treasury<90||f.stability<30)return 'realm crisis';
 if(fronts.length&&fronts[0].goal==='defend'&&['conquer','prosper','diplomacy'].includes(old.goal))return 'defensive emergency';
 if(obj.targetRealm&&['conquer','conquer_target','prepare_claim','religious_campaign','tribute'].includes(obj.kind)){
  if(!land(g,obj.targetRealm).length)return 'target collapsed';
  if(alliance(g,realm,obj.targetRealm)||nonAggression(g,realm,obj.targetRealm)||truce(g,realm,obj.targetRealm)||hasHostageBar(g,realm,obj.targetRealm))return 'diplomatic bar';
  if((battleLesson(g,realm,obj.targetRealm)?.streak||0)>=2)return 'repeated defeats';
 }
 return null;
}

export function choosePlan(g,world,realm,old=null,byId=null,forecast=null,cbCtx=null){
 initStrategy(g,world);
 const f=g.factions[realm],t=forecast?.rulers.get(realm)??temperament(g,realm),prof=PERSONALITY_PROFILES[t.profile];
 const borders=borderRealms(g,world,realm);
 const rank=borders.map(id=>({id,threat:threatAssessment(g,world,realm,id,forecast)})).sort((a,b)=>b.threat-a.threat||a.id.localeCompare(b.id));
 const top=rank[0],fronts=strategicFronts(g,world,realm,forecast);
 const owned=land(g,realm);
 const unrest=owned.reduce((n,p)=>n+p.unrest,0)/Math.max(1,owned.length);
 const coalTarget=rank.find(({id})=>!warBars(g,realm,id)&&
  (diplomaticThreat(g,id)>=35||coalitionAgainst(g,id)?.members.includes(realm)))?.id;

 // Check if an existing persistent objective is still valid and not abandoned.
 if(old&&old.objective?.status==='active'){
  const abandonReason=shouldAbandonObjective(g,world,realm,old,fronts);
  if(abandonReason){
   old.objective.status='abandoned';
   old.objective.reason=abandonReason;
   old.objective.ended=g.turn;
   g.strategy.abandoned??=[];
   g.strategy.abandoned.unshift({realm,kind:old.objective.kind,target:old.target,reason:abandonReason,turn:g.turn});
   g.strategy.abandoned=g.strategy.abandoned.slice(0,100);
   note(g,realm,`${f.name} abandoned ${old.objective.kind} objective (${abandonReason}).`);
  }else if(old.warSignature===warSignature(g,realm)&&g.turn<old.review){
   return {...old,fronts,threats:rank.slice(0,5),personality:t.name,profile:t.profile};
  }
 }

 let goal='prosper',target=null,objKind='prosper_realm',opening=null;
 const postureRoll=aiJitter(g,realm,'posture',12);
 const effectiveDiplomacy=t.diplomacy-postureRoll*0.5;
 if(fronts.length){
  goal=fronts[0].goal;target=fronts[0].target;
  objKind=goal==='defend'?'defend_core':'prosecute_war';
 }else if(f.food<0||f.treasury<150||f.stability<35||unrest>65){
  goal='recover';objKind='stabilize_realm';
 }else if(!humanControlsRealm(g,realm)&&(opening=warOpportunities(g,world,realm,null,byId,cbCtx)[0])){
  goal='conquer';target=opening.defender;
  objKind=opening.cb==='religious_war'?'religious_campaign':opening.cb?'conquer_target':'prepare_claim';
 }else if(top?.threat>=(t.profile==='cautious'?60:72)||coalTarget){
  goal='defend';target=coalTarget||top?.id||null;objKind=coalTarget?'coalition_response':'fortify_frontier';
 }else if(effectiveDiplomacy>=58||['diplomatic','just'].includes(t.profile)){
  goal='diplomacy';target=top?.id||borders[0]||null;objKind='build_alliances';
 }else if((t.profile==='greedy'||postureRoll<-4)&&borders.length){
  goal='prosper';target=borders[0];objKind='commercial_hegemony';
 }

 const province=opening?.objective??fronts[0]?.objective??null;
 const continuing=old?.objective?.status==='active'&&old.ruler===ruler(g,realm)?.id&&
  old.objective.kind===objKind&&old.target===target&&(old.objective.province??null)===province;
 const objective=continuing?old.objective:{
  id:`obj_${realm}_${g.turn}`,
  kind:objKind,
  goal,
  targetRealm:target,
  cb:opening?.cb??null,
  province,
  budget:objectiveBudget(f),
  spent:0,
  started:g.turn,
  deadline:g.turn+(goal==='recover'?18:goal==='defend'?24:30),
  status:'active',
  coreProvinces:coreProvinces(g,world,realm)
 };

 const dynasty=humanControlsRealm(g,realm)?null:inheritDynasticAim(g,realm,opening,goal,target);
 return {
  goal,target,fronts,opening,dynasty,warSignature:warSignature(g,realm),
  threats:rank.slice(0,5),personality:t.name,profile:t.profile,
  taxPreference:prof.taxPreference,levyPreference:prof.levyPreference,
  ruler:ruler(g,realm)?.id,review:g.turn+3,since:g.turn,objective,lastPolicyTurn:old?.lastPolicyTurn,spending:old?.spending
 };
}

export function strategicPlan(g,realm){return g.strategy?.plans[realm]||null;}

export function strategyAction(g,world,action,id,extra){
 initStrategy(g,world);
 const realm=g.player,f=g.factions[realm],o=g.factions[id];
 if(action==='pact'){
  const target=extra;
  if(!o||id===realm||!g.factions[target]||target===realm||target===id||!land(g,id).length||war(g,realm,id)||war(g,id,target)||relation(g,id,realm)<10||threatAssessment(g,world,id,target)<45||f.treasury<100)
   return {ok:false,msg:'Need friendly partner relations (+10), a shared threat, peace between partners and 100 gold.'};
  const key=pair(realm,id)+'|'+target;
  if(g.strategy.pacts[key]?.expires>g.turn)return {ok:false,msg:'Defensive pact already active.'};
  f.treasury-=100;
  g.strategy.pacts[key]={id:key,target,members:[realm,id],expires:g.turn+60};
  note(g,realm,'Defensive pact signed with '+o.name+' against '+g.factions[target].name+'.');
  return {ok:true,msg:'Five-year defensive pact established.'};
 }
 if(action==='leave'){
  const p=g.strategy.pacts[id];
  if(!p?.members.includes(realm))return {ok:false,msg:'No such pact.'};
  delete g.strategy.pacts[id];
  return {ok:true,msg:'Defensive pact dissolved.'};
 }
 return {ok:false,msg:'Unknown strategy order.'};
}

// Reserve a distinct force for each reachable active front before reinforcing the principal front.
function positionMultipleFronts(g,world,realm,armies,fronts){
 const assigned=new Set(),escorted=new Set(),occupied=new Map();
 const move=(a,front)=>{
  const borders=world.provinces.filter(p=>controller(g,p.id)===realm&&p.neighbors.some(id=>controller(g,id)===front.target));
  if(!borders.length)return false;
  const used=occupied.get(front.target)||new Set();
  const ranked=borders.map(p=>({id:p.id,score:Math.max(...p.neighbors.filter(id=>controller(g,id)===front.target).map(id=>strategicTargetScore(g,world,a,g.provinces[id])))+(p.neighbors.includes(front.objective)?50:0)-(front.goal==='defend'&&used.has(p.id)?100:0)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  let route=null;for(const dest of ranked){route=nearestOwnedRoute(world,a.province,[dest.id],id=>controller(g,id)===realm);if(route)break;}
  if(!route)return false;assigned.add(a.id);used.add(route.at(-1));occupied.set(front.target,used);
  if(route.length>1){const origin=a.province;for(const unit of [a,...fieldContingentsAt(g,realm,origin,front.target).filter(u=>!escorted.has(u.id))]){escorted.add(unit.id);onArmyMarch(g,unit);unit.province=route[1];}}
  return true;
 };
 // Keep a local guard on its own front instead of swapping two distant armies.
 for(const front of fronts){
  const border=world.provinces.filter(p=>controller(g,p.id)===realm&&p.neighbors.some(id=>controller(g,id)===front.target)).map(p=>p.id);
  const candidates=armies.filter(a=>!assigned.has(a.id)).map(a=>({
   a,distance:nearestOwnedRoute(world,a.province,border,id=>controller(g,id)===realm)?.length??Infinity
  })).sort((x,y)=>x.distance-y.distance||size(y.a)-size(x.a)||x.a.id.localeCompare(y.a.id));
  for(const {a,distance} of candidates)if(Number.isFinite(distance)&&move(a,front))break;
 }
 for(const a of armies.filter(x=>!assigned.has(x.id)).slice(0,3))for(const front of fronts)if(move(a,front))break;
}

function positionArmy(g,world,realm,plan,forecast){
 const armies=Object.values(g.armies).filter(a=>a.owner===realm&&!a.contingent&&!embarked(g,a.id)&&size(a)>45&&!invasionReserved(g,a.id)&&controller(g,a.province)===realm).sort((a,b)=>size(b)-size(a)||a.id.localeCompare(b.id));
 if(!armies.length)return;
 const objective=plan.fronts?.find(front=>front.goal==='conquer')?.objective;
 const goalGuard=objective&&controller(g,objective)===realm?armies.find(a=>a.province===objective):null;
 // Relief force: if enemy occupies one of our own provinces, route a staging force to an adjacent friendly border.
 const occupiedOwned=Object.values(g.provinces).filter(p=>p.owner===realm&&controller(g,p.id)!==realm).map(p=>p.id);
 let deployable=armies.filter(a=>a!==goalGuard);
 if(!deployable.length)return;
 if(occupiedOwned.length){
  const reliefBorders=world.provinces.filter(p=>controller(g,p.id)===realm&&p.neighbors.some(nid=>occupiedOwned.includes(nid))).map(p=>p.id);
  if(reliefBorders.length){
   const relief=deployable.map(a=>({a,route:nearestOwnedRoute(world,a.province,reliefBorders,id=>controller(g,id)===realm)}))
    .filter(x=>x.route).sort((x,y)=>x.route.length-y.route.length||size(y.a)-size(x.a))[0];
   if(relief){
    if(relief.route.length>1){onArmyMarch(g,relief.a);relief.a.province=relief.route[1];}
    deployable=deployable.filter(a=>a!==relief.a);
   }
   if(!deployable.length)return;
  }
 }
 // Core-province protection: hold/move a reserve army to a threatened core province when needed.
 const threatenedCores=threatenedCoreProvinces(g,world,realm,forecast);
 if(threatenedCores.length&&deployable.length>1){
  const prof=PERSONALITY_PROFILES[plan.profile]||PERSONALITY_PROFILES.cautious;
  const reserveCount=Math.max(1,Math.min(deployable.length-1,Math.floor(deployable.length*prof.defenseReserve)));
  const guards=deployable.slice(deployable.length-reserveCount);
  const guardIds=new Set(guards.map(a=>a.id));
  deployable=deployable.filter(a=>!guardIds.has(a.id));
  for(const ga of guards){
   if(threatenedCores.includes(ga.province))continue;
   const route=nearestOwnedRoute(world,ga.province,threatenedCores,id=>controller(g,id)===realm);
   if(route&&route.length>1){onArmyMarch(g,ga);ga.province=route[1];}
  }
 }
 if(!plan.target||!['defend','conquer'].includes(plan.goal))return;
 const fronts=(plan.fronts||[]).filter(x=>war(g,realm,x.target));
 if(fronts.length>1){positionMultipleFronts(g,world,realm,deployable,fronts);return;}
 if(plan.opening&&plan.goal==='conquer'&&!fronts.length){
  for(const a of deployable.slice(0,3)){
   const route=nearestOwnedRoute(world,a.province,[plan.opening.staging],id=>controller(g,id)===realm);
   if(route?.length>1){onArmyMarch(g,a);a.province=route[1];}
  }
  return;
 }
 const borders=world.provinces.filter(p=>controller(g,p.id)===realm&&p.neighbors.some(id=>controller(g,id)===plan.target));
 if(!borders.length)return;
 const principal=deployable[0],warGoal=war(g,realm,plan.target)?.goal;
 const atlas=new Map(world.provinces.map(p=>[p.id,p]));
 const approach=warGoal?objectiveApproaches(g,atlas,realm,plan.target,warGoal):new Map();
 const ranked=borders.map(p=>({id:p.id,score:Math.max(...p.neighbors.filter(id=>controller(g,id)===plan.target).map(id=>strategicTargetScore(g,world,principal,g.provinces[id])))+(approach.has(p.id)?Math.max(0,4-approach.get(p.id))*22:0)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const occupied=new Set(),escorted=new Set(),max=plan.goal==='conquer'?Math.min(deployable.length,3):Math.min(deployable.length,Math.max(1,borders.length));
 for(const a of deployable.slice(0,max)){
  // When conquering, concentrate armies on the highest-scoring staging border so assaults hit with decisive combined power.
  const destinations=plan.goal==='conquer'?ranked.map(x=>x.id):[...ranked.filter(x=>!occupied.has(x.id)).map(x=>x.id),...ranked.filter(x=>occupied.has(x.id)).map(x=>x.id)];
  let route=null;for(const dest of destinations){route=nearestOwnedRoute(world,a.province,[dest],id=>controller(g,id)===realm);if(route)break;}
  if(route){occupied.add(route.at(-1));if(route.length>1){for(const unit of [a,...fieldContingentsAt(g,realm,a.province,plan.target).filter(unit=>!escorted.has(unit.id))]){escorted.add(unit.id);onArmyMarch(g,unit);unit.province=route[1];}}}
 }
}

function applyAiPersonalityDecisions(g,world,realm,plan,forecast){
 const f=g.factions[realm],prof=PERSONALITY_PROFILES[plan.profile]||PERSONALITY_PROFILES.cautious;
 const obj=plan.objective;
 if(!plan.fronts?.length&&(f.food<15||f.treasury<60))plan.goal='recover';
 const canSpend=cost=>f.treasury>=cost+(plan.readiness?.reserve??120)&&(!obj||obj.spent+cost<=obj.budget+150);
 const spend=cost=>{f.treasury-=cost;if(obj)obj.spent+=cost;};

 // 1. Taxation and levy decrees aligned with personality (respecting same 80g cost as player).
 const isComp=['hard','ruthless'].includes(g.kingdom?.difficulty);
 if(!isComp&&g.turn%12===0&&(plan.lastPolicyTurn??-100)<=g.turn-24&&canSpend(80)&&!plan.readiness?.reason){
  const desiredTax=plan.goal==='recover'?0:(plan.goal==='conquer'&&prof.id==='ambitious')?2:prof.taxPreference;
  if(f.policies.tax!==desiredTax&&!(desiredTax===2&&f.stability<45)){
   if(enactRealmPolicy(g,realm,'tax',desiredTax).ok)plan.lastPolicyTurn=g.turn;
  }else if(f.policies.levy!==prof.levyPreference&&!(prof.levyPreference===2&&f.stability<45)){
   if(enactRealmPolicy(g,realm,'levy',prof.levyPreference).ok)plan.lastPolicyTurn=g.turn;
  }
 }

 // 2. Recovery loyalty spending.
 if(g.turn%6===0&&plan.goal==='recover'&&canSpend(100)){
  const v=Object.entries(g.politics.holdings).filter(([id,h])=>h.realm===realm&&controller(g,id)===realm&&h.loyalty<35).sort((a,b)=>a[1].loyalty-b[1].loyalty)[0];
  if(v){spend(100);v[1].loyalty=cap(v[1].loyalty+15,0,100);}
 }

 // 3. Defensive pacts and reactive coalition alignment against high-threat realms.
 if(g.turn%6===0){
  const ownTerritory=forecast.territory.get(realm)||1,ownStrength=forecast.strength.get(realm)||1;
  const threats=borderRealms(g,world,realm).filter(id=>{
   if(warBars(g,realm,id)||war(g,realm,id))return false;
   const opposingStrength=forecast.strength.get(id)||0;
   const regionalPower=isComp&&
    (forecast.territory.get(id)||0)>=Math.max(4,ownTerritory*(g.kingdom?.difficulty==='ruthless'?1.4:1.9))&&
    opposingStrength>=ownStrength*(g.kingdom?.difficulty==='ruthless'?1.15:1.35)&&(relation(g,realm,id)<15||diplomaticThreat(g,id)>=14);
   return regionalPower||diplomaticThreat(g,id)>=(g.kingdom?.difficulty==='ruthless'?16:30)||
    (threatAssessment(g,world,realm,id,forecast)>=(g.kingdom?.difficulty==='ruthless'?66:78)&&opposingStrength>=ownStrength*1.25);
  });
  for(const target of threats){
   const coalition=coalitionAgainst(g,target);
   if(!coalition?.members.includes(realm)||coalition.expires<=g.turn+6)joinCoalition(g,realm,target);
  }
 }
 if(g.turn%12===0&&plan.goal==='defend'&&plan.target&&canSpend(100)){
  const partner=borderRealms(g,world,realm).filter(id=>id!==plan.target&&!humanControlsRealm(g,id)&&relation(g,id,realm)>=0&&threatAssessment(g,world,id,plan.target)>=50&&!war(g,id,realm)&&!war(g,id,plan.target)).sort((a,b)=>militaryStrength(g,b)-militaryStrength(g,a))[0];
  if(partner){
   const key=pair(realm,partner)+'|'+plan.target;
   if(!g.strategy.pacts[key]){spend(100);g.strategy.pacts[key]={id:key,target:plan.target,members:[realm,partner],expires:g.turn+60};}
  }
  if(diplomaticThreat(g,plan.target)>=24&&!coalitionAgainst(g,plan.target)?.members.includes(realm)){
   joinCoalition(g,realm,plan.target);
  }
 }

 // Neighboring courts check the same terms offered to the player, and can
 // actually form a relationship that affects their next war.
 if(g.turn%12===0&&(['diplomacy','defend'].includes(plan.goal)||(isComp&&plan.goal==='conquer'&&!plan.opening?.ready))&&canSpend(80)){
  const candidates=borderRealms(g,world,realm).filter(id=>!humanControlsRealm(g,id)&&id!==plan.target&&!war(g,realm,id)&&
   !alliance(g,realm,id)&&rulerMotive(g,realm,id).weight<15);
  const talks=candidates.map(id=>({id,alliance:allianceTerms(g,realm,id,world),pact:nonAggressionTerms(g,realm,id,world)}))
   .sort((a,b)=>b.alliance.score-a.alliance.score||b.pact.score-a.pact.score||a.id.localeCompare(b.id));
  const treaty=talks.find(x=>x.alliance.accepted);
  const pact=talks.find(x=>x.pact.accepted&&!nonAggression(g,realm,x.id));
  if(treaty){
   f.treaties[treaty.id]='alliance';
   g.factions[treaty.id].treaties[realm]='alliance';
   note(g,realm,`${f.name} allied with ${g.factions[treaty.id].name} after weighing court relations and common interests.`);
  }else if(pact){
   spend(80);
   g.diplomacy.pacts[pair(realm,pact.id)]={members:[realm,pact.id],until:g.turn+48};
   note(g,realm,`${f.name} secured a four-year truce of non-aggression with ${g.factions[pact.id].name}.`);
  }
 }

 // 5. Greedy tribute demands on weaker neighbors.
 if(g.turn%12===0&&prof.id==='greedy'&&plan.target&&!war(g,realm,plan.target)&&!humanControlsRealm(g,plan.target)){
  if(evaluateWarViability(g,world,realm,plan.target).ratio>=1.8)demandTribute(g,realm,plan.target);
 }

}

function tPreferredCb(profId,cb){
 if(profId==='zealous')return cb==='religious_war';
 if(profId==='greedy')return cb==='tribute_enforcement'||cb==='subjugation';
 if(profId==='just')return cb==='dejure_claim'||cb==='liberation'||cb==='county_claim';
 if(profId==='ambitious'||profId==='martial')return cb==='kingdom_claim'||cb==='duchy_claim'||cb==='county_claim';
 return false;
}

// Project unavoidable cash and grain demands through the next two reviews.
export function campaignReadiness(g,realm,flow={},profile='cautious'){
 const f=g.factions[realm],months=profile==='cautious'?9:profile==='martial'||profile==='ambitious'?4:6;
 const due=Object.values(g.economy?.loans||{}).filter(l=>l.realm===realm&&l.status==='active'&&l.due<=g.turn+months)
  .reduce((n,l)=>n+l.remaining+l.interest+Math.max(0,l.due-g.turn)*Math.ceil(l.remaining*l.rate/100),0);
 const reserve=120+due+Math.max(0,-(flow.balance||0))*months;
 const food=20+Math.max(0,-(flow.foodDelta||0))*months;
 const reason=f.food<food?'Rebuilding grain reserves':f.treasury<reserve?(due?'Reserving gold for creditors':'Protecting payroll'):
  f.stability<38?'Restoring domestic order':'';
 return {reserve,food,months,reason};
}
export function tickStrategy(g,world,fiscal=null){
 const s=initStrategy(g,world);
 if(s.lastTick===g.turn)return;
 s.lastTick=g.turn;
 for(const [id,p] of Object.entries(s.pacts))if(p.expires<=g.turn||p.members.some(id=>!land(g,id))||war(g,...p.members))delete s.pacts[id];
 for(const [key,x] of Object.entries(s.lessons))if(g.turn-x.last>36)delete s.lessons[key];
 if(g.turn%3!==0)return;
 const ownedRealms=new Set(Object.values(g.provinces).map(p=>p.owner));
 const byId=new Map(world.provinces.map(p=>[p.id,p]));
 const forecast={strength:new Map([...ownedRealms].map(id=>[id,0])),rulers:new Map(),territory:new Map()};
 for(const p of Object.values(g.provinces))if(controller(g,p.id)===p.owner)forecast.territory.set(p.owner,(forecast.territory.get(p.owner)||0)+1);
 for(const a of Object.values(g.armies)){
  if(!a.contingent&&!embarked(g,a.id))forecast.strength.set(a.owner,(forecast.strength.get(a.owner)||0)+armyPower(g,a));
 }
 for(const realm of ownedRealms)if(g.factions[realm])forecast.rulers.set(realm,temperament(g,realm));
 const cbCtx=buildCasusBelliContext(g);
 const declarations=[];
 for(const realm of Object.keys(g.politics?.realms||{})){
  if(!ownedRealms.has(realm))continue;
  const old=s.plans[realm];
  const signature=warSignature(g,realm);
  const needsAbandon=old&&shouldAbandonObjective(g,world,realm,old,old.fronts||[]);
  if(!old||old.review<=g.turn||old.ruler!==ruler(g,realm)?.id||(old.warSignature??'')!==signature||needsAbandon){
   const plan=choosePlan(g,world,realm,old,byId,forecast,cbCtx);
   if(old&&old.goal===plan.goal&&old.target===plan.target&&!needsAbandon)plan.since=old.since;
   s.plans[realm]=plan;
  }
  const p=s.plans[realm];
  if(humanControlsRealm(g,realm))continue;
  const readiness=campaignReadiness(g,realm,fiscal?.get(realm),p.profile);
  p.readiness=readiness;
  if(g.factions[realm].lastMuster)p.lastMuster=g.factions[realm].lastMuster;
  if(readiness.reason&&!p.fronts?.length){
   p.goal='recover';p.target=null;p.opening=null;
   if(p.objective&&p.objective.goal!=='recover'){
    p.objective.status='paused';p.objective.reason=readiness.reason;
    p.review=g.turn+3;
   }
  }
  positionArmy(g,world,realm,p,forecast);
  applyAiPersonalityDecisions(g,world,realm,p,forecast);
  if(!campaignReadiness(g,realm,fiscal?.get(realm),p.profile).reason&&p.goal==='conquer'&&p.opening?.ready&&p.target!==g.player)declarations.push({realm,opening:p.opening});
 }
 declarations.sort((a,b)=>b.opening.score-a.opening.score||a.realm.localeCompare(b.realm));
 for(const {realm,opening} of declarations)openStrategicWar(g,world,realm,opening);
}
