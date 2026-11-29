import {humanControlsRealm} from './player-career.js';
// Institutional mechanics for alternate-history government profiles.
// State is realm-specific; no historical claims are implied.
import {controller} from './campaign-war.js';
import {isImprisoned} from './feudal-systems.js';
import {governmentPolicyModifiers,governmentMotionAction,tickGovernmentMotions} from './government-deliberations.js';
import {administratorBonus,civilServiceAction,tickCivilService,examinationRank} from './imperial-civil-service.js';
import {merchantChairBonus,merchantCampaign,tickMerchantElections,reservePasture,tickSteppePasture} from './regional-institutions.js';
import {regionalPoliticalAction,regionalPoliticalModifiers,tickRegionalPolitics} from './regional-politics.js';
import {procedureAction,tickInstitutionProcedures} from './institution-procedures.js';
import {localProgramAction,tickLocalPrograms} from './local-institution-programs.js';
const cap=(x,a,b)=>Math.max(a,Math.min(b,x)),ok=msg=>({ok:true,msg}),no=msg=>({ok:false,msg});
const own=(g,r)=>Object.values(g.provinces).filter(p=>p.owner===r&&controller(g,p.id)===r);
const ruler=(g,r)=>g.politics.people[g.politics.realms[r]?.ruler];
const adult=(g,id,r)=>{const p=g.politics.people[id];return p?.alive&&p.age>=18&&p.realm===r&&!isImprisoned(g,id)?p:null;};
export const INSTITUTION_TYPES={
 feudal:{name:'Estate assembly',action:'Negotiate estate compact',cost:140,mode:'estates'},
 centralized:{name:'Royal inspectors',action:'Appoint inspector',cost:110,mode:'administration'},
 sultanate:{name:'Household retainers',action:'Fund retainer household',cost:160,mode:'retainers'},
 military:{name:'Military households',action:'Fund military household',cost:160,mode:'retainers'},
 imperial:{name:'Provincial administration',action:'Appoint governor',cost:110,mode:'administration'},
 republic:{name:'Merchant families',action:'Invest in merchant house',cost:180,mode:'merchants'},
 steppe:{name:'Clan assembly and herds',action:'Invest in herds',cost:120,mode:'herds'},
 regional:{name:'Provincial charters',action:'Renew land charter',cost:140,mode:'estates'},
 shogunate:{name:'Retainer houses',action:'Fund retainer house',cost:160,mode:'retainers'},
 tributary:{name:'Tribute compacts',action:'Negotiate tribute agreement',cost:100,mode:'tribute'},
 confederation:{name:'Member assembly',action:'Consult member estates',cost:140,mode:'estates'},
 city:{name:'Urban merchant houses',action:'Invest in merchant house',cost:180,mode:'merchants'},
 kinship:{name:'Community reserves',action:'Expand communal stores',cost:100,mode:'reserves'}
};
function state(g,r){const root=g.institutions??={version:1,realms:{},history:[],lastTick:-1};const type=g.civic.realms[r].government,mode=INSTITUTION_TYPES[type]?.mode||'estates';let s=root.realms[r];if(!s||s.mode!==mode){s=root.realms[r]={mode,last:-120,compacts:{},offices:{},houses:{},retainers:{},herds:0,reserves:0,tributes:{},lastCollection:-1};}if(s.deliberation&&s.deliberation.government!==type)delete s.deliberation;if(type!=='imperial')delete s.civilService;if(!['republic','city'].includes(type))delete s.election;if(type!=='steppe')delete s.pastureUntil;if(s.regionalPolitics&&s.regionalPolitics.type!==type)delete s.regionalPolitics;if(s.procedures&&s.procedures.kind!==type)delete s.procedures;if(s.localPrograms&&s.localPrograms.kind!==type)delete s.localPrograms;return s;}
export function initInstitutions(g){g.institutions??={version:1,realms:{},history:[],lastTick:-1};for(const r of Object.keys(g.civic.realms))state(g,r);return g.institutions;}
export function institutionState(g,r){return g.institutions?.realms[r];}
function note(g,r,msg){g.institutions.history??=[];const h=g.institutions.history;h.unshift({realm:r,turn:g.turn,message:msg});if(h.length>120)h.length=120;if(r===g.player){g.log.unshift({date:g.year+' · month '+(g.month+1),text:msg});g.log=g.log.slice(0,45);}}
function eligibleHouse(g,r,id){const p=adult(g,id,r);return p&&p.id!==ruler(g,r)?.id?p:null;}
function compactValid(g,r,id,x){const h=g.politics.holdings[id];return x?.until>g.turn&&g.provinces[id]?.owner===r&&controller(g,id)===r&&h?.realm===r&&(!x.lord||x.lord===h.lord);}
function tributeActive(g,r,id,x){return !!x&&x.until>g.turn&&!!g.factions[id]&&own(g,id).length>0&&(g.factions[id].relations[r]||0)>=0&&!Object.values(g.conflict.wars).some(w=>w.status==='active'&&[w.attacker,w.defender].includes(r)&&[w.attacker,w.defender].includes(id));}
export function tributeAccounts(g,r){const s=institutionState(g,r);if(!s||g.civic.realms[r].government!=='tributary')return [];return Object.entries(s.tributes).filter(([id,x])=>tributeActive(g,r,id,x)).map(([id,x])=>({id,amount:x.amount,arrears:x.arrears||0,missed:x.missed||0,until:x.until}));}
export function estateReviewView(g,r){const s=institutionState(g,r);if(!s||g.civic.realms[r].government!=='feudal')return null;return Object.entries(s.compacts).filter(([id,x])=>compactValid(g,r,id,x)).map(([id,x])=>({id,until:x.until,loyalty:g.politics.holdings[id].loyalty,canRenew:x.until-g.turn<=12&&g.factions[r].treasury>=90}));}
function renewEstate(g,r,id){const s=institutionState(g,r),x=s?.compacts[id],h=g.politics.holdings[id];if(!estateReviewView(g,r)?.some(v=>v.id===id&&v.canRenew))return no('Requires an active compact with 12 months or less remaining and 90 gold.');g.factions[r].treasury-=90;x.until=g.turn+36;x.lord=h.lord;h.loyalty=cap(h.loyalty+8,0,100);note(g,r,'Estate consent renewed in '+id+'.');return ok('Estate compact renewed.');}
function waiveArrears(g,r,id){const s=institutionState(g,r),x=s?.tributes[id],account=tributeAccounts(g,r).find(a=>a.id===id);if(!account||!account.arrears)return no('No outstanding tribute arrears to waive.');x.arrears=0;x.missed=0;note(g,r,'Outstanding tribute arrears were forgiven for '+(g.factions[id].name||id)+'.');return ok('Tribute arrears forgiven.');}
export function institutionTargets(g,r){const s=institutionState(g,r);if(!s)return [];if(['administration','estates'].includes(s.mode))return own(g,r).filter(p=>g.politics.holdings[p.id]?.realm===r).map(p=>p.id);if(['merchants','retainers'].includes(s.mode))return [...new Set(Object.values(g.politics.holdings).filter(h=>h.realm===r&&eligibleHouse(g,r,h.lord)).map(h=>h.lord))];if(s.mode==='tribute')return Object.keys(g.politics.realms).filter(id=>id!==r&&own(g,id).length);return [];}
export function institutionModifiers(g,r){const s=institutionState(g,r),out={tax:1,levy:1,trade:1};if(!s)return out;const current=own(g,r);if(!current.length)return out;
 if(s.mode==='administration')out.tax+=Math.min(.15,current.reduce((n,p)=>{const a=adult(g,s.offices[p.id]?.person,r);return n+(a?Math.max(0,a.skills.stewardship-1)*.025+administratorBonus(g,r,p.id,s.offices[p.id]):0);},0)/current.length);
 if(s.mode==='estates')out.levy+=Math.min(.12,current.filter(p=>compactValid(g,r,p.id,s.compacts[p.id])).length/current.length*.12);
 if(s.mode==='merchants')out.trade+=Math.min(.18,Object.values(s.houses).filter(h=>eligibleHouse(g,r,h.person)).reduce((n,h)=>n+h.level*.03,0));
 if(s.mode==='retainers')out.levy+=Math.min(.18,Object.values(s.retainers).filter(h=>eligibleHouse(g,r,h.person)).reduce((n,h)=>n+h.level*.03,0));
 if(s.mode==='herds')out.levy+=Math.min(.15,s.herds*.0015)+(s.pastureUntil>g.turn?.05:0);
 if(g.civic?.realms?.[r]?.government==='city'&&s.guilds){const gsum=Object.values(s.guilds).reduce((n,v)=>n+Math.max(0,v-1),0);out.trade+=Math.min(.18,gsum*.04);out.tax+=Math.min(.12,gsum*.03);}
 if(s.retinues)out.levy+=Math.min(.15,s.retinues*.02);
 if((s.monopolyUntil||0)>g.turn)out.trade+=.16;
 if((s.cavalrySurgeUntil||0)>g.turn)out.levy+=.14;
 if((s.purgeUntil||0)>g.turn)out.tax+=.12;
 if((s.hostageOrderUntil||0)>g.turn)out.levy+=.10;
 if((s.decadencePledgeUntil||0)>g.turn){out.levy+=.08;out.tax+=.06;}
 if((s.samantaCharterUntil||0)>g.turn){out.levy+=.08;out.trade+=.05;}
 if((s.swordHuntUntil||0)>g.turn){out.tax+=.08;out.levy+=.04;}
 if((s.kurultaiOathUntil||0)>g.turn){out.levy+=.14;out.trade+=.08;}
 if((s.iqtaCadastreUntil||0)>g.turn){out.tax+=.10;out.levy+=.06;}
 if((s.convoyUntil||0)>g.turn){out.trade+=.18;}
 if((s.celestialMandateUntil||0)>g.turn){out.tax+=.12;out.levy+=.08;}
 out.trade+=merchantChairBonus(g,r);const policy=governmentPolicyModifiers(g,r),regional=regionalPoliticalModifiers(g,r,current);for(const k of Object.keys(out))out[k]*=policy[k]*regional[k];
 return out;}
 export function governmentMechanics(g,r){
  const type=g.civic?.realms?.[r]?.government||'feudal',d=INSTITUTION_TYPES[type]||INSTITUTION_TYPES.feudal,s=institutionState(g,r);
  const map={
   feudal:{packageId:'western_feudal',succession:'hereditary',allowedLaws:['eldest','partition','youngest','seniority','elective'],officeRule:'landed vassals & council',militaryLoop:'Vassal levies & estate compacts',economyLoop:'Feudal dues & estate charters',politicsLoop:'Parliamentary estate consent',aiPriority:['estate compacts','vassal loyalty','levy']},
   centralized:{packageId:'east_asian_mandate',succession:'hereditary',allowedLaws:['eldest','partition','youngest','seniority'],officeRule:'royal inspectors',militaryLoop:'Standing royal garrisons',economyLoop:'Cadastre tax inspections',politicsLoop:'Crown centralization & censors',aiPriority:['inspections','development','tax']},
   imperial:{packageId:'east_asian_mandate',succession:'hereditary',allowedLaws:['eldest','seniority','elective'],officeRule:'examined civil-service governors',militaryLoop:'Imperial garrison & ordnance trains',economyLoop:'Civil-service provincial tax',politicsLoop:'Meritocratic exams & censor purges',aiPriority:['civil exams','corruption audits','tax']},
   republic:{packageId:'mercantile_republic',succession:'elective',allowedLaws:['elective'],officeRule:'patrician merchant houses & doge election',militaryLoop:'Contracted maritime & mercenary companies',economyLoop:'Patrician trade zones & monopolies',politicsLoop:'Periodic Doge & house elections',aiPriority:['trade','merchant houses','campaigns']},
   sultanate:{packageId:'islamic_sultanate',succession:'dynastic',allowedLaws:['eldest','seniority','partition'],officeRule:'household retainers & ulama',militaryLoop:'Household Janissary/retainer corps',economyLoop:'Iqta cadastre & decadence drag',politicsLoop:'Dynastic decadence & scholar patronage',aiPriority:['decadence control','retainers','morale']},
   steppe:{packageId:'steppe_kurultai',succession:'elective',allowedLaws:['elective','partition','seniority'],officeRule:'nomad clans & mobile herds',militaryLoop:'Prestige horse-archer surges & raids',economyLoop:'Seasonal herd & pasture cycles',politicsLoop:'Kurultai oaths & clan dominance',aiPriority:['pasture reserves','cavalry raids','prestige retinues']},
   shogunate:{packageId:'western_feudal',succession:'hereditary',allowedLaws:['eldest','partition'],officeRule:'daimyo houses & retainers',militaryLoop:'Samurai retainer levies & sword hunts',economyLoop:'Domain rice & retainer stipends',politicsLoop:'Shogunal daimyo mediation',aiPriority:['mediate daimyo','retainer loyalty','levy']},
   confederation:{packageId:'western_feudal',succession:'elective',allowedLaws:['elective'],officeRule:'member chiefs & assemblies',militaryLoop:'Confederated defensive levy',economyLoop:'Member relief & shared granaries',politicsLoop:'Consensual member assemblies',aiPriority:['member relief','defense','stability']},
   regional:{packageId:'indian_mandala',succession:'hereditary',allowedLaws:['eldest','partition','elective'],officeRule:'samanta land grants',militaryLoop:'Samanta levy charters & war elephants',economyLoop:'Mandala temple & shreni guild trade',politicsLoop:'Samanta grants & local trust compacts',aiPriority:['samanta grants','local trust','levy']},
   city:{packageId:'mercantile_republic',succession:'elective',allowedLaws:['elective'],officeRule:'urban craft & merchant guilds',militaryLoop:'Civic militia & fortified convoys',economyLoop:'Artisan/merchant/mason guild ranks',politicsLoop:'Municipal council elections',aiPriority:['guilds','public works','trade']},
   military:{packageId:'islamic_sultanate',succession:'elective',allowedLaws:['elective','seniority'],officeRule:'military households & commanders',militaryLoop:'Commander-led veteran retinues',economyLoop:'War booty & military land fiefs',politicsLoop:'Junta succession & marshal seniority',aiPriority:['retainers','army drill','prestige retinues']},
   tributary:{packageId:'east_asian_mandate',succession:'hereditary',allowedLaws:['eldest','partition','elective'],officeRule:'tribute compacts',militaryLoop:'Frontier guard & tributary levies',economyLoop:'Bilateral tribute & silk missions',politicsLoop:'Tribute arrears & mandate diplomacy',aiPriority:['tribute collection','diplomacy','trade']},
   kinship:{packageId:'steppe_kurultai',succession:'elective',allowedLaws:['elective','seniority'],officeRule:'communal elders & clan stores',militaryLoop:'Clan warbands & prestige raids',economyLoop:'Communal granary & kinship reserves',politicsLoop:'Elder council & consensus succession',aiPriority:['community stores','clan raids','prestige retinues']}
  };
  return {type,name:d.name,mode:d.mode,modifiers:institutionModifiers(g,r),state:s,...(map[type]||map.feudal)};
 }
 export function regionalRulePackage(g,r){
  const m=governmentMechanics(g,r);
  return {packageId:m.packageId,government:m.type,loops:[m.militaryLoop,m.economyLoop,m.politicsLoop],succession:m.succession,officeRule:m.officeRule};
 }
function action(g,r,id,extra){const s=state(g,r),d=INSTITUTION_TYPES[g.civic.realms[r].government],f=g.factions[r];if(!d||!own(g,r).length||f.treasury<d.cost||g.turn-s.last<6)return no('Requires controlled land, sufficient funds and six months between institutional actions.');
 const h=g.politics.holdings[id],valid=institutionTargets(g,r).includes(id);switch(s.mode){
 case 'estates':if(!valid||compactValid(g,r,id,s.compacts[id]))return no('Select an estate without an active compact.');s.compacts[id]={until:g.turn+36,lord:h.lord};h.loyalty=cap(h.loyalty+18,0,100);h.autonomy=Math.max(1,h.autonomy);break;
 case 'administration':{const p=eligibleHouse(g,r,extra);if(!valid||!p||p.skills.stewardship<2||Object.entries(s.offices).some(([province,o])=>province!==id&&o.person===extra)||s.offices[id]?.person===extra)return no('Select a free adult administrator with stewardship 2+, not already assigned elsewhere.');s.offices[id]={person:p.id,appointed:g.turn};break;}
 case 'merchants':case 'retainers':{if(!valid)return no('Select an eligible landed adult.');const list=s.mode==='merchants'?s.houses:s.retainers,old=list[id];if((old?.level||0)>=3)return no('House already at maximum investment.');list[id]={person:id,level:(old?.level||0)+1};const p=g.politics.people[id];p.wealth+=Math.floor(d.cost*.4);if(s.mode==='retainers')for(const a of Object.values(g.armies))if(a.owner===r)a.morale=cap(a.morale+6,0,100);break;}
 case 'herds':if(s.herds>=100)return no('Herd capacity reached.');s.herds=cap(s.herds+25,0,100);break;
 case 'reserves':if(s.reserves>=120)return no('Community stores are full.');s.reserves=cap(s.reserves+40,0,120);break;
 case 'tribute':{const other=g.factions[id],rev=g.institutions.realms[id]?.tributes[r];if(!valid||s.tributes[id]?.until>g.turn||rev?.until>g.turn||(other.relations[r]||0)<25||Object.values(g.conflict.wars).some(w=>w.status==='active'&&[w.attacker,w.defender].includes(r)&&[w.attacker,w.defender].includes(id)))return no('Requires a willing foreign realm (+25 relations), no reciprocal compact or war.');const amount=Math.min(25,Math.max(5,own(g,id).length*3));s.tributes[id]={until:g.turn+36,amount,arrears:0,missed:0};break;}
 default:return no('Unknown institutional model.');}
 f.treasury-=d.cost;s.last=g.turn;note(g,r,d.action+' completed.');return ok(d.action+' completed.');}
export function tribalRetinue(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r],land=own(g,r);
 if(!['steppe','kinship','military'].includes(type)||!land.length||(f.prestige||0)<25||(s.retinues||0)>=10||g.turn-(s.lastRetinue??-120)<6)return no('Requires tribal/steppe/military realm, 25 prestige, controlled land and 6-month interval.');
 f.prestige-=25;s.retinues=(s.retinues||0)+1;s.lastRetinue=g.turn;
 const a=Object.values(g.armies||{}).find(x=>x.owner===r);
 if(a){if(type==='steppe')a.cavalry=(a.cavalry||0)+35,a.archers=(a.archers||0)+15;else a.infantry=(a.infantry||0)+45,a.cavalry=(a.cavalry||0)+15;a.morale=cap((a.morale||70)+5,0,100);}
 note(g,r,'Prestige retinue was mustered by tribal elders and warriors.');return ok('Prestige retinue raised.');
}
export function tribalRaid(g,r,targetId){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r],target=g.factions[targetId];
 if(!['steppe','kinship','military'].includes(type)||!target||targetId===r||!own(g,r).length||!own(g,targetId).length||g.turn-(s.lastRaid??-120)<12)return no('Requires tribal/steppe/military realm, valid target realm and yearly raid interval.');
 const army=Object.values(g.armies||{}).find(x=>x.owner===r&&(x.infantry+x.archers+x.cavalry)>=40);
 if(!army)return no('Requires a field army of at least 40 troops to launch a raid.');
 s.lastRaid=g.turn;const loot=Math.min(140,Math.max(50,Math.floor((target.treasury||0)*0.12)+60));
 const taken=Math.min(loot,Math.max(0,target.treasury||0));
 target.treasury-=taken;f.treasury+=loot;f.prestige=(f.prestige||0)+10;
 f.relations??={};target.relations??={};f.relations[targetId]=clamp((f.relations[targetId]||0)-15,-100,100);target.relations[r]=clamp((target.relations[r]||0)-15,-100,100);
 const tp=own(g,targetId)[0];if(tp&&Number.isFinite(tp.unrest))tp.unrest=cap(tp.unrest+6,0,100);
 for(const h of Object.values(g.politics?.holdings||{}))if(h.realm===r)h.loyalty=cap((h.loyalty||50)+4,0,100);
 note(g,r,'Tribal raiders returned from '+(target.name||targetId)+' with '+loot+' gold.');return ok('Border raid completed.');
}
export function cityGuildAction(g,r,guild='merchants'){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(type!=='city'||!['artisans','merchants','masons'].includes(guild)||!own(g,r).length||f.treasury<140)return no('Requires city-state, valid guild (artisans/merchants/masons) and 140 gold.');
 s.guilds??={artisans:1,merchants:1,masons:1};if(s.guilds[guild]>=3)return no('Guild already at maximum charter rank.');
 f.treasury-=140;s.guilds[guild]++;const p=own(g,r)[0];if(Number.isFinite(p?.development))p.development=cap(p.development+1,1,20);
 note(g,r,'Urban '+guild+' guild charter expanded to rank '+s.guilds[guild]+'.');return ok('City guild expanded.');
}
function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
function republicMonopoly(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(!['republic','city'].includes(type)||!own(g,r).length||f.treasury<140||(s.monopolyUntil||0)>g.turn)return no('Requires a merchant republic/city, controlled land, 140 gold, and no active monopoly charter.');
 f.treasury-=140;s.monopolyUntil=g.turn+24;f.prestige=(f.prestige||0)+12;
 note(g,r,'Exclusive maritime trade monopoly chartered for two years.');
 return ok('Republic trade monopoly activated (+16% trade for 24 months).');
}
function steppeCavalrySurge(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(type!=='steppe'||!own(g,r).length||(s.cavalrySurgeUntil||0)>g.turn||(f.prestige<20&&f.treasury<100))return no('Requires a steppe horde, 20 prestige or 100 gold, and cooldown elapsed.');
 if(f.prestige>=20)f.prestige-=20;else f.treasury-=100;
 s.cavalrySurgeUntil=g.turn+18;
 const a=Object.values(g.armies||{}).find(x=>x.owner===r&&!x.contingent);
 if(a){a.cavalry=(a.cavalry||0)+50;a.archers=(a.archers||0)+15;a.morale=cap((a.morale||75)+10,0,100);}
 note(g,r,'Nomadic clans answered the kurultai with a heavy cavalry surge.');
 return ok('Steppe cavalry surge raised (+50 cavalry, +14% levy capacity).');
}
function imperialCensorPurge(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(!['imperial','centralized'].includes(type)||!own(g,r).length||f.treasury<90||(s.purgeUntil||0)>g.turn)return no('Requires an imperial/centralized court, 90 gold, and no active censorate purge.');
 f.treasury-=90;s.purgeUntil=g.turn+24;
 if(s.civilService?.corruption!==undefined)s.civilService.corruption=Math.max(0,s.civilService.corruption-30);
 for(const p of own(g,r))p.unrest=cap((p.unrest||0)-5,0,100);
 const rId=ruler(g,r)?.id;
 for(const h of Object.values(g.politics?.holdings||{}))if(h.realm===r&&h.lord!==rId)h.loyalty=cap((h.loyalty||50)-4,0,100);
 f.legitimacy=cap((f.legitimacy||50)+5,0,100);
 note(g,r,'Imperial censors purged corrupt provincial officials.');
 return ok('Imperial anti-corruption purge completed (+12% tax).');
}
function shogunateHostageAccord(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(type!=='shogunate'||!own(g,r).length||f.treasury<110||(s.hostageOrderUntil||0)>g.turn)return no('Requires shogunate government, 110 gold, and inactive hostage accord.');
 f.treasury-=110;s.hostageOrderUntil=g.turn+24;
 const rId=ruler(g,r)?.id;
 for(const h of Object.values(g.politics?.holdings||{}))if(h.realm===r&&h.lord!==rId)h.loyalty=cap((h.loyalty||50)+12,0,100);
 note(g,r,'Daimyo heirs attended court as honorable pledges, securing clan compliance.');
 return ok('Daimyo hostage accord enacted (+12 vassal loyalty, +10% levy).');
}
function sultanateDecadenceControl(g,r){
 const res=regionalPoliticalAction(g,r,'sultanate:reform');
 if(res.ok){
  const s=state(g,r);if(s)s.decadencePledgeUntil=g.turn+18;
  return ok('Sultanate decadence restrained and household discipline restored.');
 }
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(type!=='sultanate'||f.treasury<100||(s.decadencePledgeUntil||0)>g.turn)return res;
 f.treasury-=100;s.decadencePledgeUntil=g.turn+18;
 if(s.regionalPolitics)s.regionalPolitics.decadence=cap((s.regionalPolitics.decadence??20)-15,0,100);
 f.legitimacy=cap((f.legitimacy||50)+4,0,100);
 note(g,r,'Dynastic austerity decrees curbed court decadence.');
 return ok('Sultanate decadence discipline enforced.');
}
function regionalSamantaGrant(g,r,id){
 const res=regionalPoliticalAction(g,r,'regional:grant',id);
 if(res.ok){
  const s=state(g,r);
  if(s)s.samantaCharterUntil=g.turn+24;
  return ok('Samanta land charter enacted (+levy & trade honors).');
 }
 return res;
}
function shogunateSwordHunt(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(type!=='shogunate'||!own(g,r).length||f.treasury<120||(s.swordHuntUntil||0)>g.turn)return no('Requires shogunate, 120 gold, and no active sword hunt.');
 f.treasury-=120;s.swordHuntUntil=g.turn+24;
 for(const p of own(g,r))p.unrest=cap((p.unrest||0)-10,0,100);
 f.stability=cap((f.stability||50)+8,0,100);f.legitimacy=cap((f.legitimacy||50)+6,0,100);
 note(g,r,'Katanagari disarmament pacified restless peasant villages (+8% tax, -10 unrest).');
 return ok('Sword hunt completed.');
}
function steppeKurultaiOath(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(type!=='steppe'||!own(g,r).length||(f.treasury<110&&(f.prestige||0)<25)||(s.kurultaiOathUntil||0)>g.turn)return no('Requires steppe khanate, 110 gold or 25 prestige, and cooldown elapsed.');
 if((f.prestige||0)>=25)f.prestige-=25;else f.treasury-=110;
 s.kurultaiOathUntil=g.turn+24;if(s.mode==='herds')s.herds=(s.herds||0)+14;
 for(const h of Object.values(g.politics?.holdings||{}))if(h.realm===r)h.loyalty=cap((h.loyalty||50)+10,0,100);
 for(const a of Object.values(g.armies||{}))if(a.owner===r&&!a.contingent)a.morale=cap((a.morale||75)+10,0,100);
 note(g,r,'Clans swore the Blue-Sky Kurultai Oath (+14% levies, +10 clan loyalty).');
 return ok('Kurultai oath sworn.');
}
function sultanateIqtaCadastre(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(type!=='sultanate'||!own(g,r).length||f.treasury<130||(s.iqtaCadastreUntil||0)>g.turn)return no('Requires sultanate, 130 gold, and cooldown elapsed.');
 f.treasury-=130;s.iqtaCadastreUntil=g.turn+24;
 if(s.regionalPolitics)s.regionalPolitics.decadence=cap((s.regionalPolitics.decadence??20)-18,0,100);
 for(const h of Object.values(g.politics?.holdings||{}))if(h.realm===r)h.loyalty=cap((h.loyalty||50)+6,0,100);
 f.legitimacy=cap((f.legitimacy||50)+5,0,100);
 note(g,r,'Imperial Iqta cadastre remeasured military fief yields (-18 decadence, +10% tax).');
 return ok('Iqta cadastre audited.');
}
function republicMaritimeConvoy(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(!['republic','city'].includes(type)||!own(g,r).length||f.treasury<150||(s.convoyUntil||0)>g.turn)return no('Requires republic or city-state, 150 gold, and no active convoy.');
 f.treasury-=150;s.convoyUntil=g.turn+18;f.treasury+=75;f.prestige=(f.prestige||0)+8;
 if(g.economy?.realms?.[r])g.economy.realms[r].credit=cap((g.economy.realms[r].credit??50)+8,0,100);
 note(g,r,'Armed merchant convoys cleared sea lanes (+18% trade for 18 months).');
 return ok('Maritime convoy chartered (+18% trade).');
}
function imperialCelestialMandate(g,r){
 const type=g.civic?.realms?.[r]?.government,s=state(g,r),f=g.factions[r];
 if(!['imperial','centralized'].includes(type)||!own(g,r).length||f.treasury<150||(s.celestialMandateUntil||0)>g.turn)return no('Requires imperial or centralized state, 150 gold, and cooldown elapsed.');
 f.treasury-=150;s.celestialMandateUntil=g.turn+24;f.legitimacy=cap((f.legitimacy||50)+8,0,100);
 if(s.civilService?.corruption!==undefined)s.civilService.corruption=Math.max(0,s.civilService.corruption-20);
 for(const p of own(g,r))if(g.civic?.provinces?.[p.id])g.civic.provinces[p.id].localTrust=cap((g.civic.provinces[p.id].localTrust??60)+6,0,100);
 note(g,r,'Imperial Mandate edict renewed administrative discipline across provinces.');
 return ok('Mandate edict proclaimed (+12% tax, +8% levies).');
}
export function governmentSignatureActions(g,r=g.player){
 const type=g.civic?.realms?.[r]?.government||'feudal',s=institutionState(g,r)||{},f=g.factions[r];
 if(!f)return [];
 const list=[];
 if(type==='shogunate'){
  list.push({id:'shogunate:hostage',label:'Daimyo Hostage Accord (110g)',desc:'+12 daimyo loyalty, +10% levies for 24m',activeUntil:s.hostageOrderUntil||0,ready:f.treasury>=110&&(s.hostageOrderUntil||0)<=g.turn});
  list.push({id:'shogunate:sword_hunt',label:'Proclaim Sword Hunt (120g)',desc:'-10 unrest, +8 stability, +8% tax',activeUntil:s.swordHuntUntil||0,ready:f.treasury>=120&&(s.swordHuntUntil||0)<=g.turn});
 }else if(type==='steppe'){
  list.push({id:'steppe:cavalry',label:'Kurultai Cavalry Surge (20p / 100g)',desc:'+50 cavalry, +14% levies for 18m',activeUntil:s.cavalrySurgeUntil||0,ready:(f.prestige>=20||f.treasury>=100)&&(s.cavalrySurgeUntil||0)<=g.turn});
  list.push({id:'steppe:kurultai_oath',label:'Swear Sky-Oath Kurultai (25p / 110g)',desc:'+10 clan loyalty, +10 morale, +14% levies',activeUntil:s.kurultaiOathUntil||0,ready:(f.prestige>=25||f.treasury>=110)&&(s.kurultaiOathUntil||0)<=g.turn});
 }else if(type==='sultanate'){
  list.push({id:'sultanate:decadence',label:'Decadence Austerity Decree (100g)',desc:'Curbs court decadence, +8% levies, +6% tax',activeUntil:s.decadencePledgeUntil||0,ready:f.treasury>=100&&(s.decadencePledgeUntil||0)<=g.turn});
  list.push({id:'sultanate:iqta_cadastre',label:'Audit Iqta Cadastre (130g)',desc:'-18 decadence, +6 loyalty, +10% tax',activeUntil:s.iqtaCadastreUntil||0,ready:f.treasury>=130&&(s.iqtaCadastreUntil||0)<=g.turn});
 }else if(['republic','city'].includes(type)){
  list.push({id:'republic:monopoly',label:'Charter Trade Monopoly (140g)',desc:'+16% trade & +12 prestige for 24m',activeUntil:s.monopolyUntil||0,ready:f.treasury>=140&&(s.monopolyUntil||0)<=g.turn});
  list.push({id:'republic:maritime_convoy',label:'Escort Maritime Convoy (150g)',desc:'+18% trade, +8 credit, immediate 75g customs return',activeUntil:s.convoyUntil||0,ready:f.treasury>=150&&(s.convoyUntil||0)<=g.turn});
 }else if(['imperial','centralized'].includes(type)){
  list.push({id:'imperial:purge',label:'Censorate Anti-Corruption Purge (90g)',desc:'-30 corruption, +12% tax for 24m',activeUntil:s.purgeUntil||0,ready:f.treasury>=90&&(s.purgeUntil||0)<=g.turn});
  list.push({id:'imperial:celestial_mandate',label:'Proclaim Imperial Mandate Edict (150g)',desc:'+8 legitimacy, +6 trust, +12% tax & +8% levies',activeUntil:s.celestialMandateUntil||0,ready:f.treasury>=150&&(s.celestialMandateUntil||0)<=g.turn});
 }else if(type==='regional'){
  list.push({id:'regional:samanta',label:'Charter Regional Samantas (130g)',desc:'+8% levies & +5% trade for 24m',activeUntil:s.samantaCharterUntil||0,ready:f.treasury>=130&&(s.samantaCharterUntil||0)<=g.turn});
 }else if(['kinship','military'].includes(type)){
  list.push({id:'tribal:retinue',label:'Raise Loyal Retinues',desc:'+2% levies per retinue tier',activeUntil:0,ready:true});
 }
 return list;
}
export function governmentAction(g,world,id,extra){if(id==='estate:renew')return renewEstate(g,g.player,extra);if(id==='tribute:waive')return waiveArrears(g,g.player,extra);if(id==='motion:propose')return governmentMotionAction(g,g.player,'propose');if(id==='motion:lobby')return governmentMotionAction(g,g.player,'lobby',extra);if(id==='civil:exam')return civilServiceAction(g,g.player,'exam',extra);if(id==='civil:audit')return civilServiceAction(g,g.player,'audit',extra);if(id==='merchant:campaign')return merchantCampaign(g,g.player,extra);if(id==='steppe:pasture')return reservePasture(g,g.player);if(id==='steppe:cavalry'||id==='steppe:kurultai')return steppeCavalrySurge(g,g.player);if(id==='steppe:kurultai_oath')return steppeKurultaiOath(g,g.player);if(id==='republic:monopoly')return republicMonopoly(g,g.player);if(id==='republic:maritime_convoy')return republicMaritimeConvoy(g,g.player);if(id==='imperial:purge')return imperialCensorPurge(g,g.player);if(id==='imperial:celestial_mandate')return imperialCelestialMandate(g,g.player);if(id==='shogunate:hostage')return shogunateHostageAccord(g,g.player);if(id==='shogunate:sword_hunt')return shogunateSwordHunt(g,g.player);if(id==='sultanate:decadence')return sultanateDecadenceControl(g,g.player);if(id==='sultanate:iqta_cadastre')return sultanateIqtaCadastre(g,g.player);if(id==='tribal:retinue')return tribalRetinue(g,g.player);if(id==='tribal:raid')return tribalRaid(g,g.player,extra);if(id==='city:guild')return cityGuildAction(g,g.player,extra||'merchants');if(id==='regional:samanta')return regionalSamantaGrant(g,g.player,extra);if(['regional:grant','sultanate:scholar','sultanate:reform','shogunate:mediate'].includes(id))return regionalPoliticalAction(g,g.player,id,extra);if(['crown:inspect','crown:fund','crown:dismiss','confed:assembly'].includes(id))return procedureAction(g,g.player,id,extra);if(['military:commission','city:works','kinship:relief'].includes(id))return localProgramAction(g,g.player,id,extra);return action(g,g.player,id,extra);}
export function tickInstitutions(g){const root=initInstitutions(g);if(root.lastTick===g.turn)return;root.lastTick=g.turn;for(const [r,s] of Object.entries(root.realms)){const f=g.factions[r],land=own(g,r);tickGovernmentMotions(g,r);if(!land.length)continue;tickCivilService(g,r);tickMerchantElections(g,r);tickRegionalPolitics(g,r,land);tickInstitutionProcedures(g,r,land);tickLocalPrograms(g,r,land);
 for(const [id,x] of Object.entries(s.compacts)){if(!compactValid(g,r,id,x))delete s.compacts[id];else if(!x.lord)x.lord=g.politics.holdings[id].lord;}
 for(const [id,x] of Object.entries(s.offices))if(!land.some(p=>p.id===id)||!adult(g,x.person,r))delete s.offices[id];
 for(const list of [s.houses,s.retainers])for(const [id,x] of Object.entries(list))if(!eligibleHouse(g,r,x.person))delete list[id];
 for(const [id,x] of Object.entries(s.tributes)){const other=g.factions[id];if(!tributeActive(g,r,id,x)){delete s.tributes[id];continue;}const arrears=x.arrears||0,due=x.amount+Math.min(x.amount,arrears),paid=Math.min(due,Math.max(0,other.treasury));other.treasury-=paid;f.treasury+=paid;x.arrears=Math.max(0,arrears+x.amount-paid);x.missed=paid<x.amount?(x.missed||0)+1:0;if(x.missed===3)note(g,r,'Tribute from '+(other.name||id)+' is in default; arrears '+x.arrears+' gold.');if(!humanControlsRealm(g,r)&&x.missed>=3&&x.arrears>=x.amount*3)waiveArrears(g,r,id);}
 if(g.turn%3===0){if(s.mode==='estates')for(const id of Object.keys(s.compacts)){const h=g.politics.holdings[id];if(h?.realm===r)h.loyalty=cap(h.loyalty+2,0,100);}
 if(s.mode==='herds'&&s.herds>0)tickSteppePasture(g,r,s);
 if(s.mode==='reserves'&&s.reserves>0){const need=Math.max(0,80-f.food),used=Math.min(s.reserves,need);s.reserves-=used;f.food+=used;if(used)f.stability=cap(f.stability+2,0,100);}
 if(s.mode==='merchants')for(const h of Object.values(s.houses)){const p=eligibleHouse(g,r,h.person);if(p)p.wealth+=h.level*3;}
 if(s.mode==='retainers')for(const h of Object.values(s.retainers)){const p=eligibleHouse(g,r,h.person);if(p)for(const v of Object.values(g.politics.holdings))if(v.realm===r&&v.lord===p.id)v.loyalty=cap(v.loyalty+1,0,100);}
 }
 if(!humanControlsRealm(g,r)&&g.turn%12===0){
  const govType=g.civic?.realms?.[r]?.government;
  if(['steppe','kinship','military'].includes(govType)&&(f.prestige||0)>=55&&(s.retinues||0)<5)tribalRetinue(g,r);
  if(['republic','city'].includes(govType)&&f.treasury>750&&(s.monopolyUntil||0)<=g.turn)republicMonopoly(g,r);
  if(['republic','city'].includes(govType)&&f.treasury>800&&(s.convoyUntil||0)<=g.turn)republicMaritimeConvoy(g,r);
  if(govType==='steppe'&&f.treasury>500&&(s.cavalrySurgeUntil||0)<=g.turn)steppeCavalrySurge(g,r);
  if(govType==='steppe'&&((f.prestige||0)>=30||f.treasury>600)&&(s.kurultaiOathUntil||0)<=g.turn)steppeKurultaiOath(g,r);
  if(['imperial','centralized'].includes(govType)&&f.treasury>750&&(s.purgeUntil||0)<=g.turn)imperialCensorPurge(g,r);
  if(['imperial','centralized'].includes(govType)&&f.treasury>850&&(s.celestialMandateUntil||0)<=g.turn)imperialCelestialMandate(g,r);
  if(govType==='shogunate'&&f.treasury>700&&(s.hostageOrderUntil||0)<=g.turn)shogunateHostageAccord(g,r);
  if(govType==='shogunate'&&f.treasury>750&&(s.swordHuntUntil||0)<=g.turn)shogunateSwordHunt(g,r);
  if(govType==='sultanate'&&f.treasury>750&&(s.iqtaCadastreUntil||0)<=g.turn)sultanateIqtaCadastre(g,r);
  if(govType==='city'&&f.treasury>800){const gKey=['merchants','artisans','masons'].find(k=>(s.guilds?.[k]||1)<3);if(gKey)cityGuildAction(g,r,gKey);}
  if(f.treasury>800){const renew=estateReviewView(g,r)?.find(x=>x.canRenew&&x.loyalty<75);if(renew)renewEstate(g,r,renew.id);const targets=institutionTargets(g,r);let id=targets.find(id=>s.mode==='estates'?!s.compacts[id]:s.mode==='administration'?!s.offices[id]:s.mode==='tribute'?(g.factions[id].relations[r]||0)>=25:((s.houses[id]||s.retainers[id])?.level||0)<3),extra;if(s.mode==='administration')extra=Object.values(g.politics.people).filter(p=>eligibleHouse(g,r,p.id)&&p.skills.stewardship>=2&&!Object.values(s.offices).some(o=>o.person===p.id)).sort((a,b)=>(b.skills.stewardship+examinationRank(g,r,b.id))-(a.skills.stewardship+examinationRank(g,r,a.id)))[0]?.id;if(id||['herds','reserves'].includes(s.mode))action(g,r,id,extra);}
 }
}}
