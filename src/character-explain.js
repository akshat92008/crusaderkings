// Explainable character dossier read-model (CK3-grade transparency).
// Answers all 8 player questions from live simulation state with zero side effects.

import {
 evaluateCharacterProfile,
 CAREER_ARC_STAGES,
 careerArcLabel,
 careerArcNextStep,
 VASSAL_AMBITIONS
} from './character-decisions.js';
import {pendingVassalPetitions,petitionTerms,estateGuarantees,vassalCourt} from './vassal-courts.js';
import {councilVotes,ACTIVE_FACTION_STATUSES} from './political-conflict.js';
import {claimantSupport} from './claimant-support.js';
import {personalOpinion} from './opinions.js';
import {vassalOpinionBreakdown} from './chronicle-systems.js';
import {activeCompact} from './household-plans.js';
import {houseAlliance} from './house-strategy.js';
import {feudStrength} from './family-legacies.js';
import {backsLeader} from './estate-blocs.js';
import {authorityLevel,AUTHORITY,politicalEstates} from './realm-authority.js';
import {controller} from './campaign-war.js';
import {isImprisoned,claimantCandidates} from './feudal-systems.js';
import {characterInfluence,characterAgeStage,deriveSocialRole} from './character-agency.js';
import {hookStrength,hookTier,SECRETS,knownSecrets} from './intrigue-systems.js';
import {faithPoliticalImpact} from './faith-institutions.js';
import {VASSAL_CONTRACT_CLAUSES,feudalHierarchy} from './feudal-obligations.js';
import {SOCIETIES} from './ck2-deep-systems.js';
import {characterBonds} from './emergent-content.js';
import {capitalDistrictStewards} from './hometown.js';
import {personalCreditorView} from './causal-economy.js';
import {commanderDevotionView} from './military-systems.js';
import {sovereignEpithet} from './narrative-drama.js';

const num=n=>Number.isFinite(n)?n:0;
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const live=(g,id)=>g.politics?.people?.[id];

const STAGE_INDEX=Object.fromEntries(CAREER_ARC_STAGES.map((s,i)=>[s.id,i]));

function stanceFromScore(score){
 if(score>=55)return {label:'Devoted',tone:'pos'};
 if(score>=25)return {label:'Loyal',tone:'pos'};
 if(score>=5)return {label:'Warm',tone:'pos'};
 if(score>-15)return {label:'Wary',tone:'neutral'};
 if(score>-45)return {label:'Resentful',tone:'warn'};
 return {label:'Hostile',tone:'neg'};
}

function intentionLabel(plan,g){
 if(!plan)return null;
 const targetPerson=plan.target?live(g,plan.target):null;
 const targetProv=plan.target&&g.provinces?.[plan.target]?plan.target:null;
 switch(plan.kind){
  case 'save':return 'Accumulating personal gold ('+(plan.reason||'reserves')+')';
  case 'invest':return 'Investing personal gold into '+(targetProv||'an estate')+' ('+(plan.reason||'estate development')+')';
  case 'aid':return 'Sending aid to support '+(targetPerson?.name||'the crown');
  case 'compact':return 'Seeking a 5-year political compact with '+(targetPerson?.name||'a court ally');
  case 'marriage_match':return 'Arranging a strategic marriage with '+(targetPerson?.name||'a noble house');
  case 'study':return 'Training personal skills ('+(plan.reason||'self-improvement')+')';
  case 'drill_retinue':return 'Drilling private estate retainers in '+(targetProv||'their estate');
  case 'patronage_gift':return 'Endowing local shrines and religious patrons';
  case 'back_claimant':return 'Organizing opposition behind a rival claimant';
  default:return plan.reason||plan.kind;
 }
}

export function explainCharacter(g,id,world=null){
 const p=live(g,id);
 if(!p)return null;
 const r=p.realm;
 const realmObj=g.politics?.realms?.[r];
 const faction=g.factions?.[r];
 const rulerId=realmObj?.ruler;
 const ruler=rulerId?live(g,rulerId):null;
 const isRuler=Boolean(ruler&&ruler.id===p.id);
 const ag=g.agency?.people?.[p.id]||{};

 const provName=pid=>world?.provinces?.find(x=>x.id===pid)?.name||pid;

 // Holdings & estates
 const holdings=[];
 let estateGold=0,totalRetinue=0;
 for(const [pid,h] of Object.entries(g.politics?.holdings||{})){
  if(h.realm===r&&h.lord===p.id&&g.provinces?.[pid]?.owner===r){
   const ret=g.estateConflicts?.retinues?.[pid];
   const troops=ret?.lord===p.id?Math.max(0,Math.floor(ret.troops||0)):0;
   totalRetinue+=troops;
   estateGold+=Math.max(0,Math.floor(num(h.wealth)));
   const contracts=Object.entries(h.contracts||{}).filter(([ck,v])=>v&&VASSAL_CONTRACT_CLAUSES[ck]).map(([ck])=>VASSAL_CONTRACT_CLAUSES[ck].name);
   holdings.push({
    id:pid,
    name:provName(pid),
    loyalty:Math.round(num(h.loyalty)),
    tax:num(h.tax),
    autonomy:num(h.autonomy),
    wealth:Math.floor(num(h.wealth)),
    unrest:Math.round(num(g.provinces?.[pid]?.unrest)),
    controlled:controller(g,pid)===r,
    retinue:troops,
    contracts
   });
  }
 }
 const rawHoldingPairs=holdings.map(h=>[h.id,g.politics.holdings[h.id]]);
 const est=realmObj?politicalEstates(g,r):{byLord:{}};
 const estRow=est.byLord?.[p.id]||null;
 const hier=realmObj?feudalHierarchy(g,r):null;
 const lordHier=hier?.byLord?.[p.id]||null;
 const feudalTier=isRuler?'Crown Sovereign':!holdings.length?(lordHier?.baronies?.length?'Subordinate Baron':'Unlanded Courtier'):lordHier?.liege&&lordHier.liege!==rulerId?'Sub-Vassal':'Direct Magnate';
 const allContracts=[...new Set(holdings.flatMap(h=>h.contracts||[]))];
 const socMem=g.deepSystems?.societies?.memberships?.[p.id]||null;
 const socDef=socMem?SOCIETIES[socMem.societyId]:null;
 const society=socMem&&socDef?{
  id:socDef.id,
  name:socDef.name,
  rank:socMem.rank||1,
  rankName:socDef.ranks[(socMem.rank||1)-1]||socDef.ranks[0],
  devotion:Math.round(socMem.devotion||0)
 }:null;
 const bonds=characterBonds(g,p.id);

 // Council seats, court offices, commanded armies
 const councilRoles=Object.entries(realmObj?.council||{}).filter(([,cid])=>cid===p.id).map(([role])=>role);
 const courtOffices=Object.entries(g.royalCourt?.realms?.[r]?.offices||{}).filter(([,o])=>o?.person===p.id).map(([role])=>role);
 const armies=Object.entries(g.military?.armies||{}).filter(([aid,m])=>m?.commander===p.id&&g.armies?.[aid]).map(([aid])=>{
  const a=g.armies[aid];
  const dev=commanderDevotionView(g,aid);
  return {
   id:aid,
   province:a.province,
   provinceName:provName(a.province),
   troops:(a.infantry||0)+(a.archers||0)+(a.cavalry||0),
   devotion:dev.devotion,
   victories:dev.victories,
   duelsWon:dev.duelsWon,
   loyaltyRisk:dev.loyaltyRisk,
   triumphActive:dev.triumphActive
  };
 });
 const capStewards=g.hometown?.realms?.[r]?capitalDistrictStewards(g,world,r):null;
 const capitalDistricts=(capStewards?.districts||[]).filter(d=>d.patronId===p.id).map(d=>({
  key:d.key,
  label:d.label,
  level:d.level,
  blocLabel:d.blocLabel,
  hasUncompLoss:d.hasUncompLoss,
  wealthLost:d.siegeLoss?.wealthLost||0
 }));
 const credInfo=personalCreditorView(g,r);
 const creditorRole=credInfo?.creditorId===p.id?{
  owedDebt:credInfo.owedDebt,
  creditFrozen:credInfo.creditFrozen,
  freezeReason:credInfo.freezeReason,
  claimantFundingRisk:credInfo.claimantFundingRisk,
  politicalDemand:credInfo.politicalDemand
 }:null;
 const claims=claimantCandidates(g,r).filter(c=>c.person===p.id).map(c=>({
  titleId:c.titleId||'k:'+r,
  strength:c.strength||'weak'
 }));

 // Profile & lifetime career arc
 const profile=p.alive?evaluateCharacterProfile(g,p,{holdings:rawHoldingPairs}):null;
 const arc=ag.careerArc||null;
 const stageIdx=arc&&arc.stage in STAGE_INDEX?STAGE_INDEX[arc.stage]:0;
 const ageStage=characterAgeStage(p.age);
 const role=p.role||deriveSocialRole(g,p);
 const imprisoned=isImprisoned(g,p.id);

 // 1. WHO THEY ARE
 const roleTags=[];
 if(isRuler)roleTags.push('Sovereign');
 if(councilRoles.length)roleTags.push(...councilRoles.map(x=>x.charAt(0).toUpperCase()+x.slice(1)));
 if(courtOffices.length)roleTags.push(...courtOffices.map(x=>x.charAt(0).toUpperCase()+x.slice(1)));
 if(estRow?.powerful)roleTags.push('Powerful Vassal');
 else if(holdings.length)roleTags.push('Landed Lord');
 if(capitalDistricts.length)roleTags.push('District Patron');
 if(creditorRole)roleTags.push('Lead Financier');
 if(armies.length)roleTags.push('Field Commander');
 if(claims.length)roleTags.push('Throne Claimant');
 if(imprisoned)roleTags.push('Imprisoned');
 if(!roleTags.length)roleTags.push(role.charAt(0).toUpperCase()+role.slice(1));

 const epithet=sovereignEpithet(g,p.id,r);
 const narrativeChronicle=(g.narrativeDrama?.realms?.[r]?.chronicle||[])
  .filter(e=>e.rulerId===p.id||e.actorId===p.id)
  .slice(0,5);
 const dynastyScars=(g.narrativeDrama?.realms?.[r]?.scars||[])
  .filter(sc=>sc.rulerId===p.id||isRuler)
  .slice(0,4);
 const houseText=p.house?(/^House\b/i.test(p.house)?p.house:'House '+p.house):'the Court';
 const identity={
  id:p.id,
  name:p.name,
  epithet:epithet?.title||null,
  epithetDesc:epithet?.desc||null,
  house:p.house||'Unlanded',
  realm:r,
  realmName:faction?.name||r,
  age:p.age,
  ageStage:ageStage.label,
  alive:Boolean(p.alive),
  imprisoned,
  isRuler,
  role,
  archetype:profile?.archetype||ag.profile?.archetype||(isRuler?'Ruling Sovereign':'Court Figure'),
  tags:roleTags,
  influence:characterInfluence(g,p.id),
  summary:`${p.name}${epithet?.title?' '+epithet.title:''} of ${houseText} (${p.age}y, ${profile?.archetype||role}) in ${faction?.name||r}.`
 };

 // 2. WHAT THEY WANT
 const primaryId=profile?.primary||ag.profile?.primary||'protect_family';
 const secondaryId=profile?.secondary||ag.profile?.secondary||null;
 const courtRecord=vassalCourt(g,p.id);
 const wants={
  primaryId,
  primaryLabel:profile?.primaryLabel||VASSAL_AMBITIONS[primaryId]?.label||'Protect family',
  primarySummary:VASSAL_AMBITIONS[primaryId]?.summary||'',
  secondaryLabel:secondaryId?(VASSAL_AMBITIONS[secondaryId]?.label||secondaryId):null,
  reasons:profile?.reasons||ag.profile?.reasons||[],
  courtAgenda:courtRecord?.agenda||ag.agenda||null,
  careerArc:arc?{
   stage:arc.stage,
   stageIndex:stageIdx,
   totalStages:CAREER_ARC_STAGES.length,
   stageLabel:careerArcLabel(arc.stage),
   nextStep:careerArcNextStep(arc.stage),
   path:arc.path||'rising',
   milestones:(arc.milestones||[]).slice(0,4)
  }:null,
  inheritedStanding:ag.inheritedStanding||null
 };

 // 3. WHY THEY LIKE OR DISLIKE THE RULER
 const stanceFactors=[];
 let rulerTotal=0,reverseTotal=0;
 if(ruler&&!isRuler){
  const directOp=personalOpinion(g,p.id,ruler.id);
  reverseTotal=personalOpinion(g,ruler.id,p.id);
  const breakdown=holdings.length?vassalOpinionBreakdown(g,r,p.id):null;
  if(breakdown){
   rulerTotal=breakdown.total;
   for(const it of breakdown.items||[]){
    stanceFactors.push({label:it.label,delta:Math.round(it.delta),category:it.type||'estate'});
   }
  }else{
   rulerTotal=directOp;
   if(directOp)stanceFactors.push({label:'Personal regard for sovereign',delta:directOp,category:'personal'});
  }
  const rulerGr=(p.grievances||[]).filter(gr=>gr.against===ruler.id);
  for(const gr of rulerGr.slice(0,2)){
   if(!stanceFactors.some(f=>f.label.toLowerCase().includes(gr.reason.toLowerCase()))){
    stanceFactors.push({label:'Grievance: '+gr.reason,delta:-Math.round(num(gr.severity)/2),category:'grievance'});
   }
  }
  const feud=feudStrength(g,p,ruler);
  if(feud>0)stanceFactors.push({label:'House feud with '+ruler.house,delta:-Math.ceil(feud/2),category:'feud'});
  const activeDeals=estateGuarantees(g,r).filter(d=>d.lord===p.id);
  if(activeDeals.length)stanceFactors.push({label:'Active crown charter ('+activeDeals.map(d=>d.kind).join(', ')+')',delta:10,category:'charter'});
  for(const pm of (ag.petitionMemory||[]).slice(0,2)){
   if(g.turn-pm.turn<=60){
    stanceFactors.push({
     label:(pm.choice==='accept'?'Granted ':'Refused ')+pm.kind+' petition',
     delta:pm.delta,
     category:'petition'
    });
   }
  }
  if(activeCompact(g,p.id,ruler.id))stanceFactors.push({label:'Household compact with ruler',delta:12,category:'alliance'});
  if(houseAlliance(g,p,ruler))stanceFactors.push({label:'Marriage alliance with royal house',delta:10,category:'alliance'});
  const faithImpact=faithPoliticalImpact(g,r);
  if(faithImpact){
   const devout=p.traits?.includes('zealous')||role==='clergy';
   if(faithImpact.excommunicated&&p.civic?.faith===faithImpact.faith){
    stanceFactors.push({label:'Sovereign is excommunicated',delta:devout?-24:-12,category:'faith'});
   }else if(faithImpact.heresySharePct>=25&&devout){
    stanceFactors.push({label:`Unchecked heresy (${faithImpact.heresySharePct}% of realm)`,delta:-10,category:'faith'});
   }else if(faithImpact.crowned&&devout){
    stanceFactors.push({label:'Sacred royal coronation',delta:8,category:'faith'});
   }
   if(p.civic?.faith&&faithImpact.faith&&p.civic.faith!==faithImpact.faith){
    stanceFactors.push({label:`Different faith (${p.civic.faith})`,delta:devout?-14:-6,category:'faith'});
   }
  }
  stanceFactors.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.label.localeCompare(b.label));
 }
 const stanceMeta=isRuler?{label:'Sovereign',tone:'pos'}:stanceFromScore(rulerTotal);
 const rulerStance={
  isRuler,
  rulerId:ruler?.id||null,
  rulerName:ruler?.name||null,
  total:Math.round(rulerTotal),
  reverseTotal:Math.round(reverseTotal),
  label:stanceMeta.label,
  tone:stanceMeta.tone,
  factors:stanceFactors.slice(0,7)
 };

 // 4. WHO SUPPORTS THEM
 const supportersList=[];
 const seenSup=new Set();
 const pushSup=(personId,relation,detail='')=>{
  if(!personId||personId===p.id||seenSup.has(personId))return;
  const q=live(g,personId);
  if(!q?.alive)return;
  seenSup.add(personId);
  supportersList.push({id:q.id,name:q.name,house:q.house,relation,detail});
 };
 // Political bloc backers
 const ownBloc=g.vassalCourts?.blocs?.[p.id];
 if(ownBloc&&ownBloc.until>g.turn){
  for(const mid of ownBloc.members||[]){
   const q=live(g,mid);
   if(q?.alive&&backsLeader(g,q,p))pushSup(mid,'Petition bloc backer',ownBloc.kind+' bloc');
  }
 }
 // Household compact
 if(ag.compact?.partner&&activeCompact(g,p.id,ag.compact.partner)){
  pushSup(ag.compact.partner,'Household compact',(ag.compact.until-g.turn)+' months left');
 }
 // Close friends & spouse
 if(p.spouse&&live(g,p.spouse)?.alive)pushSup(p.spouse,'Spouse','Household partner');
 for(const fid of p.friends||[])pushSup(fid,'Close friend','Opinion '+personalOpinion(g,fid,p.id));
 // Allied houses in same realm
 const alliedHouses=new Set();
 for(const q of Object.values(g.politics?.people||{})){
  if(!q?.alive||q.id===p.id||q.realm!==r)continue;
  if(q.house&&p.house&&q.house!==p.house&&houseAlliance(g,p,q)){
   alliedHouses.add(q.house);
   if(supportersList.length<8)pushSup(q.id,'Marriage ally','House '+q.house);
  }
 }
 // Active faction allies
 const myFactions=Object.values(g.conflict?.factions||{}).filter(fx=>
  fx.realm===r&&ACTIVE_FACTION_STATUSES.includes(fx.status)&&
  (fx.leader===p.id||(fx.memberLords||[]).includes(p.id)||holdings.some(h=>(fx.members||[]).includes(h.id)))
 );
 for(const fx of myFactions){
  for(const lid of fx.memberLords||[]){
   if(lid!==p.id)pushSup(lid,'Faction ally',fx.kind+' faction');
  }
 }

 const supporters={
  count:supportersList.length,
  alliedHouses:[...alliedHouses],
  members:supportersList.slice(0,8),
  blocSize:ownBloc&&ownBloc.until>g.turn?ownBloc.members.length:0
 };

 // 5. WHAT THEY OWN
 const possessions={
  personalGold:Math.floor(num(p.wealth)),
  estateGold,
  prestige:Math.floor(num(p.prestige)),
  piety:Math.floor(num(p.piety)),
  holdings,
  totalRetinue,
  estatePowerShare:estRow?Math.round((estRow.share||0)*100):0,
  councilRoles,
  courtOffices,
  armies,
  claims
 };

 // 6. WHAT THEY FEAR
 const fears=[];
 if(imprisoned)fears.push({label:'Imprisonment',detail:'Currently held captive; stripped of political agency.'});
 const stressVal=Math.round(p.stress??num(p.civic?.stress)*3);
 if(stressVal>=100)fears.push({label:'Mental break ('+stressVal+'/300 stress)',detail:'Severe emotional strain threatens erratic coping or breakdown.'});
 const healthSev=num(g.living?.health?.[p.id]?.severity);
 if(healthSev>=40)fears.push({label:'Failing health ('+healthSev+'/100)',detail:'Illness or injury limits vigor and risks early succession.'});
 // Rivals & feuds
 for(const rid of (p.rivals||[]).slice(0,2)){
  const rv=live(g,rid);
  if(rv?.alive){
   const fs=feudStrength(g,p,rv);
   fears.push({label:'Rivalry with '+rv.name,detail:fs?`Active house feud (${fs} intensity)`:'Deep personal enmity at court.'});
  }
 }
 // Active estate disputes threatening their land
 for(const ec of Object.values(g.estateConflicts?.claims||{})){
  if(ec.realm===r&&['petition','feud'].includes(ec.status)&&ec.defender===p.id){
   fears.push({label:'Claim on '+provName(ec.target),detail:(live(g,ec.claimant)?.name||'A rival lord')+' contests this estate.'});
  }
 }
 // Crown centralization / taxation / reversion
 const auth=authorityLevel(g,r);
 if(!isRuler&&holdings.length){
  if(auth>=2)fears.push({label:AUTHORITY[auth]?.name||'High Crown Authority',detail:'Central decrees curb noble autonomy and estate expansion.'});
  if(holdings.some(h=>h.tax>=2))fears.push({label:'Heavy crown taxation',detail:'High tax tier drains local estate reserves.'});
  if(holdings.some(h=>g.politics.holdings[h.id]?.successionLaw==='reversion'))fears.push({label:'Crown reversion charter',detail:'Estate reverts to the crown on death unless reformed.'});
  if(holdings.some(h=>h.unrest>=40))fears.push({label:'Provincial unrest',detail:'Local revolt threatens estate wealth and tax yield.'});
 }
 // For rulers: active factions or claimants
 if(isRuler){
  const activeFx=Object.values(g.conflict?.factions||{}).filter(fx=>fx.realm===r&&ACTIVE_FACTION_STATUSES.includes(fx.status));
  if(activeFx.length)fears.push({label:activeFx.length+' active court faction(s)',detail:activeFx.slice(0,2).map(fx=>`${fx.kind} (${Math.round(fx.pressure||0)}% pressure)`).join(', ')});
  if(num(faction?.legitimacy)<45)fears.push({label:'Weak legitimacy ('+Math.round(num(faction.legitimacy))+')',detail:'Low legitimacy emboldens claimants and council blocks.'});
 }
 // Dynasty continuity
 const livingChildren=(p.children||[]).filter(cid=>live(g,cid)?.alive);
 if(!livingChildren.length&&p.age>=32&&holdings.length){
  fears.push({label:'Unsecured inheritance',detail:'No living child to inherit house lands and political standing.'});
 }
 // Discovered plots targeting them
 for(const pl of Object.values(g.intrigue?.plots||{})){
  if(pl.status==='active'&&pl.target===p.id&&pl.discoveredAt!==undefined){
   fears.push({label:'Exposed plot ('+pl.kind+')',detail:'An active conspiracy has been uncovered targeting '+p.name+'.'});
  }
 }
 // Crown hooks & known secrets targeting this character
 const activeHookRaw=!isRuler?g.intrigue?.hooks?.[r+':'+p.id]:null;
 const activeHookStr=!isRuler?hookStrength(g,r,p.id):0;
 const knownSec=!isRuler?(knownSecrets(g,r).find(s=>s.person===p.id)||null):null;
 const pendingPet=pendingVassalPetitions(g,r).find(x=>x.person===p.id)||null;
 const hookSecObj=activeHookRaw?.secret?g.intrigue?.secrets?.[activeHookRaw.secret]:null;
 const hookKind=hookSecObj?.kind||activeHookRaw?.kind||'leverage';
 const hookStatus={
  strength:activeHookStr,
  tier:activeHookStr?hookTier(activeHookRaw):null,
  monthsLeft:activeHookStr?Math.max(0,(activeHookRaw.expires||0)-g.turn):0,
  secretKind:activeHookStr?hookKind:null,
  secretName:activeHookStr?(SECRETS[hookKind]?.name||'Political leverage'):null,
  hasPendingPetition:Boolean(pendingPet),
  knownSecret:knownSec?{id:knownSec.id,kind:knownSec.kind,name:SECRETS[knownSec.kind]?.name||knownSec.kind,severity:SECRETS[knownSec.kind]?.severity||1}:null
 };
 if(hookStatus.strength>0){
  fears.unshift({
   label:`Crown holds ${hookStatus.tier==='strong'?'Strong':'Weak'} Hook (${hookStatus.monthsLeft}m)`,
   detail:`Leveraged via ${hookStatus.secretName.toLowerCase()} — vulnerable to royal coercion.`
  });
 }else if(hookStatus.knownSecret){
  fears.push({
   label:`Known secret: ${hookStatus.knownSecret.name}`,
   detail:'The Crown knows this secret and can blackmail for a hook or expose it.'
  });
 }
 if(!fears.length)fears.push({label:'Loss of court standing',detail:'Guards family honor and estate privileges against rivals.'});

 // 7. WHAT THEY ARE PLANNING
 const pendingTerms=pendingPet?petitionTerms(g,pendingPet):null;
 const planItems=[];
 if(pendingPet&&pendingTerms){
  planItems.push({
   kind:'petition',
   label:'Pressing petition: '+pendingTerms.demand,
   detail:`In ${provName(pendingPet.province)} (${Math.max(0,pendingPet.deadline-g.turn)}m left) · ${pendingTerms.backers.length} backer(s).`
  });
 }
 if(ag.conspiracy){
  const cTarget=live(g,ag.conspiracy.target);
  planItems.push({
   kind:'conspiracy',
   label:'Court conspiracy ('+ag.conspiracy.stage.replace(/_/g,' ')+')',
   detail:`Targeting ${cTarget?.name||'the crown'} with ${(ag.conspiracy.allies||[]).length} conspirator(s).`
  });
 }
 for(const fx of myFactions.slice(0,2)){
  planItems.push({
   kind:'faction',
   label:(fx.leader===p.id?'Leading ':'Backing ')+fx.kind+' faction',
   detail:`Status: ${fx.status} · Pressure ${Math.round(fx.pressure||0)}/100.`
  });
 }
 const intentText=intentionLabel(ag.intention,g);
 if(intentText){
  planItems.push({
   kind:'household',
   label:intentText,
   detail:ag.intention?.reason?'Household priority':'Autonomous household plan'
  });
 }
 if(arc){
  planItems.push({
   kind:'arc',
   label:'Lifetime goal: '+careerArcLabel(arc.stage),
   detail:careerArcNextStep(arc.stage)
  });
 }
 const currentPlans={
  pendingPetition:pendingPet?{id:pendingPet.id,kind:pendingPet.kind,demand:pendingTerms.demand,province:provName(pendingPet.province),backers:pendingTerms.backers.length,factionRisk:pendingTerms.factionRisk}:null,
  conspiracy:ag.conspiracy||null,
  factions:myFactions.map(fx=>({id:fx.id,kind:fx.kind,status:fx.status,pressure:Math.round(fx.pressure||0)})),
  householdIntention:ag.intention||null,
  items:planItems.slice(0,5)
 };

 // 8. HOW THEY MIGHT RESPOND TO DECISIONS (Live Simulation Forecasts)
 const decisionForecasts=[];
 // 8a. Pending petition decision preview
 if(pendingPet&&pendingTerms){
  decisionForecasts.push({
   decision:'Accept petition ('+pendingTerms.demand+')',
   outcome:'+20 loyalty, +15 opinion'+(pendingTerms.cost?`, costs ${pendingTerms.cost}g`:'')+'; advances insider standing.',
   tone:'pos'
  });
  decisionForecasts.push({
   decision:'Reject petition ('+pendingTerms.demand+')',
   outcome:pendingTerms.factionRisk||'-12 loyalty, -15 opinion, risks opposition faction.',
   tone:'neg'
  });
 }

 // 8b. Live council votes if councillor
 if(councilRoles.length&&realmObj){
  for(const [prop,label] of [['law','Royal law / reform'],['war','Declare war'],['revoke','Revoke estate']]){
   const vote=councilVotes(g,r,prop).find(v=>v.id===p.id);
   if(vote){
    decisionForecasts.push({
     decision:'Council vote on '+label,
     outcome:`${vote.yes?'YES':'NO'} (score ${vote.score}) — ${vote.reasons.slice(0,2).join('; ')||'baseline loyalty'}`,
     tone:vote.yes?'pos':'neg'
    });
   }
  }
 }

 // 8c. Tax / Crown authority hike reaction
 if(!isRuler&&holdings.length){
  const hasTaxGuarantee=estateGuarantees(g,r).some(d=>d.lord===p.id&&d.kind==='tax');
  const avgLoy=Math.round(holdings.reduce((s,h)=>s+h.loyalty,0)/holdings.length);
  const volatile=hasTaxGuarantee||avgLoy<45||rulerTotal<-20||['independence','political_reform','revenge'].includes(primaryId);
  decisionForecasts.push({
   decision:'Raise taxes or Crown Authority',
   outcome:hasTaxGuarantee
    ?'Severe breach of tax guarantee (-20 loyalty, -30 opinion, house feud & faction risk).'
    :volatile
     ?'High defiance risk — likely to petition, join a liberty/tax faction, or back a rival.'
     :'Grudging compliance while loyalty stays above 50.',
   tone:hasTaxGuarantee||volatile?'neg':'warn'
  });
 }

 // 8d. Patronage / office / marriage offer reaction
 if(!isRuler){
  const feudRuler=ruler?feudStrength(g,p,ruler):0;
  const eager=['dynastic_ambition','protect_family','military_ambition','accumulate_wealth'].includes(primaryId)&&feudRuler<25;
  decisionForecasts.push({
   decision:'Offer patronage, marriage, or office',
   outcome:feudRuler>=25
    ?'Distrustful due to active house feud — requires reconciliation first.'
    :eager
     ?'Highly receptive — aligns directly with '+wants.primaryLabel.toLowerCase()+'.'
     :'Moderately receptive; boosts opinion and eases court pressure.',
   tone:feudRuler>=25?'warn':'pos'
  });
 }

 // 8e. Live claimant crisis lean (from claimantSupport)
 if(!isRuler&&holdings.length){
  const claimVote=claimantSupport(g,r,rawHoldingPairs).find(v=>v.lord===p.id);
  if(claimVote){
   const cand=live(g,claimVote.claimant);
   const topReasons=Object.entries(claimVote.factors||{}).filter(([,n])=>n).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,2).map(([k,n])=>`${k} ${n>0?'+':''}${n}`).join(', ');
   decisionForecasts.push({
    decision:'Succession / claimant crisis',
    outcome:`Would back ${cand?.name||'a rival claimant'} (score +${claimVote.score}: ${topReasons}).`,
    tone:'neg'
   });
  }else if(ruler){
   decisionForecasts.push({
    decision:'Succession / claimant crisis',
    outcome:`Currently leans toward staying loyal to ${ruler.name} over known pretenders.`,
    tone:'pos'
   });
  }
 }

 // 8f. Active Crown Hook leverage forecast
 if(hookStatus.strength>0){
  const petClause=hookStatus.hasPendingPetition?'Withdraw pending petition with no concessions, ':'';
  decisionForecasts.unshift({
   decision:`Cash ${hookStatus.tier==='strong'?'Strong':'Weak'} Hook on ${p.name}`,
   outcome:hookStatus.tier==='strong'
    ?`${petClause}forbid rebellion for 5 years, force succession/council vote, extort ${65*hookStatus.strength}g, or compel marriage (+45).`
    :`${petClause}compel council vote for 2 years, extort ${65*hookStatus.strength}g, enforce compliance, or boost marriage terms (+25).`,
   tone:'pos'
  });
 }

 const realmFaith=g.civic?.realms?.[r]?.faith||null;
 const faithStanding={
  characterFaith:p.civic?.faith||realmFaith||'Unknown',
  realmFaith:realmFaith||'Unknown',
  sameFaith:!realmFaith||!p.civic?.faith||p.civic.faith===realmFaith,
  zealous:Boolean(p.traits?.includes('zealous'))
 };

 return {
  identity:{...identity,feudalTier,society},
  wants,
  rulerStance,
  supporters,
  possessions:{...possessions,contracts:allContracts,feudalTier,capitalDistricts,creditorRole},
  fears:fears.slice(0,5),
  currentPlans,
  decisionForecasts:decisionForecasts.slice(0,6),
  hookStatus,
  faithStanding,
  society,
  bonds,
  capitalDistricts,
  creditorRole,
  epithet,
  narrativeChronicle,
  dynastyScars
 };
}
