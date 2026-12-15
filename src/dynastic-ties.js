import {civicModifiers} from './civic-systems.js';
// Dynastic ties, polygamy/concubinage cultural profiles, and inherited territorial claims.
import {capitalDistrict} from './historical-world.js';
import {successionCandidates} from './succession-systems.js';

const num=n=>Number.isFinite(n)?n:0,pair=(a,b)=>[a,b].sort().join('|'),alive=(g,id)=>{const p=g.politics?.people?.[id];return p?.alive?p:null;};
const war=(g,a,b)=>Object.values(g.conflict?.wars||{}).some(w=>w.status==='active'&&pair(w.attacker,w.defender)===pair(a,b));
const land=(g,r)=>Object.values(g.provinces||{}).some(p=>p.owner===r);
const ordinal=n=>n===1?'1st':n===2?'2nd':n===3?'3rd':n+'th';

export const MARRIAGE_POLICIES={open:'Open marriage',same_faith:'Same-faith marriage',indissoluble:'Marriage cannot be dissolved'};
export const WEDDING_CONTRACTS={
 paternal:{name:'Paternal-house wedding',lineage:'paternal',settlement:0},
 maternal:{name:'Maternal-house wedding',lineage:'maternal',settlement:0},
 paternal_settlement:{name:'Paternal-house wedding with settlement',lineage:'paternal',settlement:100},
 maternal_settlement:{name:'Maternal-house wedding with settlement',lineage:'maternal',settlement:100}
};

export function polygamyProfile(g,realm){
 const civic=g.civic?.realms?.[realm];
 const faith=String(civic?.faith||'').toLowerCase(),gov=String(civic?.government||'').toLowerCase();
 if(faith.includes('islam')||faith.includes('sunni')||gov==='sultanate')return {mode:'polygamy',maxSpouses:4,maxConcubines:0};
 if(gov==='steppe'||gov==='kinship'||faith.includes('hindu')||faith.includes('buddh')||faith.includes('confucian')||faith.includes('ritual')||faith.includes('kami')||faith.includes('spiritual'))return {mode:'concubinage',maxSpouses:1,maxConcubines:3};
 return {mode:'monogamous',maxSpouses:1,maxConcubines:0};
}

export function allSpouses(g,p){
 if(!p)return [];
 const ids=[...new Set([p.spouse,...(p.spouses||[])].filter(Boolean))];
 return ids.map(id=>alive(g,id)).filter(Boolean);
}

export function marriagePolicy(g,realm){const key=g.politics?.realms?.[realm]?.marriagePolicy;return Object.hasOwn(MARRIAGE_POLICIES,key)?key:'open';}
export function faithPermitsMarriage(g,a,b){
 if(!a||!b)return false;
 if(![a.realm,b.realm].some(r=>marriagePolicy(g,r)==='same_faith'))return true;
 const faith=p=>p.civic?.faith??g.civic?.realms?.[p.realm]?.faith;
 return Boolean(faith(a)&&faith(a)===faith(b));
}
export function marriageContract(g,id){
 const p=g.politics?.people?.[id],q=g.politics?.people?.[p?.spouse];
 if(!p?.alive||!q?.alive||q.spouse!==id)return null;
 return (g.politics.marriages||[]).slice().reverse().find(m=>!m.ended&&((m.a===id&&m.b===q.id)||(m.b===id&&m.a===q.id)))??{a:id,b:q.id,lineage:p.marriageLineage||'paternal',settlement:0};
}
export function divorceTerms(g,id){
 const p=g.politics?.people?.[id],q=g.politics?.people?.[p?.spouse],contract=marriageContract(g,id);
 if(!contract)return null;
 const forbidden=[p.realm,q.realm].some(r=>marriagePolicy(g,r)==='indissoluble');
 return {contract,spouse:q.id,cost:120,prestige:15,legitimacy:5,reason:forbidden?'A marriage charter forbids dissolution.':''};
}
export function diplomaticGift(g,realm,other){
 const f=g.factions[realm],o=g.factions[other];
 if(!f||!o||realm===other||f.treasury<250)return false;
 const cap=n=>Math.max(-100,Math.min(100,n));
 f.treasury-=250;o.treasury+=250;
 f.relations[other]=cap(num(f.relations[other])+20+(civicModifiers(g,realm).diplomacy||0));
 o.relations[realm]=cap(num(o.relations[realm])+20);
 return true;
}

export function marriageHookLeverage(g,proposerRealm,targetPerson){
 if(!g?.intrigue?.hooks||!proposerRealm||!targetPerson)return null;
 const rulerId=g.politics?.realms?.[targetPerson.realm]?.ruler;
 const candidates=[targetPerson.id,rulerId].filter(Boolean);
 let best=null;
 for(const tid of candidates){
  const hk=g.intrigue.hooks[proposerRealm+':'+tid];
  if(!hk||hk.expires<=g.turn||!alive(g,tid))continue;
  if(!best||hk.strength>best.strength){
   const tier=(hk.strength||0)>=3?'strong':'weak';
   best={key:proposerRealm+':'+tid,targetId:tid,strength:hk.strength,tier,bonus:tier==='strong'?45:25};
  }
 }
 return best;
}

export function marriageTerms(g,a,b,contract='paternal'){
 if(!Object.hasOwn(WEDDING_CONTRACTS,contract))return {accepted:false,score:0,reasons:['Unknown marriage contract']};
 if(!a||!b)return {accepted:false,score:0,reasons:['Missing character']};
 if(!faithPermitsMarriage(g,a,b))return {accepted:false,score:0,reasons:['A court marriage charter requires the same faith']};
 if(a.realm===b.realm)return {accepted:true,score:100,reasons:['Domestic marriage'],hookUsed:null};
 const f=g.factions[a.realm],o=g.factions[b.realm];
 if(!f||!o||!land(g,a.realm)||!land(g,b.realm))return {accepted:false,score:0,reasons:['Both realms must have land']};
 const forward=num(f.relations?.[b.realm]),reverse=num(o.relations?.[a.realm]),faith=a.civic?.faith&&a.civic.faith===b.civic?.faith,score=Math.round(35+forward*.55+reverse*.30+(faith?8:0)+(a.traits?.includes('generous')?3:0));
 const fighting=war(g,a.realm,b.realm);
 const hook=marriageHookLeverage(g,a.realm,b);
 const reasons=['Relations '+forward+' / '+reverse];
 if(faith)reasons.push('Shared court faith (+8)');
 // A settlement can win over a neutral court, never a hostile or warring one.
 const concession=WEDDING_CONTRACTS[contract].settlement>0&&reverse>=0&&forward>=10&&forward<20&&!fighting;
 if(fighting)reasons.push('Active war');
 if(hook)reasons.push((hook.tier==='strong'?'Strong':'Weak')+' Hook leverage (+'+hook.bonus+')');
 if(concession)reasons.push('100 gold settlement requested');
 else if(forward<20&&!hook)reasons.push('Requires at least +20 relations');
 if(reverse<-30&&!hook)reasons.push('Foreign court hostile');
 const total=score+(concession?10:0)+(hook?hook.bonus:0);
 const accepted=!fighting&&((forward>=20||concession)&&reverse>=-30||Boolean(hook))&&total>=35;
 return {accepted,score:total,reasons,concession,hookUsed:hook};
}

export function marriageStrategicPreview(g,a,b,contract='paternal'){
 const terms=marriageTerms(g,a,b,contract);
 if(!a||!b)return {...terms,domestic:false,claims:[],allianceEffect:'',factionImpact:null,successionImpact:'',successionLineRank:null,prestigeGain:0,strategicScore:0,strategicRating:'Unavailable',bullets:[]};
 const domestic=a.realm===b.realm;
 const r=a.realm;
 const realmObj=g.politics?.realms?.[r];
 const isRoyalLine=realmObj?.ruler===a.id||realmObj?.heir===a.id;
 const claims=inheritedClaimDetails(g,a,b,r).map(c=>({...c,realmName:g.factions?.[c.realm]?.name||c.realm}));
 const otherFaction=g.factions?.[b.realm];
 const existingTreaty=!domestic?g.factions?.[r]?.treaties?.[b.realm]:null;

 // CK2 Throne-Claiming Proximity: detect if spouse candidate sits directly in foreign Line of Succession
 let successionLineRank=null;
 if(!domestic&&g.politics?.realms?.[b.realm]){
  const targetLine=successionCandidates(g,b.realm);
  const idx=targetLine.findIndex(p=>p.id===b.id);
  if(idx>=0&&idx<5)successionLineRank=idx+1;
 }

 let allianceEffect='';
 let factionImpact=null;
 let bHoldings=0;
 if(domestic){
  const bHouse=b.house;
  const housePeople=new Set(Object.values(g.politics?.people||{}).filter(p=>p?.alive&&p.realm===r&&bHouse&&p.house===bHouse).map(p=>p.id));
  bHoldings=Object.values(g.politics?.holdings||{}).filter(h=>h.realm===r&&(h.lord===b.id||housePeople.has(h.lord))).length;
  const hostileFactions=Object.values(g.conflict?.factions||{}).filter(fx=>
   fx.realm===r&&['organizing','ultimatum'].includes(fx.status)&&
   (housePeople.has(fx.leader)||(fx.memberLords||[]).some(lid=>housePeople.has(lid)))
  );
  if(hostileFactions.length){
   factionImpact={count:hostileFactions.length,kinds:hostileFactions.map(fx=>fx.kind)};
   allianceEffect=`Pacifies House ${bHouse} — counters ${hostileFactions.length} active faction(s) (${hostileFactions.map(fx=>fx.kind).join(', ')})`;
  }else if(bHoldings>0){
   allianceEffect=`Domestic house alliance with House ${bHouse} (${bHoldings} landed estate${bHoldings>1?'s':''})`;
  }else{
   allianceEffect=`Domestic court union with ${b.name}${bHouse?' of House '+bHouse:''}`;
  }
 }else{
  if(existingTreaty==='alliance')allianceEffect=`Reinforces existing alliance with ${otherFaction?.name||b.realm}`;
  else if(existingTreaty==='marriage')allianceEffect=`Deepens dynastic bond with ${otherFaction?.name||b.realm}`;
  else allianceEffect=`Establishes Royal Marriage treaty with ${otherFaction?.name||b.realm} (deters war & eases alliance)`;
 }

 const lineage=WEDDING_CONTRACTS[contract]?.lineage||'paternal';
 const isFemale=p=>p.sex==='F'||p.sex==='female';
 const isMale=p=>p.sex==='M'||p.sex==='male';
 const childHouse=lineage==='maternal'?(isFemale(b)?b.house:a.house):(isMale(a)?a.house:b.house);
 const keepsHouse=!a.house||childHouse===a.house;
 const successionImpact=keepsHouse
  ?`Children inherit House ${childHouse||a.house||'Royal'} lineage (${lineage}).`
  :`Caution: children inherit House ${childHouse||'Foreign'} (${lineage}) — risks shifting dynastic line.`;

 const prestigeGain=(domestic?6:14)+(claims.length?8:0)+(bHoldings>=2?6:0)+(successionLineRank?6:0);
 let strategicScore=terms.accepted?32:12;
 if(claims.length)strategicScore+=24;
 if(successionLineRank)strategicScore+=successionLineRank===1?22:successionLineRank===2?15:10;
 if(!domestic&&existingTreaty!=='alliance')strategicScore+=18;
 if(factionImpact)strategicScore+=28;
 else if(bHoldings>0)strategicScore+=Math.min(18,bHoldings*7);
 if(terms.hookUsed)strategicScore+=10;
 if(isRoyalLine&&!keepsHouse)strategicScore-=22;
 strategicScore=Math.max(0,Math.min(100,Math.round(strategicScore)));
 const strategicRating=strategicScore>=75?'Masterstroke':strategicScore>=55?'Strong Match':strategicScore>=35?'Solid Tie':'Modest Match';

 const bullets=[];
 if(successionLineRank){
  bullets.push(`${ordinal(successionLineRank)} in line to ${otherFaction?.name||b.realm} — places your dynasty directly in their succession web`);
 }
 if(allianceEffect)bullets.push(allianceEffect);
 if(claims.length)bullets.push(`Children inherit claims on ${claims.slice(0,2).map(c=>c.realmName).join(', ')}${claims.length>2?` (+${claims.length-2})`:''}`);
 if(terms.hookUsed)bullets.push(`${terms.hookUsed.tier==='strong'?'Strong':'Weak'} Hook adds +${terms.hookUsed.bonus} acceptance leverage`);
 bullets.push(successionImpact);

 return {
  ...terms,
  domestic,
  claims,
  allianceEffect,
  factionImpact,
  bHoldings,
  keepsHouse,
  childHouse,
  successionImpact,
  successionLineRank,
  prestigeGain,
  strategicScore,
  strategicRating,
  bullets
 };
}
export function activeMarriageLinks(g,a,b){
 const out=[];
 for(const p of Object.values(g.politics?.people||{})){
  if(!p.alive||p.realm!==a)continue;
  for(const q of allSpouses(g,p)){
   if(q.realm===b&&(q.spouse===p.id||(q.spouses||[]).includes(p.id)))out.push({a:p.id,b:q.id});
  }
 }
 return out;
}
export function reconcileMarriageTreaties(g){
 const active=new Set();
 for(const p of Object.values(g.politics?.people||{})){
  if(!p.alive)continue;
  for(const q of allSpouses(g,p)){
   if((q.spouse===p.id||(q.spouses||[]).includes(p.id))&&q.realm!==p.realm)active.add(pair(p.realm,q.realm));
  }
 }
 for(const [realm,f] of Object.entries(g.factions)){
  for(const [other,type] of Object.entries(f.treaties||{})){
   if(type==='marriage'&&!active.has(pair(realm,other)))delete f.treaties[other];
  }
 }
}
export function inheritedClaims(g,a,b,realm){
 return [...new Set([...(a.claims||[]),...(b.claims||[]),a.realm,b.realm])].filter(r=>r!==realm&&g.politics.realms[r]).slice(0,8);
}
export function inheritedClaimDetails(g,a,b,realm){
 return inheritedClaims(g,a,b,realm).map(r=>({realm:r,strength:'weak',titleId:'k:'+r}));
}
export function dynasticClaimOptions(g,world,r){
 const out=[],seats=new Map();
 for(const p of Object.values(g.politics?.people||{})){
  if(!p.alive||p.realm!==r||p.age<18||g.feudal?.prisoners?.[p.id]?.status==='held')continue;
  for(const foreign of new Set(p.claims||[])){
   if(foreign===r||!g.politics.realms[foreign]||!land(g,foreign))continue;
   if(!seats.has(foreign)){
    const owned=world.provinces.filter(q=>g.provinces[q.id]?.owner===foreign);
    const seat=owned[0]?.geometry&&world.factions.find(f=>f.id===foreign)?.capital?capitalDistrict(world,foreign,g.provinces)?.id:owned[0]?.id;
    seats.set(foreign,seat);
   }
   const province=seats.get(foreign);
   if(province)out.push({person:p.id,foreign,province,existing:(g.conflict?.claims?.[r+':'+province]?.expires||0)>g.turn});
  }
 }
 return out.sort((a,b)=>a.foreign.localeCompare(b.foreign)||a.person.localeCompare(b.person));
}
export function claimDynasticSeat(g,world,r,person,province){
 const f=g.factions[r],option=dynasticClaimOptions(g,world,r).find(x=>x.person===person&&x.province===province&&!x.existing);
 if(!option||!f||f.treasury<60||!g.conflict)return {ok:false,msg:'Requires a living adult dynastic claimant, an unclaimed foreign seat and 60 gold.'};
 f.treasury-=60;
 g.conflict.claims[r+':'+province]={realm:r,province,source:'dynastic',claimant:person,foreign:option.foreign,expires:g.turn+180};
 return {ok:true,msg:'Dynastic territorial claim recognized. Enforce it by formal war after any alliance or truce ends.'};
}
export function validDynasticClaim(g,c){
 return c?.source!=='dynastic'||(alive(g,c.claimant)?.realm===c.realm&&g.provinces[c.province]?.owner===c.foreign&&(alive(g,c.claimant)?.claims||[]).includes(c.foreign));
}
