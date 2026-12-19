// Unified character motivation engine, multi-stage lifetime ambition chains,
// cross-system political consequences, and dynastic political inheritance.
// Deterministic (zero Math.random), serializable, browser-independent.

import {personalOpinion} from './opinions.js';
import {feudStrength} from './family-legacies.js';
import {activeCompact} from './household-plans.js';
import {houseAlliance} from './house-strategy.js';
import {backsLeader} from './estate-blocs.js';
import {authorityLevel} from './realm-authority.js';
import {controller} from './campaign-war.js';

const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const num=n=>Number.isFinite(n)?n:0;
const has=(p,...traits)=>traits.some(t=>p?.traits?.includes(t));

export const VASSAL_AMBITIONS=Object.freeze({
 accumulate_wealth:{
  id:'accumulate_wealth',
  label:'Accumulate wealth',
  legacyAgenda:'accumulate wealth',
  summary:'Seeks tax relief, trading charters, and deep household coffers.'
 },
 expand_territory:{
  id:'expand_territory',
  label:'Expand territory',
  legacyAgenda:'seek influence',
  summary:'Builds private retainers and pursues claims on neighboring estates.'
 },
 protect_family:{
  id:'protect_family',
  label:'Protect family',
  legacyAgenda:'secure household',
  summary:'Secures strategic marriages, estate charters, and local relief.'
 },
 religious_devotion:{
  id:'religious_devotion',
  label:'Religious devotion',
  legacyAgenda:'develop ability',
  summary:'Demands shrine patronage, temple endowments, and pious rule.'
 },
 military_ambition:{
  id:'military_ambition',
  label:'Military ambition',
  legacyAgenda:'seek influence',
  summary:'Seeks field command, martial renown, and campaign rewards.'
 },
 revenge:{
  id:'revenge',
  label:'Pursue revenge',
  legacyAgenda:'undermine rival',
  summary:'Works to sanction, weaken, or topple a hated rival or unjust crown.'
 },
 independence:{
  id:'independence',
  label:'Seek independence',
  legacyAgenda:'seek influence',
  summary:'Resists central rule, demands estate autonomy, and rallies separatists.'
 },
 dynastic_ambition:{
  id:'dynastic_ambition',
  label:'Dynastic ambition',
  legacyAgenda:'seek influence',
  summary:'Advances house prestige, council seats, and preferred succession.'
 },
 political_reform:{
  id:'political_reform',
  label:'Political reform',
  legacyAgenda:'build friendships',
  summary:'Negotiates charters curbing royal authority and empowering the council.'
 }
});

export const CAREER_ARC_STAGES=Object.freeze([
 {id:'accumulate_wealth',label:'Build Estate & Personal Reserves',next:'Accumulate 120 personal gold or 160 estate gold to fund political maneuvers.'},
 {id:'powerful_marriage',label:'Forge a Strategic Marriage',next:'Arrange a marriage or house alliance that binds noble fortunes together.'},
 {id:'court_allies',label:'Secure Allies at Court',next:'Seal a household compact, recruit petition backers, or win loyal friends.'},
 {id:'seek_office_or_command',label:'Demand Command or High Office',next:'Petition the crown for military command, a council seat, or a royal charter.'},
 {id:'power_broker',label:'Act as a Succession Power Broker',next:'Wield office and bloc backing—or rally behind a rival claimant if spurned.'},
 {id:'dynastic_legacy',label:'Entrench Family Standing',next:'Pass accumulated wealth, influence, and alliances to the next generation.'}
]);

const STAGE_INDEX=Object.fromEntries(CAREER_ARC_STAGES.map((s,i)=>[s.id,i]));

function realmHoldingsForLord(g,realm,lordId){
 const out=[];
 for(const [id,h] of Object.entries(g.politics?.holdings||{})){
  if(h.realm===realm&&h.lord===lordId&&g.provinces?.[id]?.owner===realm&&controller(g,id)===realm){
   out.push([id,h]);
  }
 }
 return out;
}

function lordActiveFeudOrGrievance(g,p,realm,realmPeople=null){
 const rulerId=g.politics?.realms?.[realm]?.ruler;
 const people=g.politics?.people||{};
 let best=null;
 for(const gr of p.grievances||[]){
  const q=people[gr.against];
  if(!q?.alive||q.realm!==realm||gr.severity<30)continue;
  const score=num(gr.severity)+(gr.against===rulerId?8:0);
  if(!best||score>best.score||score===best.score&&gr.against<best.target){
   best={target:gr.against,reason:gr.reason,severity:num(gr.severity),score,isRuler:gr.against===rulerId};
  }
 }
 if(g.agency?.feuds&&p.house&&Object.keys(g.agency.feuds).length){
  const list=realmPeople||Object.values(people);
  for(const q of list){
   if(!q?.alive||q.id===p.id||q.realm!==realm||!q.house||q.house===p.house)continue;
   const fs=feudStrength(g,p,q);
   if(fs>=20){
    const score=fs+(q.id===rulerId?8:0);
    if(!best||score>best.score||score===best.score&&q.id<best.target){
     best={target:q.id,reason:'family feud with '+q.house,severity:fs,score,isRuler:q.id===rulerId};
    }
   }
  }
 }
 return best;
}

export function evaluateCharacterProfile(g,p,opts={}){
 if(!p?.alive)return null;
 const r=p.realm;
 const realmObj=g.politics?.realms?.[r];
 const rulerId=realmObj?.ruler;
 const ruler=rulerId?g.politics?.people?.[rulerId]:null;
 const holdings=opts.holdings||realmHoldingsForLord(g,r,p.id);
 const isLanded=holdings.length>0;
 let avgLoyalty=55,maxTax=0,minAutonomy=1,totalEstateWealth=0,maxUnrest=0,hasMarket=false;
 if(isLanded){
  let loyaltySum=0;
  maxTax=-Infinity;minAutonomy=Infinity;maxUnrest=-Infinity;
  for(let i=0;i<holdings.length;i++){
   const pair=holdings[i],id=pair[0],h=pair[1],pv=g.provinces?.[id];
   loyaltySum+=num(h.loyalty);
   const tx=num(h.tax);if(tx>maxTax)maxTax=tx;
   const au=num(h.autonomy);if(au<minAutonomy)minAutonomy=au;
   totalEstateWealth+=num(h.wealth);
   const un=num(pv?.unrest);if(un>maxUnrest)maxUnrest=un;
   if(!hasMarket&&num(pv?.buildings?.market)>0)hasMarket=true;
  }
  avgLoyalty=loyaltySum/holdings.length;
 }
 const opinionOfRuler=ruler&&p.id!==ruler.id?personalOpinion(g,p.id,ruler.id):0;
 const ax=p.personality||{};
 const auth=authorityLevel(g,r);
 const bindingCouncil=g.conflict?.council?.[r]==='binding';
 const atWar=opts.atWar!==undefined?opts.atWar:Object.values(g.conflict?.wars||{}).some(w=>w.status==='active'&&(w.attacker===r||w.defender===r));
 const enemy=opts.enemy!==undefined?opts.enemy:lordActiveFeudOrGrievance(g,p,r,opts.realmPeople);
 const isClaimant=Boolean(g.feudal?.claimants?.[r+':'+p.id]);
 const onCouncil=opts.councilSet?opts.councilSet.has(p.id):Object.values(realmObj?.council||{}).includes(p.id);
 const commandsArmy=opts.commanderSet?opts.commanderSet.has(p.id):Object.values(g.military?.armies||{}).some(a=>a.commander===p.id);
 const unmarriedAdult=!p.spouse&&p.age>=18&&p.age<=52;
 const unmarriedChild=(p.children||[]).some(cid=>{const c=g.politics?.people?.[cid];return c?.alive&&c.age>=18&&!c.spouse;});
 const diffFaith=Boolean(ruler?.faith&&p.faith&&p.faith!==ruler.faith);
 const diffCulture=Boolean(ruler?.culture&&p.culture&&p.culture!==ruler.culture);

 const scores={
  accumulate_wealth:14,
  expand_territory:10,
  protect_family:16,
  religious_devotion:10,
  military_ambition:10,
  revenge:6,
  independence:6,
  dynastic_ambition:12,
  political_reform:10
 };
 const reasons={
  accumulate_wealth:[],
  expand_territory:[],
  protect_family:[],
  religious_devotion:[],
  military_ambition:[],
  revenge:[],
  independence:[],
  dynastic_ambition:[],
  political_reform:[]
 };
 const add=(k,pts,why)=>{if(!pts)return;scores[k]+=pts;if(why&&pts>0)reasons[k].push(why);};

 // 1. Accumulate wealth
 if(has(p,'greedy'))add('accumulate_wealth',28,'Greedy nature');
 if(has(p,'diligent','architect','temperate'))add('accumulate_wealth',12,'Thrifty administrator');
 if(num(ax.greed)>=35)add('accumulate_wealth',16,'High acquisitiveness');
 if(p.role==='merchant'||hasMarket)add('accumulate_wealth',14,'Commercial estates');
 if(maxTax>=2)add('accumulate_wealth',14,'Heavy crown taxation');
 if(num(p.wealth)<80)add('accumulate_wealth',8,'Low personal reserves');

 // 2. Expand territory
 if(has(p,'ambitious'))add('expand_territory',20,'Ambitious drive');
 if(has(p,'proud','wrathful'))add('expand_territory',10,'Seeks wider domain');
 if(num(ax.boldness)>=35)add('expand_territory',12,'Bold temperament');
 if(isLanded&&totalEstateWealth>=160)add('expand_territory',14,'Wealthy estate ready to expand');
 if(isLanded&&holdings.length===1&&num(p.skills?.martial)>=3)add('expand_territory',8,'Single estate with martial ambition');

 // 3. Protect family
 if(has(p,'kind','generous','content','patient'))add('protect_family',18,'Protective temperament');
 if(num(ax.compassion)>=30)add('protect_family',12,'Compassionate towards kin');
 if(unmarriedAdult||unmarriedChild)add('protect_family',14,'Unmarried household members');
 if(maxUnrest>=38)add('protect_family',16,'Local provincial unrest');
 if(isLanded&&avgLoyalty<55&&opinionOfRuler>-25)add('protect_family',8,'Seeks estate security');

 // 4. Religious devotion
 if(has(p,'zealous','devoted','pillar-of-faith'))add('religious_devotion',34,'Deep religious conviction');
 if(has(p,'humble','chaste'))add('religious_devotion',12,'Pious lifestyle');
 if(num(ax.zeal)>=35)add('religious_devotion',18,'Strong spiritual zeal');
 if(p.role==='clergy'||num(p.skills?.learning)>=4)add('religious_devotion',14,'Scholarly or clerical standing');
 if(has(p,'cynical'))scores.religious_devotion-=25;

 // 5. Military ambition
 if(has(p,'brave','strategist','duelist','battle-hardened'))add('military_ambition',30,'Martial temperament');
 if(num(p.skills?.martial)>=4)add('military_ambition',20,'High martial skill ('+p.skills.martial+'/5)');
 else if(num(p.skills?.martial)===3)add('military_ambition',10,'Capable commander');
 if(num(ax.boldness)>=40)add('military_ambition',12,'Eager for field glory');
 if(atWar)add('military_ambition',14,'Realm is at war');
 if(!commandsArmy&&isLanded&&num(p.skills?.martial)>=3)add('military_ambition',10,'Lacks field command');
 if(has(p,'coward','cautious','infirm'))scores.military_ambition-=24;

 // 6. Revenge
 if(enemy){
  add('revenge',Math.min(48,Math.round(enemy.severity*0.75)),'Nursing grievance: '+enemy.reason);
 }
 if(has(p,'wrathful','cruel','deceitful'))add('revenge',16,'Vengeful disposition');
 if(num(ax.compassion)<=-35)add('revenge',12,'Unforgiving nature');
 if(has(p,'kind'))scores.revenge-=18;

 // 7. Independence
 if(isLanded&&opinionOfRuler<=-25)add('independence',22,'Hostile to sovereign ('+opinionOfRuler+')');
 if(isLanded&&avgLoyalty<42)add('independence',20,'Low estate loyalty ('+Math.round(avgLoyalty)+'%)');
 if(diffFaith)add('independence',14,'Different faith from crown');
 if(diffCulture)add('independence',12,'Distinct regional culture');
 if(isLanded&&minAutonomy===0)add('independence',12,'Restricted local autonomy');
 if(has(p,'content'))scores.independence-=22;

 // 8. Dynastic ambition
 if(has(p,'ambitious'))add('dynastic_ambition',22,'Ambitious house politics');
 if(isClaimant)add('dynastic_ambition',28,'Holds a claim to the crown');
 if(isLanded&&!onCouncil&&holdings.length>=2)add('dynastic_ambition',16,'Major landholder outside council');
 if(p.house&&ruler?.house&&p.house===ruler.house&&p.id!==ruler.id)add('dynastic_ambition',14,'Royal kinsman');
 if(num(p.influence)>=40)add('dynastic_ambition',8,'High court standing');

 // 9. Political reform
 if(has(p,'just','honest','scholar-king'))add('political_reform',24,'Constitutional principles');
 if(num(ax.honor)>=35)add('political_reform',14,'Values charters and law');
 if(auth>=2)add('political_reform',22,'Resents strong crown authority');
 if(!bindingCouncil&&isLanded)add('political_reform',14,'Council lacks binding power');
 if(num(p.skills?.diplomacy)>=4)add('political_reform',10,'Skilled negotiator');
 if(has(p,'arbitrary','cruel'))scores.political_reform-=16;

 // Preserve continuity if character already has an active agency agenda that still makes sense.
 const existingAgenda=g.agency?.people?.[p.id]?.agenda;
 if(existingAgenda){
  for(const [k,def] of Object.entries(VASSAL_AMBITIONS)){
   if(def.legacyAgenda===existingAgenda)scores[k]+=4;
  }
 }

 const ranked=Object.entries(scores).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const primary=ranked[0][0];
 const secondary=ranked[1][0];
 const archetype=deriveArchetype(p,primary,isLanded,onCouncil,commandsArmy,isClaimant);

 return {
  primary,
  primaryLabel:VASSAL_AMBITIONS[primary].label,
  legacyAgenda:VASSAL_AMBITIONS[primary].legacyAgenda,
  secondary,
  secondaryLabel:VASSAL_AMBITIONS[secondary].label,
  scores,
  reasons:reasons[primary].length?reasons[primary]:[VASSAL_AMBITIONS[primary].summary],
  allReasons:reasons,
  archetype,
  enemy
 };
}

function deriveArchetype(p,primary,isLanded,onCouncil,commandsArmy,isClaimant){
 if(isClaimant)return 'Ambitious Claimant';
 if(primary==='revenge')return 'Vengeful Rival';
 if(primary==='military_ambition')return commandsArmy?'Battlefield Commander':'Aspiring Warlord';
 if(primary==='religious_devotion')return 'Pious Zealot';
 if(primary==='political_reform')return 'Charter Reformer';
 if(primary==='independence')return 'Restless Separatist';
 if(primary==='accumulate_wealth')return isLanded?'Acquisitive Magnate':'Court Financier';
 if(primary==='expand_territory')return 'Expansionist Governor';
 if(primary==='dynastic_ambition')return onCouncil?'Court Power Broker':'Dynastic Climber';
 return isLanded?'Estate Caretaker':'Pragmatic Courtier';
}

// Multi-stage lifetime ambition chain for landed nobles & ambitious court figures.
export function ensureCareerArc(g,p,x,preProfile=null){
 if(!p?.alive||p.age<18)return null;
 if(!x.careerArc){
  const profile=preProfile||evaluateCharacterProfile(g,p);
  const startStage=x.inheritedStanding?.startingStage||'accumulate_wealth';
  x.careerArc={
   ambition:profile?.primary||'dynastic_ambition',
   stage:startStage,
   path:'rising',
   started:g.turn,
   updated:g.turn,
   milestones:x.inheritedStanding?['Inherited political standing from '+x.inheritedStanding.fromName]:[]
  };
 }
 return x.careerArc;
}

export function advanceCareerArc(g,p,x,estate,peers,head,preCtx=null){
 if(!p?.alive||p.age<18||p.id===head?.id)return null;
 const isRelevant=estate.length>0||has(p,'ambitious','greedy','brave','just','zealous')||Boolean(g.feudal?.claimants?.[p.realm+':'+p.id]);
 if(!isRelevant)return null;
 const commanderSet=preCtx?.commanderSet||new Set(Object.values(g.military?.armies||{}).map(a=>a?.commander).filter(Boolean));
 const councilSet=preCtx?.councilSet||new Set(Object.values(g.politics?.realms?.[p.realm]?.council||{}));
 const atWar=preCtx?.atWar!==undefined?preCtx.atWar:Object.values(g.conflict?.wars||{}).some(w=>w.status==='active'&&(w.attacker===p.realm||w.defender===p.realm));
 const profile=preCtx?.profile||evaluateCharacterProfile(g,p,{holdings:estate,atWar,councilSet,commanderSet,realmPeople:preCtx?.realmPeople});
 const arc=ensureCareerArc(g,p,x,profile);
 if(!arc)return null;
 if(profile)arc.ambition=profile.primary;

 const pushMilestone=text=>{
  if(!arc.milestones.includes(text)){
   arc.milestones.unshift(text);
   arc.milestones=arc.milestones.slice(0,8);
  }
 };

 const estateWealth=estate.reduce((s,[,h])=>s+num(h.wealth),0);
 const totalWealth=num(p.wealth)+estateWealth;

 if(arc.stage==='accumulate_wealth'){
  if(num(p.wealth)>=120||estateWealth>=160||totalWealth>=220){
   arc.stage='powerful_marriage';
   arc.updated=g.turn;
   pushMilestone('Accumulated reserves ('+Math.round(totalWealth)+'g combined) in '+g.year);
  }
 }
 if(arc.stage==='powerful_marriage'){
  const marriedNoble=Boolean(p.spouse&&g.politics?.people?.[p.spouse]?.alive);
  if(marriedNoble||p.age>=48||peers.some(q=>q.id!==p.id&&q.house!==p.house&&houseAlliance(g,p,q))){
   arc.stage='court_allies';
   arc.updated=g.turn;
   pushMilestone(marriedNoble?'Secured a noble marriage in '+g.year:p.age>=48?'Shifted focus to court allies in '+g.year:'Sealed a house alliance in '+g.year);
  }
 }
 if(arc.stage==='court_allies'){
  const hasCompact=Boolean(x.compact&&activeCompact(g,p.id,x.compact.partner));
  const friendCount=(p.friends||[]).length;
  const blocCount=hasCompact||friendCount>=2?1:(preCtx?.blocCounts?(preCtx.blocCounts.get(p.id)||0):Object.values(g.vassalCourts?.blocs||{}).filter(b=>b.leader===p.id&&b.until>g.turn).reduce((n,b)=>n+b.members.length,0));
  if(hasCompact||blocCount>=1||friendCount>=2){
   arc.stage='seek_office_or_command';
   arc.updated=g.turn;
   pushMilestone('Built a network of court allies in '+g.year);
  }
 }
 if(arc.stage==='seek_office_or_command'){
  const onCouncil=councilSet.has(p.id);
  const commandsArmy=commanderSet.has(p.id);
  const hasGuaranteedCharter=!onCouncil&&!commandsArmy&&(preCtx?.guaranteeLords?preCtx.guaranteeLords.has(p.id):Object.values(g.vassalCourts?.guarantees||{}).some(q=>q.lord===p.id&&q.until>g.turn));
  if(onCouncil||commandsArmy||hasGuaranteedCharter){
   arc.stage='power_broker';
   arc.path='insider';
   arc.updated=g.turn;
   x.influence=cap(num(x.influence)+8,0,100);
   p.influence=x.influence;
   pushMilestone((commandsArmy?'Took field command':onCouncil?'Entered the royal council':'Secured a royal charter')+' in '+g.year);
  }
 }
 if(arc.stage==='power_broker'){
  const hasHeir=(p.children||[]).some(cid=>g.politics?.people?.[cid]?.alive);
  if(hasHeir&&num(x.influence)>=45&&(g.turn-arc.updated>=24||p.age>=50)){
   arc.stage='dynastic_legacy';
   arc.updated=g.turn;
   pushMilestone('Established lasting dynastic leverage in '+g.year);
  }
 }
 return arc;
}

export function recordArcPetitionOutcome(g,personId,kind,choice,detail=''){
 const p=g.politics?.people?.[personId];
 if(!p?.alive)return;
 const root=g.agency??={version:2,people:{},lastTick:-1,history:[]};
 root.people??={};
 const x=root.people[personId]??={influence:num(p.influence)||10,agenda:null,lastAction:-120,lastIncome:-120,goals:{},bonds:{},memories:[]};
 x.petitionMemory??=[];
 const delta=choice==='accept'?14:choice==='compromise'?5:-16;
 x.petitionMemory.unshift({
  turn:g.turn,
  kind,
  choice,
  delta,
  detail:detail||(kind+' petition '+choice)
 });
 x.petitionMemory=x.petitionMemory.slice(0,6);

 const arc=ensureCareerArc(g,p,x);
 if(!arc)return;
 if(choice==='accept'&&['command','council','reform','trade','marriage','patronage'].includes(kind)){
  if(STAGE_INDEX[arc.stage]<=STAGE_INDEX.seek_office_or_command){
   arc.stage='power_broker';
   arc.path='insider';
   arc.updated=g.turn;
  }
  x.influence=cap(num(x.influence)+6,0,100);
  p.influence=x.influence;
  arc.milestones.unshift('Crown granted '+kind+' petition in '+g.year);
  arc.milestones=arc.milestones.slice(0,8);
 }else if(choice==='reject'){
  if(STAGE_INDEX[arc.stage]<=STAGE_INDEX.seek_office_or_command){
   arc.stage='power_broker';
   arc.path='opposition';
   arc.updated=g.turn;
  }else{
   arc.path='opposition';
   arc.updated=g.turn;
  }
  arc.milestones.unshift('Spurned by crown on '+kind+' petition in '+g.year+' — turned to opposition');
  arc.milestones=arc.milestones.slice(0,8);
 }
}

export function petitionVoteModifier(g,personId){
 const x=g.agency?.people?.[personId];
 if(!x)return {delta:0,reasons:[]};
 let delta=0;
 const reasons=[];
 for(const rec of x.petitionMemory||[]){
  if(g.turn-rec.turn>60)continue;
  const weight=Math.round(rec.delta*(1-(g.turn-rec.turn)/75));
  if(!weight)continue;
  delta+=weight;
  reasons.push((weight>0?'Granted ':'Refused ')+rec.kind+' petition ('+(weight>0?'+':'')+weight+')');
 }
 if(x.careerArc?.stage==='power_broker'||x.careerArc?.stage==='dynastic_legacy'){
  if(x.careerArc.path==='opposition'){
   delta-=10;
   reasons.push('Opposition power broker (-10)');
  }else if(x.careerArc.path==='insider'){
   delta+=6;
   reasons.push('Crown-backed insider (+6)');
  }
 }
 const activeGuarantees=Object.values(g.vassalCourts?.guarantees||{}).filter(q=>q.lord===personId&&q.until>g.turn);
 if(activeGuarantees.length){
  const bonus=Math.min(10,activeGuarantees.length*6);
  delta+=bonus;
  reasons.push('Honored estate charter (+'+bonus+')');
 }
 return {delta:cap(delta,-30,25),reasons:reasons.slice(0,3)};
}

// Transfer political position and house momentum to the heir when a noble dies.
export function inheritPoliticalStanding(g,deceased,heir){
 if(!deceased||!heir||deceased.id===heir.id||!heir.alive)return null;
 const root=g.agency??={version:2,people:{},lastTick:-1,history:[]};
 root.people??={};
 const oldX=root.people[deceased.id];
 const oldInf=num(oldX?.influence??deceased.influence??10);
 const inheritedInf=Math.max(0,Math.round((oldInf-10)*0.45));
 const heirX=root.people[heir.id]??={influence:num(heir.influence)||10,agenda:null,lastAction:-120,lastIncome:-120,goals:{},bonds:{},memories:[]};
 heirX.influence=cap(Math.max(num(heirX.influence),10+inheritedInf),0,100);
 heir.influence=heirX.influence;

 const oldStage=oldX?.careerArc?.stage;
 const startingStage=(oldStage==='power_broker'||oldStage==='dynastic_legacy')?'court_allies':
  oldStage==='seek_office_or_command'?'powerful_marriage':'accumulate_wealth';
 heirX.inheritedStanding={
  fromId:deceased.id,
  fromName:deceased.name,
  turn:g.turn,
  inheritedInfluence:inheritedInf,
  startingStage,
  priorPath:oldX?.careerArc?.path||'rising'
 };
 heirX.careerArc={
  ambition:evaluateCharacterProfile(g,heir)?.primary||oldX?.careerArc?.ambition||'dynastic_ambition',
  stage:startingStage,
  path:oldX?.careerArc?.path==='opposition'?'opposition':'rising',
  started:g.turn,
  updated:g.turn,
  milestones:['Inherited family political standing from '+deceased.name+' (+'+inheritedInf+' influence) in '+g.year]
 };
 // Carry over political bloc leadership if same house and bloc still active.
 const oldBloc=g.vassalCourts?.blocs?.[deceased.id];
 if(oldBloc&&oldBloc.realm===heir.realm&&oldBloc.until>g.turn&&(!deceased.house||deceased.house===heir.house)){
  g.vassalCourts.blocs[heir.id]={...oldBloc,leader:heir.id,members:oldBloc.members.filter(id=>id!==heir.id)};
  delete g.vassalCourts.blocs[deceased.id];
 }
 // Carry over active guarantees to the same-house heir.
 for(const deal of Object.values(g.vassalCourts?.guarantees||{})){
  if(deal.lord===deceased.id&&deal.realm===heir.realm&&(!deal.house||deal.house===heir.house)){
   deal.lord=heir.id;
  }
 }
 heir.memories??=[];
 heir.memories.push(heir.name+' inherited the political standing of '+deceased.name+' in '+g.year+'.');
 heir.memories=heir.memories.slice(-16);
 return heirX.inheritedStanding;
}

// Cross-system ripple router: ensures every petition and political conflict updates
// causalPolitics blocs, chronicle consequences, and character arc memory consistently.
export function applyCrossSystemConsequence(g,realm,kind,outcome,meta={}){
 const blocs=g.causalPolitics?.realms?.[realm]?.blocs;
 const shift=(blocKey,delta)=>{
  if(!blocs?.[blocKey]||!delta)return;
  blocs[blocKey].approval=cap(num(blocs[blocKey].approval)+delta,-100,100);
 };
 const impacts=[];
 if(kind==='trade'||kind==='tax'){
  const d=outcome==='accept'?7:outcome==='compromise'?3:-6;
  shift('merchants',d);
  if(kind==='tax')shift('nobility',outcome==='accept'?4:-4);
  impacts.push('Merchants '+(d>0?'+':'')+d);
 }else if(kind==='patronage'){
  const d=outcome==='accept'?9:outcome==='compromise'?4:-8;
  shift('clergy',d);
  impacts.push('Clergy '+(d>0?'+':'')+d);
 }else if(kind==='command'){
  const d=outcome==='accept'?8:outcome==='compromise'?3:-7;
  shift('military',d);
  impacts.push('Military '+(d>0?'+':'')+d);
 }else if(kind==='reform'||kind==='autonomy'||kind==='council'||kind==='marriage'){
  const d=outcome==='accept'?7:outcome==='compromise'?2:-6;
  shift('nobility',d);
  impacts.push('Nobility '+(d>0?'+':'')+d);
 }else if(kind==='relief'){
  const d=outcome==='accept'?6:-4;
  shift('guilds',d);
  impacts.push('Guilds '+(d>0?'+':'')+d);
 }else if(kind==='redress'){
  const d=outcome==='accept'?4:-5;
  shift('nobility',d);
  impacts.push('Nobility '+(d>0?'+':'')+d);
 }

 if(meta.personId){
  recordArcPetitionOutcome(g,meta.personId,kind,outcome,meta.summary||'');
 }

 if(g.vassalCourts){
  g.vassalCourts.consequences??=[];
  g.vassalCourts.consequences.unshift({
   turn:g.turn,
   realm,
   kind,
   outcome,
   person:meta.personId||null,
   province:meta.province||null,
   impacts,
   summary:meta.summary||(kind+' '+outcome)
  });
  g.vassalCourts.consequences=g.vassalCourts.consequences.slice(0,120);
 }
 return impacts;
}

export function careerArcLabel(stageId){
 return CAREER_ARC_STAGES.find(s=>s.id===stageId)?.label||stageId||'Rising at Court';
}

export function careerArcNextStep(stageId){
 return CAREER_ARC_STAGES.find(s=>s.id===stageId)?.next||'Continue building standing within the realm.';
}
