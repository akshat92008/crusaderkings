import {backsLeader,signPetition,reviewBlocs} from './estate-blocs.js';
import {feudStrength} from './family-legacies.js';
import {createFaction,joinFaction,ACTIVE_FACTION_STATUSES} from './political-conflict.js';
import {personalOpinion,changeOpinion} from './opinions.js';
import {activeCompact} from './household-plans.js';
import {houseAlliance} from './house-strategy.js';
import {recordGrievance} from './character-agency.js';
import {appointCouncillor,personalMarriage} from './dynastic-politics.js';
import {rivalCanSpend} from './campaign-balance.js';
import {humanControlsRealm,humanControlsCharacter} from './player-career.js';
import {feudalHierarchy} from './feudal-obligations.js';
// Landed subjects are autonomous estate managers with personal treasuries, saved petitions, and diverse agendas.
import {politicalEstates,authorityLevel,AUTHORITY} from './realm-authority.js';
import {controller} from './campaign-war.js';
import {eligibleCommander} from './military-systems.js';
import {claimantSupport} from './claimant-support.js';
import {evaluateCharacterProfile,applyCrossSystemConsequence} from './character-decisions.js';

const cap=(x,a,b)=>Math.max(a,Math.min(b,x)),num=n=>Number.isFinite(n)?n:0;
const live=(g,id)=>{const p=g.politics?.people?.[id];return p?.alive?p:null;};
const free=(g,id)=>live(g,id)&&g.feudal?.prisoners?.[id]?.status!=='held';
const has=(p,...traits)=>traits.some(t=>p?.traits?.includes(t));

export const PETITION_DEMANDS=Object.freeze({
 tax:'Lower taxation',
 trade:'Trading privileges',
 autonomy:'Greater autonomy',
 council:'Council appointment',
 relief:'Emergency relief',
 command:'Military command',
 patronage:'Religious patronage',
 marriage:'Family protection charter',
 reform:'Charter of political reform',
 redress:'Sanction rival house'
});
const petitionDemands=PETITION_DEMANDS;

const agendaLabels={
 tax:'reduce tax burden',
 trade:'secure trading privileges',
 autonomy:'secure estate autonomy',
 council:'seek council office',
 relief:'restore order at home',
 command:'seek military command',
 patronage:'demand religious patronage',
 marriage:'protect family inheritance',
 reform:'negotiate political reform',
 redress:'seek redress against a rival'
};

const reliefCost=90, reliefUnrest=12;
const tradeCost=60, patronageCost=85, commandStipend=60;
const skills={chancellor:'diplomacy',marshal:'martial',steward:'stewardship',spymaster:'intrigue',scholar:'learning'};

export function initVassalCourts(g){
 const root=g.vassalCourts??={version:1,courts:{},petitions:{},history:[],lastTick:-1};
 root.guarantees??={};
 root.consequences??=[];
 return root;
}
export function vassalCourt(g,id){return g.vassalCourts?.courts?.[id]||null;}
export function vassalLiege(g,id){const p=live(g,id);if(!p)return null;const h=feudalHierarchy(g,p.realm);return h.byLord[id]?.liege??null;}

function note(g,r,id,message){
 const s=initVassalCourts(g);
 s.history.unshift({realm:r,person:id,turn:g.turn,message});
 s.history=s.history.slice(0,160);
 if(r===g.player){g.log.unshift({date:g.year+' · month '+(g.month+1),text:message});g.log=g.log.slice(0,45);}
}
function local(g,r,id,lordHoldings=null){
 if(lordHoldings)return lordHoldings.get(r+'|'+id)||[];
 const out=[];
 for(const [k,h] of Object.entries(g.politics.holdings))if(h.realm===r&&h.lord===id&&g.provinces[k]?.owner===r&&controller(g,k)===r)out.push([k,h]);
 return out;
}
function eligible(g,p){return p&&p.age>=18&&free(g,p.id)&&p.id!==g.politics.realms[p.realm]?.ruler;}

export function pendingVassalPetitions(g,r,lordHoldings=null){
 return Object.values(g.vassalCourts?.petitions||{}).filter(x=>x.realm===r&&x.status==='pending'&&eligible(g,live(g,x.person))&&(lordHoldings?.get(r+'|'+x.person)||local(g,r,x.person)).some(([id])=>id===x.province));
}

function councilSlot(g,r,p,preEst=null){
 const realm=g.politics.realms[r],est=preEst||politicalEstates(g,r);
 if(Object.values(realm.council).includes(p.id))return null;
 if(Object.values(g.royalCourt?.realms?.[r]?.offices||{}).some(o=>o.person===p.id))return null;
 return Object.entries(realm.council).filter(([role,id])=>!est.byLord[id]?.powerful&&num(p.skills?.[skills[role]])>=num(g.politics.people[id]?.skills?.[skills[role]])-1).sort((a,b)=>num(p.skills?.[skills[b[0]]])-num(p.skills?.[skills[a[0]]])||a[0].localeCompare(b[0]))[0]?.[0]||null;
}

function commandArmyCandidate(g,r,p,preArmies=null){
 if(!p||!g.armies)return null;
 const mySkill=num(p.skills?.martial);
 const already=Object.entries(g.military?.armies||{}).some(([aid,m])=>g.armies[aid]?.owner===r&&m.commander===p.id);
 if(already)return null;
 const armies=preArmies||Object.values(g.armies).filter(a=>a.owner===r&&!a.contingent&&(a.infantry+a.archers+a.cavalry)>0);
 if(!armies.length)return null;
 const candidates=[];
 for(const a of armies){
  if(!eligibleCommander(g,a,p.id))continue;
  const curId=g.military?.armies?.[a.id]?.commander;
  const cur=curId?live(g,curId):null;
  if(cur&&cur.id===g.politics.realms[r]?.ruler)continue;
  const curSkill=cur?num(cur.skills?.martial):0;
  if(!cur||mySkill>=curSkill){
   candidates.push({armyId:a.id,uncommanded:!cur,size:(a.infantry||0)+(a.archers||0)+(a.cavalry||0),curSkill});
  }
 }
 candidates.sort((a,b)=>Number(b.uncommanded)-Number(a.uncommanded)||a.curSkill-b.curSkill||b.size-a.size||a.armyId.localeCompare(b.armyId));
 return candidates[0]?.armyId||null;
}

function rivalTargetForRedress(g,r,p,preLandedLords=null){
 const crown=g.politics.realms[r]?.ruler;
 let landedLords=preLandedLords;
 if(!landedLords){
  landedLords=new Map();
  for(const [prov,h] of Object.entries(g.politics.holdings||{})){
   if(h.realm!==r||!h.lord||h.lord===crown||g.provinces[prov]?.owner!==r||controller(g,prov)!==r)continue;
   if(!landedLords.has(h.lord))landedLords.set(h.lord,prov);
  }
 }
 let best=null;
 for(const [otherId,prov] of landedLords){
  if(otherId===p.id)continue;
  const q=live(g,otherId);
  if(!q||!free(g,q.id))continue;
  const gr=(p.grievances||[]).filter(x=>x.against===otherId).reduce((m,x)=>Math.max(m,num(x.severity)),0);
  const feud=feudStrength(g,p,q);
  const op=personalOpinion(g,p.id,otherId);
  const score=Math.max(gr,feud)+(op<=-30?Math.round(-op*0.5):0);
  if(score<24)continue;
  if(!best||score>best.score||score===best.score&&otherId<best.id){
   best={id:otherId,name:q.name,province:prov,score,feud,grievance:gr};
  }
 }
 return best;
}

function marriageMatchForHousehold(g,r,p){
 const crown=g.politics.realms[r]?.ruler;
 const candidates=[];
 const seekers=[];
 if(!p.spouse&&p.age>=18&&p.age<=50)seekers.push(p);
 for(const cid of p.children||[]){
  const ch=live(g,cid);
  if(ch&&ch.realm===r&&!ch.spouse&&ch.age>=18&&ch.age<=40&&free(g,ch.id))seekers.push(ch);
 }
 if(!seekers.length)return null;
 for(const seeker of seekers){
  for(const q of Object.values(g.politics.people||{})){
   if(!q?.alive||q.realm!==r||q.id===seeker.id||q.id===p.id||q.id===crown||q.house===seeker.house)continue;
   if(q.spouse||q.sex===seeker.sex||q.age<18||q.age>50||Math.abs(q.age-seeker.age)>20||!free(g,q.id)||humanControlsCharacter(g,q.id))continue;
   if(feudStrength(g,seeker,q))continue;
   const op=personalOpinion(g,q.id,seeker.id);
   if(op<-15)continue;
   const landed=Object.values(g.politics.holdings||{}).some(h=>h.realm===r&&h.lord===q.id);
   candidates.push({seekerId:seeker.id,partnerId:q.id,score:(landed?25:8)+op*0.3+num(q.prestige)*0.1});
  }
 }
 candidates.sort((a,b)=>b.score-a.score||a.partnerId.localeCompare(b.partnerId));
 return candidates[0]||null;
}

function changeLoyalty(g,r,id,amount){for(const [,h] of local(g,r,id))h.loyalty=cap(h.loyalty+amount,0,100);}

function councilEndorsement(g,peer,lord,h,regard,loyalty){
 const seats=Object.values(g.politics.realms[peer.realm].council);
 if(seats.includes(peer.id)||seats.includes(lord.id))return;
 const competing=Object.values(g.vassalCourts.petitions).some(x=>
  x.person===peer.id&&x.kind==='council'&&x.status==='pending');
 if(competing)return;
 if(peer.house&&peer.house===lord.house)return 'family representation';
 if(regard>=25&&regard>loyalty)return 'personal patronage';
 const ambitious=peer.traits?.includes('ambitious')||g.agency?.people?.[peer.id]?.agenda==='seek influence';
 if(ambitious)return;
 const skill=Math.max(...Object.values(lord.skills||{}));
 if(skill>=4&&h.loyalty<60&&regard>=loyalty)return 'representation on council';
}

function sharedDemandBacker(g,kind,peer,h,provinceId){
 if(kind==='tax')return h.tax>0;
 if(kind==='trade')return num(g.provinces[provinceId]?.buildings?.market)>0||has(peer,'greedy','diligent');
 if(kind==='autonomy')return h.autonomy<2;
 if(kind==='relief')return g.provinces[provinceId].unrest>=35;
 if(kind==='command')return has(peer,'brave','strategist')||num(peer.skills?.martial)>=3;
 if(kind==='patronage')return has(peer,'zealous','devoted','pillar-of-faith')||num(peer.skills?.learning)>=3;
 if(kind==='marriage')return peer.house&&h.loyalty<55;
 if(kind==='reform')return authorityLevel(g,peer.realm)>=2||g.conflict?.council?.[peer.realm]!=='binding'||has(peer,'just','honest');
 if(kind==='redress')return false;
 return false;
}

// Backers reassess the petition at the audience. Each household gets one voice
// per lord, regardless of the number of provinces held.
export function petitionTerms(g,x,rHoldings=null){
 const {realm,person,kind}=x;
 const crown=g.politics.realms[realm].ruler;
 const lord=live(g,person);
 const holding=g.politics.holdings[x.province];
 const province=g.provinces[x.province];
 const armyId=kind==='command'?commandArmyCandidate(g,realm,lord):null;
 const rival=kind==='redress'?(x.target?live(g,x.target):null)||rivalTargetForRedress(g,realm,lord):null;
 const auth=authorityLevel(g,realm);
 const binding=g.conflict?.council?.[realm]==='binding';

 let cost=0;
 if(kind==='relief')cost=reliefCost;
 else if(kind==='council'&&!Object.values(g.politics.realms[realm].council).includes(person))cost=80;
 else if(kind==='trade')cost=tradeCost;
 else if(kind==='patronage')cost=patronageCost;
 else if(kind==='command'&&!armyId)cost=commandStipend;

 const slot=kind==='council'&&cost?councilSlot(g,realm,lord):null;
 const reformMode=kind==='reform'?(auth>=2?'authority':(!binding?'council':null)):null;

 let grant='Guarantee for 5 years';
 let effect='';
 let available=g.factions[realm].treasury>=cost;

 if(kind==='relief'){
  grant='Fund relief ('+cost+' gold)';
  effect='Spend '+cost+' gold to reduce unrest in this province by up to '+reliefUnrest+'.';
  available=available&&province.unrest>=15;
 }else if(kind==='council'){
  grant=cost?'Appoint '+(slot||'to council')+' ('+cost+' gold)':'Confirm council appointment';
  effect=slot?'Replace the current '+slot+' with '+lord.name+'.':cost?'No eligible seat available.':'Keep '+lord.name+' in office.';
  available=available&&(!cost||Boolean(slot));
 }else if(kind==='tax'){
  grant='Guarantee for 5 years';
  effect='Lower estate tax one step for five years.';
  available=available&&holding.tax>0;
 }else if(kind==='autonomy'){
  grant='Guarantee for 5 years';
  effect='Raise estate autonomy one step for five years.';
  available=available&&holding.autonomy<2;
 }else if(kind==='trade'){
  grant='Grant trade charter ('+cost+' gold)';
  effect='Grant 5-year commercial privileges (+55 estate wealth, +7 merchant approval, tax shield).';
  available=available&&!g.vassalCourts?.guarantees?.[x.province+'|trade'];
 }else if(kind==='command'){
  grant=armyId?'Appoint field commander':'Grant captain commission ('+cost+' gold)';
  effect=armyId?'Place '+lord.name+' in command of army '+armyId+' (+8 military approval, +10 influence).':'Grant '+lord.name+' a 60 gold captaincy stipend and military commission (+8 military approval).';
  available=available&&(Boolean(armyId)||g.factions[realm].treasury>=commandStipend);
 }else if(kind==='patronage'){
  grant='Endow shrines ('+cost+' gold)';
  effect='Spend '+cost+' gold on religious patronage (-8 local unrest, +9 clergy approval, +18 piety).';
  available=available&&!g.vassalCourts?.guarantees?.[x.province+'|patronage'];
 }else if(kind==='marriage'){
  grant='Seal family charter';
  effect='Guarantee '+lord.house+' inheritance charter for 5 years (+18 loyalty, +7 nobility approval, court match if eligible).';
  available=available&&!g.vassalCourts?.guarantees?.[x.province+'|marriage'];
 }else if(kind==='reform'){
  grant=reformMode==='authority'?'Lower crown authority':'Grant binding council charter';
  effect=reformMode==='authority'?'Reduce Crown Authority to '+AUTHORITY[Math.max(0,auth-1)].name+' (+7 nobility approval).':reformMode==='council'?'Enact binding council oversight (+7 nobility approval, strengthens councilors).':'No further reform concession available.';
  available=available&&Boolean(reformMode);
 }else if(kind==='redress'){
  const rName=rival?.name||'rival lord';
  grant='Sanction '+rName;
  effect='Fine '+rName+' 45 estate gold in favour of '+lord.name+', easing the vendetta (-18 rival opinion).';
  available=available&&Boolean(rival);
 }

 const backers=[];
 const seen=new Set([person,crown]);
 for(const [id,h] of (rHoldings||Object.entries(g.politics.holdings))){
  if(h.realm!==realm||seen.has(h.lord)||g.provinces[id]?.owner!==realm||controller(g,id)!==realm)continue;
  const peer=live(g,h.lord);
  if(x.withdrawn===h.lord||!eligible(g,peer)||peer.realm!==realm||humanControlsCharacter(g,peer.id)||peer.noRebelUntil>g.turn)continue;
  if(kind==='redress'&&rival&&peer.id===rival.id)continue;
  const regard=personalOpinion(g,peer.id,person);
  const loyalty=personalOpinion(g,peer.id,crown);
  if(regard<0||loyalty>=45||feudStrength(g,peer,lord)||
     peer.grievances?.some(gr=>gr.against===person&&gr.severity>=30))continue;
  const ally=activeCompact(g,peer.id,person)||houseAlliance(g,peer,lord);
  const shared=sharedDemandBacker(g,kind,peer,h,id);
  const prior=backsLeader(g,peer,lord);
  const endorsement=kind==='council'&&councilEndorsement(g,peer,lord,h,regard,loyalty);
  const mutualEnemy=kind==='redress'&&rival&&(feudStrength(g,peer,rival)>0||personalOpinion(g,peer.id,rival.id)<=-30);
  if(!ally&&!prior&&!endorsement&&!mutualEnemy&&!(shared&&h.loyalty<55&&regard>=loyalty))continue;
  seen.add(peer.id);
  backers.push({id:peer.id,name:peer.name,reason:ally?'alliance':prior?'previous petition':mutualEnemy?'shared rival':endorsement||'shared demand',
   willing:!ally&&!prior&&peer.house!==lord.house&&regard<35&&loyalty>=-15&&h.wealth<150&&h.loyalty>=25,province:id});
 }
 const greedy=lord.traits?.includes('greedy');
 const ambitious=(kind==='council'||kind==='command'||kind==='reform')&&lord.traits?.includes('ambitious');
 const price=75+Math.min(60,backers.length*15)+(greedy?25:0)+(ambitious?30:0);
 const reasons=backers.map(b=>b.name+' ('+b.reason+')');
 if(greedy)reasons.push('greedy petitioner +25 gold');
 if(ambitious)reasons.push('ambition +30 gold');

 // Predicted fallout so players and AI can understand political consequences before choosing.
 const oppositionKind=factionKindForPetition(g,x,lord);
 const factionRisk=kind!=='relief'&&(backers.length>0||holding.loyalty<45||personalOpinion(g,person,crown)<=-25)
  ?'Refusal risks a '+oppositionKind+' faction and deepens opposition.'
  :'Refusal lowers loyalty (-12) and opinion (-15).';

 const summary=(x.reasons?.length?x.reasons.join('. ')+'. ':'')+effect+' '+(reasons.length?reasons.join(', ')+'. ':'')+
  'Settlement costs 75 gold plus 15 per backer (up to 60 extra) and personal demands.';
 const swing=x.withdrawn?null:backers.find(b=>b.willing);
 return {backers,price,summary,swing,grant,available,cost,slot,armyId,reformMode,rivalId:rival?.id||null,demand:petitionDemands[kind],factionRisk,oppositionKind};
}

export function estateGuarantees(g,realm){
 return Object.values(g.vassalCourts?.guarantees||{}).filter(x=>x.realm===realm&&x.until>g.turn);
}

function reviewGuarantees(g,root){
 for(const [key,deal] of Object.entries(root.guarantees||{})){
  const h=g.politics.holdings[deal.province],lord=live(g,h?.lord);
  const ruler=g.politics.realms[deal.realm]?.ruler;
  if(g.turn>=deal.until||!lord||lord.realm!==deal.realm||h.realm!==deal.realm||
     g.provinces[deal.province]?.owner!==deal.realm||lord.id===ruler||
     (lord.id!==deal.lord&&(!deal.house||lord.house!==deal.house))){
   delete root.guarantees[key];
   continue;
  }
  let broken=false;
  if(deal.kind==='tax')broken=h.tax>deal.level;
  else if(deal.kind==='autonomy')broken=h.autonomy<deal.level;
  else if(deal.kind==='marriage')broken=h.successionLaw==='reversion';
  else if(deal.kind==='trade')broken=h.tax>deal.level;
  if(!broken||!live(g,ruler))continue;
  delete root.guarantees[key];
  h.loyalty=cap(h.loyalty-20,0,100);
  changeOpinion(g,lord.id,ruler,-30);
  recordGrievance(g,lord.id,ruler,'broken '+deal.kind+' guarantee at '+deal.province,50);
  applyCrossSystemConsequence(g,deal.realm,deal.kind,'reject',{personId:lord.id,province:deal.province,summary:'Broken '+deal.kind+' guarantee at '+deal.province});
  note(g,deal.realm,lord.id,lord.name+' denounced the breach of '+deal.signer+'’s '+deal.kind+' guarantee at '+deal.province+'.');
 }
}

function factionKindForPetition(g,x,lord){
 if(x.kind==='tax'||x.kind==='trade')return 'tax';
 if(x.kind==='council'||x.kind==='reform')return x.kind==='reform'&&authorityLevel(g,x.realm)>=2?'liberty':'council';
 if(x.kind==='patronage')return 'religious';
 if(x.kind==='autonomy'){
  const ruler=live(g,g.politics.realms[x.realm]?.ruler);
  const op=ruler?personalOpinion(g,lord.id,ruler.id):0;
  const distinct=ruler&&((lord.faith&&ruler.faith&&lord.faith!==ruler.faith)||(lord.culture&&ruler.culture&&lord.culture!==ruler.culture));
  return (op<=-25||distinct)?'independence':'liberty';
 }
 if(x.kind==='command'){
  const est=local(g,x.realm,lord.id);
  const claims=claimantSupport(g,x.realm,est);
  return claims[0]?.claimant?'claimant':'noble';
 }
 return 'noble';
}

function organizeOpposition(g,x,terms){
 const lord=live(g,x.person);
 if(x.kind==='relief'||!lord||lord.noRebelUntil>g.turn||humanControlsCharacter(g,lord.id))return;
 const kind=factionKindForPetition(g,x,lord);
 const memberSet=new Set();
 const hMain=g.politics.holdings[x.province];
 if(hMain&&(hMain.loyalty<48||terms.backers.length>=1&&hMain.loyalty<56))memberSet.add(x.province);
 for(const b of terms.backers){
  const bh=g.politics.holdings[b.province];
  if(bh&&bh.loyalty<52&&(kind!=='tax'||bh.tax>=1))memberSet.add(b.province);
 }
 // Also allow a lone powerful/furious vassal with >=2 holdings or severe resentment to organize an opposition faction.
 if(memberSet.has(x.province)&&memberSet.size<2){
  const ownHoldings=local(g,x.realm,lord.id);
  if(ownHoldings.length>=2&&hMain.loyalty<40){
   for(const [pid] of ownHoldings)memberSet.add(pid);
  }
 }
 const members=[...memberSet];
 if(!members.includes(x.province)||members.length<2)return;
 const active=Object.values(g.conflict?.factions||{}).filter(f=>f.realm===x.realm&&ACTIVE_FACTION_STATUSES.includes(f.status));
 const group=active.find(f=>f.kind===kind);
 const claimantId=kind==='claimant'?claimantSupport(g,x.realm,local(g,x.realm,lord.id))[0]?.claimant||null:null;
 if(group){
  if(group.status!=='organizing')return;
  for(const id of members)joinFaction(g,group.id,id);
  group.pressure=cap((group.pressure||20)+10,0,100);
  group.discontent=group.pressure;
  x.faction=group.id;
 }else if(active.length<4){
  x.faction=createFaction(g,null,x.realm,kind,members,{leader:x.person,claimant:claimantId,pressure:32})?.id;
 }
 if(x.faction)note(g,x.realm,x.person,lord.name+' and the petition’s backers organized a '+kind+' faction.');
}

export function resolveVassalPetition(g,r,id,choice){
 const root=initVassalCourts(g),x=root.petitions[id],f=g.factions[r],p=x&&live(g,x.person),h=x&&g.politics.holdings[x.province];
 const [action,quote]=String(choice).split('/');
 choice=action;
 if(!x||x.realm!==r||x.status!=='pending'||!eligible(g,p)||h?.lord!==p.id||!local(g,r,p.id).some(([key])=>key===x.province)||!['accept','compromise','reject','separate'].includes(choice))return {ok:false,msg:'Petition is no longer available.'};
 const terms=petitionTerms(g,x);
 if(quote!==undefined&&((choice==='compromise'&&Number(quote)!==terms.price)||
   (choice==='separate'&&quote!==terms.swing?.id)))return {ok:false,msg:'The petition terms changed.'};
 const ruler=g.politics.realms[r].ruler;
 if(choice==='separate'){
  const peer=terms.swing;
  if(!peer||f.treasury<40)return {ok:false,msg:'This separate settlement is unavailable.'};
  f.treasury-=40;
  const estate=g.politics.holdings[peer.province];
  estate.wealth=num(estate.wealth)+40;
  x.withdrawn=peer.id;
  changeOpinion(g,peer.id,ruler,8);
  changeOpinion(g,p.id,peer.id,-15);
  const msg=peer.name+' withdrew support in return for 40 gold for the estate. '+p.name+' resents the defection.';
  note(g,r,peer.id,msg);
  return {ok:true,msg};
 }
 if(choice==='accept'){
  if(!terms.available)return {ok:false,msg:'The requested concession is unavailable. Review the current terms.'};
  if(terms.slot){
   const appointment=appointCouncillor(g,r,terms.slot,p.id);
   if(!appointment.ok)return appointment;
  }else f.treasury-=terms.cost;

  if(x.kind==='tax'){
   h.tax--;
  }else if(x.kind==='autonomy'){
   h.autonomy++;
  }else if(x.kind==='relief'){
   const province=g.provinces[x.province];
   province.unrest=Math.max(0,province.unrest-reliefUnrest);
  }else if(x.kind==='trade'){
   h.wealth=num(h.wealth)+55;
   const pr=g.provinces[x.province];
   if(pr&&pr.buildings&&pr.buildings.market<3&&h.wealth>=120){
    pr.buildings.market++;
   }
   root.guarantees[x.province+'|trade']={realm:r,province:x.province,lord:p.id,house:p.house,
    signer:live(g,ruler).name,kind:'trade',level:h.tax,until:g.turn+60};
  }else if(x.kind==='command'){
   if(terms.armyId&&g.armies[terms.armyId]){
    g.military??={version:1,armies:{},sieges:{},mercenaries:{},orders:{},history:[],seed:51923,lastTick:-1};
    g.military.armies[terms.armyId]??={supply:85,fatigue:0,regiments:{},engines:{ram:0,catapult:0,bombard:0},commander:null,lastResupply:-12};
    g.military.armies[terms.armyId].commander=p.id;
    g.armies[terms.armyId].commander=p.name;
   }else{
    h.wealth=num(h.wealth)+35;
    p.wealth=num(p.wealth)+25;
   }
   p.prestige=num(p.prestige)+8;
   p.influence=cap(num(p.influence)+10,0,100);
   if(g.agency?.people?.[p.id])g.agency.people[p.id].influence=p.influence;
  }else if(x.kind==='patronage'){
   const pr=g.provinces[x.province];
   if(pr)pr.unrest=Math.max(0,pr.unrest-8);
   p.piety=num(p.piety)+18;
   root.guarantees[x.province+'|patronage']={realm:r,province:x.province,lord:p.id,house:p.house,
    signer:live(g,ruler).name,kind:'patronage',level:1,until:g.turn+60};
  }else if(x.kind==='marriage'){
   if(h.successionLaw==='reversion')h.successionLaw='customary';
   p.prestige=num(p.prestige)+10;
   const match=marriageMatchForHousehold(g,r,p);
   if(match)personalMarriage(g,match.seekerId,match.partnerId);
   root.guarantees[x.province+'|marriage']={realm:r,province:x.province,lord:p.id,house:p.house,
    signer:live(g,ruler).name,kind:'marriage',level:1,until:g.turn+60};
  }else if(x.kind==='reform'){
   if(terms.reformMode==='authority'&&g.authority?.realms?.[r]){
    g.authority.realms[r].level=Math.max(0,authorityLevel(g,r)-1);
    g.authority.realms[r].changed=g.turn;
   }else if(terms.reformMode==='council'&&g.conflict){
    g.conflict.council??={};
    g.conflict.council[r]='binding';
   }
   p.influence=cap(num(p.influence)+10,0,100);
   if(g.agency?.people?.[p.id])g.agency.people[p.id].influence=p.influence;
  }else if(x.kind==='redress'&&terms.rivalId){
   const rival=live(g,terms.rivalId);
   const rivalEntry=Object.entries(g.politics.holdings||{}).find(([,rh])=>rh.realm===r&&rh.lord===terms.rivalId);
   if(rivalEntry){
    const fine=Math.min(45,Math.max(0,Math.floor(num(rivalEntry[1].wealth))));
    rivalEntry[1].wealth=Math.max(0,num(rivalEntry[1].wealth)-fine);
    h.wealth=num(h.wealth)+Math.max(25,fine);
    rivalEntry[1].loyalty=cap(rivalEntry[1].loyalty-10,0,100);
   }
   if(rival){
    changeOpinion(g,rival.id,ruler,-18);
    recordGrievance(g,rival.id,ruler,'crown sanctioned house in favor of '+p.name,30);
   }
   if(Array.isArray(p.grievances)){
    for(const gr of p.grievances)if(gr.against===terms.rivalId)gr.severity=Math.max(10,gr.severity-20);
   }
  }

  if(x.kind==='tax'||x.kind==='autonomy'){
   root.guarantees??={};
   root.guarantees[x.province+'|'+x.kind]={realm:r,province:x.province,lord:p.id,house:p.house,
    signer:live(g,ruler).name,kind:x.kind,level:h[x.kind],until:g.turn+60};
  }
  changeLoyalty(g,r,p.id,20);
 }else if(choice==='compromise'){
  if(f.treasury<terms.price)return {ok:false,msg:'A settlement requires '+terms.price+' gold.'};
  f.treasury-=terms.price;
  h.wealth=num(h.wealth)+terms.price;
  x.paid=terms.price;
  changeLoyalty(g,r,p.id,9);
 }else{
  changeLoyalty(g,r,p.id,-12);
  if(['command','reform','redress','patronage'].includes(x.kind)&&live(g,ruler)){
   recordGrievance(g,p.id,ruler,'refused '+x.kind+' petition',x.kind==='redress'?35:25);
  }
  for(const xFaction of Object.values(g.conflict?.factions||{})){
   if(xFaction.realm===r&&['organizing','ultimatum'].includes(xFaction.status)&&xFaction.members.includes(x.province)){
    xFaction.pressure=cap(xFaction.pressure+8,0,100);
    xFaction.discontent=xFaction.pressure;
   }
  }
 }
 x.backers=terms.backers.map(b=>b.id);
 signPetition(g,x);
 changeOpinion(g,p.id,ruler,choice==='reject'?-15:choice==='accept'?15:6);
 for(const b of terms.backers){
  const delta=choice==='reject'?-8:choice==='accept'?6:2;
  changeOpinion(g,b.id,ruler,delta);
  changeLoyalty(g,r,b.id,delta);
  if(choice==='reject')changeOpinion(g,b.id,p.id,5);
 }
 if(choice==='reject')organizeOpposition(g,x,terms);
 x.status=choice;x.ended=g.turn;
 const court=root.courts[p.id];
 if(court)court.lastPetition=g.turn;
 const impacts=applyCrossSystemConsequence(g,r,x.kind,choice,{
  personId:p.id,
  province:x.province,
  backers:x.backers,
  targetId:x.target||null,
  summary:p.name+' · '+x.kind+' petition '+choice
 });
 note(g,r,p.id,p.name+' · '+x.kind+' petition '+choice+' · '+x.backers.length+' backers'+(x.paid?' · '+x.paid+' gold':'')+(impacts.length?' · '+impacts.join(', '):'')+'.');
 return {ok:true,msg:'Vassal petition '+(choice==='accept'?'accepted':choice==='reject'?'rejected':'settled')+'.'};
}

export function requestVassalPetition(g,r,id,province,kind,reasons=[],meta={},preCtx=null){
 const root=initVassalCourts(g),p=live(g,id),h=g.politics.holdings[province];
 if(!eligible(g,p)||p.realm!==r||!local(g,r,id,preCtx?.lordHoldings).some(([key])=>key===province)||!Object.hasOwn(petitionDemands,kind))return {ok:false,msg:'Select your controlled estate and a valid petition.'};
 const court=root.courts[id]??={realm:r,agenda:'maintain estates',lastInvestment:-120,lastPetition:-120};
 const pend=pendingVassalPetitions(g,r,preCtx?.lordHoldings);
 if(g.turn-court.lastPetition<36||pend.some(x=>x.person===id)||pend.length>=3)return {ok:false,msg:'Petitions require 36 months between requests and an available audience.'};
 if((kind==='tax'&&h.tax<=0)||(kind==='autonomy'&&h.autonomy>=2)||(kind==='council'&&!councilSlot(g,r,p,preCtx?.est||null))||(kind==='relief'&&g.provinces[province].unrest<15))return {ok:false,msg:'The requested concession is unavailable.'};
 if(kind==='reform'&&authorityLevel(g,r)<2&&g.conflict?.council?.[r]==='binding')return {ok:false,msg:'No political reform concession is available.'};
 if(kind==='redress'&&!meta.target&&!rivalTargetForRedress(g,r,p,preCtx?.landedLords||null))return {ok:false,msg:'No rival lord is eligible for sanction.'};
 const key=id+':'+g.turn;
 root.petitions[key]={id:key,realm:r,person:id,kind,province,reasons,target:meta.target||null,ambition:meta.ambition||null,started:g.turn,deadline:g.turn+12,status:'pending'};
 court.lastPetition=g.turn;
 note(g,r,id,p.name+' petitioned the crown for '+petitionDemands[kind].toLowerCase()+'.');
 return {ok:true,msg:'Petition submitted; the crown will respond.'};
}

// Compare all 10 concrete demands using the unified character profile, lifetime arc,
// and real conditions at each estate. Content, loyal lords conserve influence and invest instead.
function chooseAgenda(g,r,row,p,holdings,preCtx=null){
 const profile=preCtx?.profile||evaluateCharacterProfile(g,p,{holdings,atWar:preCtx?.atWar,councilSet:preCtx?.councilSet,commanderSet:preCtx?.commanderSet});
 const primary=profile?.primary||'protect_family';
 const motive=g.agency?.people?.[p.id]?.agenda;
 const arc=g.agency?.people?.[p.id]?.careerArc;
 const opinion=personalOpinion(g,p.id,g.politics.realms[r].ruler);
 const ambition=p.traits?.includes('ambitious')||motive==='seek influence'||primary==='dynastic_ambition';
 const wealth=p.traits?.includes('greedy')||motive==='accumulate wealth'||primary==='accumulate_wealth';
 const guard=motive==='secure household'||motive==='develop ability'||primary==='protect_family';
 const caretaker=guard||p.traits?.some(t=>['just','generous','diligent'].includes(t));
 const outstanding=g.vassalCourts.guarantees||{};
 const auth=authorityLevel(g,r);
 const bindingCouncil=g.conflict?.council?.[r]==='binding';
 const atWar=preCtx?preCtx.atWar:Object.values(g.conflict?.wars||{}).some(w=>w.status==='active'&&(w.attacker===r||w.defender===r));
 const candidates=[];

 for(const [province,h] of holdings){
  const pr=g.provinces[province];
  const friction=Math.max(0,55-h.loyalty);
  const poor=Math.max(0,180-num(h.wealth))/15;
  const reasons=['Estate loyalty '+Math.round(h.loyalty)+'/100'];

  // 1. Tax relief
  if(h.tax>0&&h.loyalty<65&&!h.exemptions?.tax&&!outstanding[province+'|tax']){
   candidates.push({kind:'tax',province,ambition:'accumulate_wealth',
    score:22*h.tax+friction*.6+poor+(wealth?24:0),
    reasons:[...reasons,'Current tax tier '+h.tax+'/2',wealth?'Household seeks wealth':'Estate reserves '+Math.floor(num(h.wealth))+' gold']});
  }

  // 2. Trading privileges (accumulate wealth / commercial estates)
  if(h.loyalty<72&&!outstanding[province+'|trade']&&(wealth||num(pr.buildings?.market)>0||p.role==='merchant')&&h.tax<2){
   const marketBonus=num(pr.buildings?.market)*10;
   candidates.push({kind:'trade',province,ambition:'accumulate_wealth',
    score:28+marketBonus+friction*.3+(primary==='accumulate_wealth'?14:6),
    reasons:[...reasons,'Seeks commercial privileges',marketBonus?'Local market infrastructure':'House aims to expand estate revenues']});
  }

  // 3. Greater autonomy / independence
  if(h.autonomy<2&&h.loyalty<64&&!outstanding[province+'|autonomy']){
   candidates.push({kind:'autonomy',province,ambition:primary==='independence'?'independence':'protect_family',
    score:21*(2-h.autonomy)+friction*.75+Math.max(0,-opinion)*.3+(guard?15:0)+(primary==='independence'?16:0)+(opinion<=-10?8:0),
    reasons:[...reasons,'Autonomy tier '+h.autonomy+'/2','Opinion of the ruler '+opinion]});
  }

  // 4. Emergency relief
  if(caretaker&&pr.unrest>=42&&h.loyalty<78&&num(h.wealth)<180){
   candidates.push({kind:'relief',province,ambition:'protect_family',
    score:Math.min(48,pr.unrest*.72)+poor+(guard?12:4),
    reasons:['Local unrest '+Math.round(pr.unrest)+'/100','Estate reserves '+Math.floor(num(h.wealth))+' gold']});
  }

  // 5. Religious patronage (religious devotion)
  if(h.loyalty<76&&!outstanding[province+'|patronage']&&(primary==='religious_devotion'||has(p,'zealous','devoted','pillar-of-faith','humble')||p.role==='clergy'||num(p.skills?.learning)>=4)){
   const piousScore=36+(has(p,'zealous','pillar-of-faith')?16:8)+(num(p.skills?.learning)>=4?8:0)+(pr.unrest>=20&&pr.unrest<45?8:0)+friction*.3;
   candidates.push({kind:'patronage',province,ambition:'religious_devotion',
    score:piousScore,
    reasons:[...reasons,'Devotion to temple patronage',has(p,'zealous')?'Zealous conviction':'Seeks sacred endowment for '+province]});
  }

  // 6. Family protection & marriage charter (protect family)
  const needsMarriage=!p.spouse&&(p.age>=18&&p.age<=48)||(p.children||[]).some(cid=>{const c=live(g,cid);return c&&!c.spouse&&c.age>=18;});
  if(h.loyalty<72&&h.tax<2&&!outstanding[province+'|marriage']&&(h.successionLaw==='reversion'||(needsMarriage&&pr.unrest<42&&(primary==='protect_family'||arc?.stage==='powerful_marriage')))){
   const famScore=34+(h.successionLaw==='reversion'?24:0)+(arc?.stage==='powerful_marriage'?14:0)+(needsMarriage?10:0)+friction*.3;
   candidates.push({kind:'marriage',province,ambition:'protect_family',
    score:famScore,
    reasons:[...reasons,h.successionLaw==='reversion'?'Resists crown reversion charter':'Seeks crown-backed family marriage & inheritance security']});
  }
 }

 const primaryProv=holdings[0][0];
 const primaryHolding=holdings[0][1];

 // 7. Military command (military ambition / war / seek_office_or_command arc)
 const wantsCommand=(primary==='military_ambition'||has(p,'brave','strategist','duelist')||(arc?.stage==='seek_office_or_command'&&num(p.skills?.martial)>=3))&&num(p.skills?.martial)>=3;
 const armyCand=wantsCommand?commandArmyCandidate(g,r,p,preCtx?.armies||null):null;
 if(wantsCommand&&primaryHolding.loyalty<72&&primaryHolding.tax<2&&(armyCand||atWar)){
  const cmdScore=33+num(p.skills?.martial)*3+(atWar?12:0)+(armyCand?8:0)+(primary==='military_ambition'?10:0)+Math.max(0,55-row.loyalty)*.3;
  candidates.push({kind:'command',province:primaryProv,ambition:'military_ambition',
   score:cmdScore,
   reasons:['Martial skill '+num(p.skills?.martial)+'/5',atWar?'Realm is at war and needs proven captains':'Seeks military command and campaign honors']});
 }

 // 8. Council appointment (seek influence / powerful vassal)
 if((ambition||row.powerful)&&row.loyalty<64&&councilSlot(g,r,p,preCtx?.est||null)){
  candidates.push({kind:'council',province:primaryProv,ambition:'dynastic_ambition',
   score:42+Math.max(0,50-row.loyalty)*.55+(row.grievance?10:0)+Math.max(0,-opinion)*.15+(arc?.stage==='seek_office_or_command'?6:0),
   reasons:['The lord seeks influence','Estate loyalty '+Math.round(row.loyalty)+'/100','An eligible council seat is available']});
 }

 // 9. Charter of political reform (high crown authority or advisory council + reformist/ambitious lord)
 if((auth>=2||!bindingCouncil)&&row.loyalty<68&&primaryHolding.tax<2&&(primary==='political_reform'||(auth>=2&&row.loyalty<55))){
  const reformScore=34+(auth>=2?16:6)+(!bindingCouncil?8:0)+(has(p,'just','honest')?10:0)+Math.max(0,55-row.loyalty)*.4;
  candidates.push({kind:'reform',province:primaryProv,ambition:'political_reform',
   score:reformScore,
   reasons:['Estate loyalty '+Math.round(row.loyalty)+'/100',auth>=2?'Opposes '+AUTHORITY[auth].name:'Demands binding council voice']});
 }

 // 10. Sanction rival house (revenge / active feud or severe grievance against another lord)
 const rival=rivalTargetForRedress(g,r,p,preCtx?.landedLords||null);
 if(rival&&row.loyalty<78&&primaryHolding.tax<2){
  const revScore=34+Math.min(30,rival.score*.6)+(primary==='revenge'?14:0);
  candidates.push({kind:'redress',province:primaryProv,target:rival.id,ambition:'revenge',
   score:revScore,
   reasons:['Active vendetta against '+rival.name,'Demands crown sanction over '+(rival.feud?'family feud':'personal grievance')]});
 }

 return candidates.filter(x=>x.score>=42).sort((a,b)=>b.score-a.score||
  a.province.localeCompare(b.province)||a.kind.localeCompare(b.kind))[0]||null;
}

export function tickVassalCourts(g){
 const root=initVassalCourts(g);
 if(root.lastTick===g.turn)return;
 root.lastTick=g.turn;
 reviewGuarantees(g,root);
 reviewBlocs(g);
 if(g.turn%6!==0){
  for(const x of Object.values(root.petitions)){
   if(x.status==='pending'&&g.turn>=x.deadline&&!resolveVassalPetition(g,x.realm,x.id,'reject').ok){
    x.status='lapsed';
    x.ended=g.turn;
   }
  }
  return;
 }
 const holdingsByRealm=new Map(),holdingsByRealmLord=new Map();
 for(const [k,h] of Object.entries(g.politics?.holdings||{})){
  if(!h?.realm||g.provinces?.[k]?.owner!==h.realm)continue;
  let rArr=holdingsByRealm.get(h.realm);if(!rArr){rArr=[];holdingsByRealm.set(h.realm,rArr);}rArr.push([k,h]);
  if(controller(g,k)===h.realm&&h.lord){
   const rlKey=h.realm+'|'+h.lord;
   let lArr=holdingsByRealmLord.get(rlKey);if(!lArr){lArr=[];holdingsByRealmLord.set(rlKey,lArr);}lArr.push([k,h]);
  }
 }
 for(const [id,x] of Object.entries(root.petitions)){
  if(x.status!=='pending'){if(g.turn-x.ended>72)delete root.petitions[id];continue;}
  if(!pendingVassalPetitions(g,x.realm,holdingsByRealmLord).some(q=>q.id===id)){x.status='lapsed';x.ended=g.turn;continue;}
  if(!humanControlsRealm(g,x.realm)){
   const f=g.factions[x.realm],p=live(g,x.person),est=politicalEstates(g,x.realm,holdingsByRealm.get(x.realm)||[]),row=est.byLord[p.id];
   const needsSeat=x.kind==='council'&&!Object.values(g.politics.realms[x.realm].council).includes(p.id);
   let terms=petitionTerms(g,x,holdingsByRealm.get(x.realm)||[]);
   const contestedSeat=needsSeat&&!councilSlot(g,x.realm,p,est);
   const vulnerable=terms.swing&&terms.backers.length===1&&
    g.politics.holdings[terms.swing.province].loyalty<50&&
    g.politics.holdings[x.province].loyalty<54;
   const preserveSeat=needsSeat&&(contestedSeat||p.traits?.includes('ambitious')||
    personalOpinion(g,g.politics.realms[x.realm].ruler,p.id)<0);
   const avoidConcession=vulnerable&&(preserveSeat||!rivalCanSpend(g,x.realm,terms.price));
   if(avoidConcession&&rivalCanSpend(g,x.realm,40)&&resolveVassalPetition(g,x.realm,id,'separate').ok){
    resolveVassalPetition(g,x.realm,id,'reject');
    continue;
   }
   if(terms.swing&&terms.backers.length===2&&!row?.powerful&&row?.loyalty>=35&&
      rivalCanSpend(g,x.realm,40+terms.price)&&resolveVassalPetition(g,x.realm,id,'separate').ok){
    terms=petitionTerms(g,x);
   }
   const pressure=row?.powerful||row?.loyalty<35||terms.backers.length>=2||(x.kind==='command'&&terms.armyId);
   const canAccept=terms.available&&(!terms.cost||rivalCanSpend(g,x.realm,terms.cost));
   const canSettle=f.treasury>300&&rivalCanSpend(g,x.realm,terms.price);
   const choice=pressure&&canAccept?'accept':canSettle?'compromise':'reject';
   if(!resolveVassalPetition(g,x.realm,id,choice).ok)resolveVassalPetition(g,x.realm,id,'reject');
  }else if(g.turn>=x.deadline)resolveVassalPetition(g,x.realm,id,'reject');
 }
 const atWarRealms=new Set(),commanderSet=new Set(),armiesByRealm=new Map();
 for(const w of Object.values(g.conflict?.wars||{}))if(w?.status==='active'){if(w.attacker)atWarRealms.add(w.attacker);if(w.defender)atWarRealms.add(w.defender);}
 for(const a of Object.values(g.military?.armies||{}))if(a?.commander)commanderSet.add(a.commander);
 for(const a of Object.values(g.armies||{})){if(!a?.owner||a.contingent||(a.infantry+a.archers+a.cavalry)<=0)continue;let arr=armiesByRealm.get(a.owner);if(!arr){arr=[];armiesByRealm.set(a.owner,arr);}arr.push(a);}
 const peopleByRealm=new Map();
 for(const p of Object.values(g.politics?.people||{})){if(!p?.alive||!p.realm)continue;let arr=peopleByRealm.get(p.realm);if(!arr){arr=[];peopleByRealm.set(p.realm,arr);}arr.push(p);}
 for(const r of Object.keys(g.politics.realms)){
  const rHoldings=holdingsByRealm.get(r)||[];
  const est=politicalEstates(g,r,rHoldings);
  const crown=g.politics.realms[r]?.ruler;
  const landedLords=new Map();
  for(const [prov,h] of rHoldings){
   if(!h.lord||h.lord===crown||controller(g,prov)!==r)continue;
   if(!landedLords.has(h.lord))landedLords.set(h.lord,prov);
  }
  const atWar=atWarRealms.has(r),councilSet=new Set(Object.values(g.politics.realms[r]?.council||{}));
  const rArmies=armiesByRealm.get(r)||[],rPeople=peopleByRealm.get(r)||[];
  for(const row of est.rows){
   const p=live(g,row.id);
   if(!eligible(g,p))continue;
   const holdings=holdingsByRealmLord.get(r+'|'+p.id)||[];
   if(!holdings.length)continue;
   const court=root.courts[p.id]??={realm:r,agenda:'maintain estates',lastInvestment:-120,lastPetition:-120};
   court.realm=r;
   if(humanControlsCharacter(g,p.id))continue;
   const profile=evaluateCharacterProfile(g,p,{holdings,atWar,councilSet,commanderSet,realmPeople:rPeople});
   const request=chooseAgenda(g,r,row,p,holdings,{atWar,landedLords,est,armies:rArmies,profile,councilSet,commanderSet});
   court.agenda=request?agendaLabels[request.kind]:(profile?.primaryLabel?.toLowerCase()||'develop estates');
   if(request&&g.turn-court.lastPetition>=36){
    requestVassalPetition(g,r,p.id,request.province,request.kind,request.reasons,{target:request.target,ambition:request.ambition},{lordHoldings:holdingsByRealmLord,est,landedLords});
   }
   // Autonomous vassal treasury & estate management (no crown treasury drained).
   if(!request&&g.turn-court.lastInvestment>=24){
    const invest=holdings.filter(([id,h])=>h.wealth>=180&&g.provinces[id].development<20).sort(([a],[b])=>g.provinces[a].development-g.provinces[b].development||a.localeCompare(b))[0];
    if(invest){
     const [id,h]=invest,pr=g.provinces[id];
     h.wealth-=120;pr.development++;pr.unrest=cap(pr.unrest-3,0,100);
     // Optionally upgrade local farm/market/barracks aligned with lord's ambition.
     if(h.wealth>=160){
      const pref=profile?.primary==='military_ambition'?'barracks':profile?.primary==='accumulate_wealth'?'market':'farm';
      const bKind=(pr.buildings[pref]||0)<3?pref:(pr.buildings.farm<3?'farm':pr.buildings.market<3?'market':null);
      if(bKind){h.wealth-=100;pr.buildings[bKind]++;}
     }
     court.lastInvestment=g.turn;
    }else if(holdings[0]&&holdings[0][1].wealth>=140){
     holdings[0][1].wealth-=40;p.wealth=num(p.wealth)+40;
     court.lastInvestment=g.turn;
    }
   }
  }
 }
 for(const id of Object.keys(root.courts))if(!live(g,id))delete root.courts[id];
}
