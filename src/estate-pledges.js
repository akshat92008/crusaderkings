import {electionView} from './succession-systems.js';
import {changeOpinion,personalOpinion} from './chronicle-systems.js';
import {recordGrievance,recordLifeEvent} from './character-agency.js';
import {claimantCandidates,isImprisoned} from './feudal-systems.js';
import {createFaction,joinFaction,ACTIVE_FACTION_STATUSES} from './political-conflict.js';

const limit=n=>Math.max(0,Math.min(100,n));
const resident=(g,p)=>p?.alive && p.realm===g.player && p.age>=18 && !isImprisoned(g,p.id);
const has=(p,t)=>p?.traits?.includes(t);
const court=g=>g.politics.realms[g.player];
function holder(g,id){
 const h=g.politics.holdings[id],p=g.politics.people[h?.lord];
 if(h?.realm===g.player && g.provinces[id]?.owner===g.player &&
    resident(g,p) && p.id!==court(g).ruler)return p;
}

function kin(a,b){
 return a.house && a.house===b.house || a.spouse===b.id || b.spouse===a.id ||
  a.children?.includes(b.id) || b.children?.includes(a.id);
}

function offer(g){
 const heir=g.politics.people[court(g).heir];
 if(!heir?.alive || heir.id===court(g).ruler)return;
 const list=[];
 for(const [id,h] of Object.entries(g.politics.holdings)){
  const p=holder(g,id);
  if(!p || p.id===heir.id)continue;
  const family=!!kin(p,heir);
  const price=130+(has(p,'greedy')?60:0)+(h.loyalty<45?35:0)-(family?40:0);
  const weight=100-h.loyalty+(family?20:0)+(has(p,'ambitious')?20:0)+personalOpinion(g,p.id,heir.id)/3;
  list.push({id,patron:p.id,house:p.house,name:p.name,heir:heir.id,heirName:heir.name,
   ruler:court(g).ruler,price,weight,family});
 }
 return list.sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id))[0];
}

function close(g,row,text){
 row.history.unshift(g.year+' · '+text);
 row.history.length=Math.min(12,row.history.length);
 row.cooldown=g.turn+36;
 delete row.active;
 return text;
}

// A reneging ruler faces a real faction only if the lord is free to organize.
function opposition(g,c,p){
 if((p.noRebelUntil||0)>g.turn)return '';
 const r=g.player;
 const groups=Object.values(g.conflict?.factions||{}).filter(x=>x.realm===r&&ACTIVE_FACTION_STATUSES.includes(x.status));
 if(groups.some(x=>x.members?.includes(c.id)||x.secretMembers?.some(m=>m.province===c.id)))return '';
 const claimant=claimantCandidates(g,r).find(x=>x.person===c.heir)?.person;
 const kind=claimant?'claimant':'liberty';
 const group=groups.find(x=>x.kind===kind&&(!claimant||x.claimant===claimant));
 if(group){
  if(group.status!=='organizing'||!joinFaction(g,group.id,c.id).ok)return '';
 }else if(!createFaction(g,null,r,kind,[c.id],{leader:p.id,claimant,pressure:35}))return '';
 return ' '+p.name+' joined the '+kind+' faction.';
}

function settle(g,row,kind){
 const c=row.active,p=holder(g,c.id),ruler=g.politics.people[court(g).ruler];
 const h=g.politics.holdings[c.id],f=g.factions[g.player];
 let outcome;
 if(kind==='pay'){
  p.wealth=(p.wealth||0)+c.price;
  h.loyalty=limit(h.loyalty+22);
  changeOpinion(g,p.id,ruler.id,35);
  f.legitimacy=limit(f.legitimacy+(ruler.id===c.heir?8:3));
  outcome='paid '+c.price+' gold to '+p.name;
 }else if(kind==='council'){
  g.conflict.council[g.player]='binding';
  h.loyalty=limit(h.loyalty+15);
  changeOpinion(g,p.id,ruler.id,20);
  outcome='gave the council binding votes at the request of '+p.name;
 }else{
  h.loyalty=limit(h.loyalty-30);
  changeOpinion(g,p.id,ruler.id,-40);
  recordGrievance(g,p.id,ruler.id,'broken estate pledge',55);
  outcome=(kind==='expire'?'ignored':'repudiated')+' the promise to '+p.name+'.'+opposition(g,c,p);
 }
 const text=ruler.name+' '+outcome+' (pledge for '+c.heirName+').';
 recordLifeEvent(g,p,'estate-pledge',ruler,text);
 return close(g,row,text);
}

export function advancePledges(g,s){
 const row=(g.estatePledges??={})[g.player]??={history:[],cooldown:0};
 const c=row.active;
 if(!c)return;
 const h=g.politics.holdings[c.id],p=g.politics.people[h?.lord];
 if(h?.realm!==g.player||g.provinces[c.id]?.owner!==g.player||!p?.alive||p.realm!==g.player||
    p.id===s.ruler || (p.id!==c.patron && (!c.house||p.house!==c.house)))
  return close(g,row,'The estate passed out of the hands of '+c.name+'’s family. The pledge ended.');
 if(c.stage==='offer'){
  if(c.ruler!==s.ruler||court(g).heir!==c.heir||!g.politics.people[c.heir]?.alive||p.id!==c.patron||!resident(g,p))
   return close(g,row,'The succession changed before '+c.name+' could swear the oath.');
  if(g.turn>=c.deadline)return close(g,row,c.name+' withdrew the unsigned proposal.');
  return;
 }
 if(c.stage==='pledged'&&c.ruler!==s.ruler){
  c.stage='due';c.deadline=g.turn+12;
  return p.name+' seeks payment for backing '+c.heirName+'. The crown has a year to respond.';
 }
 if(c.stage==='due'&&g.turn>=c.deadline){
  if(!holder(g,c.id))return close(g,row,'No eligible adult came to collect the pledge of '+c.name+'.');
  return settle(g,row,'expire');
 }
 if(p.id!==c.patron && c.inheritor!==p.id){
  c.inheritor=p.id;
  return p.name+' inherited the estate and the promise made to '+c.name+'.';
 }
}

export function seekPledge(g,s){
 const row=g.estatePledges?.[g.player];
 if(!row||row.active||row.cooldown>g.turn||s.soughtPledge||!s.oath)return;
 const candidate=offer(g);
 if(!candidate)return;
 row.active={...candidate,stage:'offer',opened:g.turn,deadline:g.turn+12};
 s.soughtPledge=true;
 return candidate.name+' offers to back '+candidate.heirName+' in return for a future pension.';
}

export function pledgeView(g,s){
 const row=g.estatePledges?.[g.player],c=row?.active;
 if(!c)return;
 const p=holder(g,c.id),h=g.politics.holdings[c.id],heir=g.politics.people[c.heir];
 if(!p)return;
 const token='pledge-'+c.opened+'-'+p.id+'-';
 const choices=[];
 const story=p.name+' · estate loyalty '+Math.round(h.loyalty)+'%. ';
 if(c.stage==='offer'){
  if(c.ruler!==s.ruler||p.id!==c.patron||!heir?.alive||court(g).heir!==c.heir||g.turn>=c.deadline)return;
  function sign(discount){
   if(discount){
    c.discount=discount;
    c.price-=discount;
    h.autonomy++;
   }
   c.stage='pledged';
   h.loyalty=limit(h.loyalty+12);
   changeOpinion(g,p.id,c.heir,25);
   const terms=discount?' The estate gained one level of autonomy.':'';
   const text=p.name+' swore to support '+c.heirName+'.'+terms+' The next ruler owes '+c.price+' gold.';
   recordLifeEvent(g,p,'estate-pledge',heir,text);
   return text;
  }
  choices.push([token+'sign','Promise '+c.price+' gold at accession · loyalty +12, heir opinion +25',0,()=>sign(0)]);
  // The lord values self-rule more when ambitious or already under pressure.
  if(h.autonomy<2&&(!has(p,'greedy')||h.loyalty<45)){
   const discount=has(p,'ambitious')||h.loyalty<45?60:35;
   choices.push([token+'charter-'+discount+'-'+h.autonomy,
    'Grant +1 autonomy now · same oath for '+(c.price-discount)+' gold at accession',0,()=>sign(discount)]);
  }
  choices.push([token+'decline','Decline without penalty',0,()=>close(g,row,'The crown declined the offer of '+p.name+'.')]);
  return {title:'An oath before witnesses',story:story+(c.family?'Family ties reduced the price. ':'')+
   'The estate will back '+c.heirName+'. The estate must vote for that heir in a crown election if eligible. The debt follows the crown even if another heir succeeds. Decide in '+(c.deadline-g.turn)+' months.',choices};
 }
 if(c.stage==='pledged'){
  const voting=['elective','tanistry','patrician_elective'].includes(court(g).law);
  const bound=voting&&electionView(g,g.player).electors.some(e=>e.id===p.id&&e.pledged);
  const ballot=voting?(bound?' The estate is voting for '+c.heirName+'.':' The oath cannot currently bind a ballot.'): ' The current crown law is hereditary.';
  return {title:'A promise on the succession',story:story+c.price+' gold promised for backing '+c.heirName+
  (c.discount?' · autonomy granted for a '+c.discount+' gold discount':'')+
  (court(g).heir!==c.heir?'. The heir has changed. The debt remains.':'.')+ballot,choices};
 }
 if(g.turn>=c.deadline)return;
 const backed=s.ruler===c.heir;
 choices.push([token+'pay','Honour the debt · '+c.price+' gold, loyalty +22, legitimacy +'+(backed?8:3),c.price,()=>settle(g,row,'pay')]);
 if(g.conflict.council[g.player]!=='binding')
  choices.push([token+'council','Grant binding council votes · loyalty +15',0,()=>settle(g,row,'council')]);
 choices.push([token+'break','Break the pledge · loyalty −30, opinion −40, risk a faction',0,()=>settle(g,row,'break')]);
 return {title:'The cost of accession',story:story+(backed?'You inherited the support pledged to you. ':'The estate backed '+c.heirName+' instead of you. ')+
  'Silence breaks the pledge in '+(c.deadline-g.turn)+' months.',choices};
}
