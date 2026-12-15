import {backsLeader} from './estate-blocs.js';
import {houseAlliance} from './house-strategy.js';
import {personalOpinion} from './opinions.js';
import {activeCompact} from './household-plans.js';
import {feudStrength} from './family-legacies.js';
import {humanControlsCharacter} from './player-career.js';
import {claimantCandidates,isImprisoned} from './feudal-systems.js';

function affinity(g,lord,person){
 const grudge=Math.max(0,...(lord.grievances||[]).filter(x=>x.against===person.id).map(x=>x.severity||0));
 return {
  opinion:Math.round(personalOpinion(g,lord.id,person.id)*.55),
  kinship:lord.spouse===person.id?25:lord.house&&lord.house===person.house?14:0,
  'marriage alliance':houseAlliance(g,lord,person)?12:0,
  'political bloc':backsLeader(g,lord,person)?15:0,
  compact:activeCompact(g,lord.id,person.id)?20:0,
  grievance:-Math.round(grudge*.5),
  feud:-Math.ceil(feudStrength(g,lord,person)/2)
 };
}

// One choice per landholder. A hostile vassal may still reject every pretender.
export function claimantSupport(g,realm,local){
 const people=g.politics.people,ruler=people[g.politics.realms[realm]?.ruler];
 const votes=[];
 if(!ruler?.alive)return votes;
 const claims=claimantCandidates(g,realm).filter(c=>{
  const p=people[c.person];
  return (!c.titleId||c.titleId==='k:'+realm)&&p?.age>=18&&!(p.noRebelUntil>g.turn)&&!humanControlsCharacter(g,p.id);
 });
 if(!claims.length)return votes;
 const estates=new Map();
 for(const [id,h] of local){
  if(h.realm!==realm||g.provinces[id]?.owner!==realm||g.campaignWar?.occupations?.[id])continue;
  if(!estates.has(h.lord))estates.set(h.lord,[]);
  estates.get(h.lord).push([id,h]);
 }
 for(const [id,rows] of estates){
  const lord=people[id];
  if(!lord?.alive||lord.realm!==realm||lord.age<18||id===ruler.id||lord.noRebelUntil>g.turn||
     humanControlsCharacter(g,id)||isImprisoned(g,id))continue;
  const loyalty=Math.round(rows.reduce((total,[,h])=>total+h.loyalty,0)/rows.length);
  const crown=affinity(g,lord,ruler);
  const ag=g.agency?.people?.[id];
  const oppositionBroker=ag?.careerArc?.path==='opposition';
  const refusedRecent=(ag?.petitionMemory||[]).some(m=>m.choice==='reject'&&g.turn-m.turn<=48);
  let best=null;
  for(const c of claims){
   const challenger=people[c.person],ties=affinity(g,lord,challenger);
   const factors={discontent:42-loyalty};
   for(const k of Object.keys(ties))factors[k]=ties[k]-crown[k];
   if(oppositionBroker)factors['opposition broker']=10;
   if(refusedRecent)factors['spurned petition']=8;
   if(c.strength==='weak')factors['weak claim']=-12;
   if(id===c.person)factors['own claim']=200;
   const score=Object.values(factors).reduce((a,b)=>a+b,0);
   if(score<=0||best&&(score<best.score||score===best.score&&c.person>=best.claimant))continue;
   best={lord:id,claimant:c.person,score,factors,members:rows.map(([pid])=>pid)};
  }
  if(best)votes.push(best);
 }
 return votes;
}
