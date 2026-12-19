import {humanControlsCharacter} from './player-career.js';
import {personalOpinion} from './opinions.js';
import {feudStrength} from './family-legacies.js';

const key=h=>'$'+h;
export const houseAccount=(g,h)=>g.housePolitics?.houses[key(h)];
const available=(g,p)=>p?.alive&&p.age>=18&&g.feudal?.prisoners?.[p.id]?.status!=='held';
const autonomous=(g,p)=>available(g,p)&&!humanControlsCharacter(g,p.id);
function ledger(g,h,amount,reason){
 h.gold+=amount;
 h.entries.unshift({turn:g.turn,amount,reason});
 h.entries.length=Math.min(6,h.entries.length);
}
function root(g){
 return g.housePolitics??={houses:{},bonds:{},reviewed:-1};
}
const pair=(a,b)=>a<b?'["'+a+'","'+b+'"]':'["'+b+'","'+a+'"]';
const hasAnyKey=o=>{for(const _ in o)return true;return false;};
export function houseAlliance(g,a,b){
 const bonds=g.housePolitics?.bonds;
 if(!bonds||!hasAnyKey(bonds)||!a?.house||!b?.house||a.house===b.house)return false;
 const ah=a.house,bh=b.house;
 const k=(ah.includes('"')||ah.includes('\\')||bh.includes('"')||bh.includes('\\'))?JSON.stringify(ah<bh?[ah,bh]:[bh,ah]):pair(ah,bh);
 const pact=bonds[k];
 return !!pact&&pact.until>g.turn&&!feudStrength(g,a,b)&&!feudStrength(g,b,a);
}

// One annual budget across all branches of the same house, even across borders.
export function reviewHouses(g){
 if(!g.turn||g.turn%12)return;
 const state=root(g);
 if(state.reviewed>=g.turn)return;
 state.reviewed=g.turn;
 const groups=new Map(),people=g.politics.people;
 for(const p of Object.values(people)){
  if(!p.alive||!p.house)continue;
  if(!groups.has(p.house))groups.set(p.house,{kin:[],estates:[],rulers:0});
  const group=groups.get(p.house);
  group.kin.push(p);
  if(g.politics.realms[p.realm]?.ruler===p.id)group.rulers++;
 }
 for(const [id,h] of Object.entries(g.politics.holdings)){
  const p=people[h.lord];
  if(p?.alive&&p.realm===h.realm&&g.provinces[id]?.owner===h.realm)groups.get(p.house)?.estates.push({id,h,p});
 }
 for(const [id,b] of Object.entries(state.bonds)){
  const [a,c]=b.houses.map(h=>groups.get(h)?.kin[0]);
  if(!a||!c||!houseAlliance(g,a,c))delete state.bonds[id];
 }
 for(const [name,{kin,estates,rulers}] of groups){
  const h=state.houses[key(name)]??={name,gold:0,entries:[]};
  h.rulers=rulers;h.estates=estates.length;
  h.children=kin.filter(p=>p.age<18).length;
  const troubled=estates.filter(x=>x.h.loyalty<45&&autonomous(g,x.p)).sort((a,b)=>a.h.loyalty-b.h.loyalty)[0];
  const goal=troubled?'restore estate loyalty':!h.children?'secure descendants':!rulers?'gain royal connections':'extend alliances';
  if(h.goal!==goal){h.goal=goal;h.since=g.turn;}
  if(kin.length<2)continue;
  for(const p of kin){
   if(!autonomous(g,p)||p.traits?.includes('greedy')||h.gold>=240)continue;
   const gift=Math.min(240-h.gold,12,Math.floor(((p.wealth||0)-90)/2));
   if(gift>0){p.wealth-=gift;ledger(g,h,gift,p.name+' contributed');}
  }
  if(troubled&&h.gold>=40){
   troubled.h.wealth=(troubled.h.wealth||0)+40;
   troubled.h.loyalty+=8;
   ledger(g,h,-40,'Relief at '+troubled.id+' raised loyalty by 8');
  }
 }
}

// An accepted match is still required. This only ranks legal offers.
export function marriageInterest(g,a,b){
 const h=houseAccount(g,a.house),other=houseAccount(g,b.house);
 if(!h||!other||a.house===b.house)return 0;
 const links=houseAlliance(g,a,b)?-12:0;
 const grudges=feudStrength(g,a,b)+feudStrength(g,b,a);
 const value=h.goal==='secure descendants'?Math.max(0,18-Math.abs(a.age-b.age)):
  h.goal==='gain royal connections'?Math.min(24,other.rulers*18+other.estates*3):
  h.goal==='restore estate loyalty'?Math.min(16,Math.floor(other.gold/8)):
  (a.realm!==b.realm?12:0)+Math.min(12,other.estates*3);
 return value+links-Math.ceil(grudges/2)+Math.round(personalOpinion(g,b.id,a.id)/5);
}

export function sponsorMarriage(g,a,b){
 if(!g.housePolitics||a.house===b.house||!a.house||!b.house||a.spouse!==b.id||b.spouse!==a.id||
    !available(g,a)||!available(g,b)||houseAlliance(g,a,b)||feudStrength(g,a,b)||feudStrength(g,b,a)||
    personalOpinion(g,a.id,b.id)<-10||personalOpinion(g,b.id,a.id)<-10)return false;
 const left=houseAccount(g,a.house),right=houseAccount(g,b.house);
 if(!(left?.gold>=15&&right?.gold>=15))return false;
 for(const [h,other] of [[left,right],[right,left]])ledger(g,h,-15,'Marriage alliance with '+other.name);
 g.housePolitics.bonds[pair(a.house,b.house)]={houses:[a.house,b.house],couple:[a.name,b.name],until:g.turn+144};
 return true;
}

// Relatives and allied courtiers can discover a hostile plot before it resolves.
export function counterplot(g,plot,roll){
 if(plot.counteredBy||!g.housePolitics)return;
 const hidden=plot.discoveredAt===undefined;
 if(hidden&&(!roll||g.turn%3||g.turn<=plot.started||g.turn>=plot.due))return;
 const people=g.politics.people,target=people[plot.target],actor=people[plot.actor||g.politics.realms[plot.realm]?.ruler];
 if(!target?.alive||!actor?.alive)return;
 const ally=Object.values(people).filter(p=>autonomous(g,p)&&p.id!==target.id&&p.id!==actor.id&&
  !plot.agents?.includes(p.id)&&p.skills?.intrigue>=3&&
  (p.house===target.house||houseAlliance(g,p,target))&&
  !houseAlliance(g,p,actor)&&p.house!==actor.house&&houseAccount(g,p.house)?.gold>=20&&
  personalOpinion(g,p.id,target.id)>=personalOpinion(g,p.id,actor.id))
  .sort((a,b)=>b.skills.intrigue-a.skills.intrigue||a.id.localeCompare(b.id))[0];
 if(!ally)return;
 if(hidden){
  const chance=Math.min(.4,.04*ally.skills.intrigue+(ally.realm===actor.realm ? .10 : 0));
  if(roll()>=chance)return;
  plot.discoveredAt=g.turn;
 }
 ledger(g,houseAccount(g,ally.house),-20,ally.name+' protected '+target.name+' from a discovered plot');
 plot.counteredBy=ally.id;
 plot.counterStrength=Math.min(15,ally.skills.intrigue*3);
}
