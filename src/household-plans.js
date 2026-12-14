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
export function householdPlan(g,p,peers,rows,head,agenda,available=()=>true){
 if(!free(g,p)||player(g,p))return null;
 const current=g.agency?.people?.[p.id],prior=current?.intention;
 const wealth=p.wealth||0,options=[];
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
 if(wealth<55||agenda==='accumulate wealth')add('save',null,wealth<30?80:42,'preserve personal funds');
 for(const [id,h] of rows.get(p.id)||[]){
  if(wealth>=60 && (h.loyalty<50||h.wealth<45))
   add('invest',id,55+Math.max(0,50-h.loyalty)+(h.wealth<45?12:0),h.loyalty<50?'restore estate loyalty':'rebuild estate finances');
 }
 if(head&&p.id!==head.id&&free(g,head)&&wealth>=40&&directed(g,p,head)>=35&&
   (g.factions[p.realm].legitimacy<50||g.factions[p.realm].stability<45)&&
   g.turn-(current?.lastAid??-120)>=24&&grievance(p,head.id)<30)
  add('aid',head.id,48+directed(g,p,head)*.4+(trait(p,'generous')?15:0),'support a vulnerable ruler');
 if(!current?.compact&&wealth>=25){
  for(const q of peers){
   if(q.id===p.id||!free(g,q)||q.realm!==p.realm||player(g,q)||!available(q)||g.agency?.people?.[q.id]?.compact)continue;
   const a=directed(g,p,q),b=directed(g,q,p);
   if(a<25||b<15||grievance(p,q.id)>=30||grievance(q,p.id)>=30)continue;
   add('compact',q.id,20+(a+b)*.3+(agenda==='seek influence'?14:0)+(rows.has(q.id)?10:0), 'mutual regard and political support');
  }
 }
 if(agenda==='develop ability' && wealth>=60 && Object.values(p.skills||{}).some(v=>v<5))
  add('study',null,47,'improve a weak skill');
 options.sort((a,b)=>b.score-a.score||a.kind.localeCompare(b.kind)||String(a.target).localeCompare(String(b.target)));
 return options[0]||null;
}
