import {fiscalCrisisAction} from './causal-economy.js';
import {feudalHierarchy} from './feudal-obligations.js';
import {groupBy} from './group-by.js';
import {reconcilePersonalUnions,tickPersonalUnions} from './personal-unions.js';
import {allocateCharacterName} from './name-pools.js';
import {invasionReserved} from './invasion-reservations.js';
import {humanControlsRealm,reconcileCareer} from './player-career.js';
import {initLandless,tickLandless} from './landless-systems.js';
import {initAgency,tickAgency} from './character-agency.js';
import {initRegencies} from './regency-systems.js';
import {initEstateConflicts,tickEstateConflicts} from './estate-conflicts.js';
import {initVassalCourts,tickVassalCourts} from './vassal-courts.js';
import {initAuthority,tickAuthority} from './realm-authority.js';
import {assignCouncilTask,initCouncilTasks,tickCouncilTasks} from './council-tasks.js';
import {aiRecruitmentBudget,nearestOwnedRoute} from './campaign-balance.js';
import {chooseCompetitiveOrder} from './competitive-economy.js';
import {armyTerrainFactor} from './border-battle.js';
import {BUILDINGS,developProvince,enactRealmPolicy,levyRates,localManpower,provinceTaxBase,recruitmentQuote,raiseRealmLevy} from './simulation.js';
import {initRoyalCourt} from './royal-court.js';
import {initExpanded,tickExpanded} from './expanded-content.js';
import {initLiving,tickLiving} from './living-systems.js';
import {initDiplomacy,tickDiplomacy} from './diplomacy-systems.js';
import {initInstitutions,tickInstitutions} from './government-institutions.js';
import {initIntrigue,tickIntrigue} from './intrigue-systems.js';
import {initIndependence,campaignWorld} from './independence-systems.js';
import {initIdentity,tickIdentity} from './identity-systems.js';
import {initFeudal,tickFeudal} from './feudal-systems.js';
import {initChronicles,tickChronicles,tickStoryFlags} from './chronicle-systems.js';
import {initHeirEducation,tickHeirEducation} from './heir-education.js';
import {initTradeRoutes,tickTradeRoutes} from './trade-routes.js';
import {homeFarmProfile,homeProjectQuote,homeRealm,tickCapitalEvents} from './hometown.js';
import {tickChaosEvents} from './chaos-events.js';
import {tickNarrativeDrama} from './narrative-drama.js';
import {initStrategy,tickStrategy,strategicPlan,temperament} from './strategic-ai.js';
import {controller,initCampaignWar,tickCampaignWar} from './campaign-war.js';
import {embarked,initNaval,tickNaval,portBlocked} from './naval-systems.js';
import {ENGINES,eligibleCommander,equipSiegeEngine,initMilitary,onArmyMarch,tickMilitary} from './military-systems.js';
import {embargoed,initEconomy,tickEconomy,economyModifiers,tickEconomicDilemmas} from './economy-systems.js';
import {initHeritage,tickHeritage,heritageModifiers} from './heritage-systems.js';
import {initCivic,tickCivic,civicModifiers} from './civic-systems.js';
import {initConflict,tickConflict} from './political-conflict.js';
/**
 * Crown of Nations — alternate-history kingdom systems.
 * Generated rulers, court names and stories are fictional game content.
 * AI is deterministic rule-based gameplay, NOT an external language model.
 */
import {militaryDoctrine} from './military-doctrines.js';
import {initPolitics,tickPolitics,marryRealm,removePoliticalCharacter} from './dynastic-politics.js';
import {planEnemyInvasion,progressEnemyInvasions} from './invasions.js';
import {initHegemonAI,tickHegemonRivalAI,playerHegemonProfile} from './hegemon-rival-ai.js';
import {applyCrossSystemChoice} from './ck2-deep-systems.js';
export const VICTORY_YEAR=1500;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=s=>{let n=2166136261;for(const ch of String(s))n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0;};
const choose=(v,n)=>v[Math.trunc(Math.abs(n))%v.length];
const pair=(a,b)=>[a,b].sort().join('|');
const seeds={
 Europe:['Alaric','Isolde','Matilda','Edmund','Cecilia','Hugh','Eleanor','Baldwin','Margaret','Theodoric'],
 Asia:['Arslan','Shirin','Farid','Kamala','Jahan','Anika','Rashid','Meera','Yusuf','Soraya'],
 Africa:['Amina','Sundiata','Nefru','Kofi','Zahra','Amara','Idris','Dalia','Mekonnen'],
 'North America':['Itzel','Tecuani','Citlali','Aketzali','Nima','Kaya'],
 'South America':['Amaru','Killa','Inti','Chaska','Tupaq','Nayra'],
 Oceania:['Tama','Moana','Rangi','Aroha','Manaia','Kiri']
};
const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
const rand=g=>{g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return g.seed/4294967296;};
const log=(g,s)=>{g.log.unshift({date:monthNames[g.month]+' '+g.year,text:s});g.log=g.log.slice(0,45);};
const provinces=(g,id)=>Object.values(g.provinces).filter(p=>p.owner===id);
const armies=(g,id)=>Object.values(g.armies).filter(a=>a.owner===id);
const size=a=>a?Math.max(0,a.infantry+a.archers+a.cavalry):0;
const getRelation=(g,a,b)=>g.factions[a]?.relations?.[b]||0;
// Historical monarchs reigning in January 1450 (ages adjusted where engine requires adult >=18).
export const HISTORICAL_RULERS_1450=Object.freeze({
 vijayanagara:{dynasty:'Sangama Dynasty',ruler:{name:'Mallikarjuna Raya',age:30,stewardship:3,martial:3,diplomacy:4},heir:{name:'Virupaksha Raya II',age:12}},
 ming:{dynasty:'House of Zhu',ruler:{name:'Zhu Qiyu (Jingtai)',age:22,stewardship:4,martial:3,diplomacy:4},heir:{name:'Zhu Jianji',age:2}},
 ottomans:{dynasty:'House of Osman',ruler:{name:'Murad II',age:46,stewardship:4,martial:5,diplomacy:4},heir:{name:'Mehmed II',age:18}},
 france:{dynasty:'House of Valois',ruler:{name:'Charles VII',age:47,stewardship:4,martial:4,diplomacy:4},heir:{name:'Louis the Dauphin',age:26}},
 england:{dynasty:'House of Lancaster',ruler:{name:'Henry VI',age:28,stewardship:2,martial:1,diplomacy:3},heir:{name:'Edward of Lancaster',age:6}},
 burgundy:{dynasty:'Valois-Burgundy',ruler:{name:'Philip the Good',age:53,stewardship:5,martial:3,diplomacy:5},heir:{name:'Charles the Bold',age:16}},
 castile:{dynasty:'House of Trastámara',ruler:{name:'Juan II',age:44,stewardship:2,martial:2,diplomacy:3},heir:{name:'Enrique IV',age:25}},
 aragon:{dynasty:'House of Trastámara',ruler:{name:'Alfonso V',age:54,stewardship:4,martial:4,diplomacy:5},heir:{name:'Juan of Navarre',age:35}},
 portugal:{dynasty:'House of Aviz',ruler:{name:'Afonso V',age:18,stewardship:3,martial:4,diplomacy:3},heir:{name:'Fernando of Viseu',age:1}},
 scotland:{dynasty:'House of Stewart',ruler:{name:'James II',age:19,stewardship:3,martial:4,diplomacy:3},heir:{name:'Alexander Stewart',age:1}},
 bahmani:{dynasty:'Bahmani Dynasty',ruler:{name:'Ala-ud-din Ahmad II',age:36,stewardship:3,martial:4,diplomacy:3},heir:{name:'Humayun Zalim Shah',age:16}},
 delhi:{dynasty:'Sayyid Dynasty',ruler:{name:'Alam Shah',age:35,stewardship:2,martial:2,diplomacy:2},heir:{name:'Hamid Khan',age:15}},
 poland:{dynasty:'House of Jagiellon',ruler:{name:'Casimir IV',age:23,stewardship:4,martial:3,diplomacy:5},heir:{name:'Władysław',age:2}},
 mamluks:{dynasty:'Burji Mamluks',ruler:{name:'Al-Zahir Jaqmaq',age:58,stewardship:4,martial:4,diplomacy:3},heir:{name:'Al-Mansur Uthman',age:26}},
 timurids:{dynasty:'Timurid Dynasty',ruler:{name:'Abul-Qasim Babur',age:28,stewardship:3,martial:4,diplomacy:3},heir:{name:'Mahmud Mirza',age:8}},
 ashikaga:{dynasty:'Ashikaga Shogunate',ruler:{name:'Ashikaga Yoshimasa',age:18,stewardship:3,martial:2,diplomacy:4},heir:{name:'Ashikaga Yoshimi',age:1}},
 joseon:{dynasty:'House of Yi',ruler:{name:'Sejong the Great',age:52,stewardship:5,martial:3,diplomacy:5},heir:{name:'Yi Hyang (Munjong)',age:33}},
 'dai-viet':{dynasty:'Later Lê Dynasty',ruler:{name:'Lê Nhân Tông',age:18,stewardship:4,martial:3,diplomacy:4},heir:{name:'Lê Nghi Dân',age:1}},
 ayutthaya:{dynasty:'Suphannaphum Dynasty',ruler:{name:'Borommatrailokkanat',age:20,stewardship:5,martial:3,diplomacy:4},heir:{name:'Borommaracha III',age:2}},
 venice:{dynasty:'House of Foscari',ruler:{name:'Francesco Foscari',age:60,stewardship:5,martial:3,diplomacy:5},heir:{name:'Pasquale Malipiero',age:40}},
 genoa:{dynasty:'House of Fregoso',ruler:{name:'Lodovico Fregoso',age:35,stewardship:4,martial:3,diplomacy:3},heir:{name:'Pietro Fregoso',age:16}},
 qara:{dynasty:'Qara Qoyunlu',ruler:{name:'Jahan Shah',age:53,stewardship:3,martial:4,diplomacy:4},heir:{name:'Hasan Ali',age:22}},
 'aq-qoyunlu':{dynasty:'Bayandur Dynasty',ruler:{name:'Uzun Hasan',age:27,stewardship:4,martial:5,diplomacy:4},heir:{name:'Khalil Sultan',age:6}},
 oirats:{dynasty:'Choros Clan',ruler:{name:'Esen Taishi',age:43,stewardship:3,martial:5,diplomacy:3},heir:{name:'Amasanj',age:18}},
 gujarat:{dynasty:'Muzaffarid Dynasty',ruler:{name:'Muhammad Shah II',age:34,stewardship:4,martial:3,diplomacy:3},heir:{name:'Qutb-ud-din Ahmad II',age:15}},
 bengal:{dynasty:'Ilyas Shahi Dynasty',ruler:{name:'Nasiruddin Mahmud',age:45,stewardship:4,martial:3,diplomacy:4},heir:{name:'Rukunuddin Barbak',age:24}}
});
function newCourt(f,g){
 const n=hash(f.id);
 const hist=HISTORICAL_RULERS_1450[f.id];
 if(hist){
  return {
   dynasty:hist.dynasty,
   ruler:{...hist.ruler},
   heir:{...hist.heir},
   steward:1+(n>>>7)%3,marshal:1+(n>>>10)%3,
   lastAudience:-12,lastChronicle:-12,lastSuccession:-12,successions:0
  };
 }
 const rulerName=allocateCharacterName(g,{realm:f.id,continent:f.continent,culture:f.culture,faith:f.religion,place:f.name,withSeat:true,sex:'male',seed:`ruler:${f.id}`});
 const heirName=allocateCharacterName(g,{realm:f.id,continent:f.continent,culture:f.culture,faith:f.religion,place:f.name,withSeat:true,sex:'male',seed:`heir:${f.id}`});
 return {
  dynasty:'House of '+f.name,
  ruler:{name:rulerName,age:28+n%23,stewardship:1+n%5,martial:1+(n>>>4)%5,diplomacy:1+(n>>>8)%5},
  heir:{name:heirName,age:6+(n>>>13)%20},
  steward:1+(n>>>7)%3,marshal:1+(n>>>10)%3,
  lastAudience:-12,lastChronicle:-12,lastSuccession:-12,successions:0
 };
}
export function initializeKingdomSystems(g,world){
 if(g.kingdom?.version===1){initPolitics(g,world);initConflict(g);initCivic(g,world);initHeritage(g,world);initEconomy(g,world);initTradeRoutes(g);initMilitary(g);initCampaignWar(g);initNaval(g,world);initStrategy(g,world);initChronicles(g,world);initFeudal(g,world);initIdentity(g,world);initIndependence(g);initIntrigue(g);initInstitutions(g);initDiplomacy(g);initLiving(g);initExpanded(g);initRoyalCourt(g);initCouncilTasks(g);initAuthority(g);initVassalCourts(g);initEstateConflicts(g);initRegencies(g);initHeirEducation(g);initAgency(g);initLandless(g,world);reconcilePersonalUnions(g);return g.kingdom;}
 const before=g.kingdom||{},courts={...(before.courts||{})};
 g.kingdom={version:1,courts,tradePacts:before.tradePacts||{},threats:before.threats||[],
  pendingEvent:before.pendingEvent||null,eventsResolved:before.eventsResolved||0,
  choices:before.choices||[],victory:before.victory||null,difficulty:before.difficulty||'normal'};
 for(const f of world.factions)if(!courts[f.id])courts[f.id]=newCourt(f,g);
 initPolitics(g,world);initConflict(g);initCivic(g,world);initHeritage(g,world);initEconomy(g,world);initTradeRoutes(g);initMilitary(g);initCampaignWar(g);initNaval(g,world);initStrategy(g,world);initChronicles(g,world);initFeudal(g,world);initIdentity(g,world);initIndependence(g);initIntrigue(g);initInstitutions(g);initDiplomacy(g);initLiving(g);initExpanded(g);initRoyalCourt(g);initCouncilTasks(g);initAuthority(g);initVassalCourts(g);initEstateConflicts(g);initRegencies(g);initHeirEducation(g);initAgency(g);initLandless(g,world);reconcilePersonalUnions(g);
 return g.kingdom;
}
export const currentCourt=g=>g.kingdom?.courts?.[g.player]||null;
export const tradePactCount=(g,id=g.player)=>Object.values(g.kingdom?.tradePacts||{}).filter(p=>p.partners.includes(id)).length;
// A treaty can survive exile in the diplomatic record, but cannot produce
// merchant income without controlled settlements on both sides.
export function merchantTreatyStatus(g,pact){
 const partners=pact?.partners;
 if(!Array.isArray(partners)||partners.length!==2||partners[0]===partners[1]||partners.some(id=>!g.factions[id]||id==='independent'))return 'Invalid treaty';
 if(embargoed(g,...partners))return 'Suspended — embargo';
 return partners.every(id=>provinces(g,id).some(p=>controller(g,p.id)===id))?'Active treaty':'Suspended — no controlled settlement';
}
export function tradeIncome(g,id){
 if(!provinces(g,id).length)return 0;
 const marketSum=who=>provinces(g,who).filter(p=>controller(g,p.id)===who).reduce((n,p)=>n+(p.buildings.market||0),0);
 const blockadeFactor=who=>Object.values(g.naval?.ports||{}).some(p=>g.provinces[p.province]?.owner===who&&portBlocked(g,p.province))?.65:1;
 const pactValues=[];
 for(const pact of Object.values(g.kingdom?.tradePacts||{})){
  if(!pact.partners.includes(id)||merchantTreatyStatus(g,pact)!=='Active treaty')continue;
  const other=pact.partners.find(x=>x!==id);
  pactValues.push(Math.min(48,5+marketSum(id)*2+marketSum(other)*1.5)*Math.min(blockadeFactor(id),blockadeFactor(other)));
 }
 pactValues.sort((a,b)=>b-a);
 let value=0;
 for(let i=0;i<pactValues.length;i++){
  const weight=i<3?1:i<6?0.45:0.2;
  value+=pactValues[i]*weight;
 }
 return Math.round(value*civicModifiers(g,id).trade*heritageModifiers(g,id).trade);
}
export function courtDecision(g,world,action){
 initializeKingdomSystems(g,world);const f=g.factions[g.player],c=currentCourt(g);
 const rules={audience:[120,'lastAudience',6],steward:[250,null,0],marshal:[250,null,0],
  chronicle:[180,'lastChronicle',12],succession:[220,'lastSuccession',12]};
 const rule=rules[action];if(!f||!c||!rule)return {ok:false,msg:'Unknown court decision'};
 const [cost,field,cooldown]=rule;
 if(f.treasury<cost)return {ok:false,msg:'Need '+cost+' gold for this decision'};
 if(field&&g.turn-c[field]<cooldown)return {ok:false,msg:'The royal court needs time before repeating that decision'};
 if(action==='steward'&&c.steward>=5||action==='marshal'&&c.marshal>=5)return {ok:false,msg:'Court expertise already at maximum'};
 f.treasury-=cost;
 if(action==='audience'){f.stability=clamp(f.stability+6,0,100);f.legitimacy=clamp(f.legitimacy+3,0,100);for(const p of provinces(g,g.player))p.unrest=clamp(p.unrest-4,0,100);}
 if(action==='steward'){c.steward++;const p=g.politics,person=p.people[p.realms[g.player].council.steward];person.skills.stewardship=c.steward;}
 if(action==='marshal'){c.marshal++;const p=g.politics,person=p.people[p.realms[g.player].council.marshal];person.skills.martial=c.marshal;for(const a of armies(g,g.player)){a.experience=clamp(a.experience+.04,0,1);a.morale=clamp(a.morale+3,0,100);}}
 if(action==='chronicle'){f.prestige+=12;f.legitimacy=clamp(f.legitimacy+2,0,100);}
 if(action==='succession'){f.legitimacy=clamp(f.legitimacy+10,0,100);f.stability=clamp(f.stability+2,0,100);}
 if(field)c[field]=g.turn;
 const names={audience:'A royal audience was held',steward:'A steward was promoted',marshal:'The marshal reformed the command',chronicle:'The royal chronicle was commissioned',succession:'The royal succession was recognized'};
 log(g,names[action]+' in '+f.name+'.');
 return {ok:true,msg:names[action]};
}
// Existing charters retain market dues unless embargoed or disrupted by a
// blockade. War closes shipments and prevents signing a new charter.
function canCharter(g,a,b){
 const partners=[a,b];
 return merchantTreatyStatus(g,{partners})==='Active treaty'&&
  !Object.values(g.conflict?.wars||{}).some(w=>w.status==='active'&&partners.includes(w.attacker)&&partners.includes(w.defender));
}
export function eligibleMerchantPartner(g,realm,other){
 return other!==realm&&other!=='independent'&&getRelation(g,realm,other)>=10&&
  !g.kingdom.tradePacts[pair(realm,other)]&&canCharter(g,realm,other);
}
function charterMerchantTreaty(g,realm,other){
 const f=g.factions[realm],o=g.factions[other],rel=getRelation(g,realm,other),id=pair(realm,other);
 if(g.kingdom.tradePacts[id])return {ok:false,msg:'A trade agreement already exists'};
 if(!canCharter(g,realm,other))return {ok:false,msg:'Both courts must control a settlement and be at peace with each other.'};
 if(rel<10)return {ok:false,msg:'Relations must be at least +10 for trade'};
 if(f.treasury<140)return {ok:false,msg:'Need 140 gold to charter a trade route'};
 f.treasury-=140;
 g.kingdom.tradePacts[id]={partners:[realm,other],founded:g.turn};
 f.relations[other]=clamp(rel+5,-100,100);
 o.relations[realm]=clamp(getRelation(g,other,realm)+5,-100,100);
 if(realm===g.player)log(g,'Trade treaty signed between '+f.name+' and '+o.name+'.');
 return {ok:true,msg:'Merchant treaty signed; monthly trade income increased'};
}
export function royalDiplomacy(g,world,other,action){
 initializeKingdomSystems(g,world);
 const f=g.factions[g.player],o=g.factions[other];
 if(!f||!o||other==='independent'||other===g.player)return {ok:false,msg:'Invalid diplomatic court'};
 if(action==='trade')return charterMerchantTreaty(g,g.player,other);
 if(action==='marriage'){if(f.treaties[other]==='marriage'||o.treaties[g.player]==='marriage')return {ok:false,msg:'A dynastic court tie already exists; arrange further individual marriages through the family panel.'};return marryRealm(g,other);}
 return {ok:false,msg:'Unknown diplomatic mission'};
}
export const EVENTS=[
 {id:'harvest',title:'The Great Harvest',description:'Farmers bring carts of grain to the royal storehouses.',choices:[
  {label:'Store grain for leaner years',food:125,stability:-1},
  {label:'Distribute grain freely',cost:50,food:35,stability:7,legitimacy:2}
 ]},
 {id:'merchants',title:'A Merchant Guild Petitions',description:'Guild representatives ask the Crown to charter new markets.',choices:[
  {label:'Grant the merchant charter',cost:140,prestige:7,tech:1},
  {label:'Impose new tolls',gold:180,stability:-5}
 ]},
 {id:'riders',title:'Riders on the Frontier',description:'Your scouts report restless levies massing near the border.',choices:[
  {label:'Pay to reinforce the watch',cost:100,morale:8},
  {label:'Reassure the population',stability:3}
 ]},
 {id:'scholar',title:'A Scholar at Court',description:'A traveling scholar offers to instruct the royal household.',choices:[
  {label:'Sponsor the academy',cost:190,tech:1,prestige:5},
  {label:'Keep existing traditions',gold:15}
 ]},
 {id:'fever',title:'The Fever Season',description:'Physicians warn of illness spreading through crowded towns.',choices:[
  {label:'Fund apothecaries and care',cost:160,stability:5,food:-20},
  {label:'Enforce harsh quarantines',stability:-6,legitimacy:-3}
 ]},
 {id:'guilds',title:'The Guild Dispute',description:'Artisans and landowners compete for the royal ear.',choices:[
  {label:'Support guild workshops',cost:100,prestige:7,stability:2},
  {label:'Favor the landowners',gold:120,legitimacy:3,stability:-4}
 ]},
 {id:'festival',title:'A Festival of the Realm',description:'The court debates whether to hold a grand civic celebration.',choices:[
  {label:'Sponsor a royal festival',cost:155,stability:8,prestige:6},
  {label:'Permit local celebrations',stability:2}
 ]},
 {id:'mercenaries',title:'Captains for Hire',description:'Veteran mercenaries offer their services at the court gate.',choices:[
  {label:'Pay a retainer to train the army',cost:180,morale:9,prestige:2},
  {label:'Decline the offer',stability:1}
 ]},
 {id:'irrigation',title:'The Canal Builders',description:'Engineers ask permission to restore a neglected irrigation channel.',choices:[
  {label:'Fund the engineering works',cost:150,food:105,tech:1},
  {label:'Leave the channel to local lords',food:-25,stability:-1}
 ]},
 {id:'embassy',title:'Ambassadors Arrive',description:'A procession of foreign envoys requests an audience.',choices:[
  {label:'Host a diplomatic reception',cost:90,legitimacy:5,prestige:4},
  {label:'Receive them without ceremony',legitimacy:1}
 ]},
 {id:'river',title:'Floodwater on the Plains',description:'Seasonal rains have overwhelmed low-lying farmsteads.',choices:[
  {label:'Finance repairs and relief',cost:160,food:45,stability:6},
  {label:'Order regional lords to respond',stability:-3,food:-20}
 ]},
 {id:'ransom',title:'A Prisoner of Rank',description:'A captured noble asks to purchase safe passage back to their homeland.',choices:[
  {label:'Accept a ransom',gold:200,legitimacy:-2},
  {label:'Release the prisoner honorably',prestige:9,legitimacy:4}
 ]},
 {id:'workshops',title:'The Armorers Guild',description:'Blacksmiths petition for investment in new ironworking facilities.',choices:[
  {label:'Sponsor royal forges',cost:160,tech:1,morale:4},
  {label:'Allow private workshops to continue',gold:25}
 ]},
 {id:'pilgrims',title:'Travelers at the Gate',description:'An unusual number of pilgrims and travelers have arrived seeking safe passage.',choices:[
  {label:'Open guesthouses and shelters',cost:90,legitimacy:5,stability:3},
  {label:'Permit passage without royal subsidy',stability:1}
 ]},
 {id:'drought',title:'A Summer Without Rain',description:'The granaries are shrinking as the countryside suffers a dry season.',choices:[
  {label:'Purchase emergency grain',cost:130,food:130,stability:3},
  {label:'Ration the royal stores',food:-70,stability:-5}
 ]},
 {id:'mint',title:'The Royal Mint',description:'The mint master proposes a new stamped coinage to simplify payments.',choices:[
  {label:'Reform the mint carefully',cost:165,tech:1,prestige:7},
  {label:'Collect a coinage fee',gold:140,stability:-4}
 ]},
 {id:'scribes',title:'A Library of Records',description:'Scribes request materials to catalogue grants, treaties and chronicles.',choices:[
  {label:'Commission the archive',cost:120,tech:1,legitimacy:4},
  {label:'Continue using existing records',prestige:1}
 ]},
 {id:'messengers',title:'The Courier Network',description:'The road wardens propose establishing fixed messenger stations.',choices:[
  {label:'Build the royal relay',cost:145,tech:1,prestige:5},
  {label:'Keep local messengers',gold:20}
 ]},
 {id:'borderlords',title:'The Lords of the March',description:'Frontier castellans argue that their fortifications require greater provisions.',choices:[
  {label:'Release funds for the border',cost:160,morale:7,stability:3},
  {label:'Demand self-financing garrisons',gold:90,stability:-4}
 ]},
 {id:'ballads',title:'The Wandering Performers',description:'Traveling storytellers offer songs of the royal house.',choices:[
  {label:'Patronize the performers',cost:70,prestige:8,stability:3},
  {label:'Let the marketplace decide',prestige:1}
 ]},
 {id:'outlawry',title:'Bandits on the Road',description:'Merchants complain of robbery along rural roads and toll stations.',choices:[
  {label:'Fund road patrols',cost:105,stability:6,morale:3},
  {label:'Allow the merchants to hire guards',stability:-3,prestige:-2}
 ]},
 {id:'royalprogress',title:'The Royal Progress',description:'Councilors suggest visiting outlying towns to hear petitions directly.',choices:[
  {label:'Travel with a full retinue',cost:145,stability:7,legitimacy:5},
  {label:'Send trusted commissioners instead',stability:2}
 ]},
 {id:'grainmarket',title:'A Disputed Grain Price',description:'Merchants and millers argue over food prices following a poor harvest.',choices:[
  {label:'Subsidize the market',cost:105,food:50,stability:5},
  {label:'Permit a free market',gold:40,stability:-2}
 ]}
];
export function currentRoyalEvent(g){
 const e=EVENTS.find(x=>x.id===g.kingdom?.pendingEvent?.id);
 return e?{...e,created:g.kingdom.pendingEvent.created}:null;
}
export function resolveRoyalEvent(g,world,index){
 initializeKingdomSystems(g,world);const event=currentRoyalEvent(g),item=event?.choices?.[index];
 if(!Number.isInteger(index)||!item)return {ok:false,msg:'No such royal choice'};
 const f=g.factions[g.player];
 if(f.treasury<(item.cost||0))return {ok:false,msg:'Need '+item.cost+' gold for this option'};
 f.treasury=f.treasury-(item.cost||0)+(item.gold||0);
 f.food=clamp(f.food+(item.food||0),-1000,50000);
 f.stability=clamp(f.stability+(item.stability||0),0,100);
 f.legitimacy=clamp(f.legitimacy+(item.legitimacy||0),0,100);
 f.prestige=Math.max(0,f.prestige+(item.prestige||0));
 f.tech=clamp(f.tech+(item.tech||0),1,10);
 if(item.morale)for(const a of armies(g,g.player))a.morale=clamp(a.morale+item.morale,0,100);
 const crossSpec={};
 if(['guilds','merchants','mint','grainmarket','irrigation'].includes(event.id)){
  crossSpec.prosperityDelta=index===0?14:-10;
  crossSpec.vassalOpinion=index===0?3:-3;
 }else if(['fever','drought','river'].includes(event.id)){
  crossSpec.piety=index===0?10:-5;
  crossSpec.prosperityDelta=index===0?12:-14;
  crossSpec.vassalOpinion=index===0?4:-4;
 }else if(['pilgrims','ransom','embassy'].includes(event.id)){
  crossSpec.piety=index===0?8:2;
  crossSpec.factionRelation=index===0?5:-2;
  crossSpec.moralAuthority=index===0?1:0;
 }else{
  crossSpec.vassalOpinion=index===0?3:(item.stability<0?-3:1);
 }
 const badges=applyCrossSystemChoice(g,crossSpec,{realm:g.player});
 g.kingdom.pendingEvent=null;g.kingdom.eventsResolved++;
 g.kingdom.choices.push({year:g.year,month:g.month,event:event.id,choice:index});
 g.kingdom.choices=g.kingdom.choices.slice(-48);
 log(g,event.title+': '+item.label+'.');
 return {ok:true,msg:'Court decree recorded: '+item.label,badges};
}
export function objectives(g){
 const f=g.factions[g.player],land=provinces(g,g.player);
 const goals=[
  ['provinces','Control six provinces',land.length,6],
  ['prestige','Earn 100 prestige',Math.round(f.prestige),100],
  ['treasury','Keep 3,000 gold in the treasury',Math.round(f.treasury),3000],
  ['stability','Maintain stability above 70',Math.round(f.stability),70],
  ['trade','Sign two merchant treaties',tradePactCount(g),2],
  ['technology','Advance to technology level 3',f.tech,3]
 ];
 return goals.map(([id,name,value,target])=>({id,name,value,target,complete:value>=target,progress:clamp(value/target,0,1)}));
}
export function campaignStanding(g){
 const goals=objectives(g),f=g.factions[g.player],owned=provinces(g,g.player).length;
 const fulfilled=goals.filter(v=>v.complete).length,ended=owned===0||g.year>=VICTORY_YEAR;
 const victory=ended&&owned>0&&fulfilled>=4;
 const score=Math.round(fulfilled*100+owned*13+f.prestige*1.4+Math.max(0,f.stability-40)*2+(g.kingdom?.eventsResolved||0)*8+Math.min(150,f.treasury/100)+tradePactCount(g)*28);
 return {score,fulfilled,total:goals.length,ended,victory,targetYear:VICTORY_YEAR,
  outcome:!ended?'Reign in progress':owned===0?'Your house has lost its last province':victory?'A lasting royal legacy is secured':'The dynasty leaves an uncertain legacy'};
}
function tickSuccession(g,world){
 for(const faction of world.factions){
  const c=g.kingdom.courts[faction.id],f=g.factions[faction.id];if(!c||!f)continue;
  c.ruler.age++;c.heir.age++;
  if(c.ruler.age<58||rand(g)>(c.ruler.age-57)*.003)continue;
  const before=c.ruler,seed=hash(c.heir.name+g.year);
  c.ruler={name:c.heir.name,age:Math.max(16,c.heir.age),stewardship:1+seed%5,martial:1+(seed>>>5)%5,diplomacy:1+(seed>>>9)%5};
  c.heir={name:allocateCharacterName(g,{realm:faction.id,continent:faction.continent,culture:faction.culture,faith:faction.religion,place:faction.name,withSeat:true,sex:'male',seed:`heir:${faction.id}:${g.turn}:${c.successions}`}),age:3+seed%13};c.successions++;
  f.legitimacy=clamp(f.legitimacy-8,0,100);f.stability=clamp(f.stability-4,0,100);
  if(faction.id===g.player||rand(g)<.05)log(g,c.dynasty+': '+before.name+' died. '+c.ruler.name+' now rules '+faction.name+'.');
 }
}
export function investmentSlots(surplus,income,landCount){
 if(surplus<180||landCount<1)return 0;
 if(income<=0)return 1;
 return Math.min(4,landCount,1+Math.floor(surplus/1800),1+Math.floor(income/30));
}

function investInProvince(g,world,realm,plan,holdings,reserve,forecast,provMap){
 const f=g.factions[realm],goal=plan?.goal;
 let upkeep=f.treasury-reserve;
 if(upkeep<180)return;
 const home=homeRealm(g,realm);
 const buildFactor=civicModifiers(g,realm).build*economyModifiers(g,realm).cost;
 const wealthThreshold=Math.max(1600,(forecast.income||0)*10);
 const investments=[];
 for(const p of holdings){
  const neighbors=provMap.get(p.id)?.neighbors||[];
  const threatened=plan?.target&&neighbors.some(id=>controller(g,id)===plan.target);
  const economy=(p.population||0)*(1-(p.unrest||0)/170);
  const candidates=[
   ['farm',28+(f.food<160||forecast.foodDelta<0?65:0)+(p.unrest||0)*.3],
   ['market',30+economy*.55+(forecast.balance<0?24:0)],
   ['fort',threatened&&goal==='defend'?165:upkeep>wealthThreshold?38:0],
   ['barracks',threatened&&goal==='conquer'?95:upkeep>wealthThreshold?28:0]
  ];
  for(const [kind,value] of candidates){
   const level=p.buildings[kind]||0;
   if(!value||level>=3)continue;
   const cost=Math.round(BUILDINGS[kind].cost*(level+1)*buildFactor);
   if(cost<=upkeep+80)investments.push({p,kind,cost,score:value/Math.max(1,cost)});
  }
 }
 investments.sort((a,b)=>b.score-a.score||a.p.id.localeCompare(b.p.id));
 const maxBuilds=upkeep>wealthThreshold?Math.min(2,investmentSlots(upkeep,forecast.income,holdings.length)):1;
 let built=0;
 const touched=new Set();
 for(const option of investments.slice(0,12)){
  if(built>=maxBuilds||touched.has(option.p.id+':'+option.kind))continue;
  const quote=home?homeProjectQuote(g,world,realm,'building',option.kind,option.p.id):null;
  const price=quote?.price?.gold??option.cost;
  if((quote&&!quote.ok)||price>upkeep)continue;
  if(developProvince(g,realm,option.p.id,option.kind,world).ok){
   built++;
   upkeep-=price;
   touched.add(option.p.id+':'+option.kind);
  }
 }

}

function recruitForCampaign(g,realm,holdings,armies,plan,reserve,forecast,urgent,preHierarchy=null){
 const f=g.factions[realm],native=armies.filter(a=>!a.contingent),armySize=native.reduce((n,a)=>n+size(a),0);
 // A landed ruler without a field army can spend the peacetime reserve
 // on one legal levy. All ordinary food, gold and manpower checks still apply.
 if(armySize===0)reserve=0;
 else if(armySize>=120&&forecast.balance<0&&!urgent)return;
 else reserve=Math.max(reserve,plan?.readiness?.reserve||0,180+Math.max(0,-forecast.balance)*9);
 const base=aiRecruitmentBudget({treasury:f.treasury,food:f.food,population:holdings.reduce((n,p)=>n+p.population,0),
  armySize,goal:plan?.goal,personality:plan?.profile,provinces:holdings.length});
 if(!base||armySize>=70&&forecast.foodDelta<0&&f.food+forecast.foodDelta*4<35)return;
 const role=militaryDoctrine(f);
 const types=['infantry','archers','cavalry'];
 const totalByType=types.map(t=>native.reduce((n,a)=>n+(a[t]||0),0));
 const staging=plan?.opening?.staging;
 const locations=new Set(holdings.map(p=>p.id));
 const stationed=native.filter(a=>locations.has(a.province)&&!invasionReserved(g,a.id)&&!embarked(g,a.id));
 const occupied=new Set(native.filter(a=>size(a)>0).map(a=>a.province));
 const busy=new Set(native.filter(a=>invasionReserved(g,a.id)).map(a=>a.province));
 const available=holdings.filter(p=>!busy.has(p.id)&&(armySize===0||p.unrest<82));
 const maxArmies=Math.min(6,1+Math.floor(holdings.length/3)+(g.kingdom?.difficulty==='ruthless'?1:0));
 let slots=maxArmies-native.filter(a=>size(a)>0).length;
 const canRaiseNew=slots>0;
 const candidates=(canRaiseNew?available:available.filter(p=>occupied.has(p.id))).sort((a,b)=>
  Number(b.id===staging)-Number(a.id===staging)||Number(occupied.has(b.id))-Number(occupied.has(a.id))||
  (b.buildings.barracks||0)-(a.buildings.barracks||0)||a.unrest-b.unrest||b.population-a.population||a.id.localeCompare(b.id)).slice(0,6);
 const orders=armySize===0?1:Math.min(4,1+Math.floor(Math.max(0,f.treasury-reserve)/(urgent?370:750)));
 let filled=armySize;
 const cachedRates=orders>0&&filled<base.target?levyRates(g,realm,preHierarchy):null;
 for(let n=0;n<orders&&filled<base.target;n++){
  const rates=n===0?cachedRates:levyRates(g,realm,preHierarchy);
  let best=null;
  for(const p of candidates){
   const unit=stationed.find(a=>a.province===p.id);
   if(!unit&&slots<=0)continue;
   for(const [i,type] of types.entries()){
    const q=recruitmentQuote(g,p.id,type,realm,rates);
    if(!q?.available||f.treasury-q.cost<reserve)continue;
    // Budget provisions across the whole muster, including earlier orders this turn.
    if(filled>=70 && f.food-q.foodCost+Math.min(0,forecast.foodDelta*4)<35)continue;
    const futureUpkeep=q.count*.08*4;
    if(armySize>=70&&f.treasury-q.cost+Math.min(0,forecast.balance*4)-futureUpkeep<100)continue;
    const gap=role.mix[i]*Math.max(1,filled+q.count)-totalByType[i];
    const score=(q.count/q.cost)*70+Math.max(-16,Math.min(16,gap*.12))+(p.id===staging?20:unit?9:0)-p.unrest*.16;
    if(!best||score>best.score)best={p,unit,type,i,score};
   }
  }
  if(!best)break;
  const order=raiseRealmLevy(g,realm,best.p.id,best.type,best.unit?.id??null,Infinity,rates);
  if(!order.ok)break;
  totalByType[best.i]+=order.count;
  filled+=order.count;
  if(!best.unit){stationed.push(g.armies[order.army]);slots--;}
  if(plan?.objective)plan.objective.spent+=order.cost;
 }
}

// Rank shared player orders against the same treasury. Hard mode purchases an
// order only after checking the economic alternatives and the next mobilization.
function fundCompetitivePlan(g,world,realm,land,all,plan,forecast,atWar,provMap,provsByOwner,preHierarchy=null){
 const f=g.factions[realm],goal=plan?.goal;
 const target=g.provinces[plan?.objective?.province];
 const staged=plan?.opening?.staging;
 const native=all.filter(a=>!a.contingent&&size(a)>0);
 const troops=native.reduce((n,a)=>n+size(a),0);
 const isRuthless=g.kingdom?.difficulty==='ruthless';
 const maxArmies=Math.min(6,1+Math.floor(land.length/3)+(isRuthless?1:0));
 const strategicNeed=plan?.opening?.reinforcements||0;
 const opposing=plan?.fronts?.[0]?.enemyPower||0;
 const population=land.reduce((n,p)=>n+p.population,0);
 const territorialForce=Math.max(isRuthless?220:185,land.length*(isRuthless?78:65),100+population*(isRuthless?.36:.30));
 const fundedExpansion=(goal==='conquer'||goal==='defend'||atWar)?Math.min(territorialForce*(isRuthless?.75:.55),Math.max(0,forecast.balance-20)*(isRuthless?3.2:2.5)):0;
 const desired=Math.max(territorialForce+fundedExpansion,strategicNeed+troops,
  Math.min(Math.max(territorialForce*(isRuthless?2.2:1.8),isRuthless?520:380),opposing*(goal==='defend'?.95:1.18)));
 const urgent=atWar||goal==='conquer'||goal==='defend';
 const state={
  gold:f.treasury,food:f.food,goldFlow:forecast.balance,foodFlow:forecast.foodDelta,
  reserve:Math.max(plan?.readiness?.reserve||0,75,Math.min(urgent?270:185,(forecast.upkeep||0)*(urgent?3:2))),
  capability:Math.max(0,desired-troops),
  militaryValue:atWar?11:(goal==='conquer'?9:goal==='defend'?8.4:5.7)
 };
 const orders=[];
 const home=homeRealm(g,realm);
 const buildFactor=civicModifiers(g,realm,land).build*economyModifiers(g,realm).cost;
 const tax=forecast.taxRate??1;
 const holdings=land.slice().sort((a,b)=>Number(b.id===staged)-Number(a.id===staged)||
  b.population-a.population||a.id.localeCompare(b.id)).slice(0,10);
 for(const p of holdings){
  const neighbors=provMap.get(p.id)?.neighbors||[];
  const frontier=neighbors.some(id=>controller(g,id)===plan?.target);
  for(const kind of ['farm','market','fort']){
   const level=p.buildings[kind]||0;
   if(level>=3||(kind==='fort'&&(!frontier||goal!=='defend')))continue;
   const quote=home?homeProjectQuote(g,world,realm,'building',kind,p.id):null;
   if(quote&&(!quote.price||['wood','stone','iron'].some(key=>home.stock[key]<quote.price[key])))continue;
   const gold=quote?.price.gold??Math.round(BUILDINGS[kind].cost*(level+1)*buildFactor);
   const improved={...p,development:Math.min(20,p.development+1),
    unrest:Math.max(0,p.unrest-(kind==='farm'?3:kind==='fort'?2:0)),buildings:{...p.buildings,[kind]:level+1}};
   const gain=(provinceTaxBase(g,improved)-provinceTaxBase(g,p))*tax*.92;
   const farm=kind==='farm'?homeFarmProfile(g,p.id):null;
   orders.push({
    id:kind+':'+p.id,label:BUILDINGS[kind].name,gold,food:quote?.price.food||0,delay:quote?.months||0,
    goldFlow:gain,foodFlow:farm?8*(farm.baseline>0?farm.food/farm.baseline:1):0,
    capability:kind==='fort'?45:0,
    strategicValue:kind==='farm'&&level===0?30+Math.min(60,p.unrest):0,
    perform:()=>developProvince(g,realm,p.id,kind,world)
   });
  }
 }
 const stationed=new Map(native.filter(a=>!embarked(g,a.id)&&!invasionReserved(g,a.id)).map(a=>[a.province,a]));
 const reserved=new Set(native.filter(a=>invasionReserved(g,a.id)).map(a=>a.province));
 const enlist=holdings.filter(p=>!reserved.has(p.id)&&p.unrest<78&&(stationed.has(p.id)||native.length<maxArmies)).slice(0,5);
 if(state.capability>0&&enlist.length){
  const rates=levyRates(g,realm,preHierarchy,land),terrain=provMap.get(target?.id)?.terrain;
  for(const p of enlist){
   const army=stationed.get(p.id);
   for(const type of ['infantry','archers','cavalry']){
    const q=recruitmentQuote(g,p.id,type,realm,rates);
    if(!q?.available)continue;
    const factor=armyTerrainFactor({infantry:0,archers:0,cavalry:0,[type]:q.count},terrain,goal==='defend');
    const roleWeight=.9+(rates.doctrine.mix[['infantry','archers','cavalry'].indexOf(type)]||0)*.35;
    orders.push({
     id:'levy:'+p.id+':'+type,label:type+' levies',gold:q.cost,goldFlow:-q.count*.08,foodFlow:-q.count*.025,
     capability:q.count*factor*roleWeight,
     strategicValue:(p.id===staged?24:0)-p.unrest*.4,
     perform:()=>raiseRealmLevy(g,realm,p.id,type,army?.id??null,Infinity,rates)
    });
   }
  }
 }
 if(goal==='conquer'&&target?.buildings?.fort>0){
  const lead=native.filter(a=>stationed.get(a.province)===a&&g.provinces[a.province]?.owner===realm&&controller(g,a.province)===realm)
   .sort((a,b)=>Number(b.province===staged)-Number(a.province===staged)||size(b)-size(a))[0];
  const equipped=g.military?.armies?.[lead?.id]?.engines;
  if(lead&&Object.values(equipped||{}).reduce((n,v)=>n+v,0)<target.buildings.fort){
   for(const kind of ['bombard','catapult','ram']){
    const d=ENGINES[kind];
    orders.push({id:'engine:'+kind,label:d.name,gold:d.cost,goldFlow:0,foodFlow:0,capability:0,
     strategicValue:d.power*9+target.buildings.fort*25,perform:()=>equipSiegeEngine(g,realm,lead.id,kind)});
   }
  }
 }
 // Merchant charters compete with construction and mobilization for the
 // same gold. Choose partners with productive markets and safe trade lanes.
 if(tradePactCount(g,realm)<3){
  const ours=land.reduce((n,p)=>n+(p.buildings.market||0),0);
  const peers=world.factions.filter(other=>other.id!==realm&&other.continent===f.continent&&
    (f.relations[other.id]||0)>=10&&!g.kingdom.tradePacts[pair(realm,other.id)]&&provsByOwner.has(other.id));
  for(const other of peers){
   const foreign=provsByOwner.get(other.id);
   const markets=foreign.reduce((n,p)=>n+(p.buildings.market||0),0);
   const condition=foreign.some(p=>portBlocked(g,p.id)) ? .65 : 1;
   orders.push({id:'trade:'+other.id,label:'Merchant treaty with '+other.name,gold:140,
    goldFlow:Math.min(48,5+ours*2+markets*1.5)*.92*condition,foodFlow:0,capability:0,
    perform:()=>charterMerchantTreaty(g,realm,other.id)});
  }
 }
 // Keep a profitable treasury on moderate taxes. Use the shared decree
 // when persistent unrest will threaten the tax base itself.
 if(f.policies.tax>0&&land.filter(p=>p.unrest>58).length>land.length*.35&&f.stability<72&&
    (plan?.lastPolicyTurn??-100)<=g.turn-24&&f.treasury>=state.reserve+80){
  if(enactRealmPolicy(g,realm,'tax',f.policies.tax-1).ok){if(plan)plan.lastPolicyTurn=g.turn;return null;}
 }
 let choice;
 while((choice=chooseCompetitiveOrder(state,orders))){
  const result=choice.perform();
  if(result.ok){
   if(plan?.objective)plan.objective.spent+=choice.gold;
   if(plan)plan.spending={order:choice.label,turn:g.turn,cost:choice.gold,monthlyGold:Math.round(choice.goldFlow),monthlyFood:Math.round(choice.foodFlow)};
   if(result.army&&!all.some(a=>a.id===result.army))all.push(g.armies[result.army]);
   return choice;
  }
  orders.splice(orders.indexOf(choice),1);
 }
 return null;
}

// A commercial court can pay the same 250g gift and 140g charter as the player.
// Approach a nearby producer with complementary resources, never a hostile court.
function openNeighborMarket(g,realm,land,provsByOwner,provMap,reserve){
 const f=g.factions[realm];
 if(f.treasury<reserve+480||tradePactCount(g,realm))return;
 const supplied=new Set(land.flatMap(p=>g.economy.provinces[p.id]?.resources||[]));
 const neighbors=new Set(land.flatMap(p=>provMap.get(p.id)?.neighbors||[]).map(id=>g.provinces[id]?.owner));
 for(const other of neighbors){
  if(!other||other===realm||other==='independent'||other===g.player||!provsByOwner.has(other)||tradePactCount(g,other)>=2)continue;
  const rel=getRelation(g,realm,other);
  if(rel<0||getRelation(g,other,realm)<0||!canCharter(g,realm,other))continue;
  if(!provsByOwner.get(other).some(p=>g.economy.provinces[p.id]?.resources.some(k=>!supplied.has(k))))continue;
  if(rel<10){
   f.treasury-=250;g.factions[other].treasury+=250;
   f.relations[other]=clamp(rel+20+(civicModifiers(g,realm).diplomacy||0),-100,100);
   g.factions[other].relations[realm]=clamp(getRelation(g,other,realm)+20,-100,100);
  }
  charterMerchantTreaty(g,realm,other);
  return;
 }
}
// Before raising taxes or expanding a peacetime army, compare first-level
// markets using actual local output, decree rates and construction prices.
function recoverTaxBase(g,world,realm,land,flow,plan){
 const f=g.factions[realm],home=homeRealm(g,realm);
 if(!flow||flow.balance>=0||!flow.taxRate||home?.queue.length)return false;
 const floor=Math.max(plan?.readiness?.reserve||0,120-flow.balance*6);
 if(f.treasury<floor+180)return false;
 const options=[];
 for(const p of land){
  if(p.buildings.market||p.unrest>=65)continue;
  const quote=home?homeProjectQuote(g,world,realm,'building','market',p.id):null;
  if(quote&&!quote.ok)continue;
  const cost=quote?.price.gold??Math.round(BUILDINGS.market.cost*civicModifiers(g,realm,land).build*economyModifiers(g,realm).cost);
  if(f.treasury-cost<floor)continue;
  const improved={...p,development:Math.min(20,p.development+1),buildings:{...p.buildings,market:1}};
  const gain=(provinceTaxBase(g,improved)-provinceTaxBase(g,p))*flow.taxRate*.84;
  if(gain*36>=cost)options.push({p,cost,gain});
 }
 const order=options.sort((a,b)=>b.gain/b.cost-a.gain/a.cost||a.p.id.localeCompare(b.p.id))[0];
 if(!order||!developProvince(g,realm,order.p.id,'market',world).ok)return false;
 if(plan)plan.spending={order:'Market Hall',turn:g.turn,cost:order.cost,monthlyGold:Math.round(order.gain),monthlyFood:0};
 return true;
}

function aiMonthly(g,world,fiscal){
 const provsByOwner=new Map(),armiesByOwner=new Map(),provMap=new Map(world.provinces.map(p=>[p.id,p]));
 const holdingsByRealm=groupBy(Object.entries(g.politics?.holdings||{}),pair=>pair[1]?.realm);
 const baroniesByRealm=groupBy(Object.values(g.feudal?.baronies||{}),b=>b.realm);
 const hierCache=new Map();
 const getHier=r=>{let h=hierCache.get(r);if(!h){h=feudalHierarchy(g,r,holdingsByRealm.get(r)||[],baroniesByRealm.get(r)||[]);hierCache.set(r,h);}return h;};
 for(const p of Object.values(g.provinces)){
  if(controller(g,p.id)!==p.owner)continue;
  if(!provsByOwner.has(p.owner))provsByOwner.set(p.owner,[]);
  provsByOwner.get(p.owner).push(p);
 }
 for(const a of Object.values(g.armies)){
  if(!armiesByOwner.has(a.owner))armiesByOwner.set(a.owner,[]);
  armiesByOwner.get(a.owner).push(a);
 }
 const quarterly=g.turn%3===0;
 const nearby=new Set();
 for(const p of provsByOwner.get(g.player)||[])for(const id of provMap.get(p.id)?.neighbors||[])nearby.add(g.provinces[id]?.owner);
 const wars=Object.values(g.conflict?.wars||{}).filter(w=>w.status==='active');
 const officers=new Map(),commissioned=new Set(Object.values(g.military?.armies||{}).map(m=>m.commander).filter(Boolean));
 for(const person of Object.values(g.politics?.people||{})){
  if(!person.alive||person.age<18||commissioned.has(person.id))continue;
  if(!officers.has(person.realm))officers.set(person.realm,[]);
  officers.get(person.realm).push(person);
 }
 for(const people of officers.values())people.sort((a,b)=>(b.skills?.martial||0)-(a.skills?.martial||0)||a.id.localeCompare(b.id));
 for(const f of world.factions){
  const realm=f.id;
  if(humanControlsRealm(g,realm))continue;
  const nation=g.factions[realm],land=provsByOwner.get(realm)||[];
  if(!nation||!land.length)continue;
  const plan=strategicPlan(g,realm),goal=plan?.goal;
  const atWar=wars.some(w=>w.attacker===realm||w.defender===realm);
  const urgent=atWar||goal==='conquer'||goal==='defend';
  const depleted=!(armiesByOwner.get(realm)||[]).some(a=>!a.contingent&&size(a)>=70);
  // Rescue a disbanded court before optional spending, including on hard.
  const native=armiesByOwner.get(realm)||[];
  if(native.some(a=>!a.contingent&&size(a)>0))delete nation.disarmedSince;
  else{
   nation.disarmedSince??=g.turn;
   const prolonged=g.turn-nation.disarmedSince>=3;
   const rates=levyRates(g,realm,getHier(realm),land);
   const recruitmentLand=land.filter(p=>!native.some(a=>a.province===p.id&&invasionReserved(g,a.id)));
   const viableMusters=rankLimit=>recruitmentLand
    .flatMap(p=>['infantry','archers','cavalry'].map(type=>{
     const limit=rankLimit(p);
     return {p,type,limit,q:recruitmentQuote(g,p.id,type,realm,rates,limit)};
    }))
    .filter(({limit,q})=>limit>0&&q&&(q.available||q.fundingOnly))
    .sort((a,b)=>a.q.cost-b.q.cost||a.p.unrest-b.p.unrest);
   let offer=viableMusters(()=>Infinity)[0];
   const disarmedMonths=g.turn-nation.disarmedSince;
   if(!offer)offer=viableMusters(p=>localManpower(p)>=20?localManpower(p):0)[0];
   const last=nation.lastReliefLoan??-24;
   const forecast=fiscal?.get(realm);
   if(offer&&disarmedMonths>=36&&nation.treasury<=-450&&forecast&&
      forecast.balance+(forecast.charges?.debtService||0)>0){
    if(fiscalCrisisAction(g,realm,'restructure_arrears').ok)continue;
   }
   // Never incur a fiscal penalty for a levy that cannot actually be raised.
   if(offer&&offer.q.cost>nation.treasury&&g.turn-last>=24){
    const book=g.causalEconomy?.realms?.[realm];
    const gap=offer.q.cost-nation.treasury;
    const options=[];
    if(book&&!book.debtWorkout&&book.debt<350)options.push(['merchant_loan',220]);
    if(nation.stability>=55&&land.every(p=>p.unrest<45))options.push(['emergency_tax',160]);
    if(book&&(nation.legitimacy>=45||prolonged)&&book.inflation<.3)options.push(['debase_coin',180]);
    // A permanent concession is a last resort for a disarmed court at war.
    if((atWar||prolonged)&&book&&!book.charters.includes('noble_tax_exemption'))options.push(['grant_noble_privilege',200]);
    const packages=options.map(x=>[x]);
    for(const [i,x] of options.entries())for(const y of options.slice(i+1))packages.push([x,y]);
    // After a prolonged collapse a court may accept a second, more expensive
    // credit tier. The ordinary syndicate ceiling and interest still apply.
    if(prolonged&&book&&!book.debtWorkout&&book.debt>=350&&book.debt<=720){
     const credit=['merchant_loan',220];
     packages.push([credit],...options.map(x=>[x,credit]));
    }
    const rescue=packages.find(actions=>actions.reduce((n,x)=>n+x[1],0)>=gap);
    if(rescue){
     for(const [action] of rescue)fiscalCrisisAction(g,realm,action);
     nation.lastReliefLoan=g.turn;
    }
   }
   if(offer&&nation.treasury>=offer.q.cost){
    const raised=raiseRealmLevy(g,realm,offer.p.id,offer.type,null,offer.limit,rates);
    if(raised.ok){
     delete nation.disarmedSince;
     nation.lastMuster={turn:g.turn,type:offer.type,province:offer.p.id,count:raised.count,cost:raised.cost};
     if(plan)plan.lastMuster=nation.lastMuster;
    }
   }
   continue;
  }
  if(!urgent&&!depleted&&recoverTaxBase(g,world,realm,land,fiscal?.get(realm),plan))continue;
  if(!quarterly){
   if(depleted||atWar||land.length>=8||nearby.has(realm)||['france','ming','ottomans','vijayanagara'].includes(realm)){
    const flow=fiscal?.get(realm)??{balance:0,foodDelta:0};
    recruitForCampaign(g,realm,land,armiesByOwner.get(realm)||[],plan,depleted?100:250,flow,urgent);
   }
   continue;
  }
  const forecast=fiscal?.get(realm)??{balance:0,foodDelta:0};
  const reserve=Math.max(plan?.readiness?.reserve||0,(urgent?320:260)+Math.max(0,-forecast.balance*9));
  const all=armiesByOwner.get(realm)||[];
  // Protect payroll before buying an optional project. A court can still muster
  // its first levy even when the treasury is below its usual reserve.
  if(forecast.balance<0&&nation.treasury<reserve&&!depleted&&!atWar){
   if(nation.policies.tax<2&&nation.treasury>=180&&land.every(p=>p.unrest<30)&&forecast.balance<=-6&&g.turn-(plan?.lastPolicyTurn??-24)>=12){
    if(enactRealmPolicy(g,realm,'tax',2).ok&&plan)plan.lastPolicyTurn=g.turn;
   }
   continue;
  }
  if(urgent){
   for(const army of all.filter(a=>!a.contingent&&size(a)>=45&&!embarked(g,a.id)).sort((a,b)=>size(b)-size(a)||a.id.localeCompare(b.id))){
    const military=g.military?.armies?.[army.id];
    if(!military||eligibleCommander(g,army,military.commander))continue;
    const officer=(officers.get(realm)||[]).find(person=>!commissioned.has(person.id)&&eligibleCommander(g,army,person.id));
    if(officer){military.commander=officer.id;commissioned.add(officer.id);}
   }
  }

  for(const a of all){
   if(atWar||a.contingent||embarked(g,a.id)||invasionReserved(g,a.id)||controller(g,a.province)===realm)continue;
   const route=nearestOwnedRoute(world,a.province,land.map(p=>p.id),id=>controller(g,id)===realm,provMap);
   if(route?.length>1){onArmyMarch(g,a);a.province=route[1];}
  }
  if(g.turn%12===3&&!atWar&&!depleted&&forecast.balance>=0)
   openNeighborMarket(g,realm,land,provsByOwner,provMap,reserve);
  const competitive=['hard','ruthless'].includes(g.kingdom?.difficulty);
  if(competitive){
   const first=fundCompetitivePlan(g,world,realm,land,all,plan,forecast,atWar,provMap,provsByOwner,getHier(realm));
   if(first&&(urgent||forecast.balance>=25)&&nation.treasury>=(g.kingdom?.difficulty==='ruthless'?340:460)){
    const revised={...forecast,
     balance:forecast.balance+(first.delay?0:first.goldFlow),
     foodDelta:forecast.foodDelta+(first.delay?0:first.foodFlow)};
    fundCompetitivePlan(g,world,realm,land,all,plan,revised,atWar,provMap,provsByOwner,getHier(realm));
   }
  }else{
   recruitForCampaign(g,realm,land,all,plan,reserve,forecast,urgent,getHier(realm));
   const projects=investmentSlots(nation.treasury-reserve,forecast.balance,land.length);
   for(let i=0;i<projects;i++){
    const before=nation.treasury;
    investInProvince(g,world,realm,plan,land,reserve,forecast,provMap);
    if(nation.treasury===before)break;
   }
  }
  const target=g.provinces[plan?.objective?.province];
  if(!competitive&&goal==='conquer'&&(target?.buildings?.fort||0)>0){
   const lead=all.filter(a=>!a.contingent&&!embarked(g,a.id)&&!invasionReserved(g,a.id)&&
    g.provinces[a.province]?.owner===realm&&controller(g,a.province)===realm)
    .sort((a,b)=>Number(b.province===plan.opening?.staging)-Number(a.province===plan.opening?.staging)||size(b)-size(a)||a.id.localeCompare(b.id))[0];
   const engines=g.military?.armies?.[lead?.id]?.engines;
   if(lead&&Object.values(engines||{}).reduce((n,v)=>n+v,0)<Math.min(3,target.buildings.fort)){
    for(const kind of ['bombard','catapult','ram']){
     if(nation.treasury-ENGINES[kind].cost>=reserve&&equipSiegeEngine(g,realm,lead.id,kind).ok)break;
    }
   }
  }
  // Sustained surplus supports the same council work a human ruler can commission.
  if(g.turn%12===0&&nation.treasury>reserve+170){
   const court=g.councilTasks?.realms?.[realm]||{};
   const seat=land.slice().sort((a,b)=>b.population-a.population||a.id.localeCompare(b.id))[0];
   if(!court.steward)assignCouncilTask(g,realm,'steward',forecast.balance<0?'collect':'develop',seat.id);
   if(!court.scholar&&nation.tech<10&&nation.treasury>=reserve+100)assignCouncilTask(g,realm,'scholar','research',realm);
  }
  if(!competitive&&g.turn%12===0&&nation.treasury>reserve+170&&tradePactCount(g,realm)<3){
   const peers=world.factions.filter(p=>p.continent===f.continent&&p.id!==realm&&tradePactCount(g,p.id)<3&&
    !g.kingdom.tradePacts[pair(realm,p.id)]&&canCharter(g,realm,p.id));
   const other=peers.sort((a,b)=>getRelation(g,realm,b.id)-getRelation(g,realm,a.id)||a.id.localeCompare(b.id))[0];
   if(other)charterMerchantTreaty(g,realm,other.id);
  }
 }
}
export function advanceKingdomSystems(g,world,fiscal,recordChange=()=>{}){
 world=campaignWorld(g,world);
 initializeKingdomSystems(g,world);
 // Trade is already included in the campaign balance.
 tickStrategy(g,world,fiscal);
 aiMonthly(g,world,fiscal);
 tickPolitics(g,world);tickAuthority(g);tickVassalCourts(g);tickEstateConflicts(g,world);tickCouncilTasks(g);
 recordChange('Council and estates');
 tickConflict(g,world);world=campaignWorld(g,world);tickCivic(g,world);tickHeritage(g,world);
 recordChange('Conflict and civic affairs');
 tickEconomy(g,world);tickTradeRoutes(g);tickEconomicDilemmas(g);
 recordChange('Production, loans and trade');
 tickMilitary(g,world);tickCampaignWar(g,world);tickNaval(g,world);
 recordChange('Campaign and fleets');
 tickChronicles(g,world);tickStoryFlags(g);tickHeirEducation(g);tickAgency(g);tickFeudal(g,world);tickIdentity(g,world);tickIntrigue(g,world,removePoliticalCharacter);tickInstitutions(g);tickDiplomacy(g,world);
 recordChange('Court and diplomacy');
 tickLiving(g,world,removePoliticalCharacter);tickExpanded(g,world);tickCapitalEvents(g,world);tickChaosEvents(g,world);tickNarrativeDrama(g,world);tickLandless(g,world);tickPersonalUnions(g);reconcileCareer(g);
 initHegemonAI(g);
 tickHegemonRivalAI(g,world,fiscal);
 const incoming=progressEnemyInvasions(g,world);
 if(incoming?.status==='ready'&&incoming.readyTurn===g.turn)
  log(g,'THE ENEMY HAS ARRIVED: '+g.factions[incoming.by].name+' is attacking '+incoming.province+'. Defend your settlement!');
 const maxFronts=Math.max(1,playerHegemonProfile(g,world,g.player).maxSimultaneousThreats||1);
 for(let slot=0;slot<maxFronts;slot++){
  const threat=planEnemyInvasion(g,world,fiscal);
  if(!threat)break;
  log(g,'INVASION WARNING: '+g.factions[threat.by].name+' has mobilized against '+threat.province+' after identifying '+threat.reason+'. Approximately '+threat.eta+' months to prepare.'+(threat.motive?' '+threat.motive+'.':''));
 }
 if(g.turn%9===0&&!g.kingdom.pendingEvent){
  const event=choose(EVENTS,hash(g.seed+g.turn+g.kingdom.eventsResolved));
  g.kingdom.pendingEvent={id:event.id,created:g.turn};
  log(g,'COURT EVENT: '+event.title+'. Open the Royal Court to decide.');
 }
 if(g.year>=VICTORY_YEAR&&!g.kingdom.victory){
  const result=campaignStanding(g);g.kingdom.victory={year:g.year,score:result.score,outcome:result.outcome};
  log(g,'THE YEAR 1500 — '+result.outcome+'. Score: '+result.score+'.');
 }
 return g;
}
