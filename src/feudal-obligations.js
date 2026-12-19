// Financial obligations follow the persistent 5-tier feudal title hierarchy without double-counting.
import {authorityModifiers,politicalEstates} from './realm-authority.js';
import {controller} from './campaign-war.js';
import {subholdingProfile,paySubholdingIncome} from './subholdings.js';

const cap=(n,a,b)=>Math.max(a,Math.min(b,n)),num=n=>Number.isFinite(n)?n:0;
const regionalCache=new WeakMap();
function regionalTitlesByRealm(titles){
 if(!titles||typeof titles!=='object')return new Map();
 let byRealm=regionalCache.get(titles);
 if(!byRealm){
  byRealm=new Map();
  for(const t of Object.values(titles)){
   if(t?.tier!=='regional'||!t.realm)continue;
   let arr=byRealm.get(t.realm);if(!arr){arr=[];byRealm.set(t.realm,arr);}arr.push(t);
  }
  regionalCache.set(titles,byRealm);
 }
 return byRealm;
}

export function feudalHierarchy(g,r,prefilteredHoldings=null,prefilteredBaronies=null){
 const ruler=g.politics?.realms?.[r]?.ruler,people=g.politics?.people||{};
 const titles=g.feudal?.titles||{};
 const regions=(regionalTitlesByRealm(titles).get(r)||[]).filter(t=>people[t.holder]?.alive&&g.feudal?.prisoners?.[t.holder]?.status!=='held');
 const regionalLords=new Set(regions.map(t=>t.holder));
 const byHolding={},byLord={},indirectRows=[];
 let directCount=0,subCount=0,baronyCount=0;
 const regionByProvince=regions.length?new Map():null;
 if(regionByProvince)for(const t of regions)for(const id of t.members||[])regionByProvince.set(id,t);

 const entries=prefilteredHoldings||Object.entries(g.politics?.holdings||{});
 for(let i=0;i<entries.length;i++){
  const pair=entries[i],id=pair[0],h=pair[1];
  if(h.realm!==r||g.provinces?.[id]?.owner!==r)continue;
  const cTitle=titles['c:'+id];
  const transferred=g.feudal?.vassalTransfers?.['c:'+id];
  let liege=ruler;
  if(h.lord===ruler){
   liege=null;
  }else if(transferred&&people[transferred]?.alive&&transferred!==h.lord&&g.feudal?.prisoners?.[transferred]?.status!=='held'){
   liege=transferred;
  }else if(cTitle?.deFactoLiege&&cTitle.deFactoLiege!==h.lord&&people[cTitle.deFactoLiege]?.alive&&g.feudal?.prisoners?.[cTitle.deFactoLiege]?.status!=='held'){
   liege=cTitle.deFactoLiege;
  }else if(regionByProvince&&!regionalLords.has(h.lord)){
   const t=regionByProvince.get(id);
   if(t?.holder&&t.holder!==h.lord&&t.holder!==ruler)liege=t.holder;
  }
  const kind=h.lord===ruler?'domain':liege&&liege!==ruler?'indirect':'direct';
  const row={id,lord:h.lord,liege,kind};
  byHolding[id]=row;
  if(kind==='indirect'){subCount++;indirectRows.push(row);}
  else if(kind==='direct')directCount++;
  let lordRec=byLord[h.lord];
  if(!lordRec){
   const p=people[h.lord];
   lordRec=byLord[h.lord]={liege,holdings:[],subjects:[],baronies:[],personalWealth:num(p?.wealth),estateWealth:0};
  }
  lordRec.holdings.push(id);
  lordRec.estateWealth+=num(h.wealth);
  if(kind==='direct')lordRec.liege=ruler;
 }

 // Include subordinate baronies held by distinct barons without double-counting counties.
 const subBaronsByProv=Object.create(null);
 const barList=prefilteredBaronies??Object.values(g.feudal?.baronies||{});
 for(let i=0;i<barList.length;i++){
  const b=barList[i];
  const bh=b.realm===r?byHolding[b.province]:null;
  if(!bh)continue;
  baronyCount++;
  if(b.holder!==bh.lord&&people[b.holder]?.alive){
   const countyLord=bh.lord;
   (subBaronsByProv[b.province]??=[]).push(b);
   let bRec=byLord[b.holder];
   if(!bRec){
    bRec=byLord[b.holder]={liege:countyLord,holdings:[],subjects:[],baronies:[],personalWealth:num(people[b.holder]?.wealth),estateWealth:0};
   }
   bRec.baronies.push(b.id);
   bRec.estateWealth+=num(b.wealth);
   const cLord=byLord[countyLord];
   if(cLord&&!cLord.subjects.includes(b.holder))cLord.subjects.push(b.holder);
  }
 }

 for(let i=0;i<indirectRows.length;i++){
  const x=indirectRows[i],lRec=byLord[x.liege];
  if(lRec&&!lRec.subjects.includes(x.lord))lRec.subjects.push(x.lord);
 }
 return {ruler,byHolding,byLord,directCount,subCount,baronyCount,subBaronsByProv};
}

export const VASSAL_CONTRACT_CLAUSES=Object.freeze({
 title_protection:{name:'Title Revocation Protection',desc:'Protects estate from arbitrary crown revocation unless convicted of treason (+12 loyalty).',loyalty:12,taxMod:1,levyMod:1},
 council_guaranteed:{name:'Council Rights Guaranteed',desc:'Guarantees formal council precedence for this house (+15 loyalty).',loyalty:15,taxMod:1,levyMod:1},
 war_declaration:{name:'Sanctioned Internal War Rights',desc:'Permits private border feuds even under High Crown Authority (+10 loyalty, +8% levies).',loyalty:10,taxMod:1,levyMod:1.08},
 march_charter:{name:'Border March Charter',desc:'Lowers tax dues (-20%) in exchange for fortified frontier levies (+30% levies, +8 loyalty).',loyalty:8,taxMod:0.8,levyMod:1.3}
});

export function obligationProfile(g,r,hierarchy=feudalHierarchy(g,r)){
 let weight=0,tax=0,levy=0,domain=0,direct=0,indirect=0;
 for(const [id,x] of Object.entries(hierarchy.byHolding)){
  const h=g.politics.holdings[id],p=g.provinces[id];
  if(!h||!p)continue;
  const w=Math.max(1,2*num(p.development)+Math.sqrt(Math.max(0,num(p.population))));
  const loyalty=.65+.35*cap(num(h.loyalty),0,100)/100;
  const layer=x.kind==='indirect'?.92:1;
  let contractTax=1,contractLevy=1;
  if(h.contracts){
   for(const [ck,active] of Object.entries(h.contracts)){
    if(!active||!VASSAL_CONTRACT_CLAUSES[ck])continue;
    contractTax*=VASSAL_CONTRACT_CLAUSES[ck].taxMod;
    contractLevy*=VASSAL_CONTRACT_CLAUSES[ck].levyMod;
   }
  }
  const t=x.kind==='domain'?1:h.exemptions?.tax?0:([.8,1,1.15][h.tax]??1)*loyalty*layer*contractTax;
  const l=x.kind==='domain'?1:h.exemptions?.levy?0:([.75,1,1.2][h.levy]??1)*loyalty*layer*contractLevy;
  const seats=subholdingProfile(g,id),localTax=t*seats.tax,localLevy=l*seats.levy;
  weight+=w;tax+=w*localTax;levy+=w*localLevy;
  if(x.kind==='domain')domain+=w*localTax;
  else if(x.kind==='direct')direct+=w*localTax;
  else indirect+=w*localTax;
 }
 const rHoldings=Object.keys(hierarchy.byHolding).map(id=>[id,g.politics.holdings[id]]);
 const mod=authorityModifiers(g,r,politicalEstates(g,r,rHoldings));
 return {
  tax:weight?tax/weight*mod.tax:1,
  levy:weight?levy/weight*mod.levy:1,
  domainShare:tax?domain/tax:0,
  directShare:tax?direct/tax:0,
  indirectShare:tax?indirect/tax:0,
  directCount:hierarchy.directCount,
  subCount:hierarchy.subCount,
  baronyCount:hierarchy.baronyCount||0
 };
}

// Pay the local estate's generated wealth once; intermediate lieges receive a
// share from indirect subjects without double-counting or draining the crown.
export function creditEstateIncome(g,id,amount,hierarchy){
 const h=g.politics.holdings[id],row=hierarchy?.byHolding[id];
 if(!h||!Number.isFinite(amount)||amount<=0)return 0;
 let tribute=0;
 if(row?.kind==='indirect'&&!h.exemptions?.tax&&controller(g,id)===h.realm){
  // Walk up to immediate liege's primary holding (cycle-safe).
  const recipient=(hierarchy.byLord[row.liege]?.holdings||[]).find(key=>g.politics.holdings[key]?.lord===row.liege&&controller(g,key)===h.realm);
  if(recipient){
   tribute=Math.floor(amount*(h.tax===2?.25:h.tax===0?.10:.15));
   g.politics.holdings[recipient].wealth+=tribute;
  }
 }
 let remainder=amount-tribute;
 const delegated=paySubholdingIncome(g,id,remainder);
 remainder-=delegated;
 // If distinct sub-barons hold city/temple baronies in this county (not already paid above), split a modest share to their purses.
 if(remainder>0&&g.feudal?.baronies){
  const rawSub=hierarchy?.subBaronsByProv?(hierarchy.subBaronsByProv[id]||[]):
   Object.values(g.feudal.baronies).filter(b=>b.province===id&&b.holder!==h.lord&&g.politics.people[b.holder]?.alive);
  const subBarons=rawSub.filter(b=>h.subholdings?.[b.kind]?.holder!==b.holder);
  if(subBarons.length){
   const share=Math.floor(remainder*0.12/subBarons.length);
   if(share>0){
    for(const b of subBarons){
     b.wealth=(b.wealth||0)+share;
     const baron=g.politics.people[b.holder];
     if(baron)baron.wealth=(baron.wealth||0)+Math.floor(share*.5);
     remainder-=share;
    }
   }
  }
 }
 h.wealth+=remainder;
 return tribute;
}

// Exemptions are chartered to the estate and remain in force across inheritance.
export const EXEMPTION_COOLDOWN=24;
export function estateExemptionAction(g,realm,id,type,grant,consent){
 const holding=g.politics.holdings[id],ruler=g.politics.realms[realm]?.ruler,faction=g.factions[realm];
 if(!holding||holding.realm!==realm||holding.lord===ruler||controller(g,id)!==realm||g.provinces[id]?.owner!==realm)return {ok:false,msg:'Choose a vassal estate under your control.'};
 if(!['tax','levy'].includes(type)||Boolean(holding.exemptions?.[type])===grant)return {ok:false,msg:'Choose an exemption that can be changed.'};
 if(g.turn-(holding.lastCharter??-EXEMPTION_COOLDOWN)<EXEMPTION_COOLDOWN)return {ok:false,msg:'Estate charters can change once every 24 months.'};
 if(!grant&&(!consent||faction.legitimacy<60))return {ok:false,msg:'Revocation requires 60 legitimacy and the consent of any binding council or regent.'};
 holding.lastCharter=g.turn;
 if(grant)(holding.exemptions??={})[type]=true;
 else{
  delete holding.exemptions[type];
  faction.legitimacy-=10;
 }
 holding.loyalty=cap(holding.loyalty+(grant?22:-25),0,100);
 return {ok:true,msg:grant?'Estate '+type+' exemption granted.':'Estate '+type+' exemption revoked.'};
}

export function vassalContractAction(g,realm,id,clauseSpec){
 const holding=g.politics?.holdings?.[id],rulerId=g.politics?.realms?.[realm]?.ruler,faction=g.factions?.[realm];
 if(!holding||holding.realm!==realm||holding.lord===rulerId||controller(g,id)!==realm||g.provinces?.[id]?.owner!==realm)return {ok:false,msg:'Select a controlled vassal holding.'};
 const hookKey=realm+':'+holding.lord;
 const activeHook=g.intrigue?.hooks?.[hookKey];
 const hasHook=Boolean(activeHook&&activeHook.expires>g.turn&&g.politics?.people?.[holding.lord]?.alive);
 if(clauseSpec==='hook-tax'||clauseSpec==='hook-levy'){
  if(!hasHook)return {ok:false,msg:'Requires an active intrigue hook over this vassal to force higher obligations without tyranny.'};
  const field=clauseSpec==='hook-tax'?'tax':'levy';
  if((holding[field]??1)>=2)return {ok:false,msg:`${field==='tax'?'Tax':'Levy'} obligation is already at High.`};
  holding[field]=Math.min(2,(holding[field]??1)+1);
  if(holding.exemptions?.[field])delete holding.exemptions[field];
  delete g.intrigue.hooks[hookKey];
  holding.lastContract=g.turn;
  return {ok:true,msg:`Hook spent: raised ${field} obligation to High with zero legitimacy or tyranny penalty.`};
 }
 const [clause,mode]=String(clauseSpec||'').split(':');
 const def=VASSAL_CONTRACT_CLAUSES[clause];
 if(!def||!['grant','revoke'].includes(mode))return {ok:false,msg:'Select a valid feudal contract clause.'};
 const grant=mode==='grant';
 holding.contracts??={};
 if(Boolean(holding.contracts[clause])===grant)return {ok:false,msg:grant?'Clause is already active on this contract.':'Clause is not currently active.'};
 if(!hasHook&&g.turn-(holding.lastContract??-24)<12)return {ok:false,msg:'Feudal contracts can be renegotiated once every 12 months (or immediately with a Hook).'};
 holding.lastContract=g.turn;
 if(grant){
  holding.contracts[clause]=true;
  holding.loyalty=cap((holding.loyalty??50)+def.loyalty,0,100);
  return {ok:true,msg:`Granted ${def.name} (+${def.loyalty} loyalty).`};
 }
 delete holding.contracts[clause];
 if(hasHook){
  delete g.intrigue.hooks[hookKey];
  holding.loyalty=cap((holding.loyalty??50)-6,0,100);
  return {ok:true,msg:`Hook spent: revoked ${def.name} without crown legitimacy loss.`};
 }
 if((faction?.legitimacy??0)<45)return {ok:false,msg:'Revoking a feudal contract privilege without a Hook requires 45 legitimacy.'};
 faction.legitimacy=cap(faction.legitimacy-6,0,100);
 holding.loyalty=cap((holding.loyalty??50)-18,0,100);
 return {ok:true,msg:`Revoked ${def.name} (-6 legitimacy, -18 vassal loyalty).`};
}
