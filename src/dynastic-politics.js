import {marriageInterest,sponsorMarriage} from './house-strategy.js';
import {rivalCanSpend} from './campaign-balance.js';
import {personalUnionAction,reconcilePersonalUnions,unionJuniorDomain} from './personal-unions.js';
import {allocateCharacterName,allocateHouseName} from './name-pools.js';
import {humanControlsRealm,humanControlsCharacter,reconcileCareer} from './player-career.js';
import {estateLaw,estateSuccession} from './estate-succession.js';
import {characterInteraction,recordLifeEvent,rememberBereavement,personalPoliticalSupport,recordGrievance,actAgainstNatureStress} from './character-agency.js';
import {inheritPoliticalStanding} from './character-decisions.js';
import {reconcileRegency,tickRegency,regencyAction} from './regency-systems.js';
import {
 successionCandidates,nominateSuccessor,hereditaryLine,crownExcluded,crownExclusionTerms,
 setCrownExclusion,crownPolicy,crownPolicyEligible,GENDER_LAWS,FAITH_LAWS,marriageLineage,
 normalizeSuccessionLaw,normalizeGenderLaw,governmentSuccessionProfile,setTitleSuccessionLaw,
 titleSuccessionCandidates,dynasticPrestige,allDynasticPrestige
} from './succession-systems.js';
import {feudalHierarchy,obligationProfile,creditEstateIncome,estateExemptionAction,vassalContractAction} from './feudal-obligations.js';
import {estateDisputeAction} from './estate-conflicts.js';
import {resolveVassalPetition} from './vassal-courts.js';
import {
 diplomaticGift,marriageTerms,reconcileMarriageTreaties,inheritedClaims,WEDDING_CONTRACTS,MARRIAGE_POLICIES,
 marriagePolicy,marriageContract,divorceTerms,faithPermitsMarriage,polygamyProfile,allSpouses
} from './dynastic-ties.js';
import {authorityAction,authorityModifiers,politicalEstates} from './realm-authority.js';
import {courtAction,initRoyalCourt,tickRoyalCourt} from './royal-court.js';
import {capturePrisoner,partitionInheritance,isImprisoned,regionalLoyalty,syncTitles,addClaim,claimantCandidates} from './feudal-systems.js';
import {personalOpinion,changeOpinion,recordRulerEpitaph,recordStoryFlag} from './chronicle-systems.js';
import {councilPermission,pressCrownChallenge} from './political-conflict.js';
import {
 ensureCharacterGenetics,setChildhoodFocus,completeChildEducation,
 obligationLawModifiers,revertViceroyaltiesOnDeath,inheritBloodlines,
 bloodlineModifiers,societyModifiers,greatWorkModifiers
} from './ck2-deep-systems.js';
export {ensureCharacterGenetics,setChildhoodFocus};
import {runSuccessionTransition} from './succession-pipeline.js';

// Persistent fictional characters, dynasties, marriage contracts, and provincial political institutions.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const traits=['ambitious','content','just','arbitrary','generous','greedy','brave','cautious','diligent','indolent','honest','deceitful','patient','wrathful','gregarious','reserved'];
const pools={Europe:['Ada','Hugh','Eleanor','Robert','Isabel','Edmund','Margaret','Henry'],Asia:['Anika','Farid','Meera','Yusuf','Kamala','Arslan','Soraya','Jahan'],Africa:['Amina','Idris','Zahra','Kofi','Dalia','Mekonnen'],'North America':['Itzel','Tecuani','Citlali','Aketzali'],'South America':['Killa','Amaru','Chaska','Tupaq'],Oceania:['Moana','Tama','Rangi','Aroha']};
const pick=(xs,n)=>xs[n%xs.length];
const live=(p,id)=>p.people[id]?.alive?p.people[id]:null;
const roll=p=>{p.seed=(Math.imul(p.seed,1664525)+1013904223)>>>0;return p.seed/4294967296;};
function log(g,s){g.log.unshift({date:g.year+' · month '+(g.month+1),text:s});g.log=g.log.slice(0,45);}

function person(g,realm,age,opts={}){
 const p=g.politics,id='c'+p.next++,n=hash(g.campaignSeed===undefined?realm+id:g.campaignSeed+'|'+realm+id),f=g.factions[realm];
 const sex=opts.sex||((n&1)?'female':'male');
 const assignedName=opts.name||allocateCharacterName(g,{realm,continent:f?.continent,culture:opts.culture||f?.culture,faith:opts.faith||f?.religion,sex,seed:`person:${realm}:${id}`});
 const c={
  id,realm,house:opts.house||'House of '+f.name,
  name:assignedName,
  age,alive:true,sex,
  parents:opts.parents||[],children:[],spouse:null,spouses:[],concubines:[],
  traits:[pick(traits,n),pick(traits,n>>>8)].filter((x,i,a)=>a.indexOf(x)===i),
  skills:{diplomacy:1+n%5,martial:1+(n>>>5)%5,stewardship:1+(n>>>10)%5,intrigue:1+(n>>>15)%5,learning:1+(n>>>20)%5},
  wealth:100,prestige:opts.prestige??10,piety:opts.piety??5,
  bastard:Boolean(opts.bastard),legitimized:Boolean(opts.legitimized),
  claims:[],memories:[],...opts
 };
 p.people[id]=c;
 const parentObjs=(c.parents||[]).map(pid=>p.people[pid]).filter(Boolean);
 ensureCharacterGenetics(c,parentObjs,(g.seed||1450)+':'+id);
 if(g.deepSystems)inheritBloodlines(g,c,parentObjs);
 p.dynasties??={};
 p.dynasties[c.house]??={house:c.house,realm,founded:g.turn,extinct:false,parentHouse:null,cadetBranches:[],prestige:0};
 p.dynasties[c.house].extinct=false;
 for(const parent of c.parents)if(p.people[parent])p.people[parent].children.push(id);
 return c;
}

function link(a,b){a.spouse=b.id;b.spouse=a.id;delete a.marriageLineage;delete b.marriageLineage;}
function ancestors(p,c,depth=3,cache=null){
 if(!c||depth<=0)return [];
 if(cache){const ck=c.id+':'+depth;const hit=cache.get(ck);if(hit)return hit;const res=(c.parents||[]).flatMap(id=>[id,...ancestors(p,p.people[id],depth-1,cache)]);cache.set(ck,res);return res;}
 return (c.parents||[]).flatMap(id=>[id,...ancestors(p,p.people[id],depth-1)]);
}
function eligible(p,a,b,ancCache=null){
 if(!a||!b||!a.alive||!b.alive||a.id===b.id||a.sex===b.sex)return false;
 if(a.spouse===b.id||(a.spouses||[]).includes(b.id))return false;
 if((a.parents||[]).includes(b.id)||(b.parents||[]).includes(a.id))return false;
 const aa=ancestors(p,a,3,ancCache),ab=ancestors(p,b,3,ancCache);
 if(aa.includes(b.id)||ab.includes(a.id))return false;
 if(aa.length&&ab.length){
  const abSet=new Set(ab);
  if(aa.some(x=>abSet.has(x)))return false;
 }
 return !a.spouse&&!b.spouse;
}
function secondaryEligible(p,a,b){
 if(!a||!b||!a.alive||!b.alive||a.id===b.id||a.sex===b.sex)return false;
 if(a.spouse===b.id||(a.spouses||[]).includes(b.id))return false;
 if((a.parents||[]).includes(b.id)||(b.parents||[]).includes(a.id))return false;
 return !ancestors(p,a).includes(b.id)&&!ancestors(p,b).includes(a.id);
}
function children(p,r){return (r?.children||[]).map(id=>live(p,id)).filter(Boolean);}
function successor(p,realm,g){return successionCandidates(g,realm)[0];}
export function successionPreview(g,realm){return g.politics?.realms?.[realm]?successor(g.politics,realm,g)||null:null;}

function sync(g,realm){
 const p=g.politics,s=p.realms[realm],r=p.people[s.ruler],old=g.kingdom.courts[realm];
 if(!old||!r)return;
 const h=successor(p,realm,g);
 s.heir=h?.id||null;
 old.dynasty=r.house;old.ruler={name:r.name,age:r.age,...r.skills};
 old.heir=h?{name:h.name,age:h.age}:{name:'No eligible child',age:0};
 old.steward=isImprisoned(g,s.council.steward)?1:live(p,s.council.steward)?.skills.stewardship||1;
 old.marshal=isImprisoned(g,s.council.marshal)?1:live(p,s.council.marshal)?.skills.martial||1;
}

// Direct appointments and negotiated seats update the same court and advisors.
export function appointCouncillor(g,realm,role,person){
 const p=g.politics,s=p.realms[realm],candidate=live(p,person),f=g.factions[realm];
 if(!Object.hasOwn(s.council,role)||!candidate||candidate.realm!==realm||
    candidate.age<18||isImprisoned(g,person)||person===s.ruler||
    Object.values(s.council).includes(person)||
    Object.values(g.royalCourt?.realms?.[realm]?.offices||{}).some(o=>o.person===person)||
    f.treasury<80)return {ok:false,msg:'Select an adult unassigned courtier and have 80 gold.'};
 f.treasury-=80;
 s.council[role]=person;
 sync(g,realm);
 if(realm===g.player)log(g,candidate.name+' appointed '+role+'.');
 return {ok:true,msg:'Council appointment confirmed.'};
}

function newHolding(g,id){
 const p=g.politics,pr=g.provinces[id],realm=pr.owner;
 if(!p.realms[realm]){delete p.holdings[id];return;}
 const lord=person(g,realm,30+hash(id)%25,{house:allocateHouseName(g,{realm,seed:`holding:${id}:${g.turn||0}`})});
 person(g,realm,12+hash(id+'child')%12,{house:lord.house,parents:[lord.id]});
 p.holdings[id]={realm,lord:lord.id,loyalty:65,tax:1,levy:1,autonomy:1,wealth:0,concessionUntil:0};
}

export function reconcileProvincialHolding(g,id){
 const p=g.politics,province=g.provinces[id];
 if(!p||!province)return false;
 const old=p.holdings[id];
 const shouldHaveHolding=Object.hasOwn(p.realms,province.owner);
 if(shouldHaveHolding?old?.realm===province.owner:!old)return false;
 newHolding(g,id);
 return true;
}
export function reconcilePoliticalHoldings(g){
 for(const id of Object.keys(g.provinces))reconcileProvincialHolding(g,id);
 syncTitles(g);
}

const ensuredPoliticsPeople=new WeakSet();
const ensuredPoliticsTurn=new WeakMap();
function ensurePoliticsFields(p,g){
 p.dynasties??={};
 p.betrothals??={};
 p.marriages??=[];
 p.situations??={};
 const people=p.people||{};
 for(const k in people){
  const c=people[k];
  if(!c||ensuredPoliticsPeople.has(c))continue;
  c.spouses??=[];
  c.concubines??=[];
  c.prestige??=10;
  c.piety??=5;
  if(c.house&&!p.dynasties[c.house]){
   p.dynasties[c.house]={house:c.house,realm:c.realm,founded:0,extinct:false,parentHouse:null,cadetBranches:[],prestige:0};
  }
  ensuredPoliticsPeople.add(c);
 }
 if(g&&ensuredPoliticsTurn.get(p)!==g.turn){
  ensuredPoliticsTurn.set(p,g.turn);
  const pm=allDynasticPrestige(g);
  for(const h of Object.keys(p.dynasties))p.dynasties[h].prestige=pm[h]??0;
 }
 return p;
}

function clearDeadLinks(g,p){
 for(const c of Object.values(p.people||{})){
  if(c.alive)continue;
  if(c.spouse||c.spouses?.length||c.concubines?.length||c.concubineOf){
   for(const sp of allSpouses(g,c)){
    const history=(p.marriages||[]).slice().reverse().find(m=>!m.ended&&((m.a===c.id&&m.b===sp.id)||(m.b===c.id&&m.a===sp.id)));
    if(history){history.ended='death';history.endedTurn=g.turn;}
    if(sp.spouse===c.id)sp.spouse=null;
    if(Array.isArray(sp.spouses))sp.spouses=sp.spouses.filter(id=>id!==c.id);
    delete sp.marriageLineage;
   }
   c.spouse=null;c.spouses=[];delete c.marriageLineage;
   if(Array.isArray(c.concubines)){for(const cid of c.concubines)if(p.people[cid])delete p.people[cid].concubineOf;c.concubines=[];}
   if(c.concubineOf&&p.people[c.concubineOf]?.concubines){p.people[c.concubineOf].concubines=p.people[c.concubineOf].concubines.filter(id=>id!==c.id);delete c.concubineOf;}
   revertViceroyaltiesOnDeath(g,c);
  }
 }
}

export function initPolitics(g,world){
 if(g.politics?.version===1)return ensurePoliticsFields(g.politics,g);
 const p=g.politics={version:1,next:1,seed:145012,people:{},realms:{},holdings:{},situations:{},marriages:[],dynasties:{},lastTick:-1};
 for(const f of world.factions){
  const old=g.kingdom.courts[f.id];
  const r=person(g,f.id,old.ruler.age,{name:old.ruler.name,sex:'male',role:'landed',house:old.dynasty,prestige:25,skills:{diplomacy:old.ruler.diplomacy,martial:old.ruler.martial,stewardship:old.ruler.stewardship,intrigue:2,learning:2}});
  const wife=person(g,f.id,Math.max(18,r.age-4),{sex:'female',house:allocateHouseName(g,{realm:f.id,seed:`consort:${f.id}`})});
  link(r,wife);
  const parent=person(g,f.id,r.age+23,{house:r.house});
  r.parents.push(parent.id);parent.children.push(r.id);
  person(g,f.id,Math.max(18,r.age-8),{house:r.house,sex:'female',parents:[parent.id]});
  person(g,f.id,Math.max(18,r.age-5),{house:r.house,sex:'male',parents:[parent.id]});
  const h=person(g,f.id,Math.min(old.heir.age,Math.max(1,r.age-18),Math.max(1,wife.age-18)),{name:old.heir.name,house:r.house,parents:[r.id,wife.id],sex:'male'});
  person(g,f.id,Math.max(1,h.age-3),{house:r.house,parents:[r.id,wife.id],sex:'female'});
  const council={};
  for(const role of ['chancellor','marshal','steward','spymaster','scholar'])council[role]=person(g,f.id,25+hash(f.id+role)%30,{sex:role==='marshal'?'male':((hash(f.id+role)%6===0)?'female':'male'),role:role==='marshal'?'commander':undefined,house:allocateHouseName(g,{realm:f.id,seed:`council:${f.id}:${role}`})}).id;
  p.realms[f.id]={ruler:r.id,law:'eldest',council,lastLaw:-120};
 }
 for(const id of Object.keys(g.provinces))newHolding(g,id);
 for(const realm of Object.keys(p.realms))sync(g,realm);
 ensurePoliticsFields(p,g);
 return p;
}

export function politicalRevenue(g,realm,hierarchy){return obligationProfile(g,realm,hierarchy).tax*obligationLawModifiers(g,realm).tax;}
export function politicalLevy(g,realm,hierarchy=null){return (hierarchy?obligationProfile(g,realm,hierarchy):obligationProfile(g,realm)).levy*obligationLawModifiers(g,realm).levy*bloodlineModifiers(g,realm).levyMod;}
const adults=(a,b)=>a?.age>=18&&b?.age>=18;
const royalFamily=(p,r)=>{if(!r)return [];const kids=children(p,r);const siblings=(r.parents||[]).flatMap(id=>p.people[id]?.children||[]).map(id=>live(p,id)).filter(Boolean);const out=[],seen=new Set();const add=c=>{if(c&&c.realm===r.realm&&!seen.has(c.id)){seen.add(c.id);out.push(c);}};add(r);for(const c of kids)add(c);for(const s of siblings)add(s);for(const c of kids)for(const gc of children(p,c))add(gc);for(const s of siblings)for(const sc of children(p,s))add(sc);return out;};
function compatible(g,a,b,ancCache=null){return eligible(g.politics,a,b,ancCache)&&!isImprisoned(g,a.id)&&!isImprisoned(g,b.id);}

export function activeBetrothal(g,id){
 const promises=g.politics?.betrothals;
 return promises&&Object.values(promises).find(promise=>(promise.a===id||promise.b===id)&&validBetrothal(g,promise));
}
function validBetrothal(g,promise){
 const p=g.politics,a=p.people[promise.a],b=p.people[promise.b];
 return promise.expires>g.turn&&a?.realm===promise.sponsor&&b?.realm===promise.partner&&eligible(p,a,b);
}
function reservedMatches(g){
 const ids=new Set();
 for(const promise of Object.values(g.politics.betrothals||{}))if(validBetrothal(g,promise)){ids.add(promise.a);ids.add(promise.b);}
 return ids;
}
export function buildMarriageCache(g){
 const p=g.politics;
 if(!p)return null;
 const reserved=reservedMatches(g),ancCache=new Map(),peopleByRealm=new Map(),royalByRealm=new Map();
 for(const c of Object.values(p.people||{})){
  if(!c?.realm)continue;
  let arr=peopleByRealm.get(c.realm);if(!arr){arr=[];peopleByRealm.set(c.realm,arr);}arr.push(c);
 }
 for(const s of Object.values(p.realms||{})){
  const ruler=p.people[s.ruler];
  if(ruler)royalByRealm.set(ruler.realm,royalFamily(p,ruler));
 }
 return {reserved,ancCache,peopleByRealm,royalByRealm};
}
export function marriageCandidates(g,realm,cache=null){
 const p=g.politics,r=p?.people[p.realms[realm]?.ruler];if(!r)return [];
 const reserved=cache?.reserved??reservedMatches(g);
 const ownAll=cache?(cache.royalByRealm.get(realm)||[]):royalFamily(p,r);
 const own=ownAll.filter(c=>c.age>=18&&!c.spouse&&!reserved.has(c.id));
 if(!own.length)return [];
 const ancCache=cache?cache.ancCache:new Map();
 const domesticSrc=cache?(cache.peopleByRealm.get(realm)||[]):Object.values(p.people);
 const domesticPool=domesticSrc.filter(c=>c.realm===realm&&c.house!==r.house);
 const out=[];
 for(const s of Object.values(p.realms)){
  const other=p.people[s.ruler];
  if(!other)continue;
  const pool=other.realm===realm?domesticPool:(cache?(cache.royalByRealm.get(other.realm)||[]):royalFamily(p,other));
  for(const a of own){
   const matches=[];
   for(const b of pool){
    if(adults(a,b)&&!reserved.has(b.id)&&compatible(g,a,b,ancCache))matches.push(b);
   }
   const limit=other.realm===realm?Math.min(12,matches.length):matches.length;
   for(let i=0;i<limit;i++){
    const b=matches[i];
    out.push({a:a.id,b:b.id,label:a.name+' × '+b.name+' ('+(realm===b.realm?'domestic':g.factions[b.realm].name)+')',realm:b.realm});
   }
  }
 }
 return out;
}
const betrothalAge=p=>p?.age>=12&&p.age<18;
export function betrothalCandidates(g,realm,id,contract='paternal'){
 const p=g.politics,r=p?.people[p.realms[realm]?.ruler],a=p?.people[id];
 if(!r||!a?.alive||a.realm!==realm||!betrothalAge(a)||!royalFamily(p,r).includes(a)||a.spouse||activeBetrothal(g,id)||isImprisoned(g,id))return [];
 const reserved=reservedMatches(g);
 return Object.values(p.realms).flatMap(s=>royalFamily(p,p.people[s.ruler])).filter(b=>betrothalAge(b)&&!reserved.has(b.id)&&compatible(g,a,b)).map(b=>({id:b.id,realm:b.realm,...marriageTerms(g,a,b,contract)}));
}
function betrothalAction(g,action,id,other){
 const p=g.politics,realm=g.player,a=p.people[id];
 if(a?.realm!==realm)return {ok:false,msg:'Choose a member of your own court.'};
 if(action==='break-betrothal'){
  const promise=activeBetrothal(g,id);
  if(!promise)return {ok:false,msg:'No active betrothal.'};
  const foreign=promise.sponsor===realm?promise.partner:promise.sponsor;
  if(foreign!==realm){
   const court=g.factions[foreign];
   court.relations[realm]=clamp((court.relations[realm]||0)-15,-100,100);
  }
  delete p.betrothals[promise.a];
  log(g,'The betrothal of '+a.name+' was broken.');
  return {ok:true,msg:'Betrothal broken.'};
 }
 const contract=action==='betroth-maternal'?'maternal':action==='betroth-settlement'?'paternal_settlement':action==='betroth-maternal-settlement'?'maternal_settlement':'paternal';
 const candidate=betrothalCandidates(g,realm,id,contract).find(b=>b.id===other);
 if(!candidate?.accepted)return {ok:false,msg:candidate?.reasons.join(' · ')||'Select an eligible royal match.'};
 return arrangeBetrothal(g,realm,a,candidate,contract);
}
function arrangeBetrothal(g,realm,a,candidate,contract='paternal'){
 const p=g.politics,f=g.factions[realm];
 if(f.treasury<60)return {ok:false,msg:'Requires 60 gold to arrange the betrothal.'};
 f.treasury-=60;
 (p.betrothals??={})[a.id]={a:a.id,b:candidate.id,sponsor:realm,partner:candidate.realm,expires:g.turn+108,contract};
 if(realm===g.player||candidate.realm===g.player)log(g,a.name+' was betrothed to '+p.people[candidate.id].name+'.');
 return {ok:true,msg:'Betrothal recorded. The wedding costs '+(180+WEDDING_CONTRACTS[contract].settlement)+' gold when both reach adulthood.'};
}
function arrangeAiBetrothals(g,heirs){
 const p=g.politics;
 for(const [realm,state] of Object.entries(p.realms)){
  const faction=g.factions[realm],plan=g.strategy?.plans?.[realm];
  if(humanControlsRealm(g,realm)||humanControlsCharacter(g,p.realms[realm]?.ruler)||faction.treasury<550||plan?.goal!=='diplomacy')continue;
  if(Object.values(p.betrothals||{}).some(x=>x.sponsor===realm&&validBetrothal(g,x)))continue;
  const heir=children(p,p.people[state.ruler]).filter(betrothalAge).sort((a,b)=>b.age-a.age||a.id.localeCompare(b.id))[0];
  if(!heir)continue;
  if(humanControlsCharacter(g,heir.id))continue;
  const priority=x=>x.score+marriageInterest(g,heir,p.people[x.id]);
  const best=betrothalCandidates(g,realm,heir.id).filter(x=>x.realm!==realm&&!humanControlsRealm(g,x.realm)&&!humanControlsCharacter(g,x.id)&&x.id!==heirs.get(x.realm)&&x.id!==p.realms[x.realm]?.ruler&&x.accepted&&x.score>=60).sort((a,b)=>priority(b)-priority(a)||a.id.localeCompare(b.id))[0];
  if(best&&rivalCanSpend(g,realm,240))arrangeBetrothal(g,realm,heir,best,heir.sex==='female'?'maternal':'paternal');
 }
}
function settleBetrothals(g){
 const p=g.politics;
 for(const promise of Object.values(p.betrothals||{})){
  if(!validBetrothal(g,promise)){
   delete p.betrothals[promise.a];
   if([promise.sponsor,promise.partner].includes(g.player))log(g,'A royal betrothal ended without a wedding.');
   continue;
  }
  const a=p.people[promise.a],b=p.people[promise.b];
  if(adults(a,b)&&marry(g,a,b,Object.hasOwn(WEDDING_CONTRACTS,promise.contract)?promise.contract:'paternal').ok)delete p.betrothals[promise.a];
 }
}

// Secondary spouses (polygamy) and concubines (concubinage).
export function addSecondarySpouse(g,realm,personId,partnerId){
 const p=g.politics,a=live(p,personId),b=live(p,partnerId),prof=polygamyProfile(g,realm),f=g.factions[realm];
 if(!a||!b||a.realm!==realm||!adults(a,b)||prof.mode!=='polygamy')return {ok:false,msg:'Secondary spouses require a polygamous realm profile and living adults.'};
 if(!secondaryEligible(p,a,b)||b.spouse||isImprisoned(g,a.id)||isImprisoned(g,b.id))return {ok:false,msg:'Partner is ineligible or already married.'};
 const current=allSpouses(g,a);
 if(current.length>=prof.maxSpouses)return {ok:false,msg:'Maximum of '+prof.maxSpouses+' spouses reached.'};
 if(f.treasury<100)return {ok:false,msg:'Requires 100 gold.'};
 f.treasury-=100;
 if(!a.spouse){link(a,b);}
 else{a.spouses??=[];a.spouses.push(b.id);b.spouse=a.id;}
 p.marriages.push({a:a.id,b:b.id,year:g.year,turn:g.turn,lineage:'paternal',secondary:true});
 recordLifeEvent(g,a,'marriage',b,a.name+' took '+b.name+' as a spouse.');
 return {ok:true,msg:'Secondary marriage celebrated.'};
}
export function addConcubine(g,realm,personId,concubineId){
 const p=g.politics,a=live(p,personId),b=live(p,concubineId),prof=polygamyProfile(g,realm);
 if(!a||!b||a.realm!==realm||!adults(a,b)||prof.mode!=='concubinage')return {ok:false,msg:'Concubinage requires an eligible cultural profile and free adults.'};
 if(!secondaryEligible(p,a,b)||b.spouse||b.concubineOf||isImprisoned(g,a.id)||isImprisoned(g,b.id))return {ok:false,msg:'Candidate is ineligible.'};
 a.concubines??=[];
 if(a.concubines.filter(id=>live(p,id)).length>=prof.maxConcubines)return {ok:false,msg:'Maximum concubines reached.'};
 a.concubines.push(b.id);b.concubineOf=a.id;
 recordLifeEvent(g,a,'concubine',b,a.name+' took '+b.name+' as a concubine.');
 return {ok:true,msg:'Concubine joined the household.'};
}
export function removeConcubine(g,realm,personId,concubineId){
 const p=g.politics,a=live(p,personId),b=p.people[concubineId];
 if(!a||a.realm!==realm||!(a.concubines||[]).includes(concubineId))return {ok:false,msg:'No such concubine.'};
 a.concubines=a.concubines.filter(id=>id!==concubineId);
 if(b)delete b.concubineOf;
 return {ok:true,msg:'Concubine dismissed.'};
}

// Bastards, legitimization, and cadet branches.
export function spawnBastard(g,realm,parentId,opts={}){
 const p=g.politics,parent=live(p,parentId);
 if(!parent)return null;
 return person(g,realm,opts.age??0,{house:parent.house,parents:[parent.id],bastard:true,legitimized:false,...opts});
}
export function legitimizeBastard(g,realm,childId){
 const p=g.politics,f=g.factions[realm],s=p.realms[realm],r=p.people[s?.ruler],child=live(p,childId);
 if(!r||!child||child.realm!==realm||!child.bastard||child.legitimized)return {ok:false,msg:'Select an unlegitimized bastard in your realm.'};
 if(f.prestige<30||f.legitimacy<50)return {ok:false,msg:'Legitimization requires 30 prestige and 50 legitimacy.'};
 f.prestige-=30;f.legitimacy=clamp(f.legitimacy-5,0,100);
 child.bastard=false;child.legitimized=true;
 for(const pid of child.parents||[]){
  const par=live(p,pid);
  if(par)for(const sibId of par.children||[])if(sibId!==child.id&&live(p,sibId))changeOpinion(g,sibId,child.id,-15);
 }
 sync(g,realm);
 log(g,child.name+' was legitimized as an heir of '+child.house+'.');
 return {ok:true,msg:'Child legitimized.'};
}
export function createCadetBranch(g,realm,personId,branchName=null){
 const p=g.politics,s=p.realms[realm],r=p.people[s?.ruler],founder=live(p,personId);
 if(!founder||founder.realm!==realm||founder.age<18||founder.id===r?.id)return {ok:false,msg:'Select a living adult cadet dynast (not the sovereign).'};
 const oldHouse=founder.house;
 const hasLand=Object.values(p.holdings).some(h=>h.realm===realm&&h.lord===founder.id)||Object.values(g.feudal?.titles||{}).some(t=>t.realm===realm&&t.holder===founder.id);
 if(!hasLand)return {ok:false,msg:'Founding a cadet branch requires holding land or a title.'};
 const newHouse=branchName||('House '+founder.name.split(' ')[0]+' Cadet');
 if(p.dynasties?.[newHouse])return {ok:false,msg:'A house of that name already exists.'};
 p.dynasties??={};
 p.dynasties[newHouse]={house:newHouse,realm,founded:g.turn,extinct:false,parentHouse:oldHouse,cadetBranches:[],prestige:0};
 if(p.dynasties[oldHouse]){p.dynasties[oldHouse].cadetBranches??=[];p.dynasties[oldHouse].cadetBranches.push(newHouse);}
 const queue=[founder];const visited=new Set();
 while(queue.length){
  const cur=queue.shift();
  if(!cur||visited.has(cur.id))continue;
  visited.add(cur.id);
  if(cur.house===oldHouse)cur.house=newHouse;
  for(const cid of cur.children||[]){const ch=p.people[cid];if(ch&&ch.house===oldHouse)queue.push(ch);}
 }
 if(g.heritage?.dynasties)g.heritage.dynasties[realm+'|'+newHouse]={realm,house:newHouse,renown:10,legacies:[],achievements:[]};
 p.dynasties[newHouse].prestige=dynasticPrestige(g,newHouse);
 syncTitles(g);sync(g,realm);
 log(g,founder.name+' founded cadet branch '+newHouse+'.');
 return {ok:true,msg:'Cadet branch '+newHouse+' founded.',house:newHouse};
}

function changeCrownExclusion(g,id,exclude){
 const realm=g.player,p=g.politics,s=p.realms[realm],r=p.people[s.ruler],target=p.people[id],f=g.factions[realm];
 const terms=crownExclusionTerms(g,realm,id);
 if(!terms||terms.excluded===exclude)return {ok:false,msg:'Select an eligible dynast for this action.'};
 if(r.age<18||isImprisoned(g,r.id)||!councilPermission(g,realm,'law'))return {ok:false,msg:'Crown succession requires a free adult ruler and approval from a binding council or regent.'};
 if(f.prestige<terms.prestige||f.legitimacy<55)return {ok:false,msg:'Requires '+terms.prestige+' prestige and at least 55 legitimacy.'};
 f.prestige-=terms.prestige;f.legitimacy-=terms.legitimacy;
 setCrownExclusion(target,realm,exclude);
 target.disinherited=exclude;
 if(exclude&&s.nominee===id)delete s.nominee;
 changeOpinion(g,id,r.id,exclude?-35:20);
 const message=target.name+(exclude?' was excluded from crown succession.':' regained crown succession rights.');
 target.memories=[...target.memories,g.year+': '+message].slice(-30);
 sync(g,realm);log(g,message);
 return {ok:true,msg:message};
}

export function personalMarriage(g,aId,bId){
 const p=g.politics,a=live(p,aId),b=live(p,bId);
 if(!adults(a,b)||!a||!b||a.realm!==b.realm||!compatible(g,a,b)||!faithPermitsMarriage(g,a,b)||activeBetrothal(g,aId)||activeBetrothal(g,bId)||humanControlsCharacter(g,aId)||humanControlsCharacter(g,bId)||p.realms[a.realm]?.ruler===aId||p.realms[b.realm]?.ruler===bId||a.wealth<90)return {ok:false,msg:'Personal marriage unavailable.'};
 a.wealth-=90;link(a,b);
 sponsorMarriage(g,a,b);
 p.marriages.push({a:a.id,b:b.id,year:g.year,personal:true});
 recordLifeEvent(g,a,'marriage',b,a.name+' married '+b.name+'.');
 recordLifeEvent(g,b,'marriage',a,b.name+' married '+a.name+'.');
 return {ok:true,msg:'Personal marriage celebrated.'};
}

function marry(g,a,b,contract='paternal'){
 const p=g.politics,agreement=Object.hasOwn(WEDDING_CONTRACTS,contract)&&WEDDING_CONTRACTS[contract];
 if(!agreement)return {ok:false,msg:'Unknown marriage contract.'};
 const {lineage,settlement}=agreement;
 if(!adults(a,b)||!compatible(g,a,b))return {ok:false,msg:'Marriage candidates are no longer eligible.'};
 const f=g.factions[a.realm],o=g.factions[b.realm];
 if(f.treasury<180+settlement)return {ok:false,msg:'Need '+(180+settlement)+' gold for this wedding.'};
 if(!humanControlsRealm(g,a.realm)&&!rivalCanSpend(g,a.realm,180+settlement))return {ok:false,msg:'Wedding postponed to protect campaign reserves.'};
 const terms=marriageTerms(g,a,b,contract);
 if(!terms.accepted)return {ok:false,msg:terms.reasons.join(' · ')};
 f.treaties??={};o.treaties??={};f.treasury-=180+settlement;
 if(settlement)b.wealth=(Number(b.wealth)||0)+settlement;
 link(a,b);a.marriageLineage=b.marriageLineage=lineage;
 sponsorMarriage(g,a,b);
 p.marriages.push({a:a.id,b:b.id,year:g.year,turn:g.turn,lineage,settlement,contract,matrilineal:lineage==='maternal'});
 recordLifeEvent(g,a,'marriage',b,a.name+' married '+b.name+'.');
 recordLifeEvent(g,b,'marriage',a,b.name+' married '+a.name+'.');
 if(a.realm!==b.realm){
  f.relations[b.realm]=clamp((f.relations[b.realm]||0)+20,-100,100);
  o.relations[a.realm]=clamp((o.relations[a.realm]||0)+20,-100,100);
  if(!f.treaties[b.realm]&&!o.treaties[a.realm]){f.treaties[b.realm]='marriage';o.treaties[a.realm]='marriage';}
 }
 f.legitimacy=clamp(f.legitimacy+6,0,100);f.prestige+=4;
 if([a.realm,b.realm].includes(g.player))log(g,a.name+' married '+b.name+'.');
 return {ok:true,msg:'Dynastic marriage celebrated.'};
}

export function negotiatedMarriage(g,realm,a,b){if(!marriageCandidates(g,realm).some(x=>x.a===a&&x.b===b))return {ok:false,msg:'The proposed pair is no longer eligible.'};return marry(g,g.politics.people[a],g.politics.people[b]);}
export function marryRealm(g,other){const option=marriageCandidates(g,g.player).find(x=>x.realm===other);if(!option)return {ok:false,msg:'No eligible adult royal relatives in these houses.'};return marry(g,g.politics.people[option.a],g.politics.people[option.b]);}

// A compact binds two named people to a specific succession, never a slot.
function eligibleKin(g,realm){
 const s=g.politics.realms[realm],r=g.politics.people[s.ruler],heir=successionPreview(g,realm);
 if(!r?.alive||!heir)return [];
 return Object.values(g.politics.people).filter(k=>k.alive&&k.realm===realm&&k.house===r.house&&
  k.id!==r.id&&k.id!==heir.id&&k.age>=18&&!isImprisoned(g,k.id)&&!crownExcluded(k,realm)&&!k.bastard)
  .sort((a,b)=>Number(b.traits?.includes('ambitious')||false)-Number(a.traits?.includes('ambitious')||false)||b.age-a.age||a.id.localeCompare(b.id));
}

export function compactCandidates(g,realm=g.player){
 return humanControlsRealm(g,realm)?eligibleKin(g,realm):[];
}

function signCompact(g,realm,id,expectedHeir,prepaid){
 const s=g.politics.realms[realm],r=g.politics.people[s.ruler],f=g.factions[realm];
 const heir=successionPreview(g,realm),kin=eligibleKin(g,realm).find(k=>k.id===id);
 if(!kin||heir?.id!==expectedHeir||s.compact?.ruler===r.id&&g.politics.people[s.compact.kin]?.alive)
  return {ok:false,msg:'The succession or family agreement has changed. Review the dynasty.'};
 if(prepaid&&f.treasury<120)return {ok:false,msg:'The settlement requires 120 gold.'};
 if(prepaid){f.treasury-=120;kin.wealth=(kin.wealth??0)+120;}
 s.compact={ruler:r.id,heir:heir.id,kin:id,prepaid,turn:g.turn};
 const msg=kin.name+' pledged support for '+heir.name+(prepaid?' in return for 120 gold.':' in exchange for 180 gold at accession.');
 recordLifeEvent(g,kin,'succession',heir,msg);
 if(realm===g.player)log(g,msg);
 return {ok:true,msg};
}

// Review only vulnerable successions. Rivals never finance a pledge with debt.
export function reviewFamilyCompact(g,realm){
 const p=g.politics,s=p.realms[realm],r=p.people[s?.ruler],f=g.factions[realm];
 if(!s||!r?.alive||r.realm!==realm||!f||humanControlsRealm(g,realm)||humanControlsCharacter(g,r.id)||
    r.age<18||isImprisoned(g,r.id)||s.compact?.ruler===r.id||s.claimantCrisis?.active)return false;
 if(!Object.values(g.provinces).some(v=>v.owner===realm)||Object.values(g.conflict?.wars||{}).some(w=>w.status==='active'&&[w.attacker,w.defender].includes(realm)))return false;
 const heir=successionPreview(g,realm);
 if(!heir||humanControlsCharacter(g,heir.id)||r.age<55&&heir.age>=18&&f.legitimacy>=60)return false;
 const reserve=Math.max(300,g.strategy?.plans?.[realm]?.readiness?.reserve??0);
 const promised=Object.values(p.betrothals||{}).filter(b=>b.sponsor===realm&&validBetrothal(g,b))
  .reduce((sum,b)=>sum+180+(WEDDING_CONTRACTS[b.contract]?.settlement||0),0);
 if(f.treasury<reserve+120+promised||g.causalEconomy?.realms?.[realm]?.debt>0||
    Object.values(g.economy?.loans||{}).some(l=>l.realm===realm&&['active','defaulted'].includes(l.status)))return false;
 const claims=new Set(claimantCandidates(g,realm).map(c=>c.person));
 const lords=new Set(Object.values(p.holdings).filter(v=>v.realm===realm).map(v=>v.lord));
 const score=k=>Number(claims.has(k.id))*50+Number(k.traits?.includes('ambitious')||false)*25+
  Number(lords.has(k.id))*15+Number(s.council.marshal===k.id)*15-personalOpinion(g,k.id,heir.id);
 const kin=eligibleKin(g,realm).filter(k=>!humanControlsCharacter(g,k.id)&&score(k)>=25)
  .sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id))[0];
 return !!kin&&signCompact(g,realm,kin.id,heir.id,true).ok;
}

function inheritCompact(g,realm,s,c,h){
 const pact=s.compact;
 delete s.compact;
 delete s.crownPeace;
 if(!pact||pact.ruler!==c.id)return null;
 const kin=g.politics.people[pact.kin],f=g.factions[realm];
 if(!kin?.alive||kin.realm!==realm||isImprisoned(g,pact.kin)||h.id!==pact.heir)
  return 'The agreement with '+(kin?.name||'a relative')+' lapsed when the line of succession or court changed.';
 const paid=pact.prepaid||f.treasury>=180;
 if(paid){
  if(!pact.prepaid){f.treasury-=180;kin.wealth=(kin.wealth??0)+180;}
  s.crownPeace={[kin.id]:{ruler:h.id,until:g.turn+24}};
  changeOpinion(g,kin.id,h.id,25);
 }else{
  addClaim(g,kin.id,realm,{titleId:'k:'+realm,strength:'strong',from:c.id,heritable:false});
  recordGrievance(g,kin.id,h.id,'unpaid succession compact',40);
 }
 f.legitimacy=clamp(f.legitimacy+(paid?8:-12),0,100);
 const msg=paid?kin.name+' recognized '+h.name+' after receiving '+(pact.prepaid?'120 gold before accession':'180 gold at accession')+'. Crown claims suspended for two years.':
  h.name+' could not pay '+kin.name+' the promised 180 gold. The broken promise cost 12 legitimacy and provoked a strong crown claim.';
 recordLifeEvent(g,kin,'succession',h,msg);
 s.lastFamilySettlement={turn:g.turn,year:g.year,heir:h.id,kin:kin.id,msg};
 if(realm===g.player)log(g,msg);
 return msg;
}

export function politicsAction(g,world,action,id,extra){
 const p=initPolitics(g,world),s=p.realms[g.player],f=g.factions[g.player],v=p.holdings[id],r=p.people[s.ruler];
 if(action==='compact-now'||action==='compact-later')return humanControlsRealm(g,g.player)?signCompact(g,g.player,id,extra,action==='compact-now'):{ok:false,msg:'Only the sovereign can sign.'};
 if(action.startsWith('union-'))return personalUnionAction(g,action,id);
 if(['personal-gift','personal-patronage','personal-rebuke'].includes(action))return characterInteraction(g,g.player,id,action);
 if(action.startsWith('regency-'))return regencyAction(g,g.player,action,extra||id);
 if(['betroth','betroth-maternal','betroth-settlement','betroth-maternal-settlement','break-betrothal'].includes(action))return betrothalAction(g,action,id,extra);
 if(action==='add-spouse')return addSecondarySpouse(g,g.player,id,extra);
 if(action==='add-concubine')return addConcubine(g,g.player,id,extra);
 if(action==='remove-concubine')return removeConcubine(g,g.player,id,extra);
 if(action==='legitimize')return legitimizeBastard(g,g.player,id);
 if(action==='cadet-branch')return createCadetBranch(g,g.player,id,extra);
 if(action==='title-law')return setTitleSuccessionLaw(g,g.player,id,extra);
 if(action==='disinherit'||action==='restore-inheritance')return changeCrownExclusion(g,id,action==='disinherit');
 if(action==='nominate-successor'){const result=nominateSuccessor(g,g.player,id);if(result.ok)sync(g,g.player);return result;}
 if(action==='estate-dispute')return estateDisputeAction(g,g.player,id,extra);
 if(action==='vassal-petition')return resolveVassalPetition(g,g.player,id,extra);
 if(action==='vassal-contract'){
  const result=vassalContractAction(g,g.player,id,extra);
  if(result.ok)log(g,result.msg);
  return result;
 }
 if(action==='charter-grant'||action==='charter-revoke'){
  const grant=action==='charter-grant';
  const result=estateExemptionAction(g,g.player,id,extra,grant,grant||councilPermission(g,g.player,'revoke'));
  if(result.ok)log(g,result.msg);
  return result;
 }
 if(action==='authority')return authorityAction(g,g.player,id,councilPermission(g,g.player,'law'));
 if(['court-appoint','court-dismiss','court-standard','court-audience','court-audience-answer','court-project'].includes(action))return courtAction(g,g.player,action,id,extra);
 if(action==='dispatch')return resolvePoliticalDispatch(g,g.player,Number(id));
 if(['marry','marry-maternal','marry-settlement','marry-maternal-settlement'].includes(action)){
  const a=p.people[id],b=p.people[extra];
  if(a?.realm!==g.player||!marriageCandidates(g,g.player).some(x=>x.a===id&&x.b===extra))return {ok:false,msg:'Select an eligible royal pair.'};
  return marry(g,a,b,action==='marry-maternal'?'maternal':action==='marry-settlement'?'paternal_settlement':action==='marry-maternal-settlement'?'maternal_settlement':'paternal');
 }
 if(action==='appoint')return appointCouncillor(g,g.player,id,extra);
 if(action==='marriage-policy'){
  if(!Object.hasOwn(MARRIAGE_POLICIES,id)||id===marriagePolicy(g,g.player))return {ok:false,msg:'Choose a different marriage charter.'};
  if(!humanControlsRealm(g,g.player)||!r.alive||r.age<18||isImprisoned(g,r.id)||!councilPermission(g,g.player,'law')||f.legitimacy<65||f.treasury<150||g.turn-(s.lastMarriagePolicy??-120)<120)return {ok:false,msg:'Requires a free adult sovereign, council approval, 150 gold, 65 legitimacy and ten years between marriage reforms.'};
  f.treasury-=150;s.marriagePolicy=id;s.lastMarriagePolicy=g.turn;log(g,'Marriage charter reformed: '+MARRIAGE_POLICIES[id]);
  return {ok:true,msg:MARRIAGE_POLICIES[id]+' enacted.'};
 }
 if(action==='divorce'){
  const a=p.people[id],terms=divorceTerms(g,id),b=p.people[terms?.spouse];
  if(!humanControlsRealm(g,g.player)||a?.realm!==g.player||!royalFamily(p,r).includes(a)||!adults(a,b)||!terms||!r.alive||r.age<18||isImprisoned(g,r.id)||isImprisoned(g,a.id)||isImprisoned(g,b.id))return {ok:false,msg:'Select a married adult royal relative under a free adult sovereign.'};
  if(terms.reason)return {ok:false,msg:terms.reason};
  if(!councilPermission(g,g.player,'law')||f.treasury<terms.cost||f.prestige<terms.prestige||f.legitimacy<55)return {ok:false,msg:'Requires council approval, 120 gold, 15 prestige and 55 legitimacy.'};
  f.treasury-=terms.cost;f.prestige-=terms.prestige;f.legitimacy-=terms.legitimacy;
  const contract=marriageContract(g,a.id);contract.ended='divorce';contract.endedTurn=g.turn;
  if(!p.marriages.includes(contract))p.marriages.push({...contract,year:null});
  a.spouse=b.spouse=null;delete a.marriageLineage;delete b.marriageLineage;
  changeOpinion(g,a.id,b.id,-35);changeOpinion(g,b.id,a.id,-35);
  if(a.realm!==b.realm){const o=g.factions[b.realm];f.relations[b.realm]=clamp((f.relations[b.realm]||0)-25,-100,100);o.relations[a.realm]=clamp((o.relations[a.realm]||0)-25,-100,100);}
  reconcileMarriageTreaties(g);recordLifeEvent(g,a,'divorce',b,a.name+' divorced '+b.name+'.');recordLifeEvent(g,b,'divorce',a,b.name+' divorced '+a.name+'.');log(g,a.name+' divorced '+b.name+'.');
  return {ok:true,msg:'Marriage dissolved. Children and existing inheritance claims remain.'};
 }
 if(action==='gender-law'||action==='faith-law'){
  const gender=action==='gender-law',choices=gender?GENDER_LAWS:FAITH_LAWS,field=gender?'genderLaw':'faithLaw',current=crownPolicy(g,g.player)[gender?'gender':'faith'];
  const normId=gender?normalizeGenderLaw(id):id;
  if(!Object.hasOwn(choices,normId)||normId===current)return {ok:false,msg:'Choose a different crown eligibility rule.'};
  if(g.playerCareer?.mode==='vassal'||!r.alive||r.age<18||isImprisoned(g,r.id)||!councilPermission(g,g.player,'law')||f.legitimacy<65||f.treasury<150||g.turn-(s.lastEligibilityLaw??-120)<120)return {ok:false,msg:'Requires a free adult sovereign, council approval, 150 gold, 65 legitimacy and ten years between eligibility reforms.'};
  if(g.civic?.realms[g.player]?.government==='republic')return {ok:false,msg:'Republican offices retain their existing election eligibility.'};
  f.treasury-=150;s[field]=normId;s.lastEligibilityLaw=g.turn;delete s.nominee;
  for(const h of Object.values(p.holdings))if(h.realm===g.player)h.loyalty=clamp(h.loyalty-5,0,100);
  sync(g,g.player);log(g,'Crown eligibility reformed: '+choices[normId]);
  return {ok:true,msg:choices[normId]+' enacted.'};
 }
 if(action==='law'){
  const norm=normalizeSuccessionLaw(id);
  const profile=governmentSuccessionProfile(g,g.player);
  if(g.civic?.realms[g.player]?.government==='republic'&&!['elective','patrician_elective'].includes(norm))return {ok:false,msg:'The republic requires elective or patrician succession.'};
  if(!profile.allowed.includes(id)&&!profile.allowed.includes(norm))return {ok:false,msg:'Current government forbids this succession law.'};
  if(!councilPermission(g,g.player,'law'))return {ok:false,msg:'The council or regent rejected the succession reform.'};
  if(!['eldest','youngest','elective','partition','seniority','turkish_open','tanistry','patrician_elective'].includes(norm)||norm===s.law||g.turn-s.lastLaw<120||f.legitimacy<65||f.treasury<250)return {ok:false,msg:'Reform needs 250 gold, 65 legitimacy and ten years between changes.'};
  f.treasury-=250;s.law=norm;delete s.nominee;s.lastLaw=g.turn;
  if(g.feudal?.titleLaws?.['k:'+g.player])g.feudal.titleLaws['k:'+g.player].successionLaw=norm;
  for(const h of Object.values(p.holdings))if(h.realm===g.player)h.loyalty=clamp(h.loyalty-8,0,100);
  reconcilePersonalUnions(g);syncTitles(g);sync(g,g.player);log(g,'The crown reformed succession: '+norm);
  return {ok:true,msg:'Succession law changed.'};
 }
 if(!v||v.realm!==g.player||g.provinces[id]?.owner!==g.player||v.lord===r.id)return {ok:false,msg:'Select a loyal holding in your realm.'};
 if(action==='gift'){if(f.treasury<100)return {ok:false,msg:'Need 100 gold.'};f.treasury-=100;v.wealth+=100;v.loyalty=clamp(v.loyalty+15,0,100);}
 else if(action==='tax'||action==='levy'||action==='autonomy'){if(v.exemptions?.[action])return {ok:false,msg:'Revoke the estate exemption before changing this rate.'};const value=Number(extra);if(![0,1,2].includes(value)||v[action]===value)return {ok:false,msg:'Select a different contract level.'};const delta=value-v[action];v[action]=value;v.loyalty=clamp(v.loyalty+(action==='autonomy'?12:-12)*delta,0,100);if(action==='tax'&&value===2)actAgainstNatureStress(g,r.id,'high_tax');}
 else if(action==='replace'){if(!councilPermission(g,g.player,'revoke')&&!(v.leverageUntil>g.turn))return {ok:false,msg:'Binding council refused revocation; investigate the estate or secure support.'};if(f.legitimacy<50)return {ok:false,msg:'Need 50 legitimacy.'};const previous=p.people[v.lord];v.lord=person(g,g.player,35,{house:allocateHouseName(g,{realm:g.player,seed:`appointed:${id}:${g.turn}`})}).id;v.loyalty=60;f.legitimacy-=10;previous.memories.push('Lost the holding of '+id);for(const h of Object.values(p.holdings))if(h.realm===g.player&&h!==v)h.loyalty=clamp(h.loyalty-5,0,100);}
 else if(action==='concede'){if(v.loyalty>=45||g.turn<v.concessionUntil||f.treasury<150)return {ok:false,msg:'No active grievance, recent concession, or insufficient gold.'};f.treasury-=150;v.autonomy=2;v.loyalty=clamp(v.loyalty+30,0,100);v.concessionUntil=g.turn+24;}
 else return {ok:false,msg:'Unknown political action.'};
 syncTitles(g);log(g,'The crown negotiated '+action+' with '+p.people[v.lord].name+'.');
 return {ok:true,msg:'Vassal agreement updated.'};
}

function succeedRealmCrown(g,world,p,c,realm,estateHeir){
 const s=p.realms[realm];
 if(!s)return estateHeir;
 let h=successor(p,realm,g);
 if(!h)h=Object.values(p.people).filter(x=>x.alive&&x.realm===realm&&x.house===c.house&&x.id!==c.id&&!x.bastard&&!isImprisoned(g,x.id)&&!crownExcluded(x,realm)&&crownPolicyEligible(g,realm,x)).sort((a,b)=>b.age-a.age)[0]||person(g,realm,30,{house:allocateHouseName(g,{realm,seed:`successor:${realm}:${c.id}:${g.turn}`}),...(crownPolicy(g,realm).gender==='female_only'?{sex:'female'}:crownPolicy(g,realm).gender==='male_only'?{sex:'male'}:{})});
 const nextEstateHeir=estateHeir||h;
 const rulesElsewhere=Object.entries(p.realms).some(([rId,rs])=>rId!==realm&&rs?.ruler===h.id);
 if(!rulesElsewhere&&h.realm!==realm)h.realm=realm;
 s.ruler=h.id;delete s.nominee;
 const partitionInfo=partitionInheritance(g,realm,c,h)||null;
 // Propagate heritable claims from deceased to primary heir as weak claims.
 for(const cl of Object.values(g.feudal?.claimants||{})){
  if(cl.person===c.id&&cl.heritable&&cl.realm!==realm)addClaim(g,h.id,cl.realm,{titleId:cl.titleId,strength:'weak',from:c.id,heritable:false});
 }
 for(const [role,id] of Object.entries(s.council))if(id===h.id)s.council[role]=person(g,realm,35,{house:allocateHouseName(g,{realm,seed:`court:${role}:${c.id}:${g.turn}`})}).id;
 g.kingdom.courts[realm].successions++;
 g.factions[realm].legitimacy=clamp(g.factions[realm].legitimacy-12,0,100);
 for(const v of Object.values(p.holdings))if(v.realm===realm)v.loyalty=clamp(v.loyalty-12,0,100);
 const promised=s.compact?.kin;
 const compactResult=inheritCompact(g,realm,s,c,h);
 if(p.pendingPartitionEvent?.realm===realm)delete p.pendingPartitionEvent;
 if(p.pendingSuccessionWar?.realm===realm)delete p.pendingSuccessionWar;
 // Post-succession claimant crisis / dispute flags.
 s.successionTurn=g.turn;
 if(h.age<18||g.factions[realm].legitimacy<55){
  const closePretenders=Object.values(p.people).filter(k=>k.alive&&k.realm===realm&&k.id!==h.id&&k.id!==c.id&&!s.crownPeace?.[k.id]&&k.age>=18&&!isImprisoned(g,k.id)&&(k.house===h.house||c.parents?.some(pid=>k.parents?.includes(pid)))&&((k.traits||[]).includes('ambitious')||(k.personality?.boldness??0)>=50||(k.personality?.greed??0)>=50));
  for(const k of closePretenders){
   addClaim(g,k.id,realm,{titleId:'k:'+realm,strength:'weak',from:c.id,heritable:false});
   changeOpinion(g,k.id,h.id,-18);
  }
 }
 // Minors retain their rights, but cannot personally lead a court conspiracy.
 const claimants=claimantCandidates(g,realm).filter(x=>p.people[x.person]?.age>=18)
  .sort((a,b)=>Number(b.person===promised)-Number(a.person===promised)||Number(b.strength==='strong')-Number(a.strength==='strong'));
 const crisisReasons=[];
 if(h.age<18)crisisReasons.push('minority');
 if(g.factions[realm].legitimacy<55)crisisReasons.push('low_legitimacy');
 if(claimants.length)crisisReasons.push('pretenders');
 if(crownPolicy(g,realm).gender==='male_preference'&&h.sex==='female')crisisReasons.push('contested_gender');
 if(partitionInfo?.distributed?.length>1)crisisReasons.push('partition');
 if(crisisReasons.length){
  s.claimantCrisis={
   active:true,started:g.turn,until:g.turn+24,ruler:h.id,reasons:crisisReasons,
   pretenders:claimants.map(x=>x.person),
   pretenderNames:claimants.map(x=>p.people[x.person]?.name||x.person),
   partition:partitionInfo
  };
  if(realm===g.player)log(g,'Succession crisis: rival claimants contest '+h.name+'’s accession.');
 }else{
  delete s.claimantCrisis;
 }
 const transition=runSuccessionTransition(g,world,realm,c,h);
 const epitaph=recordRulerEpitaph(g,c,realm,h);
 if(epitaph&&compactResult)epitaph.compactResult=compactResult;
 if(epitaph&&partitionInfo)epitaph.partition=partitionInfo;
 if(epitaph&&crisisReasons.length)epitaph.crisisReasons=crisisReasons;
 if(realm===g.player){
  if(g.chronicles&&epitaph)g.chronicles.pendingObituary=epitaph;
  if(g.hometown)g.hometown.generationBanner={year:g.year,from:c.name,to:h.name,turn:g.turn,text:`${h.name} inherits the crown of ${g.factions[realm]?.name||realm} from ${c.name}. The capital enters a new generation.`};
  if(partitionInfo?.distributed?.length>1){
   const grouped=new Map();
   for(const d of partitionInfo.distributed){
    const lid=d.lordId||d.heirId||'heir',lname=d.lordName||d.heirName||p.people[lid]?.name||'Heir';
    if(!grouped.has(lid))grouped.set(lid,{heirId:lid,heirName:lname,provinces:[]});
    if(d.province)grouped.get(lid).provinces.push(d.province);
    else if(Array.isArray(d.provinces))grouped.get(lid).provinces.push(...d.provinces);
   }
   const groupedArr=[...grouped.values()];
   const shares=groupedArr.map(d=>`${d.heirName} (${d.provinces.length} domain${d.provinces.length===1?'':'s'})`).join(', ');
   g.politics.pendingPartitionEvent={
    id:`part_${c.id}_${g.turn}`,realm,turn:g.turn,law:partitionInfo.law||'partition',
    deceasedName:c.name,heirId:h.id,heirName:h.name,distributed:groupedArr,
    title:'The Realm Is Divided — Succession Partition',
    desc:`Upon the death of ${c.name}, the crown's holdings have been partitioned under ${partitionInfo.law||'Partition Law'}: ${shares}. How will ${h.name} respond to the division of the realm?`,
    choices:[
     {id:'honor_partition',label:'Honor the Partition Compact (+10 Vassal Loyalty, +6 Legitimacy)'},
     {id:'assert_claims',label:'Challenge the partition (+10 Prestige, −15 opinion with junior heirs)'},
     {id:'buy_back',label:'Compensate junior heirs (−180 gold, +8 Stability, +6 Loyalty)',cost:180}
    ]
   };
   recordStoryFlag(g,{key:'partition_split',realm,title:`Partition of ${c.name}'s Realm`,summary:`${c.name}'s domains were split among ${groupedArr.length} heirs.`,delayYears:15});
  }
  if(claimants.length){
   const topClaimantId=claimants[0]?.person;
   const topClaimant=topClaimantId?p.people[topClaimantId]:null;
   const neighbors=new Set((world?.provinces||[]).filter(v=>g.provinces[v.id]?.owner===realm)
    .flatMap(v=>v.neighbors||[]).map(id=>g.provinces[id]?.owner));
   const relations=g.factions[realm].relations||{};
   const foreignRival=transition?.foreignBacker?.realmId||[...neighbors].filter(id=>id&&id!==realm&&id!=='independent'&&g.factions[id]?.treasury>=180&&(relations[id]??0)<15)
    .sort((a,b)=>(relations[a]??0)-(relations[b]??0)||g.factions[b].treasury-g.factions[a].treasury||a.localeCompare(b))[0]||null;
   if(topClaimant){
    g.politics.pendingSuccessionWar={
     id:`swar_${topClaimant.id}_${g.turn}`,realm,turn:g.turn,stage:1,
     heirId:h.id,claimantId:topClaimant.id,claimantName:topClaimant.name,
     funded:!!transition?.foreignBacker,foreignBacker:foreignRival,foreignBackerName:foreignRival?(g.factions[foreignRival]?.name||foreignRival):'Foreign Opportunists',
     title:`Contested Succession — ${topClaimant.name} Claims the Throne (Stage 1/2)`,
     desc:`${topClaimant.name} challenges ${h.name}'s accession and has sent envoys to ${foreignRival?(g.factions[foreignRival]?.name||foreignRival):'neighboring courts'} seeking swords and gold to press their claim.`,
     choices:[
      {id:'bribe_claimant',label:`Offer Royal Appanage & Gold (-160g, +12 Legitimacy, Pacify ${topClaimant.name})`,cost:160},
      {id:'confront_foreign',label:foreignRival?'Confront the foreign backer (Stage 2/2)':'Summon the rival lords (Stage 2/2)'},
      {id:'arrest_claimant',label:'Imprison the claimant (−6 Stability, +10 Prestige)'}
     ]
    };
   }
  }
  log(g,c.name+' ('+(c.deathReason||'passed at court')+') died. '+h.name+' inherited the crown.');
 }
 if(realm===g.player){
  const history=s.crownHistory??=[];
  history.unshift({turn:g.turn,year:g.year,from:c.name,to:h.name,heirId:h.id,law:transition?.law||s.law,
   legitimacy:g.factions[realm].legitimacy,outcome:transition?.outcome,reasons:crisisReasons,compactResult,
   backer:transition?.foreignBacker?.realmName});
  history.length=Math.min(history.length,12);
 }
 return nextEstateHeir;
}

export function currentPartitionEvent(g){
 const ev=g?.politics?.pendingPartitionEvent;
 return ev&&ev.realm===g.player?ev:null;
}
export function resolvePartitionEvent(g,choiceId){
 const ev=currentPartitionEvent(g);
 if(!ev)return {ok:false,msg:'No active partition event.'};
 const f=g.factions?.[ev.realm];
 if(g.politics.realms[ev.realm].ruler!==ev.heirId){
  delete g.politics.pendingPartitionEvent;
  return {ok:true,msg:'The previous partition has lapsed.'};
 }
 if(!ev.choices?.some(c=>c.id===choiceId))return {ok:false,msg:'Review the current partition.'};
 if(choiceId==='honor_partition'){
  for(const h of Object.values(g.politics?.holdings||{}))if(h.realm===ev.realm)h.loyalty=clamp(h.loyalty+10,0,100);
  if(f)f.legitimacy=clamp((f.legitimacy??50)+6,0,100);
  log(g,`${ev.heirName} honored the realm partition compact, soothing noble houses.`);
 }else if(choiceId==='buy_back'){
  const recipients=[...new Set(ev.distributed.map(d=>d.heirId))].filter(id=>id!==ev.heirId&&g.politics.people[id]?.alive);
  if(!recipients.length)return {ok:false,msg:'No living junior heirs remain. Choose another response.'};
  if(f&&(f.treasury||0)<180)return {ok:false,msg:'Requires 180 gold to compensate junior heirs.'};
  for(const [i,id] of recipients.entries()){
   const person=g.politics.people[id];
   person.wealth=(person.wealth??0)+Math.floor(180/recipients.length)+Number(i<180%recipients.length);
  }
  if(f){f.treasury-=180;f.stability=clamp((f.stability??50)+8,0,100);}
  for(const h of Object.values(g.politics?.holdings||{}))if(h.realm===ev.realm)h.loyalty=clamp(h.loyalty+6,0,100);
  log(g,`${ev.heirName} compensated junior heirs from the treasury to preserve crown cohesion.`);
 }else{
  if(f)f.prestige=(f.prestige||0)+10;
  for(const d of ev.distributed||[]){
   if(d.heirId&&d.heirId!==ev.heirId&&g.politics?.people?.[d.heirId])changeOpinion(g,d.heirId,ev.heirId,-15);
  }
  log(g,`${ev.heirName} proclaimed sovereign claims over every partitioned domain.`);
 }
 const entry=g.politics.realms[ev.realm].crownHistory?.[0];
 if(entry?.heirId===ev.heirId)entry.partition=choiceId;
 delete g.politics.pendingPartitionEvent;
 return {ok:true,msg:'Succession partition response enacted.'};
}
export function currentSuccessionWarEvent(g){
 const ev=g?.politics?.pendingSuccessionWar;
 return ev&&ev.realm===g.player?ev:null;
}
export function resolveSuccessionWarEvent(g,world,choiceId){
 const ev=currentSuccessionWarEvent(g);
 if(!ev)return {ok:false,msg:'No active contested succession event.'};
 const f=g.factions?.[ev.realm];
 const s=g.politics.realms[ev.realm],claimant=g.politics.people[ev.claimantId];
 if(!ev.choices?.some(c=>c.id===choiceId))return {ok:false,msg:'That response is unavailable at this stage.'};
 if(!claimant?.alive||claimant.realm!==ev.realm||isImprisoned(g,ev.claimantId)||s.ruler===ev.claimantId||ev.heirId&&s.ruler!==ev.heirId){
  delete g.politics.pendingSuccessionWar;
  return {ok:true,msg:'The original challenge has lapsed.'};
 }
 const entry=s.crownHistory?.[0];
 if(ev.stage===1&&choiceId==='confront_foreign'){
  ev.stage=2;
  ev.title=`Foreign Intervention — ${ev.foreignBackerName} Backs ${ev.claimantName} (Stage 2/2)`;
  ev.desc=`Envoys confirm that ${ev.foreignBackerName} is arming ${ev.claimantName}'s faction along the frontier. Settle the succession crisis decisively.`;
  if(ev.foreignBacker&&!ev.funded){
   ev.title='The rival embassy (Stage 2/2)';
   ev.desc=ev.claimantName+' approached '+ev.foreignBackerName+' for support. No foreign funding has been confirmed. Negotiate or face the local opposition.';
  }
  if(!ev.foreignBacker){
   ev.title='The divided court (Stage 2/2)';
   ev.desc=ev.claimantName+' seeks the support of local lords. Negotiate a settlement or face those who rally to the claim.';
  }
  ev.choices=[
   {id:'diplomatic_deterrence',label:`Negotiate a Settlement (-140g, +10 Legitimacy, End Crisis)`,cost:140},
   {id:'crush_claimant',label:'Reject the claim (−8 Stability, disloyal lords may join a civil war)'}
  ];
  return {ok:true,msg:!ev.funded?'The lords await your response.':`${ev.foreignBackerName}'s involvement exposed — finalize your response (Stage 2/2).`};
 }
 if(choiceId==='bribe_claimant'){
  if(f&&(f.treasury||0)<160)return {ok:false,msg:'Requires 160 gold to grant an appanage.'};
  if(f){f.treasury-=160;f.legitimacy=clamp((f.legitimacy??50)+12,0,100);}
  claimant.wealth=(claimant.wealth??0)+160;
  if(claimant.grievances)claimant.grievances=claimant.grievances.filter(x=>x.against!==s.ruler||x.reason!=='unpaid succession compact');
  changeOpinion(g,claimant.id,s.ruler,20);
  (s.crownPeace??={})[claimant.id]={ruler:s.ruler,until:g.turn+24};
  delete g.politics.realms[ev.realm]?.claimantCrisis;
  log(g,`${ev.claimantName} accepted a royal appanage, averting a succession war.`);
 }else if(choiceId==='diplomatic_deterrence'){
  if(f&&(f.treasury||0)<140)return {ok:false,msg:'Requires 140 gold for frontier settlement.'};
  if(f){f.treasury-=140;f.legitimacy=clamp((f.legitimacy??50)+10,0,100);}
  if(ev.foreignBacker&&f?.relations)f.relations[ev.foreignBacker]=clamp((f.relations[ev.foreignBacker]||0)+12,-100,100);
  delete g.politics.realms[ev.realm]?.claimantCrisis;
  (s.crownPeace??={})[claimant.id]={ruler:s.ruler,until:g.turn+24};
  log(g,`A negotiated settlement suspended ${ev.claimantName}'s challenge for two years.`);
 }else if(choiceId==='arrest_claimant'){
  if(!capturePrisoner(g,ev.realm,claimant.id,'Contested succession conspiracy'))return {ok:false,msg:'This claimant cannot be imprisoned.'};
  f.stability=clamp(f.stability-6,0,100);f.prestige=(f.prestige??0)+10;
  delete s.claimantCrisis;
  log(g,claimant.name+' was imprisoned over the disputed succession.');
 }else{
  const rising=pressCrownChallenge(g,world,ev.realm,claimant.id);
  f.stability=clamp(f.stability-8,0,100);
  if(ev.foreignBacker&&f.relations)f.relations[ev.foreignBacker]=clamp((f.relations[ev.foreignBacker]??0)-25,-100,100);
  if(rising){
   // A broken compact that leads to war is remembered by the claimant's heir.
   const grievance=claimant.grievances?.find(x=>x.against===s.ruler&&x.reason==='unpaid succession compact');
   if(grievance){grievance.permanent=true;grievance.severity=Math.max(60,grievance.severity);}
   if(entry)entry.faction=rising.id;
   log(g,claimant.name+' raised a claimant revolt. The crown remains contested.');
  }else{
   delete s.claimantCrisis;
   log(g,claimant.name+' found no available lords willing to rise.');
  }
 }
 if(entry?.heirId===s.ruler){entry.response=choiceId;entry.rival=claimant.name;}
 delete g.politics.pendingSuccessionWar;
 return {ok:true,msg:entry?.faction?'A civil war has begun. Open Intrigue to respond.':'Contested succession response enacted.'};
}

function death(g,world,c){
 const p=g.politics;
 rememberBereavement(g,c);
 if(!c.deathReason){
  c.deathReason=c.age>=60?'died of old age':(c.age<12?'died in childhood':'died of sudden fever');
 }
 c.alive=false;c.deathYear=g.year;c.deathTurn=g.turn;
 // Clear primary and secondary spouse links cleanly.
 for(const sp of allSpouses(g,c)){
  const history=(p.marriages||[]).slice().reverse().find(m=>!m.ended&&((m.a===c.id&&m.b===sp.id)||(m.b===c.id&&m.a===sp.id)));
  if(history){history.ended='death';history.endedTurn=g.turn;}
  if(sp.spouse===c.id)sp.spouse=null;
  if(Array.isArray(sp.spouses))sp.spouses=sp.spouses.filter(id=>id!==c.id);
  delete sp.marriageLineage;
 }
 c.spouse=null;c.spouses=[];delete c.marriageLineage;
 if(Array.isArray(c.concubines)){
  for(const cid of c.concubines)if(p.people[cid])delete p.people[cid].concubineOf;
  c.concubines=[];
 }
 if(c.concubineOf&&p.people[c.concubineOf]?.concubines){
  p.people[c.concubineOf].concubines=p.people[c.concubineOf].concubines.filter(id=>id!==c.id);
  delete c.concubineOf;
 }

 const realm=c.realm,s=p.realms[realm];
 let estateHeir=hereditaryLine(g,c)[0]||null;
 const ruledRealms=Object.entries(p.realms)
  .filter(([rId,rs])=>rs?.ruler===c.id&&!unionJuniorDomain(g,rId,c.id))
  .map(([rId])=>rId)
  .sort((a,b)=>(a===realm?-1:b===realm?1:a.localeCompare(b)));
 for(const ruledRealm of ruledRealms){
  estateHeir=succeedRealmCrown(g,world,p,c,ruledRealm,estateHeir);
 }

 // Revert viceroyalties cleanly to the crown before hereditary title & holding distribution.
 revertViceroyaltiesOnDeath(g,c);

 // Secondary held titles (duchies, extra kingdoms/empires) obey per-title succession laws.
 for(const t of Object.values(g.feudal?.titles||{})){
  if(t.realm===realm&&t.holder===c.id&&t.id!=='k:'+realm&&t.tier!=='province'&&t.tier!=='barony'){
   const cand=titleSuccessionCandidates(g,t.id)[0]||estateHeir||live(p,s?.ruler);
   if(cand){
    t.holder=cand.id;
    if(g.feudal.customTitles?.[t.id])g.feudal.customTitles[t.id].holder=cand.id;
   }
  }
 }

 const inherited=Object.entries(p.holdings).filter(([,h])=>h.lord===c.id&&!unionJuniorDomain(g,h.realm,c.id)).map(([id,h])=>{
  const law=estateLaw(g,id);
  return {id,h,law,heir:law==='customary'?null:estateSuccession(g,id,law).heir};
 });
 for(const {id,h:v,law,heir:chosen} of inherited){
  let heir;
  if(law==='customary'){
   estateHeir??=person(g,v.realm,32,{house:allocateHouseName(g,{realm:v.realm,seed:`estate:${id}:${g.turn}`})});
   heir=estateHeir;
  }else heir=chosen;
  v.lord=(heir??person(g,v.realm,32,{house:allocateHouseName(g,{realm:v.realm,seed:`estate:${id}:fallback:${g.turn}`})})).id;
  v.loyalty=law!=='customary'&&v.lord===p.realms[v.realm]?.ruler?100:clamp(v.loyalty-8,0,100);
  if(law!=='customary'&&v.realm===g.player)log(g,p.people[v.lord].name+' inherited '+id+' under its estate charter.');
 }
 for(const [role,id] of Object.entries(s?.council||{}))if(id===c.id)s.council[role]=person(g,realm,35,{house:allocateHouseName(g,{realm,seed:`council:${role}:${c.id}:${g.turn}`})}).id;
 const inheritance=Math.max(0,Number(c.wealth)||0);
 if(estateHeir){
  estateHeir.wealth=(Number(estateHeir.wealth)||0)+inheritance;
  for(const gr of c.grievances||[]){
   if((gr.severity||0)>=45&&(gr.permanent||c.deathReason==='executed'||gr.reason==='execution'||gr.reason==='executed kin')){
    recordGrievance(g,estateHeir.id,gr.against,gr.reason,Math.round((gr.severity||45)*0.7),{permanent:true,inherited:true});
   }
  }
  inheritPoliticalStanding(g,c,estateHeir);
 }
 else if(g.factions[realm])g.factions[realm].treasury+=inheritance;
 c.wealth=0;

 // Check dynasty extinction.
 if(c.house&&p.dynasties){
  const anyLiving=Object.values(p.people).some(x=>x.alive&&x.house===c.house);
  p.dynasties[c.house]??={house:c.house,realm:c.realm,founded:0,extinct:false,parentHouse:null,cadetBranches:[],prestige:0};
  if(!anyLiving){
   p.dynasties[c.house].extinct=true;
   p.dynasties[c.house].extinctTurn=g.turn;
  }
 }

 if(s)reconcileRegency(g,realm);
 reconcilePersonalUnions(g);reconcileMarriageTreaties(g);
 for(const [rId,rs] of Object.entries(p.realms)){
  if(!p.people[rs.ruler]?.alive){
   const deadRuler=p.people[rs.ruler]||c;
   estateHeir=succeedRealmCrown(g,world,p,deadRuler,rId,estateHeir);
   for(const [,vh] of Object.entries(p.holdings))if(vh.realm===rId&&vh.lord===deadRuler.id){vh.lord=rs.ruler;vh.loyalty=clamp(vh.loyalty-8,0,100);}
   reconcileRegency(g,rId);sync(g,rId);
  }
 }
 syncTitles(g);
}

export function removePoliticalCharacter(g,world,id){
 const c=g.politics.people[id];
 if(!c?.alive)return false;
 death(g,world,c);sync(g,c.realm);syncTitles(g);reconcileCareer(g);
 return true;
}

const DISPATCHES=[
 {id:'levy_petition',title:'The levy petition',target:'vassal',test:(g,v)=>v.levy===2,desc:n=>n+' petitions for relief from compulsory military service.',choices:[['Reduce levy obligations',0,18,'levy',0],['Pay for local supplies',100,10],['Reject the petition',0,-13]]},
 {id:'tax_protest',title:'The unpaid tithe',target:'vassal',test:(g,v)=>v.tax===2,desc:n=>n+' argues that royal taxation is exhausting the estate.',choices:[['Lower the contract tax',0,16,'tax',0],['Fund emergency relief',120,14],['Demand payment',0,-15]]},
 {id:'autonomy_dispute',title:'The rights of the estate',target:'vassal',test:(g,v)=>v.autonomy===0,desc:n=>n+' asks the crown to restore local legal privileges.',choices:[['Restore autonomy',0,16,'autonomy',2],['Offer a negotiated gift',100,8],['Maintain royal authority',0,-12]]},
 {id:'border_feud',title:'A dispute between estates',target:'vassal',test:(g,v)=>v.loyalty<65,desc:n=>n+' asks the monarch to resolve a bitter dispute over provincial authority.',choices:[['Hear the case personally',80,14],['Appoint an independent mediator',50,8],['Dismiss the petition',0,-10]]},
 {id:'loyal_service',title:'A faithful servant',target:'vassal',test:(g,v)=>v.loyalty>=70,desc:n=>n+' has offered exceptional service to the realm and expects recognition.',choices:[['Grant an honorary award',100,12],['Praise their service publicly',0,5],['Keep the royal gold',0,-7]]},
 {id:'wealthy_house',title:'An increasingly wealthy house',target:'vassal',test:(g,v)=>v.wealth>=60,desc:n=>n+' has accumulated substantial resources and proposes greater local privileges.',choices:[['Recognize local privileges',0,12,'autonomy',2],['Finance joint improvements',150,16],['Reject the proposal',0,-12]]},
 {id:'court_training',title:'A promising courtier',target:'court',test:(g,v,c)=>c.skills.learning<=3,desc:n=>n+' requests funding to study with renowned scholars.',choices:[['Sponsor instruction',100,0,'learning',1],['Recommend independent study',0,0],['Refuse',0,0]]},
 {id:'military_instruction',title:'An officer seeks instruction',target:'court',test:(g,v,c)=>c.skills.martial<5,desc:n=>n+' wants to undertake further military instruction.',choices:[['Fund instruction',120,0,'martial',1],['Decline the expense',0,0]]},
 {id:'diplomatic_apprentice',title:'Lessons in diplomacy',target:'court',test:(g,v,c)=>c.skills.diplomacy<5,desc:n=>n+' seeks experience in formal negotiations.',choices:[['Sponsor diplomatic training',100,0,'diplomacy',1],['Keep the courtier at home',0,0]]},
 {id:'estate_reform',title:'The books of account',target:'court',test:(g,v,c)=>c.skills.stewardship<5,desc:n=>n+' proposes training in provincial accounting and estate management.',choices:[['Pay for practical instruction',100,0,'stewardship',1],['Reject the proposal',0,0]]},
 {id:'heir_education',title:'The next generation',target:'child',test:(g,v,c)=>c.age>=6&&c.age<=17,desc:n=>n+' has reached an important stage of their education.',choices:[['Study statecraft',80,0,'diplomacy',1],['Study military command',80,0,'martial',1],['Study philosophy',80,0,'learning',1]]},
 {id:'heir_finances',title:'Lessons in responsibility',target:'child',test:(g,v,c)=>c.age>=8&&c.age<=17,desc:n=>n+' is old enough to learn how the royal household operates.',choices:[['Learn estate management',80,0,'stewardship',1],['Learn the court’s secrets',80,0,'intrigue',1],['Continue ordinary lessons',0,0]]}
];
function dispatchTarget(g,realm,e,rHoldings=null){
 const p=g.politics,s=p.realms[realm],r=p.people[s.ruler];
 if(e.target==='vassal'){
  const src=rHoldings||Object.entries(p.holdings);
  const out=[];
  for(const [id,v] of src){
   if(v.realm===realm&&g.provinces[id]?.owner===realm&&e.test(g,v,p.people[v.lord]))out.push({id:v.lord,province:id});
  }
  return out;
 }
 const people=e.target==='child'?children(p,r):Object.values(s.council).map(id=>live(p,id)).filter(Boolean);
 return people.filter(c=>e.test(g,null,c)).map(c=>({id:c.id,province:null}));
}
function scheduleDispatch(g,realm){
 const p=g.politics;p.dispatches??={};p.dispatchHistory??={};
 if(p.dispatches[realm])return;
 const rHoldings=Object.entries(p.holdings).filter(([id,v])=>v.realm===realm&&g.provinces[id]?.owner===realm);
 const candidates=DISPATCHES.flatMap(e=>g.turn-(p.dispatchHistory[realm+':'+e.id]??-120)>=60?dispatchTarget(g,realm,e,rHoldings).map(target=>({event:e.id,...target,turn:g.turn})):[]);
 if(candidates.length)p.dispatches[realm]=candidates[Math.floor(roll(p)*candidates.length)];
}
export function politicalDispatch(g,realm=g.player){
 const p=g.politics,d=p?.dispatches?.[realm],e=DISPATCHES.find(x=>x.id===d?.event),c=p?.people[d?.id];
 if(!e||!c?.alive||(d.province&&(p.holdings[d.province]?.lord!==c.id||g.provinces[d.province]?.owner!==realm)))return null;
 return {...d,title:e.title,description:e.desc(c.name),choices:e.choices.map(([label,cost,loyalty,field,value])=>({label,cost,loyalty,field,value}))};
}
export function resolvePoliticalDispatch(g,realm,index){
 const p=g.politics,d=politicalDispatch(g,realm),choice=d?.choices[index],f=g.factions[realm];
 if(!d||!Number.isInteger(index)||!choice)return {ok:false,msg:'No current political dispatch.'};
 if(f.treasury<choice.cost)return {ok:false,msg:'Insufficient funds.'};
 f.treasury-=choice.cost;const c=p.people[d.id],v=d.province?p.holdings[d.province]:null;
 if(v){v.loyalty=clamp(v.loyalty+choice.loyalty,0,100);if(choice.field)v[choice.field]=choice.value;}
 else if(choice.field)c.skills[choice.field]=clamp(c.skills[choice.field]+choice.value,1,5);
 c.memories.push(g.year+': '+d.title+' — '+choice.label);c.memories=c.memories.slice(-30);
 p.dispatchHistory[realm+':'+d.event]=g.turn;delete p.dispatches[realm];
 if(realm===g.player)log(g,d.title+': '+choice.label+'.');sync(g,realm);
 return {ok:true,msg:'Political decision recorded.'};
}

export function tickPolitics(g,world){
 const p=initPolitics(g,world);
 if(p.lastTick===g.turn)return;
 p.lastTick=g.turn;initRoyalCourt(g);
 clearDeadLinks(g,p);
 for(const id of Object.keys(g.provinces))reconcileProvincialHolding(g,id);
 if(g.turn%12===0){
  const living=Object.values(p.people).filter(c=>c.alive);
  for(const c of living){c.age++;if(c.age>=16&&!c.educationTrait)completeChildEducation(g,c);}
  for(const c of living){
   if(!c.alive)continue;
   const risk=c.age>=90?1:c.age>=60?(c.age-58)*.006:c.age>=45?.008:.002;
   if(roll(p)<risk)death(g,world,c);
  }
  for(const a of living){
   if(!a.alive||isImprisoned(g,a.id)||a.sex!=='female'||a.age<18||a.age>42||a.children.length>=4)continue;
   // Check primary/secondary spouse or concubinage patron.
   const partnerId=a.spouse||a.concubineOf;
   const b=live(p,partnerId);
   if(!b||isImprisoned(g,b.id)||b.age<18||b.age>75||b.children.length>=6||roll(p)>.18)continue;
   const lineage=a.spouse?marriageLineage(a,b):b;
   const child=person(g,lineage.realm,0,{house:lineage.house,parents:[a.id,b.id],birthStatus:a.concubineOf?'concubine_child':'legitimate'});
   child.claims=inheritedClaims(g,a,b,child.realm);
   recordLifeEvent(g,a,'birth',child,a.name+' welcomed '+child.name+'.');
   recordLifeEvent(g,b,'birth',child,b.name+' welcomed '+child.name+'.');
   if(b.realm===g.player||a.realm===g.player)log(g,'A child, '+child.name+', was born to '+a.name+' and '+b.name+'.');
  }
  const prestigeMap=allDynasticPrestige(g);
  for(const h of Object.keys(p.dynasties))p.dynasties[h].prestige=prestigeMap[h]??0;
 }
 settleBetrothals(g);
 if(g.turn%12===0){
  const provCount=new Map();for(const pr of Object.values(g.provinces||{}))provCount.set(pr.owner,(provCount.get(pr.owner)||0)+1);
  const warPairs=new Set();for(const w of Object.values(g.conflict?.wars||{}))if(w.status==='active'){warPairs.add(w.attacker+'|'+w.defender);warPairs.add(w.defender+'|'+w.attacker);}
  const realmIds=Object.keys(p.realms);
  const adjacent=new Set();
  for(const v of world?.provinces||[]){
   const owner=g.provinces[v.id]?.owner;
   for(const n of v.neighbors||[])adjacent.add(owner+'|'+g.provinces[n]?.owner);
  }
  const heirs=new Map(realmIds.map(id=>[id,successionPreview(g,id)?.id]));
  arrangeAiBetrothals(g,heirs);
  let marriageCache=buildMarriageCache(g);
  marriageCache.reserved=null;
  for(const [realm,s] of Object.entries(p.realms)){
   const r=p.people[s.ruler];
   if(!r?.alive||r.realm!==realm||humanControlsRealm(g,realm)||humanControlsCharacter(g,r.id))continue;
   reviewFamilyCompact(g,realm);
   if(!marriageCache){marriageCache=buildMarriageCache(g);marriageCache.reserved=null;}
   const candsForRealm=rivalCanSpend(g,realm,180)?marriageCandidates(g,realm,marriageCache):[];
   const successorId=heirs.get(realm);
   const f=g.factions[realm];
   const safeGift=!g.causalEconomy?.realms?.[realm]?.debt&&
    !Object.values(g.economy?.loans||{}).some(l=>l.realm===realm&&['active','defaulted'].includes(l.status))&&
    !Object.values(g.conflict?.wars||{}).some(w=>w.status==='active'&&[w.attacker,w.defender].includes(realm));
   const realmRel=g.factions[realm]?.relations||{};
   for(const a of [r,...children(p,r)]){
    if(humanControlsCharacter(g,a.id)||a.realm!==realm||a.age<18||a.spouse||isImprisoned(g,a.id)||activeBetrothal(g,a.id)||roll(p)>.45)continue;
    const geoScore=cand=>{
     const base=cand.terms.score+marriageInterest(g,a,p.people[cand.b]);
     const allyProvinces=provCount.get(cand.realm)||0;
     const candRel=g.factions[cand.realm]?.relations||{};
     const sharedHostile=realmIds.some(riv=>riv!==realm&&riv!==cand.realm&&((realmRel[riv]??0)<=-25||warPairs.has(realm+'|'+riv))&&((candRel[riv]??0)<=-15));
     return base+Math.min(20,allyProvinces*3)+(sharedHostile?25:0);
    };
    const lineage=a.sex==='female'&&(a.id===successorId||a.id===r.id)?'maternal':'paternal';
    const canGift=safeGift&&f.treasury>=800&&rivalCanSpend(g,realm,430)&&g.turn-(s.lastWeddingGift??-60)>=60;
    const offers=[];
    for(const x of candsForRealm){
     const b=p.people[x.b];
     if(x.a!==a.id||x.realm===realm||humanControlsRealm(g,x.realm)||humanControlsCharacter(g,x.b)||!compatible(g,a,b))continue;
     // Do not marry another court's successor out of their own dynasty.
     if((x.b===heirs.get(x.realm)||x.b===p.realms[x.realm]?.ruler)&&
        (lineage==='maternal'?b.sex!=='female':b.sex!=='male'))continue;
     const terms=marriageTerms(g,a,b,lineage);
     if(terms.accepted)offers.push({...x,terms,contract:lineage});
     else if(realmRel[x.realm]>=10&&realmRel[x.realm]<20&&rivalCanSpend(g,realm,280)){
      const contract=lineage+'_settlement',paid=marriageTerms(g,a,b,contract);
      if(paid.accepted)offers.push({...x,terms:paid,contract});
     }else if(canGift&&adjacent.has(realm+'|'+x.realm)&&
      (realmRel[x.realm]??0)>=0&&(realmRel[x.realm]??0)<10&&(g.factions[x.realm].relations?.[realm]??0)>=0&&
      faithPermitsMarriage(g,a,b)&&provCount.get(x.realm)>0&&provCount.get(realm)>0){
      offers.push({...x,terms,contract:lineage,gift:true});
     }
    }
    const value=x=>geoScore(x)-(x.gift?30:x.terms.concession?15:0);
    const match=offers.sort((x,y)=>value(y)-value(x)||x.b.localeCompare(y.b))[0];
    if(match?.gift&&diplomaticGift(g,realm,match.realm))s.lastWeddingGift=g.turn;
    if(match&&marry(g,a,p.people[match.b],match.contract).ok){
     if(match.gift)p.marriages.at(-1).diplomaticGift=250;
     marriageCache=null;
     continue;
    }
    const b=person(g,realm,Math.max(18,Math.min(35,a.age)),{sex:a.sex==='male'?'female':'male',house:allocateHouseName(g,{realm,seed:'consort:'+a.id+':'+g.turn})});
    link(a,b);
    a.marriageLineage=b.marriageLineage=lineage;
    p.marriages.push({a:a.id,b:b.id,year:g.year,turn:g.turn,lineage,settlement:0,contract:lineage,domestic:true});
    marriageCache=null;
   }
  }
 }
 reconcileMarriageTreaties(g);
 if(g.turn%3===0){
  const holdingsByRealm=new Map();
  for(const pair of Object.entries(p.holdings)){const hr=pair[1]?.realm;if(!hr)continue;let arr=holdingsByRealm.get(hr);if(!arr){arr=[];holdingsByRealm.set(hr,arr);}arr.push(pair);}
  const estates=Object.fromEntries(Object.keys(p.realms).map(r=>[r,politicalEstates(g,r,holdingsByRealm.get(r)||[])]));
  const baroniesByRealm=new Map();
  for(const barony of Object.values(g.feudal?.baronies||{})){
   if(!baroniesByRealm.has(barony.realm))baroniesByRealm.set(barony.realm,[]);
   baroniesByRealm.get(barony.realm).push(barony);
  }
  const hierarchies=Object.fromEntries(Object.keys(p.realms).map(r=>
   [r,feudalHierarchy(g,r,holdingsByRealm.get(r)||[],baroniesByRealm.get(r)||[])]));
  const deepBonuses=Object.fromEntries(Object.keys(p.realms).map(r=>[r,obligationLawModifiers(g,r).opinion+bloodlineModifiers(g,r).vassalOpinion+societyModifiers(g,r).vassalOpinion+greatWorkModifiers(g,r).vassalOpinion]));
  for(const [id,v] of Object.entries(p.holdings)){
   const f=g.factions[v.realm],lord=p.people[v.lord];
   if(!f||!lord)continue;
   if(v.lord===p.realms[v.realm].ruler){v.loyalty=100;continue;}
   const crisisPenalty=p.realms[v.realm]?.claimantCrisis?.active?-8:0;
   const deepOpinionBonus=deepBonuses[v.realm]||0;
   const target=clamp(55+(f.legitimacy-50)*.4+(f.stability-50)*.25-(v.tax-1)*15-(v.levy-1)*10+(v.autonomy-1)*10+(v.exemptions?.tax?6:0)+(v.exemptions?.levy?6:0)-(lord.traits.includes('ambitious')?12:0)+personalOpinion(g,lord.id,p.realms[v.realm].ruler)*.20+personalPoliticalSupport(g,lord.id,p.realms[v.realm].ruler)+regionalLoyalty(g,id)+authorityModifiers(g,v.realm,estates[v.realm]).loyalty-(estates[v.realm]?.byLord[v.lord]?.grievance||0)+crisisPenalty+deepOpinionBonus,0,100);
   v.loyalty=clamp(v.loyalty+clamp(target-v.loyalty,-4,4),0,100);
   creditEstateIncome(g,id,Math.max(0,Math.round(g.provinces[id].development*(3-v.tax))),hierarchies[v.realm]);
   if(!humanControlsRealm(g,v.realm)&&v.loyalty<20&&v.autonomy===2&&f.treasury<150&&!v.exemptions?.levy)estateExemptionAction(g,v.realm,id,'levy',true,true);
   if(!humanControlsRealm(g,v.realm)&&v.loyalty<35&&rivalCanSpend(g,v.realm,150)){f.treasury-=150;v.loyalty+=20;v.autonomy=2;}
   const key='grievance:'+id,old=p.situations[key];
   if(v.loyalty<35){
    p.situations[key]={id:key,realm:v.realm,province:id,lord:v.lord,phase:v.loyalty<20?'ultimatum':'grievance',started:old?.started??g.turn};
    if(!old&&v.realm===g.player)log(g,lord.name+' is organizing opposition to the crown.');
    if(v.loyalty<15&&g.turn-p.situations[key].started>=12&&(p.situations[key].lastRevoltTurn??-99)+36<=g.turn&&roll(p)<.25){
     g.provinces[id].unrest=clamp(g.provinces[id].unrest+12,0,100);
     f.stability=clamp(f.stability-4,0,100);v.loyalty=28;
     p.situations[key].lastRevoltTurn=g.turn;
     log(g,lord.name+' resisted royal authority; provincial unrest increased.');
    }
   }else if(old)delete p.situations[key];
  }
 }
 for(const realm of Object.keys(p.realms)){
  const s=p.realms[realm];
  if(s.claimantCrisis?.active&&(g.turn>=s.claimantCrisis.until||(g.factions[realm].legitimacy>=80&&g.factions[realm].stability>=75))){
   delete s.claimantCrisis;
  }
  p.dispatches??={};p.dispatchHistory??={};
  if(p.dispatches[realm]&&(!politicalDispatch(g,realm)||g.turn-p.dispatches[realm].turn>12))delete p.dispatches[realm];
  if(g.turn%6===0)scheduleDispatch(g,realm);
  if(!humanControlsRealm(g,realm)&&g.turn%6===0){
   const d=politicalDispatch(g,realm);
   if(d){
    const options=d.choices.map((x,i)=>({x,i})).filter(({x})=>x.cost<=g.factions[realm].treasury-150||x.cost===0);
    const chosen=options.sort((a,b)=>(b.x.loyalty-b.x.cost*.03)-(a.x.loyalty-a.x.cost*.03))[0];
    if(chosen)resolvePoliticalDispatch(g,realm,chosen.i);
   }
  }
  const civic=g.civic?.realms[realm];
  if(civic?.government==='republic'&&g.turn-(civic.lastElection??0)>=60){
   const h=successor(p,realm,g);civic.lastElection=g.turn;
   if(h){
    const previous=p.people[s.ruler];
    s.ruler=h.id;delete s.nominee;
    for(const hld of Object.values(p.holdings))if(hld.realm===realm&&hld.lord===previous.id){hld.lord=h.id;hld.loyalty=100;}
    syncTitles(g);g.kingdom.courts[realm].successions++;g.factions[realm].legitimacy=clamp(g.factions[realm].legitimacy+4,0,100);
    for(const [role,id] of Object.entries(s.council))if(id===h.id)s.council[role]=person(g,realm,35,{house:allocateHouseName(g,{realm,seed:`republic_court:${role}:${h.id}:${g.turn}`})}).id;
    if(realm===g.player)log(g,previous.name+' left office. '+h.name+' won the republic’s election.');
   }
  }
  tickRegency(g,realm);
  sync(g,realm);
 }
 tickRoyalCourt(g);
}
