import {feudStrength} from './family-legacies.js';
import {personalOpinion} from './opinions.js';
import {humanControlsCharacter,humanControlsRealm} from './player-career.js';

const trait=(p,t)=>p.traits?.includes(t);
const directed=(g,p,q)=>personalOpinion(g,p.id,q.id)-Math.ceil(feudStrength(g,p,q)/2);
const loyalKin=(p,q)=>p.spouse===q.id || p.house && p.house===q.house;
const free=(g,p)=>p?.alive && p.age>=18 && g.feudal?.prisoners?.[p.id]?.status!=='held';
const player=(g,p)=>humanControlsCharacter(g,p.id) ||
  (humanControlsRealm(g,p.realm)&&g.politics.realms[p.realm]?.ruler===p.id);
const grievance=(p,id)=>Math.max(0,...(p.grievances||[]).filter(x=>x.against===id).map(x=>x.severity||0));
const discontent=(rows,id)=>Math.max(0,...(rows.get(id)||[]).map(([,h])=>65-h.loyalty));

export function activeCompact(g,a,b){
 const x=g.agency?.people?.[a]?.compact;
 if(!x||x.partner!==b||x.until<=g.turn)return false;
 const y=g.agency.people[b]?.compact,p=g.politics.people[a],q=g.politics.people[b];
 return y?.partner===a && y.until>g.turn && p?.alive && q?.alive && p.realm===q.realm &&
  directed(g,p,q)>-20 && directed(g,q,p)>-20 && grievance(p,b)<45 && grievance(q,a)<45;
}

export function reviewCompacts(g,root){
 for(const [id,x] of Object.entries(root.people)){
  if(x.compact&&!activeCompact(g,id,x.compact.partner))delete x.compact;
 }
}

// Rank a proposal from the prospective recruit's perspective. A shared enemy
// can outweigh personal dislike, but the organizer cannot commandeer a player.
export function coalitionPartner(g,p,peers,rows,target,{landed=false,available=()=>true}={}){
 if(!target||!free(g,p))return;
 let winner,best=-Infinity;
 for(const q of peers){
  if(!free(g,q)||q.id===p.id||q.id===target.id||p.realm!==q.realm||player(g,q)||
     q.id===g.politics.realms[p.realm]?.ruler||q.noRebelUntil>g.turn||!available(q))continue;
  if(landed&&!rows.get(q.id)?.length)continue;
  const against=directed(g,q,target),toward=directed(g,q,p);
  const wrong=Math.max(grievance(q,target.id),feudStrength(g,q,target)),unrest=discontent(rows,q.id);
  if(toward<=-35||grievance(q,p.id)>=45||against>=40&&wrong<45)continue;
  const allied=activeCompact(g,p.id,q.id);
  if(!allied&&wrong<20&&unrest<10&&against>-10)continue;
  const consent=toward*.6-against*.7+wrong+unrest+(allied?28:0)+
   (trait(q,'ambitious')?10:0)-(trait(q,'content')?18:0)-(loyalKin(q,target)?12:0);
  if(consent<10)continue;
  const score=consent+directed(g,p,q)*.3+Math.min(24,(rows.get(q.id)?.length||0)*8);
  if(score>best||score===best&&q.id<winner.id){best=score;winner=q;}
 }
 return winner;
}

// Each review recomputes only feasible choices. Small continuity bonuses
// preserve an intention while allowing a disaster or a changed relationship to win.
export function householdPlan(g,p,peers,rows,head,agenda,available=()=>true,profile=null){
 if(!free(g,p)||player(g,p))return null;
 const current=g.agency?.people?.[p.id],prior=current?.intention;
 const arc=current?.careerArc||null;
 const primary=profile?.primary||arc?.ambition||null;
 const wealth=p.wealth||0,options=[];
 const myEstates=rows.get(p.id)||[];
 function add(kind,target,score,reason){
  const ambition=current?.ambition;
  if(ambition&&ambition.ended==null){
   if(kind==='compact'&&ambition.motive==='build friendships')score+=20;
   if(kind==='study'&&ambition.motive==='develop ability')score+=20;
   if(kind==='save'&&ambition.motive==='accumulate wealth')score+=12;
  }
  if(prior?.kind===kind&&prior.target===target)score+=6;
  options.push({kind,target,score:Math.round(score),reason});
 }
 // Reserve saving for low personal funds or deliberate accumulation toward a career-arc threshold.
 const buildingReserves=(arc?.stage==='accumulate_wealth'&&wealth<120&&myEstates.every(([,h])=>(h.wealth||0)<160));
 if(wealth<30){
  add('save',null,76,'rebuild depleted personal reserves');
 }else if(buildingReserves){
  add('save',null,54,'accumulate reserves for political maneuvers');
 }else if((agenda==='accumulate wealth'||primary==='accumulate_wealth')&&wealth<130){
  add('save',null,44,'grow personal fortune');
 }else if(wealth<55){
  add('save',null,22,'preserve personal funds');
 }

 // Invest personal wealth into estates for loyalty, prosperity, or dynastic consolidation.
 for(const [id,h] of myEstates){
  if(wealth>=60&&(h.loyalty<65||h.wealth<100||primary==='accumulate_wealth'||primary==='protect_family')){
   const urgency=Math.max(0,55-h.loyalty)+(h.wealth<50?14:h.wealth<100?6:0);
   const motiveBoost=(primary==='accumulate_wealth'||primary==='protect_family')?12:0;
   add('invest',id,44+urgency+motiveBoost,h.loyalty<55?'restore estate loyalty':'strengthen estate finances');
  }
 }

 // Support a vulnerable ruler if loyal and friendly.
 if(head&&p.id!==head.id&&free(g,head)&&wealth>=40&&directed(g,p,head)>=30&&
   (g.factions[p.realm].legitimacy<55||g.factions[p.realm].stability<50)&&
   g.turn-(current?.lastAid??-120)>=24&&grievance(p,head.id)<30){
  add('aid',head.id,50+directed(g,p,head)*.4+(trait(p,'generous')?15:0),'support a vulnerable ruler');
 }

 // Forge court compacts (alliances) to build political backing.
 if(!current?.compact&&wealth>=25){
  const arcAllyBoost=(arc?.stage==='court_allies'?24:0)+(['political_reform','dynastic_ambition','protect_family'].includes(primary)?12:0);
  for(const q of peers){
   if(q.id===p.id||!free(g,q)||q.realm!==p.realm||player(g,q)||!available(q)||g.agency?.people?.[q.id]?.compact)continue;
   const a=directed(g,p,q),b=directed(g,q,p);
   if(a<12||b<8||grievance(p,q.id)>=30||grievance(q,p.id)>=30)continue;
   add('compact',q.id,24+(a+b)*.3+(agenda==='seek influence'?12:0)+(rows.has(q.id)?10:0)+arcAllyBoost,'secure mutual political backing');
  }
 }

 // Strategic household marriage when pursuing a marriage stage or protecting family.
 if(!p.spouse&&p.age>=20&&p.age<=48&&wealth>=65&&p.id!==head?.id&&p.house!==head?.house&&
   (arc?.stage==='powerful_marriage'||primary==='protect_family'||primary==='dynastic_ambition'||myEstates.length>0)){
  let bestMatch=null,bestScore=-Infinity;
  for(let i=0;i<peers.length;i++){
   const q=peers[i];
   if(player(g,q)||q.id===head?.id||q.house===head?.house||q.sex===p.sex||q.spouse||
      !free(g,q)||q.age<20||q.age>50||Math.abs(q.age-p.age)>20||loyalKin(p,q))continue;
   const dPQ=directed(g,p,q);
   if(dPQ<0||directed(g,q,p)<0)continue;
   const sc=(rows.has(q.id)?20:0)+dPQ;
   if(!bestMatch||sc>bestScore||(sc===bestScore&&q.id.localeCompare(bestMatch.id)<0)){
    bestMatch=q;bestScore=sc;
   }
  }
  if(bestMatch){
   const stageBoost=arc?.stage==='powerful_marriage'?22:0;
   const landedBoost=rows.has(bestMatch.id)?12:0;
   add('marriage_match',bestMatch.id,38+stageBoost+landedBoost,'arrange a strategic house marriage');
  }
 }

 // Train weak skills for diligent, scholarly, reformist, or martial characters.
 if(wealth>=60&&Object.values(p.skills||{}).some(v=>v<5)){
  const wantsStudy=agenda==='develop ability'||['religious_devotion','military_ambition','political_reform'].includes(primary)||trait(p,'diligent')||trait(p,'quick')||trait(p,'genius');
  if(wantsStudy){
   add('study',null,agenda==='develop ability'?58:42,'improve a weak skill');
  }
 }

 // Drill private estate retainers when pursuing military ambition, expansion, or independence.
 if(myEstates.length&&(['military_ambition','expand_territory','independence'].includes(primary)||arc?.stage==='seek_office_or_command')){
  for(const [id,h] of myEstates){
   const prov=g.provinces?.[id];
   if(!prov||h.wealth<100)continue;
   const capRet=Math.max(20,Math.min(240,40+10*(prov.development||0)+20*(prov.buildings?.barracks||0)));
   const curRet=g.estateConflicts?.retinues?.[id];
   const troops=curRet?.lord===p.id?(curRet.troops||0):0;
   const cooldownOk=g.turn-(curRet?.lastRecruit??-120)>=6;
   if(troops<capRet&&cooldownOk){
    add('drill_retinue',id,48+(primary==='military_ambition'||primary==='expand_territory'?12:0),'raise private estate retainers');
   }
  }
 }

 // Endow temples or shrines when driven by religious devotion.
 if(primary==='religious_devotion'&&wealth>=45&&g.turn-(current?.lastPatronage??-120)>=18){
  add('patronage_gift',null,52+(trait(p,'zealous')?10:0),'endow local shrines and clergy');
 }

 // Rally opposition or claimant backing when spurned by the crown or pursuing independence/revenge.
 if(myEstates.length&&head&&p.id!==head.id&&!(p.noRebelUntil>g.turn)&&
   (arc?.path==='opposition'||primary==='independence'||(primary==='revenge'&&grievance(p,head.id)>=25))&&
   directed(g,p,head)<=-15){
  add('back_claimant',head.id,50+Math.min(25,Math.abs(directed(g,p,head))*.4)+(arc?.path==='opposition'?14:0),'build opposition behind a rival claimant');
 }

 options.sort((a,b)=>b.score-a.score||a.kind.localeCompare(b.kind)||String(a.target).localeCompare(String(b.target)));
 return options[0]||null;
}
