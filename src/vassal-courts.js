import {backsLeader,signPetition,reviewBlocs} from './estate-blocs.js';
import {feudStrength} from './family-legacies.js';
import {createFaction,joinFaction,ACTIVE_FACTION_STATUSES} from './political-conflict.js';
import {personalOpinion,changeOpinion} from './opinions.js';
import {activeCompact} from './household-plans.js';
import {houseAlliance} from './house-strategy.js';
import {recordGrievance} from './character-agency.js';
import {appointCouncillor} from './dynastic-politics.js';
import {rivalCanSpend} from './campaign-balance.js';
import {humanControlsRealm,humanControlsCharacter} from './player-career.js';
import {feudalHierarchy} from './feudal-obligations.js';
// Landed subjects are autonomous estate managers with personal treasuries, saved petitions, and agendas.
import {politicalEstates} from './realm-authority.js';
import {controller} from './campaign-war.js';

const cap=(x,a,b)=>Math.max(a,Math.min(b,x)),num=n=>Number.isFinite(n)?n:0;
const live=(g,id)=>{const p=g.politics?.people?.[id];return p?.alive?p:null;};
const free=(g,id)=>live(g,id)&&g.feudal?.prisoners?.[id]?.status!=='held';
const petitionDemands={
 tax:'Lower taxation',autonomy:'Greater autonomy',council:'Council appointment',relief:'Emergency relief'
};
const agendaLabels={
 tax:'reduce tax burden',autonomy:'secure estate autonomy',council:'seek council office',relief:'restore order at home'
};
const reliefCost=90, reliefUnrest=12;
const skills={chancellor:'diplomacy',marshal:'martial',steward:'stewardship',spymaster:'intrigue',scholar:'learning'};

export function initVassalCourts(g){return g.vassalCourts??={version:1,courts:{},petitions:{},history:[],lastTick:-1};}
export function vassalCourt(g,id){return g.vassalCourts?.courts?.[id]||null;}
export function vassalLiege(g,id){const p=live(g,id);if(!p)return null;const h=feudalHierarchy(g,p.realm);return h.byLord[id]?.liege??null;}

function note(g,r,id,message){
 const s=initVassalCourts(g);
 s.history.unshift({realm:r,person:id,turn:g.turn,message});
 s.history=s.history.slice(0,160);
 if(r===g.player){g.log.unshift({date:g.year+' · month '+(g.month+1),text:message});g.log=g.log.slice(0,45);}
}
function local(g,r,id){return Object.entries(g.politics.holdings).filter(([k,h])=>h.realm===r&&h.lord===id&&g.provinces[k]?.owner===r&&controller(g,k)===r);}
function eligible(g,p){return p&&p.age>=18&&free(g,p.id)&&p.id!==g.politics.realms[p.realm]?.ruler;}

export function pendingVassalPetitions(g,r){
 return Object.values(g.vassalCourts?.petitions||{}).filter(x=>x.realm===r&&x.status==='pending'&&eligible(g,live(g,x.person))&&local(g,r,x.person).some(([id])=>id===x.province));
}

function councilSlot(g,r,p){
 const realm=g.politics.realms[r],est=politicalEstates(g,r);
 if(Object.values(realm.council).includes(p.id))return null;
 if(Object.values(g.royalCourt?.realms?.[r]?.offices||{}).some(o=>o.person===p.id))return null;
 return Object.entries(realm.council).filter(([role,id])=>!est.byLord[id]?.powerful&&num(p.skills?.[skills[role]])>=num(g.politics.people[id]?.skills?.[skills[role]])-1).sort((a,b)=>num(p.skills?.[skills[b[0]]])-num(p.skills?.[skills[a[0]]])||a[0].localeCompare(b[0]))[0]?.[0]||null;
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

// Backers reassess the petition at the audience. Each household gets one voice
// per lord, regardless of the number of provinces held.
export function petitionTerms(g,x){
 const {realm,person,kind}=x;
 const crown=g.politics.realms[realm].ruler;
 const lord=live(g,person);
 const holding=g.politics.holdings[x.province];
 const province=g.provinces[x.province];
 const cost=kind==='relief'?reliefCost:kind==='council'&&!Object.values(g.politics.realms[realm].council).includes(person)?80:0;
 const slot=kind==='council'&&cost?councilSlot(g,realm,lord):null;
 const grant=kind==='relief'?'Fund relief ('+cost+' gold)':kind==='council'?(cost?'Appoint '+(slot||'to council')+' ('+cost+' gold)':'Confirm council appointment'):'Guarantee for 5 years';
 const effect=kind==='relief'?'Spend '+cost+' gold to reduce unrest in this province by up to '+reliefUnrest+'.':
  kind==='council'?(slot?'Replace the current '+slot+' with '+lord.name+'.':cost?'No eligible seat available.':'Keep '+lord.name+' in office.'):
  kind==='tax'?'Lower estate tax one step for five years.':'Raise estate autonomy one step for five years.';
 const available=g.factions[realm].treasury>=cost&&
  (kind!=='council'||!cost||Boolean(slot))&&(kind!=='tax'||holding.tax>0)&&
  (kind!=='autonomy'||holding.autonomy<2)&&(kind!=='relief'||province.unrest>=15);
 const backers=[];
 const seen=new Set([person,crown]);
 for(const [id,h] of Object.entries(g.politics.holdings)){
  if(h.realm!==realm||seen.has(h.lord)||g.provinces[id]?.owner!==realm||controller(g,id)!==realm)continue;
  const peer=live(g,h.lord);
  if(x.withdrawn===h.lord||!eligible(g,peer)||peer.realm!==realm||humanControlsCharacter(g,peer.id)||peer.noRebelUntil>g.turn)continue;
  const regard=personalOpinion(g,peer.id,person);
  const loyalty=personalOpinion(g,peer.id,crown);
  if(regard<0||loyalty>=45||feudStrength(g,peer,lord)||
     peer.grievances?.some(gr=>gr.against===person&&gr.severity>=30))continue;
  const ally=activeCompact(g,peer.id,person)||houseAlliance(g,peer,lord);
  const shared=kind==='tax'?h.tax>0:kind==='autonomy'?h.autonomy<2:kind==='relief'?g.provinces[id].unrest>=35:false;
  const prior=backsLeader(g,peer,lord);
  const endorsement=kind==='council'&&councilEndorsement(g,peer,lord,h,regard,loyalty);
  if(!ally&&!prior&&!endorsement&&!(shared&&h.loyalty<50&&regard>=loyalty))continue;
  seen.add(peer.id);
  backers.push({id:peer.id,name:peer.name,reason:ally?'alliance':prior?'previous petition':endorsement||'shared demand',
   willing:!ally&&!prior&&peer.house!==lord.house&&regard<35&&loyalty>=-15&&h.wealth<150&&h.loyalty>=25,province:id});
 }
 const greedy=lord.traits?.includes('greedy');
 const ambitious=kind==='council'&&lord.traits?.includes('ambitious');
 const price=75+Math.min(60,backers.length*15)+(greedy?25:0)+(ambitious?30:0);
 const reasons=backers.map(b=>b.name+' ('+b.reason+')');
 if(greedy)reasons.push('greedy petitioner +25 gold');
 if(ambitious)reasons.push('ambition for office +30 gold');
 const summary=(x.reasons?.length?x.reasons.join('. ')+'. ':'')+effect+' '+(reasons.length?reasons.join(', ')+'. ':'')+
  'Settlement costs 75 gold plus 15 per backer (up to 60 extra) and personal demands.';
 const swing=x.withdrawn?null:backers.find(b=>b.willing);
 return {backers,price,summary,swing,grant,available,cost,slot,demand:petitionDemands[kind]};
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
  const broken=deal.kind==='tax'?h.tax>deal.level:h.autonomy<deal.level;
  if(!broken||!live(g,ruler))continue;
  delete root.guarantees[key];
  h.loyalty=cap(h.loyalty-20,0,100);
  changeOpinion(g,lord.id,ruler,-30);
  recordGrievance(g,lord.id,ruler,'broken '+deal.kind+' guarantee at '+deal.province,50);
  note(g,deal.realm,lord.id,lord.name+' denounced the breach of '+deal.signer+'’s '+deal.kind+' guarantee at '+deal.province+'.');
 }
}

function organizeOpposition(g,x,terms){
 const lord=live(g,x.person);
 if(x.kind==='relief'||!terms.backers.length||lord.noRebelUntil>g.turn||humanControlsCharacter(g,lord.id))return;
 const kind=x.kind==='tax'?'tax':x.kind==='council'?'council':'liberty';
 const members=[x.province,...terms.backers.map(b=>b.province)].filter(id=>{
  const h=g.politics.holdings[id];
  return h.loyalty<42&&(kind!=='tax'||h.tax===2);
 });
 if(!members.includes(x.province)||members.length<2)return;
 const active=Object.values(g.conflict?.factions||{}).filter(f=>f.realm===x.realm&&ACTIVE_FACTION_STATUSES.includes(f.status));
 const group=active.find(f=>f.kind===kind);
 if(group){
  if(group.status!=='organizing')return;
  for(const id of members)joinFaction(g,group.id,id);
  x.faction=group.id;
 }else if(active.length<4){
  x.faction=createFaction(g,null,x.realm,kind,members,{leader:x.person,pressure:30})?.id;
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
  if(x.kind==='tax')h.tax--;
  else if(x.kind==='autonomy')h.autonomy++;
  else if(x.kind==='relief'){
   const province=g.provinces[x.province];
   province.unrest=Math.max(0,province.unrest-reliefUnrest);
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
 note(g,r,p.id,p.name+' · '+x.kind+' petition '+choice+' · '+x.backers.length+' backers'+(x.paid?' · '+x.paid+' gold':'')+'.');
 return {ok:true,msg:'Vassal petition '+(choice==='accept'?'accepted':choice==='reject'?'rejected':'settled')+'.'};
}

export function requestVassalPetition(g,r,id,province,kind,reasons=[]){
 const root=initVassalCourts(g),p=live(g,id),h=g.politics.holdings[province];
 if(!eligible(g,p)||p.realm!==r||!local(g,r,id).some(([key])=>key===province)||!Object.hasOwn(petitionDemands,kind))return {ok:false,msg:'Select your controlled estate and a valid petition.'};
 const court=root.courts[id]??={realm:r,agenda:'maintain estates',lastInvestment:-120,lastPetition:-120};
 if(g.turn-court.lastPetition<36||pendingVassalPetitions(g,r).some(x=>x.person===id)||pendingVassalPetitions(g,r).length>=3)return {ok:false,msg:'Petitions require 36 months between requests and an available audience.'};
 if((kind==='tax'&&h.tax<=0)||(kind==='autonomy'&&h.autonomy>=2)||(kind==='council'&&!councilSlot(g,r,p))||(kind==='relief'&&g.provinces[province].unrest<15))return {ok:false,msg:'The requested concession is unavailable.'};
 const key=id+':'+g.turn;
 root.petitions[key]={id:key,realm:r,person:id,kind,province,reasons,started:g.turn,deadline:g.turn+12,status:'pending'};
 court.lastPetition=g.turn;
 note(g,r,id,p.name+' petitioned the crown for '+kind+'.');
 return {ok:true,msg:'Petition submitted; the crown will respond.'};
}

// Compare concrete demands using the personal agenda and conditions at each
// estate. A discontented lord can still choose to conserve their influence.
function chooseAgenda(g,r,row,p,holdings){
 const motive=g.agency?.people?.[p.id]?.agenda;
 const opinion=personalOpinion(g,p.id,g.politics.realms[r].ruler);
 const ambition=p.traits?.includes('ambitious')||motive==='seek influence';
 const wealth=p.traits?.includes('greedy')||motive==='accumulate wealth';
 const guard=motive==='secure household'||motive==='develop ability';
 const caretaker=guard||p.traits?.some(t=>['just','generous','diligent'].includes(t));
 const outstanding=g.vassalCourts.guarantees||{};
 const candidates=[];
 for(const [province,h] of holdings){
  const pr=g.provinces[province];
  const friction=Math.max(0,55-h.loyalty);
  const poor=Math.max(0,180-num(h.wealth))/15;
  const reasons=['Estate loyalty '+Math.round(h.loyalty)+'/100'];
  if(h.tax>0&&h.loyalty<63&&!h.exemptions?.tax&&!outstanding[province+'|tax']){
   candidates.push({kind:'tax',province,score:22*h.tax+friction*.6+poor+(wealth?24:0),
    reasons:[...reasons,'Current tax tier '+h.tax+'/2',wealth?'Household seeks wealth':'Estate reserves '+Math.floor(num(h.wealth))+' gold']});
  }
  if(h.autonomy<2&&h.loyalty<62&&!outstanding[province+'|autonomy']){
   candidates.push({kind:'autonomy',province,score:21*(2-h.autonomy)+friction*.75+Math.max(0,-opinion)*.3+(guard?15:0),
    reasons:[...reasons,'Autonomy tier '+h.autonomy+'/2','Opinion of the ruler '+opinion]});
  }
  if(caretaker&&pr.unrest>=42&&h.loyalty<78&&num(h.wealth)<180){
   candidates.push({kind:'relief',province,score:Math.min(38,pr.unrest*.65)+poor+(guard?10:4),
    reasons:['Local unrest '+Math.round(pr.unrest)+'/100','Estate reserves '+Math.floor(num(h.wealth))+' gold']});
  }
 }
 if(ambition&&row.grievance&&row.loyalty<60&&councilSlot(g,r,p)){
  candidates.push({kind:'council',province:holdings[0][0],
   score:45+Math.max(0,45-row.loyalty)*.55+Math.max(0,-opinion)*.15,
   reasons:['The lord seeks influence','Estate loyalty '+Math.round(row.loyalty)+'/100','An eligible council seat is available']});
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
  if(!pendingVassalPetitions(g,x.realm).some(q=>q.id===id)){x.status='lapsed';x.ended=g.turn;continue;}
  if(!humanControlsRealm(g,x.realm)){
   const f=g.factions[x.realm],p=live(g,x.person),est=politicalEstates(g,x.realm,holdingsByRealm.get(x.realm)||[]),row=est.byLord[p.id];
   const needsSeat=x.kind==='council'&&!Object.values(g.politics.realms[x.realm].council).includes(p.id);
   let terms=petitionTerms(g,x);
   const contestedSeat=needsSeat&&!councilSlot(g,x.realm,p);
   // If a refusal could unite two disloyal estates, a smaller grant may
   // avoid a faction while preserving the existing council or contract.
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
   const pressure=row?.powerful||row?.loyalty<35||terms.backers.length>=2;
   const canAccept=terms.available&&(!terms.cost||rivalCanSpend(g,x.realm,terms.cost));
   const canSettle=f.treasury>300&&rivalCanSpend(g,x.realm,terms.price);
   const choice=pressure&&canAccept?'accept':canSettle?'compromise':'reject';
   if(!resolveVassalPetition(g,x.realm,id,choice).ok)resolveVassalPetition(g,x.realm,id,'reject');
  }else if(g.turn>=x.deadline)resolveVassalPetition(g,x.realm,id,'reject');
 }
 for(const r of Object.keys(g.politics.realms)){
  const est=politicalEstates(g,r,holdingsByRealm.get(r)||[]);
  for(const row of est.rows){
   const p=live(g,row.id);
   if(!eligible(g,p))continue;
   const holdings=holdingsByRealmLord.get(r+'|'+p.id)||[];
   if(!holdings.length)continue;
   const court=root.courts[p.id]??={realm:r,agenda:'maintain estates',lastInvestment:-120,lastPetition:-120};
   court.realm=r;
   if(humanControlsCharacter(g,p.id))continue;
   const request=chooseAgenda(g,r,row,p,holdings);
   court.agenda=request?agendaLabels[request.kind]:(p.traits?.includes('ambitious')?'expand influence':p.traits?.includes('greedy')?'accumulate wealth':'develop estates');
   if(request&&g.turn-court.lastPetition>=36)requestVassalPetition(g,r,p.id,request.province,request.kind,request.reasons);
   // Autonomous vassal treasury & estate management (no crown treasury drained).
   if(!request&&g.turn-court.lastInvestment>=24){
    const invest=holdings.filter(([id,h])=>h.wealth>=180&&g.provinces[id].development<20).sort(([a],[b])=>g.provinces[a].development-g.provinces[b].development||a.localeCompare(b))[0];
    if(invest){
     const [id,h]=invest,pr=g.provinces[id];
     h.wealth-=120;pr.development++;pr.unrest=cap(pr.unrest-3,0,100);
     // Optionally upgrade local farm/market if buildings below 3 and wealthy.
     if(h.wealth>=160){
      const bKind=pr.buildings.farm<3?'farm':pr.buildings.market<3?'market':null;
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
