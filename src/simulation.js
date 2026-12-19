import {snapshotNames,restoreNames} from './name-pools.js';
import {campaignStream,validCampaignSeed} from './campaign-seed.js';
import {advanceReign,highGroundObjection} from './living-reign.js';
import {diplomaticGift} from './dynastic-ties.js';
import {advanceDeccan,recordDeccanBattle} from './deccan.js';
import {advanceCourtChapters,recordChapterBattle} from './great-power-chapters.js';
import {groupBy} from './group-by.js';
import {homeRealm,queueHomeProject,tickHometown,hometownModifiers,homeFoodOutput,homeRecruitmentRequirement,applyCapitalSiegeDamage} from './hometown.js';
import {invasionReserved} from './invasion-reservations.js';
import {allocateCommanderName} from './name-pools.js';
import {humanControlsRealm,reconcileCareer} from './player-career.js';
import {defaultPersonality,PERSONALITY_AXES,actAgainstNatureStress,evolveCharacterTraits,recordChoiceMemory} from './character-agency.js';
import {inflictCharacterCondition} from './living-systems.js';
import {realmTradeRouteIncome} from './trade-routes.js';
import {buildMonthlyLedger,softCapTaxMultiplier} from './economy-ledger.js';
import {borderBattleOutcome,proportionalLoss,campaignGarrison} from './border-battle.js';
import {aggregateForce,participatingArmies,applyFieldForceLosses} from './field-forces.js';
import {capitalDistrict} from './historical-world.js';
import {nonAggression,mayEnterWithAccess,fieldContingentsAt,hasHostageBar,addDiplomaticThreat} from './diplomacy-systems.js';
import {campaignWorld} from './independence-systems.js';
import {captureCommander,syncTitles} from './feudal-systems.js';
import {initDlcSystems,tickDlcSystems,dlcModifiers} from './ck2-dlc-systems.js';
import {initCrossroads,tickCrossroads,crossroadsModifiers} from './crossroads-eras.js';
import {initReignChapters,tickReignChapters,reignLegacyModifiers} from './reign-chapters.js';
import {strategicTargetScore,defenseSupport,localCampaignForces,recordStrategicBattle,campaignAssaultPower,objectiveApproaches,minimumAssaultRatio,raidThreshold,battleLesson} from './strategic-ai.js';
import {controller,occupation,occupationTax,captureProvince,transferProvince} from './campaign-war.js';
import {embarked,navalUpkeep,portBlocked} from './naval-systems.js';
import {onArmyMarch,armyReadiness,syncRegiments,applyFortDamage,initMilitary,resolveBattleCommanders,retreatArmy} from './military-systems.js';
import {economyModifiers} from './economy-systems.js';
import {heritageModifiers} from './heritage-systems.js';
import {civicModifiers,civicProvinceUnrest} from './civic-systems.js';
import {hasTruce,recordCampaignBattle,activeWar} from './political-conflict.js';
/* Crown of Nations: deterministic, serializable campaign rules. No browser dependencies. */
import {feudalHierarchy} from './feudal-obligations.js';
import {politicalRevenue,politicalLevy,reconcilePoliticalHoldings} from './dynastic-politics.js';
import {initializeKingdomSystems,advanceKingdomSystems,royalDiplomacy,tradeIncome} from './kingdom-depth.js';
import {militaryDoctrine,startingTroops} from './military-doctrines.js';
import {
 initDeepSystems,tickDeepSystems,allianceTerms,nonAggressionTerms,
 getProvinceProsperity,prosperityModifiers,tradePostIncome,independentPolityTradeIncome,
 greatWorkModifiers,bloodlineModifiers,activeSiegeAt,contributeToCrusade,adjustProvinceProsperity
} from './ck2-deep-systems.js';
import {initCausalEconomy,crownCharges,tickCausalEconomy,causalEconomyModifiers} from './causal-economy.js';
import {initCausalPolitics,tickCausalPolitics,causalPoliticsModifiers,applyPolicyBlocImpact} from './causal-politics.js';
import {initTreatySystem,tickTreatySystem} from './treaty-negotiation.js';
import {initAiPlanner,tickUnifiedAiPlanner} from './ai-planner.js';
import {createBattleContract,resolveContractBattle,applyBattleContractConsequences} from './battle-contract.js';
import {initCausalChronicle} from './causal-chronicle.js';
import {initSuccessionPipeline} from './succession-pipeline.js';
import {initOperationalWarfare,tickOperationalWarfare,fortZocDefenseBonus,addAggressiveExpansion,coalitionDefenseBonus,isWinterMonth} from './operational-warfare.js';
import {initGreatPowerFlavor,greatPowerModifiers} from './great-powers-flavor.js';
import {initNarrativeDrama} from './narrative-drama.js';
export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const BUILDINGS={farm:{name:'Farmstead',cost:180,icon:'🌾',desc:'+food and population growth'},market:{name:'Market Hall',cost:260,icon:'⚖',desc:'+tax and trade income'},barracks:{name:'Barracks',cost:320,icon:'⚔',desc:'stronger army recruitment'},fort:{name:'Fortification',cost:440,icon:'▣',desc:'larger defending army and advantage'}};
export const POLICY={tax:['Lenient','Moderate','Heavy'],levy:['Voluntary','Standard','Mass levy'],tolerance:['Restrictive','Pragmatic','Pluralist']};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createGame(world,player='ottomans',campaignSeed){
 // Preserve the campaign settings object accepted before explicit seeds.
 const settings=campaignSeed&&typeof campaignSeed==='object'&&!Array.isArray(campaignSeed)&&
  Object.keys(campaignSeed).some(key=>key==='difficulty'||key==='aiAggression'||key==='seed')?campaignSeed:null;
 if(settings)campaignSeed=settings.seed;
 const factions=Object.fromEntries(world.factions.map(f=>[f.id,{...f,treasury:f.initialTreasury,prestige:f.initialPrestige,stability:75,legitimacy:65,food:350,policies:{tax:1,levy:1,tolerance:1},relations:{},treaties:{},tech:1}]));
 factions.independent={id:'independent',name:'Independent Polities',color:'#646c68',government:'Regional polities',treasury:0,prestige:0,stability:65,legitimacy:60,food:0,policies:{tax:1,levy:1,tolerance:1},relations:{},treaties:{},tech:1};
 const provinces=Object.fromEntries(world.provinces.map(p=>[p.id,{id:p.id,owner:p.owner,population:p.population,development:p.development,unrest:p.unrest,buildings:{farm:0,market:0,barracks:0,fort:Number(p.fort)},recruits:0}]));
 const armies={};let nextId=1;
 for(const faction of world.factions){
  let owned=world.provinces.filter(p=>p.owner===faction.id);if(!owned.length)continue;
  owned.sort((a,b)=>Math.hypot(a.centroid[0]-faction.capital[0],a.centroid[1]-faction.capital[1])-Math.hypot(b.centroid[0]-faction.capital[0],b.centroid[1]-faction.capital[1]));
  const seat=world.meta?.mapVersion?.startsWith('atlas-1450-')?capitalDistrict(world,faction.id):null,prov=owned.find(p=>p.id===seat?.id)||owned[0];const qty=155+(faction.id.length*13)%60;
  const troopMix=startingTroops(faction,qty);
  armies['a'+nextId]={id:'a'+nextId++,owner:faction.id,province:prov.id,...troopMix,experience:0.08,morale:78,commander:`Commander of ${faction.name}`,doctrine:militaryDoctrine(faction).id};
 }
 const game={version:1,mapVersion:world.meta?.mapVersion||'legacy',seed:1450,year:1450,month:0,player,paused:true,speed:1,factions,provinces,armies,nextId,log:[{date:'January 1450',text:'The world stands at a crossroads. Your reign begins.'}],wars:{},history:[],turn:0};
 if(campaignSeed!==undefined){
  if(!validCampaignSeed(campaignSeed))throw new RangeError('Invalid campaign seed');
  game.campaignSeed=campaignSeed;
  game.seed=campaignStream(campaignSeed,'world');
  game.courtSeed=campaignStream(campaignSeed,'court');
 }
 initializeKingdomSystems(game,world);
 const difficulty=settings?.difficulty??settings?.aiAggression;
 if(['peaceful','normal','hard','ruthless'].includes(difficulty))game.kingdom.difficulty=difficulty;
 initDeepSystems(game,world);
 initDlcSystems(game,world);
 initCrossroads(game,world);
 initReignChapters(game);
 initCausalEconomy(game,world);
 initCausalPolitics(game,world);
 initTreatySystem(game);
 initAiPlanner(game);
 initCausalChronicle(game);
 initSuccessionPipeline(game);
 initOperationalWarfare(game);
 initGreatPowerFlavor(game);
 initNarrativeDrama(game);
 if(campaignSeed!==undefined){
  for(const [name,system] of Object.entries(game)){
   if(Number.isInteger(system?.seed))system.seed=campaignStream(campaignSeed,name);
  }
  game.replayVersion=1;
 }
 advanceReign(game);
 recordTreasury(game);
 for(const a of Object.values(game.armies))a.commander=allocateCommanderName(game,a.owner,a.id);
 return game;
}
export function makeLog(g,text){g.log.unshift({date:`${MONTHS[g.month]} ${g.year}`,text});g.log=g.log.slice(0,30);}
export const ownerName=(g,id)=>g.factions[id]?.name||id;
export function controlled(g,id){return Object.values(g.provinces).filter(p=>p.owner===id);}
export function armiesAt(g,province,owner){return Object.values(g.armies).filter(a=>a.province===province&&!embarked(g,a.id)&&(owner===undefined||a.owner===owner&&!a.contingent));}
export function armySize(a){return a?Math.max(0,Math.round(a.infantry+a.archers+a.cavalry)):0;}
// Unscaled monthly tax from a district. The same formula prices a prospective
// improvement without having to modify the live province or recalculate the world.
export function provinceTaxBase(g,p){
 return (p.population*(1+p.development*.14)+p.buildings.market*28)*.35*(1-p.unrest/170)*
  (1+(g.economy?.provinces?.[p.id]?.workshopBonus||0))*occupationTax(g,p.id)*(portBlocked(g,p.id)?.75:1)*(1+getProvinceProsperity(g,p.id)*.10);
}
export function empireStats(g,owner,cache=null){
 const p=cache?.provs||controlled(g,owner); const f=g.factions[owner];
 const ownArmies=cache?.armies||Object.values(g.armies).filter(a=>a.owner===owner);
 const tax=[.65,1,1.5][f?.policies.tax??1];
 const xr=crossroadsModifiers(g,owner),lgMod=reignLegacyModifiers(g,owner);
 const landed=p.length>0;
 const ceMod=causalEconomyModifiers(g,owner),cpMod=causalPoliticsModifiers(g,owner),gpMod=greatPowerModifiers(g,owner);
 const tradeRouteIncome=landed?realmTradeRouteIncome(g,owner,cache?.counts):0;
 const trade=landed?(Math.round((tradeIncome(g,owner))*dlcModifiers(g,owner).trade*xr.trade*lgMod.trade*(hometownModifiers(g,owner).trade||1)*cpMod.tradeMod*gpMod.tradeMod)+tradeRouteIncome):0;
 const tradePosts=landed?(tradePostIncome(g,owner)+independentPolityTradeIncome(g,owner)):0;
 const gw=greatWorkModifiers(g,owner),bl=bloodlineModifiers(g,owner),dlcMod=dlcModifiers(g,owner);
 const stewardship=g.kingdom?.courts?.[owner]?.steward||0;
 const homeMod=hometownModifiers(g,owner);
 const ownedCtrl=cache?.provs?p.filter(pr=>controller(g,pr.id)===owner):p;
 const rawTaxStack=xr.tax*homeMod.tax*dlcMod.tax*economyModifiers(g,owner,p).tax*heritageModifiers(g,owner).tax*civicModifiers(g,owner,ownedCtrl).tax*politicalRevenue(g,owner,cache?.hierarchy)*gw.tax*bl.taxMod*ceMod.taxMultiplier*cpMod.taxMod*gpMod.taxMod;
 const effectiveTaxMult=softCapTaxMultiplier(rawTaxStack);
 const taxRate=effectiveTaxMult*tax*(1+stewardship*.025+(Math.max(1,f?.tech||1)-1)*.018);
 const taxIncome=landed?Math.round(taxRate*p.reduce((sum,pr)=>sum+provinceTaxBase(g,pr),0)):0;
 const income=taxIncome+trade+tradePosts;
 let rawUpkeep=0,supplySurcharge=0,rawFoodDrain=0,troops=0;
 for(const a of ownArmies){
  const sz=armySize(a);
  const inControlled=controller(g,a.province)===owner;
  const baseCost=sz*.08;
  rawUpkeep+=baseCost;
  if(!inControlled&&!a.contingent&&sz>0){
   supplySurcharge+=baseCost*0.5;
   a.supplyStatus=mayEnterWithAccess(g,owner,a.province)?'extended':'cut_off';
  }else{
   a.supplyStatus='supplied';
  }
  rawFoodDrain+=sz*.025;
  troops+=sz;
 }
 const supplyLineUpkeep=Math.round(supplySurcharge);
 const fortUpkeep=p.reduce((sum,pr)=>sum+(pr.buildings?.fort||0)*9,0);
 const navalCost=navalUpkeep(g,owner);
 const grossFood=p.reduce((s,pr)=>s+homeFoodOutput(g,pr),0);
 const totalPop=p.reduce((s,a)=>s+a.population,0);
 const ledger=buildMonthlyLedger({
  ...crownCharges(g,owner),
  earlyRelief:f?.earlyRelief===true&&p.some(pr=>pr.unrest>0),
  realm:owner,
  turn:g.turn||0,
  landed,
  provinces:p.length,
  population:totalPop,
  treasury:f?.treasury||0,
  stewardship,
  tech:Math.max(1,f?.tech||1),
  taxIncome,
  tradeIncomeTotal:trade,
  tradePosts,
  militaryPay:Math.round(rawUpkeep)+fortUpkeep,
  logistics:supplyLineUpkeep,
  navalUpkeep:navalCost,
  foodUpkeep:Math.round(rawFoodDrain),
  grossFood
 });
 return {
  provinces:p.length,
  income:ledger.income,
  trade,
  tradeRouteIncome,
  tradePosts,
  taxIncome,
  taxRate,
  upkeep:ledger.upkeep,
  supplyLineUpkeep,
  administration:ledger.administration,
  reserveLeakage:ledger.reserveLeakage,
  balance:ledger.balance,
  ledger,
  foodDelta:ledger.foodDelta,
  grossFood:Math.round(grossFood),
  foodUpkeep:Math.round(rawFoodDrain),
  troops,
  population:totalPop,
  manpower:p.reduce((total,pr)=>total+localManpower(pr),0)
 };
}
// Price each decree with the same political response and reserve rules as enactment.
export function taxOutlook(g,value){
 const realm=g.player,f=g.factions[realm],changed=f.policies.tax!==value;
 if(changed&&f.treasury<80)return null;
 const next={...f,policies:{...f.policies}};
 const draft={...g,factions:{...g.factions,[realm]:next},log:[],
  causalPolitics:structuredClone(g.causalPolitics)};
 if(changed&&!enactRealmPolicy(draft,realm,'tax',value).ok)return null;
 const armies=Object.values(g.armies).filter(a=>a.owner===realm).map(a=>({...a}));
 const s=empireStats(draft,realm,{armies});
 return {balance:s.balance,stability:next.stability-f.stability,cash:next.treasury+s.balance};
}
export function setEarlyRelief(g,enabled){
 if(!humanControlsRealm(g,g.player)||typeof enabled!=='boolean')return {ok:false,msg:'Only the sovereign may change relief orders.'};
 g.factions[g.player].earlyRelief=enabled;
 const msg=enabled?'Provincial relief will draw on monthly surpluses while unrest persists.':'Provincial relief returns to the normal reserve threshold.';
 makeLog(g,msg);
 return {ok:true,msg};
}
export function setPolicy(g,key,value){
 if(!humanControlsRealm(g,g.player))return {ok:false,msg:'This is a sovereign action, unavailable during a vassal career.'};
 return enactRealmPolicy(g,g.player,key,value);
}
export function enactRealmPolicy(g,realm,key,value){
 const f=g.factions[realm];if(!f||!Object.hasOwn(POLICY,key)||!Number.isInteger(value)||value<0||value>2)return {ok:false,msg:'Invalid policy'};
 if(f.policies[key]===value)return {ok:false,msg:'Policy already enacted'};
 if(f.treasury<80)return {ok:false,msg:'Need 80 gold to issue this decree'};
 f.treasury-=80;f.policies[key]=value;
 f.stability=clamp(f.stability+(key==='tax'? (value===2?-8:3):key==='levy'?(value===2?-6:2):value===2?4:-2),0,100);
 applyPolicyBlocImpact(g,realm,key,value);
 if(realm===g.player)makeLog(g,`${f.name} enacted ${POLICY[key][value].toLowerCase()} ${key} reforms.`);
 return {ok:true,msg:'Royal decree enacted'};
}
export function build(g,provinceId,kind){
 if(!humanControlsRealm(g,g.player))return {ok:false,msg:'This is a sovereign action, unavailable during a vassal career.'};
 return developProvince(g,g.player,provinceId,kind);
}
export function developProvince(g,realm,provinceId,kind,world=null){
 const p=g.provinces[provinceId],f=g.factions[realm],b=Object.hasOwn(BUILDINGS,kind)?BUILDINGS[kind]:null;
 if(!p||p.owner!==realm||controller(g,p.id)!==realm)return {ok:false,msg:'Select your own province'};
 if(!b)return {ok:false,msg:'Unknown building'};
 if(homeRealm(g,realm))return queueHomeProject(g,world,realm,'building',kind,provinceId);
 const level=p.buildings[kind]||0;
 if(level>=3)return {ok:false,msg:'Maximum building level reached'};
 const price=Math.round(b.cost*(level+1)*civicModifiers(g,realm).build*economyModifiers(g,realm).cost);
 if(f.treasury<price)return {ok:false,msg:`Need ${price} gold`};
 f.treasury-=price;p.buildings[kind]++;p.development=clamp(p.development+1,1,20);
 if(kind==='farm')p.unrest=clamp(p.unrest-3,0,100);
 if(kind==='fort')p.unrest=clamp(p.unrest-2,0,100);
 if(realm===g.player)makeLog(g,`${b.name} level ${p.buildings[kind]} completed in province ${provinceId}.`);
 return {ok:true,msg:`Built ${b.name}`};
}
export function levyRates(g,realm,hierarchy=null,preLand=null){
 const f=g.factions[realm];
 if(!f)return null;
 const doctrine=militaryDoctrine(f);
 const primary=['infantry','archers','cavalry'].reduce((best,t,i,a)=>doctrine.mix[i]>doctrine.mix[a.indexOf(best)]?t:best,'infantry');
 const home=hometownModifiers(g,realm),prosMod=prosperityModifiers(g,realm).levy*greatWorkModifiers(g,realm).levy;
 return {
  doctrine,primary,cost:home.cost*economyModifiers(g,realm).cost,
  manpower:politicalLevy(g,realm,hierarchy)*civicModifiers(g,realm,preLand).levy*heritageModifiers(g,realm).levy*prosMod*home.recruit
 };
}
// Conscription pressure belongs to the district, including after a transfer.
// Old saves without a muster history start with their full recruiting pool.
export function localManpower(p){
 const capacity=Math.max(120,Math.floor((p.population||0)*3));
 return Math.max(0,capacity-(p.conscripted||0));
}
export function recruitmentQuote(g,provinceId,type='infantry',realm=g.player,rates=null,rankLimit=Infinity){
 const p=g.provinces[provinceId],prices={infantry:110,archers:150,cavalry:240};
 if(!p||!Object.hasOwn(prices,type))return null;
 const terms=rates??levyRates(g,realm);
 if(!terms)return null;
 let reason=homeRecruitmentRequirement(g,provinceId,type);
 const fullCost=Math.round(prices[type]*(type===terms.primary?.82:1)*Math.max(.4,1-(p.buildings.barracks*.06))*terms.cost);
 const fullCount=Math.max(1,Math.round((type==='cavalry'?25:50)*terms.manpower));
 const count=Math.max(1,Math.min(fullCount,Math.floor(rankLimit)));
 const cost=Math.ceil(fullCost*count/fullCount);
 const foodCost=Math.ceil(count*.08);
 const manpower=localManpower(p);
 if(p.owner!==realm||controller(g,p.id)!==realm)reason='Recruit in a province you own and control.';
 if(manpower<count)reason ||= 'Local manpower depleted ('+manpower+' available, '+count+' needed).';
 if(g.factions[realm].food<foodCost)reason ||= 'Insufficient provisions for new recruits.';
 const fundingOnly=!reason&&g.factions[realm].treasury<cost;
 if(fundingOnly)reason ||= 'Need '+cost+' gold to recruit '+count+' '+type+'.';
 return {provinceId,realm,type,turn:g.turn,sequence:p.musterSequence||0,available:!reason,fundingOnly,reason,cost,count,foodCost,manpower,doctrine:terms.doctrine};
}
export function recruit(g,provinceId,type='infantry',expected=null){
 if(!humanControlsRealm(g,g.player))return {ok:false,msg:'This is a sovereign action, unavailable during a vassal career.'};
 if(expected&&typeof expected==='object'){
  const current=recruitmentQuote(g,provinceId,type);
  if(!current||['provinceId','realm','type','turn','sequence'].some(key=>key in expected&&expected[key]!==current[key])||['cost','count','foodCost','manpower'].some(key=>expected[key]!==current[key]))
   return {ok:false,msg:'Recruitment terms changed. Review the updated order.'};
 }
 return raiseRealmLevy(g,g.player,provinceId,type);
}
export function raiseRealmLevy(g,realm,provinceId,type,armyId=undefined,rankLimit=Infinity,rates=null){
 const p=g.provinces[provinceId],f=g.factions[realm];
 if(!p||p.owner!==realm||controller(g,p.id)!==realm)return {ok:false,msg:'Select your own province'};
 const quote=recruitmentQuote(g,provinceId,type,realm,rates,rankLimit);
 if(!quote)return {ok:false,msg:'Unknown troop type'};
 const {cost,doctrine,count:recruited}=quote;
 if(!quote.available)return {ok:false,msg:quote.reason};
 if(f.treasury<cost)return {ok:false,msg:`Need ${cost} gold`};
 const local=armiesAt(g,provinceId,realm);
 let a=armyId===undefined?local[0]:local.find(unit=>unit.id===armyId);
 if(armyId&&!a)return {ok:false,msg:'Select a friendly army at the recruiting province.'};
 f.treasury-=cost;f.food-=quote.foodCost;
 p.musterSequence=(p.musterSequence||0)+1;
 p.conscripted=(p.conscripted||0)+recruited;
 p.unrest=clamp(p.unrest+(f.policies.levy===2?7:2),0,100);
 if((p.population||0)>5)p.population=Math.max(5,Number((p.population-recruited/2000).toFixed(2)));
 if(!a){
  const id='a'+g.nextId++;
  a={id,owner:realm,province:provinceId,infantry:0,archers:0,cavalry:0,experience:0,morale:75,commander:allocateCommanderName(g,realm,id)};
  g.armies[id]=a;
 }
 a[type]+=recruited;syncRegiments(g,a);
 a.doctrine=doctrine.id;
 if(realm===g.player)makeLog(g,`${recruited} ${type} recruited in ${provinceId}.`);
 return {ok:true,army:a.id,count:recruited,cost,msg:doctrine.unique+' tradition: regiment recruited'};
}
export function isAdjacent(world,src,dst){return !!world.provinces.find(p=>p.id===src)?.neighbors?.includes(dst);}
export function startMarch(g,world,fromId,toId){
 if(!humanControlsRealm(g,g.player))return {ok:false,msg:'This is a sovereign action, unavailable during a vassal career.'};
 const src=g.provinces[fromId],target=g.provinces[toId];
 if(!src||!target)return {ok:false,msg:'Select two valid provinces.'};
 if(fromId===toId)return {ok:false,msg:'Choose another province'};
 if(!isAdjacent(world,fromId,toId))return {ok:false,msg:'Armies can currently move only to connected provinces'};
 const forces=armiesAt(g,fromId,g.player).filter(a=>armySize(a)>0).sort((a,b)=>armySize(b)-armySize(a)||a.id.localeCompare(b.id)),army=forces[0],total=forces.reduce((n,a)=>n+armySize(a),0);
 if(!army||total<20)return {ok:false,msg:'No field army here. Recruit soldiers first.'};
 const home=controller(g,fromId)===g.player,fromAccess=mayEnterWithAccess(g,g.player,fromId);
 if(!home&&!fromAccess)return {ok:false,msg:'Movement requires controlled territory or active military passage.'};
 const opponent=controller(g,toId),access=mayEnterWithAccess(g,g.player,toId);
 if(opponent===g.player||access){
  const marching=opponent===g.player&&home?[...forces,...fieldContingentsAt(g,g.player,fromId)]:forces;
  for(const a of marching){
   onArmyMarch(g,a);
   if(access)a.passage??={home:fromId};
   else delete a.passage;
   a.province=toId;
  }
  const marched=marching.reduce((n,a)=>n+armySize(a),0);
  makeLog(g,`${marched} troops marched to ${toId}.`);
  return {ok:true,type:'move',msg:marched+' troops moved'};
 }
 if(fromAccess)return {ok:false,msg:'Military passage permits transit. Launch attacks from your own controlled territory.'};
 if(occupation(g,toId)&&opponent!==target.owner&&target.owner!==g.player)return {ok:false,msg:'Cannot attack a third-party occupation without formal war.'};
 if(nonAggression(g,g.player,opponent)||hasTruce(g,g.player,opponent)||hasHostageBar(g,g.player,opponent))return {ok:false,msg:'A peace treaty or diplomatic hostage bars this attack.'};
 if(['alliance','marriage'].includes(g.factions[g.player].treaties[opponent]))return {ok:false,msg:'Cannot attack an allied realm'};
 const objection=highGroundObjection(g,world,forces,fromId,toId);
 if(objection)return objection;
 const allies=fieldContingentsAt(g,g.player,fromId,opponent),alliedTroops=allies.reduce((n,a)=>n+armySize(a),0);
 const defenders=[...armiesAt(g,toId,opponent),...fieldContingentsAt(g,opponent,toId,g.player)];
 const defenseTroops=defenders.reduce((s,a)=>s+armySize(a),0);
 const zoc=fortZocDefenseBonus(g,world,g.player,toId);
 const coalBonus=coalitionDefenseBonus(g,opponent,g.player);
 const garrison=Math.round(campaignGarrison(target)*hometownModifiers(g,opponent).defense*zoc.multiplier*(1+coalBonus))+defenseSupport(g,opponent,g.player);
 return {ok:true,type:'battle',campaignTurn:g.turn,fieldRevision:g.fieldRevision??0,attacker:army.id,playerArmies:[...forces,...allies].map(a=>a.id),attackTroops:total+alliedTroops,alliedTroops,defendingArmy:defenders[0]?.id||null,enemyArmy:defenders[0]?.id||null,enemyArmies:defenders.map(a=>a.id),defenseTroops,defenseGarrison:garrison,zocScreened:zoc.screened,from:fromId,to:toId,enemy:opponent};
}
// A live field result is tied to the deployment that created it. Legacy
// non-field callers retain their existing behavior for old campaign fixtures.
export function validateFieldResult(g,battle,result,world=null){
 const no=msg=>({ok:false,msg});
 if(!battle||battle.resolved||battle.campaignTurn!==g.turn||(battle.fieldRevision??0)!==(g.fieldRevision??0))return no('This battle report is expired or already applied.');
 if(typeof result?.victory!=='boolean'||![result.attackerRemaining,result.enemyRemaining].every(n=>Number.isFinite(n)&&n>=0&&n<=1))return no('Invalid field battle result.');
 const army=g.armies[battle.attacker];
 if(!army||army.owner!==g.player||army.contingent||embarked(g,army.id)||armySize(army)<1||army.province!==battle.from)return no('The attacking army is no longer deployed.');
 if(!g.provinces[battle.to]||controller(g,battle.from)!==g.player||controller(g,battle.to)!==battle.enemy||battle.enemy===g.player||mayEnterWithAccess(g,g.player,battle.to))return no('The battlefield is no longer contested.');
 if(nonAggression(g,g.player,battle.enemy)||hasTruce(g,g.player,battle.enemy)||hasHostageBar(g,g.player,battle.enemy)||['alliance','marriage'].includes(g.factions[g.player].treaties[battle.enemy]))return no('A peace agreement now bars this battle.');
 if(world){
  if(!isAdjacent(world,battle.from,battle.to))return no('The battlefield is no longer adjacent.');
  // startMarch cannot move forces here: the hostile controller and absence of
  // military passage were checked above. Recompute the authoritative roster.
  const live=startMarch(g,world,battle.from,battle.to);
  const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every(id=>b.includes(id));
  if(!live.ok||live.type!=='battle'||live.attacker!==battle.attacker||!same(live.playerArmies,battle.playerArmies)||!same(live.enemyArmies,battle.enemyArmies)||live.attackTroops!==battle.attackTroops||live.defenseTroops!==battle.defenseTroops||live.defenseGarrison!==battle.defenseGarrison)return no('The deployed forces changed; issue a fresh march order.');
 }
 return {ok:true};
}
export function concludeBattle(g,battle,result,world=null){
 if(battle?.resolved)return {ok:false,msg:'This battle result has already been applied.'};
 if(!result||typeof result.victory!=='boolean')return {ok:false,msg:'Invalid battle result.'};
 if(battle?.fieldRevision!=null&&battle.fieldRevision!==(g.fieldRevision??0))return {ok:false,msg:'The deployment has already been settled.'};
 if(result?.fieldBattle&&battle?.type==='battle'){const valid=validateFieldResult(g,battle,result,world);if(!valid.ok)return valid;}
 const src=g.armies[battle?.attacker];if(!src||!g.provinces[battle?.to])return {ok:false,msg:'The battle no longer exists.'};
 battle.resolved=true;
 if(battle.type==='battle')g.fieldRevision=(g.fieldRevision??0)+1;
 const dst=g.provinces[battle.to];const was=controller(g,battle.to),war=activeWar(g,g.player,was);

 const ratio=clamp(result.attackerRemaining??0,0,1),forces=result.fieldBattle?participatingArmies(g,battle.playerArmies||[src.id],g.player,battle.from||src.province,was):[src];
 // Snapshot the participating lines before any loss, movement or capture.
 const field=result.fieldBattle&&Array.isArray(battle.enemyArmies),defenders=field?participatingArmies(g,battle.enemyArmies,was,battle.to,g.player):[];
 const provMeta=world?.provinces?.find(p=>p.id===battle.to);
 const garrison=startingTroops(g.factions[was]||{id:was},battle.defenseGarrison??0);
 const contract=createBattleContract(g,{
  attackerRealm:g.player,defenderRealm:was,provinceId:battle.to,
  attackerArmy:aggregateForce(forces),
  defenderArmy:field?aggregateForce(defenders,garrison):g.armies[battle.defendingArmy]||garrison,
  terrain:provMeta?.terrain||dst.terrain||'plains',weather:result.weather||'clear',
  attackerFormation:result.attackerFormation||'balanced',
  defenderFormation:result.defenderFormation||'balanced'
 });
 const oldsize=forces.reduce((n,a)=>n+armySize(a),0);applyFortDamage(g,battle.to,result);
 if(result.siegeMode||result.fortDamage||result.siegeBreached)applyCapitalSiegeDamage(g,world,battle.to,result);
 applyFieldForceLosses(forces,result,'attacker',ratio);
 for(const a of forces){onArmyMarch(g,a);syncRegiments(g,a);}
 const enemyStartSize=defenders.reduce((n,a)=>n+armySize(a),0)||(battle.defenseTroops||0);
 applyFieldForceLosses(defenders,result,'defender',clamp(result.enemyRemaining??.5,0,1));
 for(const a of defenders)syncRegiments(g,a);
 const totalEngaged=oldsize+enemyStartSize;
 if(g.chronicles&&totalEngaged>=(g.chronicles.greatestBattle?.engaged||0)){
  const provName=world?.provinces?.find(p=>p.id===battle.to)?.name||battle.to;
  g.chronicles.greatestBattle={year:g.year,province:provName,provinceId:battle.to,enemy:ownerName(g,was),enemyId:was,siegeMode:Boolean(result.siegeMode||battle.siegeMode),fortLevel:battle.fortLevel??(g.provinces?.[battle.to]?.buildings?.fort||0),playerTroops:oldsize,enemyTroops:enemyStartSize,engaged:totalEngaged,victory:Boolean(result.victory),casualties:Math.max(0,oldsize-forces.reduce((n,a)=>n+armySize(a),0))};
 }
 if(result.victory){captureProvince(g,war,g.player,battle.to,src.province);dst.unrest=clamp(dst.unrest+25,0,100);addAggressiveExpansion(g,g.player,9,battle.to);for(const a of forces){a.province=battle.to;a.experience=clamp(a.experience+.06,0,1);}
  const activeSiege=activeSiegeAt(g,battle.to);
  if(activeSiege){activeSiege.status='captured';activeSiege.progress=100;}
  adjustProvinceProsperity(g,battle.to,-25);
  if(g.deepSystems?.crusade?.status==='active'&&was===g.deepSystems.crusade.targetFaction)contributeToCrusade(g,g.player,20);
  const enemyRem=clamp(result.enemyRemaining??.5,0,1);
  if(field){
   resolveBattleCommanders(g,g.player,defenders,{loserRemaining:enemyRem,fieldBattle:true,winnerArmies:forces});
   for(const a of defenders){if(armySize(a)>0&&retreatArmy(g,world,a,battle.to))continue;captureCommander(g,g.player,a);delete g.armies[a.id];}
  }else{
   const defending=armiesAt(g,battle.to,was).find(a=>a.id!==src.id);
   if(defending){resolveBattleCommanders(g,g.player,[defending],{loserRemaining:enemyRem,fieldBattle:false});if(!retreatArmy(g,world,defending,battle.to)){captureCommander(g,g.player,defending);delete g.armies[defending.id];}}
  }
  g.factions[g.player].prestige+=8;g.factions[g.player].legitimacy=clamp(g.factions[g.player].legitimacy+2,0,100);
  for(const a of forces){
   const cmdId=g.military?.armies?.[a.id]?.commander;
   if(cmdId)evolveCharacterTraits(g,g.politics?.people?.[cmdId],'survived_battle');
   if(cmdId&&(result.generalFallen?.attacker||ratio<0.45))inflictCharacterCondition(g,cmdId,'wounded',42);
  }
  if(enemyRem<=0.35&&defenders.length){
   for(const d of defenders){if(g.armies[d.id])captureCommander(g,g.player,d);}
  }
  recordCampaignBattle(g,g.player,was,battle.to,true);
  makeLog(g,`Victory! ${dst.owner===g.player?'Your forces seized':'Your forces occupied'} ${battle.to} from ${ownerName(g,was)}. ${oldsize-forces.reduce((n,a)=>n+armySize(a),0)} casualties.`);
 } else {
  resolveBattleCommanders(g,was,forces,{loserRemaining:ratio,fieldBattle:!!result.fieldBattle});
  recordCampaignBattle(g,g.player,was,battle.to,false);
  for(const a of forces){
   a.morale=clamp(a.morale-20,10,100);
   const cmdId=g.military?.armies?.[a.id]?.commander;
   if(cmdId&&(result.generalFallen?.attacker||ratio<0.5))inflictCharacterCondition(g,cmdId,'wounded',55);
  }
  if(result.reason==='withdrawal'){
   const rulerId=g.politics?.realms?.[g.player]?.ruler;
   if(rulerId)actAgainstNatureStress(g,rulerId,'retreat');
  }
  if(ratio<0.45&&g.military){
   const cmdId=g.military?.armies?.[src.id]?.commander;
   const cmdName=cmdId?(g.politics?.people?.[cmdId]?.name||'Your Marshal'):'Your Marshal';
   g.military.pendingBrokenRegiment={realm:g.player,armyId:src.id,commander:cmdName,province:battle.from||src.province,target:battle.to,turn:g.turn,losses:Math.max(0,oldsize-forces.reduce((n,a)=>n+armySize(a),0))};
  }
  g.factions[g.player].prestige=Math.max(0,g.factions[g.player].prestige-5);
  makeLog(g,`Defeat at ${battle.to}. Your army fell back with ${forces.reduce((n,a)=>n+armySize(a),0)} survivors.`);
 }
 const attCasualties=Math.max(0,oldsize-forces.reduce((n,a)=>n+armySize(a),0));
 const fieldLosses=Math.max(0,enemyStartSize-defenders.reduce((n,a)=>n+armySize(a),0));
 const defCasualties=field&&Number.isFinite(result.roster?.defender?.losses)?
  clamp(Math.round(result.roster.defender.losses),0,enemyStartSize+(battle.defenseGarrison||0)):fieldLosses;
 recordDeccanBattle(g,was,battle.to,result.victory,attCasualties);
 recordChapterBattle(g,was,battle.to,result.victory,attCasualties);
 const simReport=resolveContractBattle(contract,(g.seed||1450)+(g.turn||0)*31);
 applyBattleContractConsequences(g,contract,{
  ...simReport,
  victory:Boolean(result.victory),
  totalCasualties:{attacker:attCasualties,defender:defCasualties}
 });
 return {ok:true,msg:'Battle result applied.'};
}
export function negotiate(g,other,action,world={factions:[]}){
 if(!humanControlsRealm(g,g.player))return {ok:false,msg:'This is a sovereign action, unavailable during a vassal career.'};
 if(other===g.player||other==='independent'||!g.factions[other])return {ok:false,msg:'Invalid diplomatic target'};
 if(action==='trade'||action==='marriage')return royalDiplomacy(g,world,other,action);
 const f=g.factions[g.player],o=g.factions[other];const relation=f.relations[other]||0;
 if(action==='gift'){
  if(!diplomaticGift(g,g.player,other))return {ok:false,msg:'Need 250 gold'};
  makeLog(g,`Envoys delivered a 250-gold gift to ${o.name}.`);return {ok:true,msg:'Relations improved'};
 }
 if(action==='alliance'){if(activeWar(g,g.player,other))return {ok:false,msg:'Negotiate peace before seeking an alliance.'};
  if(f.treaties?.[other]==='alliance')return {ok:false,msg:`An alliance already exists with ${o.name}.`};
  const terms=allianceTerms(g,g.player,other,world);
  if(!terms.accepted)return {ok:false,msg:terms.reason,terms};
  f.treaties[other]='alliance';o.treaties[g.player]='alliance';recordChoiceMemory(g,g.player,'alliance',other,`Sealed a royal alliance with ${o.name}`,`Alliance with ${o.name}`);makeLog(g,`Alliance sealed with ${o.name}.`);return {ok:true,msg:'Alliance signed',terms};
 }
 if(action==='non_aggression'||action==='pact'){if(activeWar(g,g.player,other))return {ok:false,msg:'Negotiate peace before seeking a non-aggression pact.'};
  if((g.diplomacy?.pacts?.[[g.player,other].sort().join('|')]?.until||0)>g.turn)return {ok:false,msg:'A non-aggression pact is already active.'};
  const terms=nonAggressionTerms(g,g.player,other,world);
  if(!terms.accepted)return {ok:false,msg:terms.reason,terms};
  if(f.treasury<80)return {ok:false,msg:'Need 80 gold to seal a non-aggression pact.',terms};
  f.treasury-=80;g.diplomacy??={version:1,pacts:{},guarantees:{},aid:{},passage:{},tributes:{},hostages:{},coalitions:{},threat:{},history:[],lastTick:-1};
  g.diplomacy.pacts[[g.player,other].sort().join('|')]={members:[g.player,other],until:g.turn+48};
  makeLog(g,`Non-aggression pact sealed with ${o.name}.`);return {ok:true,msg:'Non-aggression pact signed',terms};
 }
 if(action==='insult'){f.relations[other]=clamp(relation-30,-100,100);o.relations[g.player]=clamp((o.relations[g.player]||0)-30,-100,100);recordChoiceMemory(g,g.player,'insult',other,`Publicly insulted ${o.name}`,`Court insult to ${o.name}`);makeLog(g,`Court relations worsened with ${o.name}.`);return {ok:true,msg:'Insult delivered'};}
 return {ok:false,msg:'Unknown diplomatic action'};
}
// Reproducible pseudo-random outcomes. No Math.random in the simulation core.
function rand(g){g.seed=(1664525*g.seed+1013904223)>>>0;return g.seed/4294967296;}
// Sample after all monthly systems settle, including route payments and debt.
function recordTreasury(g) {
 const realm = g.player;
 const gold = g.factions[realm]?.treasury;
 if (!Number.isFinite(gold)) return;
 const histories = g.treasuryHistory ??= {};
 const samples = histories[realm] ??= [];
 samples.push({year:g.year, month:g.month, gold});
 if (samples.length > 12) samples.shift();
}
// Peacetime raids can replenish gold and weaken a hostile frontier. They stay
// separate from formal wars and never take ownership.
function resolveBorderRaids(g,world){
 const byId=new Map(world.provinces.map(p=>[p.id,p]));
 const belligerents=new Set(Object.values(g.conflict?.wars||{}).filter(w=>w.status==='active')
    .flatMap(w=>[w.attacker,w.defender,...(w.allies?.attacker||[]),...(w.allies?.defender||[])]));
 const seen=new Set(),raids=[];
 for(const a of Object.values(g.armies)){
  const realm=a.owner,f=g.factions[realm];
  if(!f||realm===g.player||realm==='independent'||belligerents.has(realm)||humanControlsRealm(g,realm)||
    a.contingent||invasionReserved(g,a.id)||embarked(g,a.id)||controller(g,a.province)!==realm||armySize(a)<1)continue;
  const key=realm+'|'+a.province;
  if(seen.has(key))continue;
  seen.add(key);
  const forces=localCampaignForces(g,a);
  for(const id of byId.get(a.province)?.neighbors||[]){
   const target=g.provinces[id],enemy=controller(g,id),faction=g.factions[enemy];
   if(!target||!faction||realm===enemy||enemy===g.player||occupation(g,id)||hasTruce(g,realm,enemy)||
      nonAggression(g,realm,enemy)||hasHostageBar(g,realm,enemy))continue;
   if([f.treaties[enemy],faction.treaties[realm]].some(x=>x==='alliance'||x==='marriage'))continue;
   if(enemy!=='independent'&&(f.relations[enemy]||0)>-20)continue;
   const lesson=battleLesson(g,realm,enemy);
   const risk=raidThreshold(g,realm,enemy);
   if(risk>.48||(lesson&&g.turn-lesson.last<12)||faction.treasury<20)continue;
   const power=campaignAssaultPower(g,target,byId.get(id)?.terrain,realm,enemy,forces);
   if(power.ratio<1.5||power.attack<65)continue;
   raids.push({forces,target,realm,enemy,power,score:Math.min(3,power.ratio)*15+(target.development||0)});
  }
 }
 raids.sort((a,b)=>b.score-a.score||a.target.id.localeCompare(b.target.id)||a.realm.localeCompare(b.realm));
 const committed=new Set();
 for(const {forces,target,realm,enemy,power} of raids){
  if(committed.size>=4)break;
  if(committed.has(realm)||committed.has(enemy))continue;
  committed.add(realm);
  committed.add(enemy);
  const result=borderBattleOutcome(power.attack,power.defense,rand(g));
  for(const a of forces){proportionalLoss(a,result.attackerLoss);syncRegiments(g,a);onArmyMarch(g,a);}
  for(const a of power.defenders){proportionalLoss(a,result.defenderLoss);syncRegiments(g,a);}
  recordStrategicBattle(g,realm,enemy,result.victory,result.attackerLoss);
  recordStrategicBattle(g,enemy,realm,!result.victory,result.defenderLoss);
  if(!result.victory)continue;
  const faction=g.factions[enemy],loot=Math.min(45,Math.max(0,faction.treasury));
  faction.treasury-=loot;
  g.factions[realm].treasury+=loot;
  faction.relations[realm]=clamp((faction.relations[realm]||0)-12,-100,100);
  target.unrest=clamp(target.unrest+12,0,100);
  addDiplomaticThreat(g,realm,4);
 }
}

// The human realm uses this force forecast through its playable defense flow.
function resolveRivalCampaigns(g,world){
 const byProv=new Map(world.provinces.map(p=>[p.id,p]));
 const fronts=Object.values(g.conflict?.wars||{}).filter(w=>w.status==='active').sort((a,b)=>a.id.localeCompare(b.id));
 const used=new Set();
 for(const w of fronts){
  for(const [side,enemy] of [[w.attacker,w.defender],[w.defender,w.attacker]]){
   if(side===g.player||enemy===g.player||humanControlsRealm(g,side)||humanControlsRealm(g,enemy)||hasTruce(g,side,enemy))continue;
   const objective=objectiveApproaches(g,byProv,side,enemy,w.goal);
   const risk=minimumAssaultRatio(g,side,enemy);
   const candidates=[];
   const origins=new Map();
   for(const a of Object.values(g.armies)){
    if(a.owner===side&&!a.contingent&&!embarked(g,a.id)&&!invasionReserved(g,a.id)&&
       a.supplyStatus!=='cut_off'&&armySize(a)>0&&controller(g,a.province)===side&&!used.has(a.id)&&
       (!origins.has(a.province)||armySize(a)>armySize(origins.get(a.province))))origins.set(a.province,a);
   }
   for(const a of origins.values()){
    const native=localCampaignForces(g,a).filter(unit=>!used.has(unit.id)&&unit.supplyStatus!=='cut_off');
    for(const id of byProv.get(a.province)?.neighbors||[]){
     const target=g.provinces[id],holding=occupation(g,id);
     if(!target||controller(g,id)!==enemy||(holding&&holding.war!==w.id))continue;
    if(side===w.attacker&&a.province===w.goal&&target.owner!==side)continue;
     if(target.owner!==enemy&&target.owner!==side)continue;
     const forces=[...native,...fieldContingentsAt(g,side,a.province,enemy).filter(unit=>!used.has(unit.id))];
     const outcome=campaignAssaultPower(g,target,byProv.get(id)?.terrain,side,enemy,forces);
     if(outcome.ratio<risk||outcome.attack<65)continue;
     const score=strategicTargetScore(g,world,a,target,outcome.attack,outcome)+
      (objective.has(id)?(3-objective.get(id))*16:0);
     candidates.push({a,target,forces,score,...outcome});
    }
   }
   candidates.sort((a,b)=>b.score-a.score||a.target.id.localeCompare(b.target.id)||a.a.id.localeCompare(b.a.id));
   const best=candidates[0];
   if(!best)continue;
   const {a,target,forces,defenders,attack,defense}=best;
   const outcome=borderBattleOutcome(attack,defense,rand(g));
   for(const unit of [...forces,...defenders])used.add(unit.id);
   for(const v of forces){proportionalLoss(v,outcome.attackerLoss);syncRegiments(g,v);}
   for(const d of defenders){proportionalLoss(d,outcome.defenderLoss);syncRegiments(g,d);d.morale=clamp(d.morale-(outcome.victory?18:4),10,100);}
   recordStrategicBattle(g,side,enemy,outcome.victory,outcome.attackerLoss);
   recordStrategicBattle(g,enemy,side,!outcome.victory,outcome.defenderLoss);
   if(outcome.victory){
    captureProvince(g,w,side,target.id,a.province);target.unrest=clamp(target.unrest+25,0,100);
    resolveBattleCommanders(g,side,defenders,{loserRemaining:1-outcome.defenderLoss,fieldBattle:true});
    for(const d of defenders){if(armySize(d)>0&&retreatArmy(g,world,d,target.id))continue;captureCommander(g,side,d);delete g.armies[d.id];}
    for(const v of forces){onArmyMarch(g,v);v.province=target.id;}
    g.factions[side].prestige+=3;
   }else{
    resolveBattleCommanders(g,enemy,forces,{loserRemaining:1-outcome.attackerLoss,fieldBattle:true});
    for(const v of forces){v.morale=clamp(v.morale-14,10,100);onArmyMarch(g,v);}
   }
   recordCampaignBattle(g,side,enemy,target.id,outcome.victory);
  }
 }
}

export function advanceMonth(g,world){
 world=campaignWorld(g,world);
 const openingRealm=g.player,opening=g.factions[openingRealm];
 const start=opening&&{gold:opening.treasury,food:opening.food};
 const changes=[];
 let previous=start;
 function recordChange(label){
  if(!previous)return;
  const gold=opening.treasury-previous.gold,food=opening.food-previous.food;
  if(gold||food)changes.push({label,gold,food});
  previous={gold:opening.treasury,food:opening.food};
 }
 g.turn++;g.month++;if(g.month===12){g.month=0;g.year++;}
 const provsByOwner=new Map(),armiesByOwner=new Map(),fiscal=new Map();
 const holdings=groupBy(Object.entries(g.politics?.holdings||{}),pair=>pair[1]?.realm);
 const baronies=groupBy(Object.values(g.feudal?.baronies||{}),b=>b.realm);
 const counts=Object.create(null);
 for(const pr of Object.values(g.provinces)){let arr=provsByOwner.get(pr.owner);if(!arr){arr=[];provsByOwner.set(pr.owner,arr);}arr.push(pr);counts[pr.owner]=arr.length;}
 for(const a of Object.values(g.armies)){let arr=armiesByOwner.get(a.owner);if(!arr){arr=[];armiesByOwner.set(a.owner,arr);}arr.push(a);}
 for(const f of Object.values(g.factions)){
  if(f.id==='independent')continue;
  const land=provsByOwner.get(f.id)||[];
  const hierarchy=feudalHierarchy(g,f.id,holdings.get(f.id)||[],baronies.get(f.id)||[]);
  const s=empireStats(g,f.id,{provs:land,armies:armiesByOwner.get(f.id)||[],hierarchy,counts});
  fiscal.set(f.id,{charges:{debtService:s.ledger.summary.debt_service,palace:s.ledger.summary.palace},balance:s.balance,foodDelta:s.foodDelta,taxRate:s.taxRate,upkeep:s.upkeep});
  f.treasury=Math.round(f.treasury+s.balance);
  f.food=clamp(Math.round(f.food+s.foodDelta),-1000,50000);
  let avgUnrest=0;const homeOrder=hometownModifiers(g,f.id).order,cpUnrest=causalPoliticsModifiers(g,f.id).unrestMod,ceUnrest=causalEconomyModifiers(g,f.id).unrestDelta;
  const winterNow=isWinterMonth(g.month);
  for(const p of land){
   if(p.conscripted>0&&!occupation(g,p.id)&&f.food>=0){
    p.conscripted=Math.max(0,p.conscripted-Math.max(3,Math.floor(p.population/12)));
   }
   // Realistic 15th-century logistic carrying-capacity demographic growth (~1.4x-1.85x over 100 years).
   if(g.turn%6===0){
    const carryingCap=clamp(36+(p.development||1)*14+(p.buildings.farm||0)*24,24,360);
    const isOcc=Boolean(occupation(g,p.id));
    if(f.food<0||isOcc||p.unrest>=68){
     const shrink=Math.max(0.15,p.population*(isOcc?0.012:0.006));
     p.population=clamp(Number((p.population-shrink).toFixed(2)),4,carryingCap);
    }else if(!winterNow&&p.population<carryingCap){
     const annualRate=0.0042+(p.buildings.farm||0)*0.0014+(p.development||1)*0.0002;
     const logistic=Math.max(0,1-p.population/carryingCap);
     const gain=p.population*(annualRate*0.5)*logistic;
     p.population=clamp(Number((p.population+gain).toFixed(2)),4,carryingCap);
    }
   }
   const adjust= (f.policies.tax===2?2:f.policies.tax===0?-2:0)+(f.policies.levy===2?1:0)-(f.policies.tolerance===2?2:f.policies.tolerance===0?-1:0)-(p.buildings.farm>0?1:0)-(p.unrest>0&&f.policies.tax<=1&&f.policies.levy<=1&&f.food>=0?.5:0);
   p.unrest=clamp(p.unrest+adjust-Math.min(1,s.ledger.summary.relief/(12*land.length))+civicProvinceUnrest(g,f.id,p.id)+cpUnrest*0.35+ceUnrest*0.25-homeOrder+(f.food<0?4:0),0,100);avgUnrest+=p.unrest;
   if(land.length>1&&!occupation(g,p.id)&&p.unrest>=93 && rand(g)<.13){transferProvince(g,p.id,'independent');counts[f.id]--;makeLog(g,`Revolt! Province ${p.id} broke from ${f.name}.`);}
  }
  const provinces=Math.max(1,s.provinces);f.stability=clamp(f.stability+Math.sign(52-avgUnrest/provinces)*.6-(f.treasury<0?3:0)-(f.food<0?2:0),0,100);
  if(f.treasury<0&&rand(g)<.14){f.legitimacy=clamp(f.legitimacy-3,0,100);}
  // Court investment is handled once in advanceKingdomSystems.
 }
 const regular=fiscal.get(openingRealm);
 if(regular)previous={gold:start.gold+regular.balance,food:start.food+regular.foodDelta};
 recordChange('Storage limits and rounding');
 if(g.turn%3===0)resolveRivalCampaigns(g,world);
 if(g.turn%8===0)resolveBorderRaids(g,world);
 // Recruitment is handled once in advanceKingdomSystems.
 if(g.turn%12===0)makeLog(g,`A new year begins: ${g.year}. Courts across the world revise their ambitions.`);
 if(g.turn%8===0){
  const me=g.factions[g.player];if(me){me.prestige+=1;makeLog(g,`The royal council convenes to review the realm's affairs.`);}
 }
 recordChange('Border campaigns');
 advanceKingdomSystems(g,world,fiscal,recordChange);
 recordChange('Realm events');
 tickDeepSystems(g,world);
 recordChange('Estates and succession');
 tickDlcSystems(g,world);
 recordChange('Court events');
 tickCrossroads(g,world);
 tickReignChapters(g);
 recordChange('Innovation and chapters');
 tickHometown(g,world);
 recordChange('Capital projects');
 tickCausalEconomy(g,world,fiscal);
 tickCausalPolitics(g,world);
 recordChange('Markets and politics');
 tickTreatySystem(g,world);
 recordChange('Treaties');
 tickOperationalWarfare(g,world);
 tickUnifiedAiPlanner(g,world,fiscal);
 recordChange('War and rival orders');
 advanceReign(g);
 recordChange('Inner court');
 advanceDeccan(g);
 advanceCourtChapters(g);
 // Reconcile the forecast with all later council, construction and war transactions.
 if(start&&openingRealm===g.player){
  const flow=fiscal.get(openingRealm);
  const closing=g.factions[openingRealm];
  recordChange('Deccan court');
  if(flow)g.monthClose={realm:openingRealm,turn:g.turn,changes,
   gold:{opening:start.gold,regular:flow.balance,other:closing.treasury-start.gold-flow.balance,closing:closing.treasury},
   food:{opening:start.food,regular:flow.foodDelta,other:closing.food-start.food-flow.foodDelta,closing:closing.food}};
 }
 recordTreasury(g);
 return g;
}
const SKILL_KEYS=['diplomacy','martial','stewardship','intrigue','learning'];
const PERS_KEYS=['boldness','compassion','greed','honor','zeal','sociability','diligence'];
function compactPersonForSave(p,realmCivic,playerRealm){
 if(!p||typeof p!=='object')return p;
 const out={};
 const isPlayer=p.realm===playerRealm;
 for(const [k,v] of Object.entries(p)){
  if(v===null||v===undefined||v===false)continue;
  if(k==='_congenitalApplied'||k==='_educationApplied'||k==='dna'||k==='role')continue;
  if((k==='wealth'||k==='prestige'||k==='piety'||k==='influence')&&v===0)continue;
  if(!p.alive&&!isPlayer&&(k==='memories'||k==='personality'||k==='civic'||k==='childhoodFocus'))continue;
  if(p.age>=18&&k==='childhoodFocus')continue;
  if(Array.isArray(v)&&v.length===0)continue;
  if(k==='memories'&&Array.isArray(v)){
   const trimmed=isPlayer?v.slice(-12):[];
   if(trimmed.length)out.memories=trimmed;
   continue;
  }
  if(k==='skills'&&v&&typeof v==='object'&&!Array.isArray(v)){
   out.skills=SKILL_KEYS.map(sk=>v[sk]??0);
   continue;
  }
  if(k==='personality'&&v&&typeof v==='object'&&!Array.isArray(v)){
   if(!isPlayer){
    const def=defaultPersonality(p);
    if(PERS_KEYS.every(pk=>(v[pk]??0)===(def[pk]??0)))continue;
   }
   out.personality=PERS_KEYS.map(pk=>v[pk]??0);
   continue;
  }
  if(k==='civic'&&v&&typeof v==='object'){
   const cOut={};
   for(const [ck,cv] of Object.entries(v)){
    if(cv===null||cv===undefined||(Array.isArray(cv)&&cv.length===0)||(ck==='xp'&&cv===0)||(ck==='stress'&&cv===0)||(ck==='education'&&cv===0)||(ck==='lastFocus'&&cv===-60))continue;
    if(ck==='culture'&&realmCivic?.culture===cv)continue;
    if(ck==='faith'&&!isPlayer&&realmCivic?.faith===cv)continue;
    cOut[ck]=cv;
   }
   if(Object.keys(cOut).length||isPlayer)out.civic=cOut;
   continue;
  }
  out[k]=v;
 }
 return out;
}
const DEFAULT_INDUSTRY_KEYS=['granary','sawmill','mine','loom','smithy','saltery','infirmary','caravan','irrigation','warehouse'];
const DEFAULT_HOLDING_KEYS={castle:['curtain_wall','keep','stables'],city:['guild_hall','trade_port','counting_house'],temple:['scriptorium','hospitium','sanctuary_precinct']};
const DEFAULT_STOCK_KEYS={grain:24,timber:8,ore:8,fiber:8,salt:8,tools:8,cloth:8,provisions:8};
const TECH_SAVE_KEYS=['military_org','construction','agriculture','trade','legal_admin','cultural_dev','naval_tech'];
function compactEconomyProvince(ep,includeOutput=true){
 if(!ep||typeof ep!=='object')return ep;
 const out={};
 for(const [k,v] of Object.entries(ep)){
  if(v===null||v===undefined||k==='homeStorage')continue;
  if(k==='output'&&(!includeOutput||!v||typeof v!=='object'||!Object.keys(v).length))continue;
  if((k==='shortage'||k==='devastation'||k==='tier')&&v===0)continue;
  if(k==='lastRelief'&&v===-12)continue;
  if(k==='stock'&&v&&typeof v==='object'){
   const snz={};
   for(const [sk,sv] of Object.entries(v))if(sv!==DEFAULT_STOCK_KEYS[sk])snz[sk]=sv;
   if(Object.keys(snz).length)out.stock=snz;
   continue;
  }
  if(k==='industries'&&v&&typeof v==='object'){
   const nz={};
   for(const [ik,iv] of Object.entries(v))if(iv)nz[ik]=iv;
   if(Object.keys(nz).length)out.industries=nz;
   continue;
  }
  if(k==='holdings'&&v&&typeof v==='object'){
   const hc={};
   for(const [ht,hd] of Object.entries(v)){
    if(!hd||typeof hd!=='object')continue;
    const bnz={};
    for(const [bk,bv] of Object.entries(hd.buildings||{}))if(bv)bnz[bk]=bv;
    if((hd.level??1)!==1||Object.keys(bnz).length){
     hc[ht]={...(hd.level!==1?{level:hd.level}:{}),...(Object.keys(bnz).length?{buildings:bnz}:{})};
    }
   }
   if(Object.keys(hc).length)out.holdings=hc;
   continue;
  }
  out[k]=v;
 }
 return out;
}
function rehydrateSaveDefaults(o){
 const realmCiv=o.civic?.realms||{};
 for(const p of Object.values(o.politics?.people||{})){
  if(!p||typeof p!=='object')continue;
  p.spouses??=[];p.concubines??=[];p.claims??=[];p.memories??=[];p.congenital??=[];
  p.friends??=[];p.rivals??=[];p.lovers??=[];p.mentors??=[];p.wards??=[];p.grievances??=[];
  p.parents??=[];p.children??=[];
  p.wealth??=0;p.prestige??=0;p.piety??=0;p.influence??=0;
  p.bastard=Boolean(p.bastard);p.legitimized=Boolean(p.legitimized);
  if(p.guardianId===undefined)p.guardianId=null;
  if(Array.isArray(p.skills)){const sk={};SKILL_KEYS.forEach((k,i)=>{sk[k]=p.skills[i]??0;});p.skills=sk;}
  if(Array.isArray(p.personality)){const pr={};PERS_KEYS.forEach((k,i)=>{pr[k]=p.personality[i]??0;});p.personality=pr;}
  else if(!p.personality&&p.id){p.personality=defaultPersonality(p);}
  const origin=realmCiv[p.realm];
  if(origin){
   p.civic??={};
   p.civic.culture??=origin.culture||'Local';
   p.civic.faith??=origin.faith||'Local';
  }
  if(p.civic){p.civic.focus??=null;p.civic.xp??=0;p.civic.perks??=[];p.civic.stress??=0;p.civic.guardian??=null;p.civic.education??=0;if(p.civic.lastFocus===undefined)p.civic.lastFocus=-60;}
 }
 if(o.politics?.dynasties){
  for(const [houseKey,d] of Object.entries(o.politics.dynasties)){
   if(!d||typeof d!=='object')continue;
   d.house??=houseKey;d.founded??=0;d.extinct=Boolean(d.extinct);
   if(d.parentHouse===undefined)d.parentHouse=null;
   d.cadetBranches??=[];d.prestige??=0;
  }
 }
 if(o.identity?.provinceTech){
  for(const [id,t] of Object.entries(o.identity.provinceTech)){
   if(!t||typeof t!=='object')continue;
   if(Array.isArray(t.l)&&Array.isArray(t.p)){
    const levels={},progress={};
    TECH_SAVE_KEYS.forEach((tk,i)=>{levels[tk]=t.l[i]??1;progress[tk]=t.p[i]??0;});
    o.identity.provinceTech[id]={levels,progress};
   }
  }
 }
 if(o.agency?.people){
  for(const ax of Object.values(o.agency.people)){
   if(!ax||typeof ax!=='object')continue;
   ax.goals??={};ax.bonds??={};ax.memories??=[];ax.lastAction??=-120;ax.lastIncome??=-120;ax.influence??=10;
  }
 }
 if(o.feudal?.baronies){
  for(const [bKey,b] of Object.entries(o.feudal.baronies)){
   if(!b||typeof b!=='object')continue;
   if(!b.id)b.id=bKey;
   if(!b.province||!b.kind){
    const parts=bKey.split(':');
    if(parts[0]==='b'&&parts.length>=3){b.province??=parts[1];b.kind??=parts[2];}
   }
   b.wealth??=0;b.tax??=1;b.levy??=1;b.level??=1;
  }
 }
 if(o.economy?.provinces){
  for(const ep of Object.values(o.economy.provinces)){
   if(!ep||typeof ep!=='object')continue;
   ep.shortage??=0;ep.devastation??=0;ep.tier??=0;ep.lastRelief??=-12;ep.output??={};
   ep.industries??={};
   for(const ik of DEFAULT_INDUSTRY_KEYS)ep.industries[ik]??=0;
   ep.stock??={};
   for(const [sk,dv] of Object.entries(DEFAULT_STOCK_KEYS))ep.stock[sk]??=dv;
   ep.holdings??={};
   for(const [ht,bks] of Object.entries(DEFAULT_HOLDING_KEYS)){
    ep.holdings[ht]??={level:1,buildings:{}};
    ep.holdings[ht].level??=1;
    ep.holdings[ht].buildings??={};
    for(const bk of bks)ep.holdings[ht].buildings[bk]??=0;
   }
  }
 }
}
import {packReplay,unpackReplay} from './replay-tables.js';
export function snapshot(g){
 // A parsed export can be re-saved or converted to the legacy format.
 if(g?.replayLayouts){
  g=unpackReplay({...g});
  if(g.replayVersion===1 && g.replayNames)return JSON.stringify(packReplay(g));
 }
 // Compact legacy saves omit AI plans, court funds and small bonds.
 if(g?.replayVersion===1)return JSON.stringify(packReplay({...g,replayNames:snapshotNames(g)}));
 if(!g||typeof g!=='object')return JSON.stringify(g);
 const shallow={...g};
 const realmCiv=g.civic?.realms||{};
 if(g.politics?.people){
  const people={};
  for(const [id,p] of Object.entries(g.politics.people))people[id]=compactPersonForSave(p,realmCiv[p?.realm],g.player);
  const dynasties={};
  for(const [hk,dv] of Object.entries(g.politics.dynasties||{})){
   if(!dv||typeof dv!=='object')continue;
   const dc={};
   if(dv.realm)dc.realm=dv.realm;
   if(dv.founded)dc.founded=dv.founded;
   if(dv.extinct)dc.extinct=true;
   if(dv.extinctTurn!==undefined)dc.extinctTurn=dv.extinctTurn;
   if(dv.parentHouse)dc.parentHouse=dv.parentHouse;
   if(Array.isArray(dv.cadetBranches)&&dv.cadetBranches.length)dc.cadetBranches=dv.cadetBranches;
   if(dv.prestige)dc.prestige=dv.prestige;
   dynasties[hk]=dc;
  }
  shallow.politics={...g.politics,people,dynasties};
 }
 if(g.identity?.provinceTech){
  const pTech={};
  for(const [id,t] of Object.entries(g.identity.provinceTech)){
   if(!t?.levels||!t?.progress){pTech[id]=t;continue;}
   pTech[id]={l:TECH_SAVE_KEYS.map(tk=>t.levels[tk]??1),p:TECH_SAVE_KEYS.map(tk=>t.progress[tk]??0)};
  }
  shallow.identity={...g.identity,provinceTech:pTech};
 }
 if(g.reignChapters?.active){
  const activeCopy={};
  for(const [rk,rv] of Object.entries(g.reignChapters.active)){
   activeCopy[rk]={...rv,objectives:(rv.objectives||[]).map(obj=>({id:obj.id,completed:obj.completed,completedTurn:obj.completedTurn,claimed:obj.claimed}))};
  }
  shallow.reignChapters={...g.reignChapters,active:activeCopy};
 }
 if(g.agency?.people){
  const aPeople={};
  for(const [id,ax] of Object.entries(g.agency.people)){
   const pers=g.politics?.people?.[id];
   if(!pers||!pers.alive)continue;
   const isPlayer=pers.realm===g.player;
   const compacted={};
   if(Number.isFinite(ax.influence)&&ax.influence!==10)compacted.influence=ax.influence;
   if(isPlayer&&ax.agenda)compacted.agenda=ax.agenda;
   if(Number.isFinite(ax.lastAction)&&ax.lastAction>-120)compacted.lastAction=ax.lastAction;
   if(Number.isFinite(ax.lastIncome)&&ax.lastIncome>-120)compacted.lastIncome=ax.lastIncome;
   if(ax.goal&&(isPlayer||ax.goal.progress>0))compacted.goal=ax.goal;
   if(ax.conspiracy)compacted.conspiracy=ax.conspiracy;
   if(ax.compact)compacted.compact=ax.compact;
   if(ax.intention)compacted.intention=ax.intention;
   if(ax.ambition)compacted.ambition=ax.ambition;
   if(ax.careerArc)compacted.careerArc=ax.careerArc;
   if(ax.profile)compacted.profile=ax.profile;
   if(Array.isArray(ax.petitionMemory)&&ax.petitionMemory.length)compacted.petitionMemory=ax.petitionMemory.slice(0,6);
   if(ax.inheritedStanding)compacted.inheritedStanding=ax.inheritedStanding;
   if(ax.chosenGoal)compacted.chosenGoal=ax.chosenGoal;
   if(Number.isFinite(ax.lastAid))compacted.lastAid=ax.lastAid;
   if(Number.isFinite(ax.lastPatronage))compacted.lastPatronage=ax.lastPatronage;
   if(ax.goals&&Object.keys(ax.goals).length)compacted.goals=ax.goals;
   if(ax.bonds){
    const bEntries=Object.entries(ax.bonds).filter(([,bv])=>bv&&(isPlayer?(bv.trust||bv.grievance):(Math.abs(bv.trust||0)>=10||(bv.grievance||0)>=10)));
    if(bEntries.length)compacted.bonds=Object.fromEntries(isPlayer?bEntries:bEntries.slice(0,2));
   }
   if(isPlayer&&Array.isArray(ax.memories)&&ax.memories.length)compacted.memories=ax.memories.slice(0,8);
   if(Object.keys(compacted).length)aPeople[id]=compacted;
  }
  shallow.agency={...g.agency,people:aPeople,history:(g.agency.history||[]).slice(0,60)};
 }
 if(g.chronicles?.relationships){
  const rels={};
  const ppl=g.politics?.people||{};
  for(const [rk,rv] of Object.entries(g.chronicles.relationships)){
   if(!rv||!ppl[rv.a]?.alive||!ppl[rv.b]?.alive)continue;
   // Even small scores can decide a close election. Keep both opinions and active cooldowns.
   if(!rv.opinion&&!rv.reverseOpinion&&g.turn-(rv.last??-120)>=12)continue;
   rels[rk]=rv;
  }
  shallow.chronicles={...g.chronicles,relationships:rels,history:(g.chronicles.history||[]).slice(0,90)};
 }
 if(g.vassalCourts?.courts){
  const vCourts={};
  for(const [vid,vc] of Object.entries(g.vassalCourts.courts)){
   if(!vc||(vc.realm!==g.player&&vc.lastInvestment===-120&&vc.lastPetition===-120))continue;
   vCourts[vid]=vc;
  }
  shallow.vassalCourts={...g.vassalCourts,courts:vCourts,guarantees:g.vassalCourts.guarantees||{},consequences:(g.vassalCourts.consequences||[]).slice(0,60),history:(g.vassalCourts.history||[]).slice(0,60)};
 }
 if(g.feudal){
  const feudalCopy={...g.feudal};
  delete feudalCopy.titles;
  if(g.feudal.baronies){
   const baronies={};
   for(const [id,b] of Object.entries(g.feudal.baronies)){
    if(!b||typeof b!=='object'){baronies[id]=b;continue;}
    const bc={...b};
    if(bc.wealth===0)delete bc.wealth;
    if(bc.tax===1)delete bc.tax;
    if(bc.levy===1)delete bc.levy;
    if(bc.level===1)delete bc.level;
    if(bc.parent==='c:'+bc.province)delete bc.parent;
    if(bc.deFactoLiege==='c:'+bc.province)delete bc.deFactoLiege;
    if(bc.holdingType===bc.kind)delete bc.holdingType;
    delete bc.id;delete bc.province;delete bc.kind;
    baronies[id]=bc;
   }
   feudalCopy.baronies=baronies;
  }
  shallow.feudal=feudalCopy;
 }
 if(g.economy?.provinces){
  const eProvs={};
  for(const [id,ep] of Object.entries(g.economy.provinces))eProvs[id]=compactEconomyProvince(ep,g.provinces?.[id]?.owner===g.player);
  shallow.economy={...g.economy,provinces:eProvs};
 }
 if(g.operationalWar){
  shallow.operationalWar={version:g.operationalWar.version||1,lastTick:g.operationalWar.lastTick??-1,ae:g.operationalWar.ae||{},coalitions:g.operationalWar.coalitions||{}};
 }
 if(g.aiPlanner){
  shallow.aiPlanner={version:g.aiPlanner.version||1,lastTick:g.aiPlanner.lastTick??-1,plans:{}};
 }
 if(g.causalEconomy?.realms){
  const cRealms={};
  for(const [rid,cr] of Object.entries(g.causalEconomy.realms)){
   if(!cr)continue;
   cRealms[rid]=rid===g.player?cr:{...cr,history:(cr.history||[]).slice(-4)};
  }
  shallow.causalEconomy={...g.causalEconomy,realms:cRealms};
 }
 return JSON.stringify(shallow);
}
export function restoreGame(text,world){
 const o=unpackReplay(JSON.parse(text));if(o.version!==1||!o.factions?.[o.player]||o.player==='independent'||!o.provinces||!o.armies)throw Error('Invalid or incompatible save file');
 if((o.mapVersion||'legacy')!==(world.meta?.mapVersion||'legacy')||Object.keys(o.provinces).length!==world.provinces.length||world.provinces.some(p=>!o.provinces[p.id]))throw Error('Map version mismatch');
 if(o.replayVersion===1){
  if(!validCampaignSeed(o.campaignSeed)||!validCampaignSeed(o.seed)||!validCampaignSeed(o.courtSeed)||
     !o.politics?.realms?.[o.player]||!o.kingdom||!o.agency?.people||!o.feudal?.titles||!o.replayNames)
   throw Error('Incomplete replay save');
  restoreNames(o,o.replayNames);
  delete o.replayNames;
  return o;
 }
 for(const f of Object.values(o.factions)){if(!f||typeof f!=='object')continue;f.treasury=Number.isFinite(f.treasury)?f.treasury:0;f.food=Number.isFinite(f.food)?clamp(f.food,-1000,50000):0;f.stability=Number.isFinite(f.stability)?clamp(f.stability,0,100):50;f.legitimacy=Number.isFinite(f.legitimacy)?clamp(f.legitimacy,0,100):50;f.prestige=Number.isFinite(f.prestige)?Math.max(0,f.prestige):0;}
 for(const p of Object.values(o.provinces)){if(!p||typeof p!=='object')continue;p.population=Number.isFinite(p.population)?clamp(p.population,1,2000):10;p.development=Number.isFinite(p.development)?clamp(p.development,0,30):1;p.unrest=Number.isFinite(p.unrest)?clamp(p.unrest,0,100):0;p.buildings??={farm:0,market:0,barracks:0,fort:0};}
 for(const a of Object.values(o.armies)){if(!a||typeof a!=='object')continue;for(const k of ['infantry','archers','cavalry'])a[k]=Number.isFinite(a[k])?Math.max(0,Math.round(a[k])):0;a.morale=Number.isFinite(a.morale)?clamp(a.morale,0,100):75;a.experience=Number.isFinite(a.experience)?clamp(a.experience,0,1):0;}
 rehydrateSaveDefaults(o);
 initializeKingdomSystems(o,world);
 syncTitles(o);
 initDeepSystems(o,world);
 initDlcSystems(o,world);
 initCrossroads(o,world);
 initReignChapters(o);
 initCausalEconomy(o,world);
 initCausalPolitics(o,world);
 initTreatySystem(o);
 initAiPlanner(o);
 initCausalChronicle(o);
 initSuccessionPipeline(o);
 initOperationalWarfare(o);
 initGreatPowerFlavor(o);
 initNarrativeDrama(o);
 reconcilePoliticalHoldings(o);reconcileCareer(o);
 advanceReign(o,true);
 return o;
}
