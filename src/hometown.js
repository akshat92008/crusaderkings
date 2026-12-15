import {technologyName} from './hometown-technologies.js';
import {controller} from './campaign-war.js';
import {humanControlsRealm} from './player-career.js';
// Realm-level construction reserves are distinct from local merchant stocks.
// Gold and food always use the existing faction treasury and food reserve.
const ok=msg=>({ok:true,msg}),no=msg=>({ok:false,msg}),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const integer=(v,d=0)=>Number.isFinite(v)?Math.max(0,Math.floor(v)):d;
export const TOWN_NAMES=['Settlement','Village','Large village','Township','Fortified town','Trade city','Royal city','Royal capital','Metropolitan capital','Imperial capital'];
export const TOWN_VISUAL_TIERS=[
 {tier:1,min:1,max:2,name:'Tier I · Timber Outpost',desc:'Earthen roads, timber hall & clearing farms'},
 {tier:2,min:3,max:4,name:'Tier II · Chartered Ward',desc:'Cobbled crossing, timber palisade & cart traffic'},
 {tier:3,min:5,max:6,name:'Tier III · Stone Bailey',desc:'Stone ramparts, corner towers & town garrison'},
 {tier:4,min:7,max:8,name:'Tier IV · Royal Bastion',desc:'Fortified stone curtain, banners & guild plazas'},
 {tier:5,min:9,max:10,name:'Tier V · Imperial Citadel',desc:'Gilded royal citadel, grand plaza & siege arsenal'}
];
export function townVisualTier(level=1){
 const lv=clamp(integer(level,1),1,10);
 return TOWN_VISUAL_TIERS.find(t=>lv>=t.min&&lv<=t.max)||TOWN_VISUAL_TIERS[0];
}
export const TOWN_STAGE_NOTES=[
  'Founding timber outpost with hearth & palisade watch',
  'Cleared ploughlands, common well, and woodcutters lane',
  'Granary stores, smithy forge, and weekly market square',
  'Chartered guild street, stone keep foundations, and ward',
  'Curtain wall, gatehouse toll, and garrison parade ground',
  'Caravan caravanserai, wharf warehouses, and mint',
  'Cathedral/temple precinct, royal chancery, and foundry',
  'High court, monumental plazas, and siege arsenal',
  'Metropolitan aqueducts, printing guild, and academy quarter',
  'Imperial seat of civilization — monument spires & treasury'
];
export const WORKFORCE_ROLES=[
  {id:'farmers',label:'Farmers',effect:'Food & granary output'},
  {id:'woodcutters',label:'Woodcutters',effect:'Timber & shipyard stock'},
  {id:'miners',label:'Miners & Smiths',effect:'Stone, iron & weapon forging'},
  {id:'builders',label:'Builders',effect:'Faster construction & repairs'},
  {id:'merchants',label:'Merchants',effect:'Trade income & market yield'},
  {id:'scholars',label:'Scholars',effect:'Knowledge & research speed'},
  {id:'soldiers',label:'Garrison & Levies',effect:'Reserve training & rampart defense'}
];
const defs=[
['farm','Farmstead',1,180,'food','farmhouse_barn'],['house','Housing',1,100,'food','thatched_cottage'],['well','Well',1,80,'food','stone_well'],['lumber','Lumber camp',1,120,'wood','lumber_shed'],
['granary','Granary',2,140,'storage','granary_staddle'],['quarry','Stone quarry',2,150,'stone','lumber_shed'],['market','Market hall',2,260,'tax','market_stall'],['bakery','Bakery',2,140,'food','bakery'],
['barracks','Barracks',3,320,'recruit','barracks'],['iron','Iron mine',3,210,'iron','blacksmith_forge'],['forge','Blacksmith',3,220,'military','blacksmith'],['chapel','Community sanctuary',3,160,'order','stone_chapel'],
['archery','Archery range',4,280,'military','archery_range'],['mill','Windmill',4,210,'food','windmill'],['tavern','Tavern',4,140,'order','tavern_inn'],['warehouse','Warehouse',4,200,'storage','granary_staddle'],
['stable','Stable',5,300,'recruit','stable'],['fort','Fortification',1,440,'defense','castle'],['watchtower','Watchtower',5,220,'defense','watchtower'],['gatehouse','Gatehouse',5,280,'defense','gatehouse'],
['watermill','Watermill',6,280,'food','watermill'],['goldmine','Gold mine',6,360,'tax','blacksmith_forge'],['tradehall','Trade hall',6,340,'tax','market_stall'],['apothecary','Apothecary',6,240,'order','apothecary'],
['workshop','Siege workshop',7,420,'siege','blacksmith_forge'],['school','School',7,280,'research','longhouse'],['library','Library',7,330,'research','timber_frame_house'],['university','University',7,480,'research','longhouse'],
['academy','Military academy',8,500,'recruit','barracks'],['foundry','Foundry',8,480,'iron','blacksmith'],['armory','Armory',8,390,'military','barracks'],['palace','Royal palace',8,650,'tax','castle'],
['bank','Counting house',9,600,'tax','timber_frame_house'],['hospital','Hospital',9,450,'order','apothecary'],['guild','Guild hall',9,430,'tax','longhouse'],['reservoir','Reservoir',9,440,'food','stone_well'],
['arsenal','Royal arsenal',10,720,'siege','barracks'],['mint','Royal mint',10,700,'tax','blacksmith'],['citadel','Citadel',10,850,'defense','castle'],['archives','Royal archives',10,620,'research','longhouse']];
export const HOME_BUILDINGS=Object.fromEntries(defs.map(([id,name,unlock,cost,effect,art])=>[id,{id,name,unlock,cost,effect,art}]));
const LEGACY=new Set(['farm','market','barracks','fort']);
const branches=[
['farming','Agriculture','farm','food'],['irrigation','Irrigation','well','food'],['milling','Food processing','mill','food'],['forestry','Forestry','lumber','wood'],['masonry','Masonry','quarry','stone'],
['mining','Iron extraction','iron','iron'],['metallurgy','Metalworking','forge','military'],['infantry','Infantry doctrine','barracks','recruit'],['archery','Archery training','archery','military'],['cavalry','Mounted warfare','stable','recruit'],
['siege','Siege engineering','workshop','siege'],['gunpowder','Gunpowder engineering','foundry','military'],['trade','Commerce','market','tax'],['finance','Royal finance','tradehall','tax'],['storage','Storage logistics','granary','storage'],
['fortification','Defensive engineering','fort','defense'],['medicine','Medicine','apothecary','order'],['administration','Administration','palace','tax'],['education','Scholarship','school','research'],['engineering','Civil engineering','watermill','research']];
// Preserve existing technologies while routing research through the compact catalog.
const facilities={well:'farm',mill:'granary',lumber:'house',quarry:'iron',workshop:'forge',apothecary:'chapel',school:'university',watermill:'foundry'};
export const HOME_RESEARCH=Object.fromEntries(branches.map(([id,name,building,effect])=>[id,{id,name,building:facilities[building]||building,effect,legacyBuilding:building}]));
const materials=['wood','stone','iron'];
export function homeRealm(g,r=g.player){return g.hometown?.realms?.[r]||null;}
export function homeLevel(g,p,k){const pr=g.provinces?.[p];return !pr?0:integer(LEGACY.has(k)?pr.buildings?.[k]:g.hometown?.buildings?.[p]?.[k]);}
function capital(g,world,r){const list=Object.values(g.provinces||{}).filter(p=>p.owner===r&&controller(g,p.id)===r);const seat=g.kingdom?.courts?.[r]?.capital;const center=g.factions?.[r]?.capital;const ids=new Set(list.map(p=>p.id));const statics=new Map((world?.provinces||[]).filter(p=>ids.has(p.id)).map(p=>[p.id,p]));const distance=p=>{const xy=statics.get(p.id)?.centroid;return xy&&Array.isArray(center)?Math.hypot(xy[0]-center[0],xy[1]-center[1]):Infinity;};return list.find(p=>p.id===seat)?.id||list.sort((a,b)=>(distance(a)-distance(b))||(b.development||0)-(a.development||0)||a.id.localeCompare(b.id))[0]?.id||null;}
export function openHometown(g,world){if(!humanControlsRealm(g,g.player))return no('Only the sovereign can manage crown construction.');const r=g.player,p=capital(g,world,r);if(!p)return no('A controlled homeland is required.');
 const root=g.hometown??={version:1,realms:{},buildings:{},lastTick:-1};root.realms??={};root.buildings??={};if(!root.realms[r]){const level=clamp(Math.max(Math.ceil((g.provinces[p].development||1)/3),...Object.values(g.provinces[p].buildings||{}).map(v=>integer(v))),1,10);root.realms[r]={level,capital:p,stock:{wood:250,stone:180,iron:100},research:{},queue:[],positions:{},next:1,workers:null,knowledge:0,founded:[]};}
 const h=root.realms[r];h.stock??={wood:250,stone:180,iron:100};h.research??={};h.positions??={};h.queue??=[];h.next??=1;if(!h.infrastructureMigrated){for(const army of Object.values(g.armies||{})){if(army.owner!==r||!permitted(g,army.province,r))continue;const row=root.buildings[army.province]??={};if(army.archers>0)row.archery=Math.max(1,integer(row.archery));if(army.cavalry>0)row.stable=Math.max(1,integer(row.stable));}h.infrastructureMigrated=true;}return ok('Hometown opened.');}
export function homeCapital(g,world,r=g.player){const h=homeRealm(g,r);return h&&g.provinces[h.capital]?.owner===r?(permitted(g,h.capital,r)?h.capital:null):capital(g,world,r);}
function permitted(g,p,r){return g.provinces?.[p]?.owner===r&&controller(g,p)===r;}
export function homeMax(g,r=g.player){return homeRealm(g,r)?.level||3;}
function active(g,r){return homeRealm(g,r);}
function researchLevel(h,k){return integer(h?.research?.[k]);}
function totals(g,r){const h=active(g,r),out={food:0,wood:0,stone:0,iron:0,tax:0,recruit:0,military:0,siege:0,order:0,storage:0,research:0,defense:0};if(!h)return out;
 for(const d of Object.values(HOME_RESEARCH))out[d.effect]+=researchLevel(h,d.id)*2;
 const capitalId=h.capital;for(const [p,row] of Object.entries(g.hometown?.buildings||{})){if(!permitted(g,p,r))continue;for(const [key,level] of Object.entries(row)){const d=HOME_BUILDINGS[key];if(d&&!LEGACY.has(key)&&d.effect!=='food')out[d.effect]+=integer(level)*(p===capitalId?1:.25);}}
 return out;}
export function workforceProfile(g,r){
  const h=active(g,r);
  const cap=h?.capital&&g?.provinces?.[h.capital];
  const pop=Math.max(10,Number(cap?.population||40));
  const total=Math.max(14,Math.min(180,Math.round(pop*0.35+(Object.values(h?.level||{}).reduce((a,b)=>a+Number(b||0),0)*0.4))));
  const weights={farmers:.26,woodcutters:.14,miners:.12,builders:.14,merchants:.12,scholars:.08,soldiers:.14};
  const auto=Object.fromEntries(WORKFORCE_ROLES.map(role=>[role.id,Math.max(1,Math.round(total*weights[role.id]))]));
  const sumAuto=Object.values(auto).reduce((a,b)=>a+b,0);
  auto.farmers+=total-sumAuto;
  if(!h||!h.workers)return {total,manual:false,assigned:auto,baseline:auto,mult:{food:1,wood:1,iron:1,build:1,trade:1,knowledge:1,recruit:1}};
  const cur={};
  let used=0;
  for(const role of WORKFORCE_ROLES){const v=Math.max(0,Math.floor(Number(h.workers[role.id]??auto[role.id])));cur[role.id]=v;used+=v;}
  if(used!==total&&used>0){
    const diff=total-used;
    cur.farmers=Math.max(0,cur.farmers+diff);
  }
  const ratio=k=>cur[k]/Math.max(1,auto[k]);
  return {
    total,manual:true,assigned:cur,baseline:auto,
    mult:{
      food:Math.max(.6,Math.min(1.65,.7+.3*ratio('farmers'))),
      wood:Math.max(.6,Math.min(1.65,.7+.3*ratio('woodcutters'))),
      iron:Math.max(.6,Math.min(1.65,.7+.3*ratio('miners'))),
      build:Math.max(.65,Math.min(1.75,.75+.25*ratio('builders'))),
      trade:Math.max(.65,Math.min(1.6,.75+.25*ratio('merchants'))),
      knowledge:Math.max(.5,Math.min(2,.6+.4*ratio('scholars'))),
      recruit:Math.max(.7,Math.min(1.5,.75+.25*ratio('soldiers')))
    }
  };
}
export function assignWorker(g,r,role,delta=1){
  const h=active(g,r);if(!h)return false;
  if(role==='auto'){h.workers=null;return true;}
  const wf=workforceProfile(g,r);
  const cur={...wf.assigned};
  if(!(role in cur))return false;
  const d=Math.trunc(Number(delta)||0);
  if(!d)return false;
  if(d>0){
    const donors=WORKFORCE_ROLES.map(x=>x.id).filter(id=>id!==role&&cur[id]>1).sort((a,b)=>cur[b]-cur[a]);
    let rem=d;
    for(const donor of donors){
      if(rem<=0)break;
      const take=Math.min(rem,cur[donor]-1);
      cur[donor]-=take;cur[role]+=take;rem-=take;
    }
    if(rem===d)return false;
  }else{
    const give=Math.min(-d,cur[role]-1);
    if(give<=0)return false;
    cur[role]-=give;
    const recv=role==='farmers'?'builders':'farmers';
    cur[recv]+=give;
  }
  h.workers=cur;
  return true;
}
export function recordCapitalMilestone(g,r,text){
  const h=active(g,r);if(!h||!text)return;
  if(!Array.isArray(h.founded))h.founded=[];
  const year=Number(g?.year||1450);
  h.founded.unshift({year,text:String(text)});
  if(h.founded.length>16)h.founded.length=16;
}
export function hometownModifiers(g,r){
 const h=active(g,r);
 if(!h||!h.capital||!permitted(g,h.capital,r))return {tax:1,food:1,recruit:1,cost:1,power:1,siege:1,order:0,defense:1,trade:1,knowledge:1,buildSpeed:1};
 const t=totals(g,r);const wf=workforceProfile(g,r);
 const notables=(h.notables||[]).filter(n=>n.alive&&!n.recruited);
 const hasRole=role=>notables.some(n=>n.role===role);
 return {
  tax:1+Math.min(.35,t.tax*.006)+(hasRole('merchant')?0.04:0),
  food:(1+Math.min(.4,t.food*.007))*wf.mult.food,
  recruit:(1+Math.min(.3,t.recruit*.006))*wf.mult.recruit+(hasRole('captain')?0.06:0),
  cost:1-Math.min(.2,t.research*.004),
  power:1+Math.min(.2,t.military*.004)+(hasRole('blacksmith')?0.05:0),
  siege:1+Math.min(.3,t.siege*.008),
  order:Math.min(2,t.order*.05),
  defense:1+Math.min(.25,t.defense*.006)+(hasRole('captain')?0.08:0),
  trade:(1+Math.min(.35,(t.tax+t.wood)*.003))*wf.mult.trade+(hasRole('merchant')?0.08:0),
  knowledge:Number((((1+t.research*.015)*wf.mult.knowledge)+(hasRole('scholar')?0.15:0)).toFixed(2)),
  buildSpeed:wf.mult.build
 };
}
// Local agricultural infrastructure improves the province that built it.
// Research travels with the realm, while buildings belong to their province.
// Royal reserves and local merchant goods are distinct existing inventories.
export function homeFarmProfile(g,id){
 const p=g.provinces?.[id],h=p&&active(g,p.owner),farm=homeLevel(g,id,'farm');
 const baseline=Math.max(0,(p?.population||0)*.085+farm*8);
 if(!p||!h||!permitted(g,id,p.owner))return {farm,baseline,food:baseline,localFactor:1,researchFactor:1,grainFactor:1};
 const l=k=>homeLevel(g,id,k);
 const localFactor=1+Math.min(.65,l('well')*.015+l('mill')*.035+l('watermill')*.04+l('bakery')*.025+l('reservoir')*.035);
 const researchFactor=1+Math.min(.4,(researchLevel(h,'farming')+researchLevel(h,'irrigation')+researchLevel(h,'milling'))*.014);
 const grainFactor=localFactor*researchFactor;
 const owner=g.provinces?.[id]?.owner,wfFood=owner&&active(g,owner)?workforceProfile(g,owner).mult.food:1;
 return {farm,baseline,food:baseline*grainFactor*wfFood,localFactor,researchFactor,grainFactor};
}
export function homeFoodOutput(g,p){return homeFarmProfile(g,p.id).food;}
export function homeProvinceMaterials(g,id){
 const p=g.provinces?.[id],h=p&&active(g,p.owner);if(!h||!permitted(g,id,p.owner))return {wood:0,stone:0,iron:0};
 const l=k=>homeLevel(g,id,k),eco=g.economy?.provinces?.[id],rich=eco?.resources||[];
 const wood=(l('lumber')*4)*(rich.includes('timber')?1.25:1);
 const stone=l('quarry')*3;
 const iron=(l('iron')*2+l('foundry')*3)*(rich.includes('ore')?1.25:1);
 return {wood,stone,iron};
}
export function homeProduction(g,r=g.player){
 const h=active(g,r),t=totals(g,r),land=Object.values(g.provinces||{}).filter(p=>permitted(g,p.id,r)),n=land.length;
 if(!h||!n)return {wood:0,stone:0,iron:0};
 const wf=workforceProfile(g,r);
 const sum={wood:4+Math.min(25,n),stone:3+Math.min(20,n),iron:2+Math.min(15,n)};
 for(const p of land){const row=homeProvinceMaterials(g,p.id);for(const k of materials)sum[k]+=row[k];}
 return Object.fromEntries(materials.map(k=>[k,Math.floor(sum[k]*(1+t[k]*.025)*(k==='wood'?wf.mult.wood:wf.mult.iron))]));
}
export function productionBreakdown(g,world=null,r=g?.player){
 const round1=v=>Number((v||0).toFixed(1));
 const h=r?active(g,r):null;
 const cap=h?.capital&&permitted(g,h.capital,r)?h.capital:(g&&r?capital(g,world,r):null);
 const t=r?totals(g,r):{food:0,wood:0,stone:0,iron:0,tax:0,recruit:0,military:0,siege:0,order:0,storage:0,research:0,defense:0};
 const wf=r?workforceProfile(g,r):{total:0,manual:false,assigned:{farmers:0,woodcutters:0,miners:0,builders:0,merchants:0,scholars:0,soldiers:0},baseline:{},mult:{food:1,wood:1,iron:1,build:1,trade:1,knowledge:1,recruit:1}};
 const mods=r?hometownModifiers(g,r):{tax:1,food:1,recruit:1,cost:1,power:1,siege:1,order:0,defense:1,trade:1,knowledge:1,buildSpeed:1};
 const owned=r?Object.values(g?.provinces||{}).filter(p=>p.owner===r):[];
 const land=owned.filter(p=>permitted(g,p.id,r));
 const n=land.length;
 const foodByBuilding={well:0,mill:0,watermill:0,bakery:0,reservoir:0};
 let popFoodBase=0,farmFoodBase=0,localFoodBonus=0,researchFoodBonus=0,wfFoodDelta=0,grossFoodExact=0;
 for(const p of owned){
  const fp=homeFarmProfile(g,p.id);
  const farmPart=fp.farm*8;
  const popPart=Math.max(0,fp.baseline-farmPart);
  popFoodBase+=popPart;
  farmFoodBase+=farmPart;
  grossFoodExact+=fp.food;
  if(h&&permitted(g,p.id,r)){
   const l=k=>homeLevel(g,p.id,k);
   const weights={well:l('well')*.015,mill:l('mill')*.035,watermill:l('watermill')*.04,bakery:l('bakery')*.025,reservoir:l('reservoir')*.035};
   const rawLocal=weights.well+weights.mill+weights.watermill+weights.bakery+weights.reservoir;
   const afterLocal=fp.baseline*fp.localFactor;
   const localDelta=afterLocal-fp.baseline;
   localFoodBonus+=localDelta;
   if(rawLocal>0&&localDelta>0){
    for(const bk of Object.keys(foodByBuilding))foodByBuilding[bk]+=localDelta*(weights[bk]/rawLocal);
   }
   const afterResearch=afterLocal*fp.researchFactor;
   researchFoodBonus+=afterResearch-afterLocal;
   wfFoodDelta+=fp.food-afterResearch;
  }
 }
 const ownArmies=r?Object.values(g?.armies||{}).filter(a=>a.owner===r):[];
 let troops=0,rawFoodDrain=0;
 for(const a of ownArmies){
  const sz=a?Math.max(0,Math.round((a.infantry||0)+(a.archers||0)+(a.cavalry||0))):0;
  troops+=sz;
  rawFoodDrain+=sz*.025;
 }
 const food={
  populationBase:round1(popFoodBase),
  farms:round1(farmFoodBase),
  localBuildings:round1(localFoodBonus),
  localByBuilding:Object.fromEntries(Object.entries(foodByBuilding).map(([k,v])=>[k,round1(v)])),
  research:round1(researchFoodBonus),
  researchLevels:{farming:researchLevel(h,'farming'),irrigation:researchLevel(h,'irrigation'),milling:researchLevel(h,'milling')},
  workforce:round1(wfFoodDelta),
  workforceMult:Number(wf.mult.food.toFixed(2)),
  farmers:wf.assigned.farmers,
  grossExact:round1(grossFoodExact),
  gross:Math.round(grossFoodExact),
  consumption:Math.round(rawFoodDrain),
  armyConsumption:Math.round(rawFoodDrain),
  populationConsumption:0,
  troops,
  net:Math.round(grossFoodExact-rawFoodDrain),
  stored:Math.floor(g?.factions?.[r]?.food||0)
 };
 const prod=r?homeProduction(g,r):{wood:0,stone:0,iron:0};
 const storageCap=h?1000+h.level*700+t.storage*100:0;
 const matBase={wood:4,stone:3,iron:2};
 const matProvCap={wood:Math.min(25,n),stone:Math.min(20,n),iron:Math.min(15,n)};
 const matOut={};
 for(const k of materials){
  const wfRole=k==='wood'?'woodcutters':'miners';
  if(!h||!n){
   matOut[k]={base:0,provincial:0,buildings:0,depositBonus:0,byBuilding:k==='wood'?{lumber:0}:k==='stone'?{quarry:0}:{iron:0,foundry:0},sources:[],researchMult:1,researchBonus:0,workforceMult:1,workforceRole:wfRole,workforceCount:wf.assigned[wfRole]||0,workforceDelta:0,exactTotal:0,total:0,stock:integer(h?.stock?.[k]),cap:storageCap};
   continue;
  }
  const byBuilding=k==='wood'?{lumber:0}:k==='stone'?{quarry:0}:{iron:0,foundry:0};
  const sources=[];
  let buildings=0,depositBonus=0;
  for(const p of land){
   const l=b=>homeLevel(g,p.id,b);
   const rich=g?.economy?.provinces?.[p.id]?.resources||[];
   let rawB=0,dep=0;
   if(k==='wood'){rawB=l('lumber')*4;byBuilding.lumber+=rawB;if(rich.includes('timber'))dep=rawB*.25;}
   else if(k==='stone'){rawB=l('quarry')*3;byBuilding.quarry+=rawB;}
   else{const ironRaw=l('iron')*2,foundryRaw=l('foundry')*3;byBuilding.iron+=ironRaw;byBuilding.foundry+=foundryRaw;rawB=ironRaw+foundryRaw;if(rich.includes('ore'))dep=rawB*.25;}
   buildings+=rawB;depositBonus+=dep;
   if(rawB>0)sources.push({provinceId:p.id,base:rawB,depositBonus:round1(dep),total:round1(rawB+dep)});
  }
  const base=matBase[k],provincial=matProvCap[k],rawSum=base+provincial+buildings+depositBonus;
  const researchMult=1+t[k]*.025,researchBonus=rawSum*(t[k]*.025);
  const workforceMult=k==='wood'?wf.mult.wood:wf.mult.iron;
  const workforceDelta=rawSum*researchMult*(workforceMult-1);
  const exactTotal=rawSum*researchMult*workforceMult;
  matOut[k]={base,provincial,buildings:round1(buildings),depositBonus:round1(depositBonus),byBuilding,sources,researchMult:Number(researchMult.toFixed(3)),researchBonus:round1(researchBonus),workforceMult:Number(workforceMult.toFixed(2)),workforceRole:wfRole,workforceCount:wf.assigned[wfRole],workforceDelta:round1(workforceDelta),exactTotal:round1(exactTotal),total:prod[k],stock:integer(h.stock?.[k]),cap:storageCap};
 }
 const researchBuildingKeys=['school','library','university','archives'];
 const researchBuildings=Object.fromEntries(researchBuildingKeys.map(bk=>[bk,{capitalLevel:cap?homeLevel(g,cap,bk):0,realmLevels:0,points:0}]));
 let buildingResearchPoints=0;
 if(h){
  for(const p of land){
   for(const bk of researchBuildingKeys){
    const lv=homeLevel(g,p.id,bk);
    if(lv>0){const pts=lv*(p.id===cap?1:.25);researchBuildings[bk].realmLevels+=lv;researchBuildings[bk].points+=pts;buildingResearchPoints+=pts;}
   }
  }
 }
 const eduLv=researchLevel(h,'education'),engLv=researchLevel(h,'engineering'),techResearchPoints=(eduLv+engLv)*2;
 const baseKnowledge=h?2:0,buildingKnowledgeBonus=buildingResearchPoints*.35,researchKnowledgeBonus=techResearchPoints*.35;
 const preWorkforceKnowledge=h?baseKnowledge+buildingKnowledgeBonus+researchKnowledgeBonus:0;
 const scholarDelta=h?preWorkforceKnowledge*(wf.mult.knowledge-1):0;
 const monthlyKnowledge=h?Number(((2+t.research*.35)*wf.mult.knowledge).toFixed(1)):0;
 const knowledge={base:baseKnowledge,buildings:researchBuildings,buildingBonus:round1(buildingKnowledgeBonus),research:{education:eduLv,engineering:engLv},researchBonus:round1(researchKnowledgeBonus),scholars:wf.assigned.scholars,workforceMult:Number(wf.mult.knowledge.toFixed(2)),workforceDelta:round1(scholarDelta),monthly:monthlyKnowledge,stored:Number((h?.knowledge||0).toFixed(1)),modifier:mods.knowledge,costDiscountPct:Math.round(Math.min(.2,t.research*.004)*100)};
 const milKeys=['barracks','archery','stable','forge','watchtower','gatehouse','workshop','academy','armory','fort','arsenal','citadel'];
 const milInfra={};
 for(const bk of milKeys){
  const d=HOME_BUILDINGS[bk];
  let realmLevels=0;
  for(const p of land)realmLevels+=homeLevel(g,p.id,bk);
  milInfra[bk]={id:bk,name:d.name,unlock:d.unlock,unlockedByTownHall:(h?.level||0)>=d.unlock,capitalLevel:cap?homeLevel(g,cap,bk):0,realmLevels};
 }
 const unlockedRegiments=['pikes','guard','longbow','crossbow','handgun','lancers','horsebow','elephants'].filter(k=>homeMilitaryUnlocked(g,r,k));
 const unlockedEngines=['ram','catapult','bombard'].filter(k=>homeMilitaryUnlocked(g,r,k));
 const military={infrastructure:milInfra,unlockedRegiments,unlockedEngines,siegeWorkshopReady:milInfra.workshop.capitalLevel>0||unlockedEngines.length>0,arsenalReady:milInfra.arsenal.capitalLevel>0,stableReady:milInfra.stable.capitalLevel>0,archeryReady:milInfra.archery.capitalLevel>0||milInfra.barracks.capitalLevel>=2,garrisonBase:cap?homeLevel(g,cap,'fort')*45:0,defenseMult:Number(mods.defense.toFixed(2)),powerMult:Number(mods.power.toFixed(2)),siegeMult:Number(mods.siege.toFixed(2)),recruitMult:Number(mods.recruit.toFixed(2)),soldiers:wf.assigned.soldiers,recruitWorkforceMult:Number(wf.mult.recruit.toFixed(2))};
 const nextLevel=h&&h.level<10?h.level+1:null;
 const townHall={level:h?.level||0,name:h?TOWN_NAMES[h.level-1]:TOWN_NAMES[0],nextLevel,nextName:nextLevel?TOWN_NAMES[nextLevel-1]:null,slots:h?Math.min(4,1+Math.floor(h.level/3)):1,nextUnlocks:nextLevel?Object.values(HOME_BUILDINGS).filter(b=>b.unlock===nextLevel).map(b=>({id:b.id,name:b.name,effect:b.effect})):[]};
 return {realm:r,capital:cap,food,wood:matOut.wood,stone:matOut.stone,iron:matOut.iron,knowledge,military,workforce:wf,townHall,modifiers:mods};
}
export function homeRecruitmentRequirement(g,id,type){
 const p=g.provinces?.[id],h=p&&active(g,p.owner);if(!h)return '';
 if(type==='cavalry'&&homeLevel(g,id,'stable')<1)return 'Build a stable in this province to recruit cavalry.';
 if(type==='archers'&&homeLevel(g,id,'archery')<1&&homeLevel(g,id,'barracks')<2)return 'Build an archery range or level 2 barracks.';
 return '';
}
export function homeLocalStorageBonus(g,id,good){
 const p=g.provinces?.[id];if(!p||!active(g,p.owner)||!permitted(g,id,p.owner))return 0;
 return homeLevel(g,id,'warehouse')*12+(['grain','provisions'].includes(good)?homeLevel(g,id,'granary')*16:0);
}
export function homeBuildingBenefit(g,id,key){
 const d=HOME_BUILDINGS[key],level=homeLevel(g,id,key);if(!d)return '';
 const farm=homeFarmProfile(g,id),res=homeProvinceMaterials(g,id);
 if(key==='farm')return 'Local gross food: '+farm.food.toFixed(1)+'/month; each farm level adds 8 base food.';
 if(key==='lumber'||key==='quarry'||key==='iron'||key==='foundry'){const k=d.effect;return 'Local '+k+' production: '+res[k].toFixed(1)+'/month before realm research bonuses.';}
 if(key==='granary')return 'Local grain/provision storage bonus: '+(level*16)+' units each; larger royal reserves.';
 if(key==='warehouse')return 'Local goods storage bonus: '+(level*12)+' units per good; larger royal reserves.';
 if(['well','mill','watermill','bakery','reservoir'].includes(key))return 'Local farming efficiency: +'+Math.round((farm.localFactor-1)*100)+'% from agricultural infrastructure.';
 if(key==='stable')return level?'Cavalry recruitment unlocked in this province.':'Unlocks local cavalry recruitment.';
 if(key==='archery')return level?'Archer recruitment unlocked in this province.':'Unlocks local archer recruitment.';
 if(key==='barracks')return 'Recruitment gold cost falls with each level; level 2 also unlocks archers.';
 if(key==='fort')return 'Adds 45 base garrison strength per level, plus existing provincial defenses.';
 return d.effect==='research'?'Supports cheaper construction and faster research; enables related technologies.': 'Contributes to realm '+d.effect+' development and related research requirements.';
}
export function homeQuote(g,world,type,key,p,realm=g.player){
 if(!humanControlsRealm(g,realm))return no('Open Hometown as sovereign first.');
 return homeProjectQuote(g,world,realm,type,key,p);
}
export function homeProjectQuote(g,world,realm,type,key,p,knownTotals=null){const h=active(g,realm);if(!h)return no('Open Hometown first.');
 const cap=homeCapital(g,world,realm);if(!cap)return {ok:false,msg:'No controlled capital.'};
 let target,cost,months,name;const f=g.factions[realm];
 if(type==='town'){if(h.level>=10)return no('Maximum Town Hall level.');p=cap;key='town';target=h.level+1;name='Town Hall';cost=220*target;months=2+Math.floor(target/2);}
 else if(type==='building'){const d=HOME_BUILDINGS[key];if(!d||!permitted(g,p,realm))return no('Select a controlled province and valid building.');target=homeLevel(g,p,key)+1;if(h.level<d.unlock||target>h.level||target>10)return no('Upgrade Town Hall first or maximum level reached.');name=d.name;cost=d.cost*target;months=1+Math.floor(target/3);}
 else if(type==='research'){const d=HOME_RESEARCH[key];if(!d)return no('Unknown research.');p=cap;target=researchLevel(h,key)+1;name=technologyName(key,target);if(target>10)return no('All ten technologies researched.');if(target>h.level||Math.max(homeLevel(g,cap,d.building),homeLevel(g,cap,d.legacyBuilding))<Math.ceil(target/2))return no('Requires Town Hall level '+target+' and '+HOME_BUILDINGS[d.building].name+' level '+Math.ceil(target/2)+'.');cost=100*target;months=2+Math.floor(target/3);}
 else return no('Unknown project.');
 if(h.queue.some(q=>q.type===type&&q.key===key&&q.province===p))return no('Already queued.');
 if(h.queue.length>=500)return no('Construction queue is full.');
 const t=knownTotals??totals(g,realm);
 if(type==='research')months=Math.max(1,months-Math.floor(t.research/15));
 const price={gold:Math.max(1,Math.round(cost*(1-Math.min(.2,t.research*.004)))),wood:Math.ceil(cost*.22),stone:Math.ceil(cost*.14),iron:Math.ceil(cost*.07),food:Math.ceil(cost*.03)};
 const affordable=(f.treasury||0)>=price.gold&&(f.food||0)>=price.food&&materials.every(k=>h.stock[k]>=price[k]);
 return {ok:affordable,msg:affordable?'Available':'Insufficient resources.',type,key,province:p,target,name,price,months};}
function changeFunds(g,r,q,sign){const h=active(g,r),f=g.factions[r];f.treasury+=sign*q.price.gold;f.food+=sign*q.price.food;for(const k of materials)h.stock[k]+=sign*q.price[k];
 capitalEntry(g,r,(sign>0?'Refund · ':'Queued · ')+q.name+' '+q.target+(q.location?' · '+q.location:'')+' · '+amounts(q.price,sign));
}
export function queueHome(g,world,type,key,p){
 if(!humanControlsRealm(g,g.player))return no('Open Hometown as sovereign first.');
 return queueHomeProject(g,world,g.player,type,key,p);
}
export function queueHomeProject(g,world,r,type,key,p){const h=active(g,r),q=homeProjectQuote(g,world,r,type,key,p);if(!q.ok)return no(q.msg);if(r===g.player)q.location=world?.provinces?.find(p=>p.id===q.province)?.name;changeFunds(g,r,q,-1);h.queue.push({...q,id:h.next++,remaining:q.months,started:false});return ok(q.name+' level '+q.target+' queued.');}
export function bulkHomePreview(g,world,key){const h=active(g,g.player),f=g.factions[g.player],sum={gold:0,food:0,wood:0,stone:0,iron:0};if(!h||!f||!HOME_BUILDINGS[key])return {count:0,skipped:0,sum};let count=0,skipped=0;const funds={gold:f.treasury,food:f.food,...h.stock};for(const p of Object.values(g.provinces).filter(p=>p.owner===g.player).sort((a,b)=>a.id.localeCompare(b.id))){const q=homeQuote(g,world,'building',key,p.id);if(!q.ok||count+h.queue.length>=500||Object.keys(sum).some(k=>sum[k]+q.price[k]>funds[k])){skipped++;continue;}count++;for(const k of Object.keys(sum))sum[k]+=q.price[k];}return {count,skipped,sum};}
export function bulkHome(g,world,key){const h=active(g,g.player);if(!h||!humanControlsRealm(g,g.player)||!HOME_BUILDINGS[key])return no('Invalid bulk construction.');let count=0,skipped=0;for(const p of Object.values(g.provinces).filter(p=>p.owner===g.player).sort((a,b)=>a.id.localeCompare(b.id))){const result=queueHome(g,world,'building',key,p.id);if(result.ok)count++;else skipped++;}return count?ok(count+' provinces queued; '+skipped+' skipped (cost, control, prerequisites or existing project).'):no('No eligible affordable provinces.');}
export function cancelHome(g,id){const h=active(g,g.player);if(!h||!humanControlsRealm(g,g.player))return no('Not authorized.');const i=h.queue.findIndex(q=>q.id===Number(id));if(i<0)return no('Project not found.');const q=h.queue[i];if(q.started)return no('Construction has started; cannot cancel.');changeFunds(g,g.player,q,1);h.queue.splice(i,1);return ok('Queued project cancelled and refunded.');}
export const CAPITAL_KEYS=['farm','house','granary','market','barracks','iron','forge','chapel','archery','stable','fort','tradehall','university','foundry','palace'];
// Use the old landscape coordinates so terrain and roads stay aligned.
export const CAPITAL_SITES=[0,2,4,6,16,18,20,22,32,34,36,38,48,50,52,54,10];
export const STEWARD_PLANS={
 balanced:{label:'Balanced',gold:300,food:50,first:[]},
 harvest:{label:'Harvest',gold:200,food:100,first:['farm','granary']},
 trade:{label:'Commerce',gold:400,food:50,first:['market','tradehall']},
 watch:{label:'Defence',gold:300,food:120,first:['fort','barracks']}
};
export function stewardPlan(h){
 return Object.hasOwn(STEWARD_PLANS,h?.plan)?STEWARD_PLANS[h.plan]:STEWARD_PLANS.balanced;
}
export function setStewardPlan(g,key){
 const h=homeRealm(g);
 if(!h||!humanControlsRealm(g,g.player)||!Object.hasOwn(STEWARD_PLANS,key))return no('Unknown construction policy.');
 h.plan=key;
 return ok('Steward priority set to '+stewardPlan(h).label+'.');
}
function capitalEntry(g,r,text){
 const h=homeRealm(g,r);
 if(!h||r!==g.player)return;
 h.accounts=[{date:g.year+' / '+(g.month+1),text},...(h.accounts||[]).slice(0,23)];
}
function amounts(price,sign=1){
 return Object.entries(price).filter(([,v])=>v).map(([k,v])=>(sign*v>0?'+':'')+sign*v+' '+k).join(', ');
}
export const DISTRICT_ORDERS={
 granary:'Open the grain stores',market:'Charter a seasonal fair',
 barracks:'Rest and resupply',palace:'Hear public petitions'
};
function wearyArmy(g,cap){
 return Object.values(g.armies||{}).filter(a=>a.owner===g.player&&a.province===cap&&a.morale<100)
  .sort((a,b)=>a.morale-b.morale)[0];
}
export function districtQuote(g,key){
 const r=g.player,h=homeRealm(g,r),f=g.factions[r],cap=h?.capital,p=g.provinces[cap];
 if(!Object.hasOwn(DISTRICT_ORDERS,key)||!h||!f||!humanControlsRealm(g,r))return no('Only the sovereign may issue orders.');
 if(!permitted(g,cap,r))return no('Recover the capital first.');
 const lv=homeLevel(g,cap,key);
 if(!lv)return no('Build '+HOME_BUILDINGS[key].name+' first.');
 if(h.damagedBuildings?.[key]>0)return no('Repair '+HOME_BUILDINGS[key].name+' first.');
 const wait=(h.nextOrder??0)-g.turn;
 if(wait>0)return no('Council reconvenes in '+wait+' mo.');
 let cost,gain,msg;
 switch(key){
  case 'granary':
   gain=Math.min(p.unrest||0,6+lv*2);
   if(gain<=0)return no('No local unrest.');
   cost={food:45};
   msg='−'+gain+' local unrest';
   break;
  case 'market':
   cost={wood:30,gold:20};
   gain=14+2*lv;
   msg='+'+gain+' gold monthly for 3 months. Occupation or damage ends the fair.';
   break;
  case 'barracks': {
   const army=wearyArmy(g,cap);
   if(!army)return no('Station a weary army here.');
   cost={food:25,iron:10};
   gain=Math.min(100-army.morale,10+2*lv);
   msg='+'+gain+' morale for '+(army.commander||army.id);
   break;
  }
  case 'palace':
   gain=Math.min(100-(f.legitimacy??50),3+lv);
   if(gain<=0)return no('Legitimacy is at its maximum.');
   cost={gold:50};
   msg='+'+gain+' legitimacy';
   break;
 }
 const funds={...h.stock,food:f.food,gold:f.treasury};
 const missing=Object.keys(cost).filter(k=>!(funds[k]>=cost[k]));
 return {ok:!missing.length,cost,gain,msg:amounts(cost,-1)+' · '+msg+(missing.length?' Need more '+missing.join(' and ')+'.':'')};
}
export function issueDistrictOrder(g,key){
 const q=districtQuote(g,key);
 if(!q.ok)return q;
 const h=homeRealm(g),cap=h.capital,f=g.factions[g.player];
 for(const [k,v] of Object.entries(q.cost)){
  if(k==='gold')f.treasury-=v;
  else if(k==='food')f.food-=v;
  else h.stock[k]-=v;
 }
 if(key==='market')h.fair={cap,start:g.turn,income:q.gain};
 if(key==='granary')g.provinces[cap].unrest-=q.gain;
 if(key==='barracks')wearyArmy(g,cap).morale+=q.gain;
 if(key==='palace')f.legitimacy=(f.legitimacy??50)+q.gain;
 h.nextOrder=g.turn+3;
 const text=DISTRICT_ORDERS[key]+' · '+q.msg;
 capitalEntry(g,g.player,text);
 recordCapitalMilestone(g,g.player,text);
 return ok(text);
}
function tickFair(g,r,h){
 const fair=h.fair;
 if(!fair)return;
 const age=g.turn-fair.start;
 if(h.capital!==fair.cap||!permitted(g,fair.cap,r)||h.damagedBuildings?.market>0||!homeLevel(g,fair.cap,'market')){
  capitalEntry(g,r,'Seasonal fair closed early. The market is unavailable.');
  delete h.fair;
  return;
 }
 if(age>0&&age<=3){
  g.factions[r].treasury+=fair.income;
  capitalEntry(g,r,'Fair tolls '+age+'/3 · +'+fair.income+' gold');
 }
 if(age>=3)delete h.fair;
}
function stewardBuild(g,w,h,cap){
 if(h.queue.length||!h.autoBuild||!humanControlsRealm(g,g.player))return;
 const f=g.factions[g.player];
 const plan=stewardPlan(h);
 const keys=CAPITAL_KEYS.slice().sort((a,b)=>Number(plan.first.includes(b))-Number(plan.first.includes(a))||homeLevel(g,cap,a)-homeLevel(g,cap,b));
 for(const key of [...keys,'town']){
  const type=key==='town'?'town':'building';
  const q=homeProjectQuote(g,w,g.player,type,key,cap);
  if(!q.ok||f.treasury-q.price.gold<plan.gold||f.food-q.price.food<plan.food)continue;
  queueHomeProject(g,w,g.player,type,key,cap);
  return;
 }
}
export function homePositions(g,p,h){const pending=new Set(h.queue.filter(q=>q.type==='building'&&q.province===p).map(q=>q.key));const built=CAPITAL_KEYS.filter(k=>homeLevel(g,p,k)>0||pending.has(k)),used=new Set([27]),spots={};for(const k of built){const v=h.positions[k];if(Number.isInteger(v)&&CAPITAL_SITES.includes(v)&&!used.has(v)){spots[k]=v;used.add(v);}}for(const k of built)if(spots[k]===undefined){const slot=CAPITAL_SITES.find(i=>!used.has(i));if(slot!==undefined){spots[k]=slot;used.add(slot);}}return spots;}
export function placeHome(g,world,key,slot){const h=active(g,g.player),p=homeCapital(g,world);slot=Number(slot);if(!h||!humanControlsRealm(g,g.player)||!HOME_BUILDINGS[key]||!Number.isInteger(slot)||!CAPITAL_SITES.includes(slot)||!CAPITAL_KEYS.includes(key))return no('Select a valid building and empty plot.');if(Object.entries(homePositions(g,p,h)).some(([k,v])=>k!==key&&v===slot))return no('Plot occupied.');if(!homeLevel(g,p,key)&&!h.queue.some(q=>q.type==='building'&&q.key===key&&q.province===p)){const q=queueHome(g,world,'building',key,p);if(!q.ok)return q;}h.positions[key]=slot;return ok('Building plot reserved.');}
export function moveHome(g,world,key,slot){const h=active(g,g.player),p=homeCapital(g,world);slot=Number(slot);if(!h||!humanControlsRealm(g,g.player)||!HOME_BUILDINGS[key]||!homeLevel(g,p,key)||!Number.isInteger(slot)||!CAPITAL_SITES.includes(slot)||!CAPITAL_KEYS.includes(key))return no('Invalid building placement.');if(Object.entries(homePositions(g,p,h)).some(([k,v])=>k!==key&&v===slot))return no('Plot occupied.');h.positions[key]=slot;return ok('Building moved.');}
function tickAiHometown(g,world,root){
 if(g.turn<6||g.turn%6!==0)return;
 const provCounts=new Map();
 for(const p of Object.values(g.provinces||{}))provCounts.set(p.owner,(provCounts.get(p.owner)||0)+1);
 const keys=[...provCounts.keys()].filter(r=>r!=='independent'&&!humanControlsRealm(g,r))
  .sort((a,b)=>(provCounts.get(b)||0)-(provCounts.get(a)||0)||a.localeCompare(b));
 // Stagger similarly sized realms so heavily settled campaign clocks stay responsive.
 const offset=Math.floor(g.turn/6)%Math.max(1,keys.length);
 const ordered=[...keys.slice(offset),...keys.slice(0,offset)];
 let orders=0;
 for(const r of ordered){
  if(orders>=32)break;
  const f=g.factions[r],cap=homeCapital(g,world,r);
  if(!f||!cap||f.treasury<480||(f.food||0)<60)continue;
  let h=root.realms[r];
  if(!h){
   if(Object.keys(root.realms).length>=64)continue;
   const level=clamp(Math.max(Math.ceil((g.provinces[cap].development||1)/3),...Object.values(g.provinces[cap].buildings||{}).map(v=>integer(v))),1,10);
   h=root.realms[r]={level,capital:cap,stock:{wood:250,stone:180,iron:100},research:{},queue:[],positions:{},next:1,infrastructureMigrated:true};
   orders++;
  }
  if(h.queue.length>=2)continue;
  const goal=g.strategy?.plans?.[r]?.goal;
  const military=goal==='conquer'||goal==='defend';
  const economy=f.food<220?['farm','granary','well']:['market','lumber','quarry','iron'];
  const infrastructure=military?['fort','barracks','archery','stable','workshop']:economy;
  const research=military?['siege','infantry','archery','cavalry','masonry']:['trade','farming','education','forestry'];
  const actions=[
   ...research.map(key=>['research',key]),
   ...[...new Set([...infrastructure,...economy,'library'])].map(key=>['building',key]),
   ['town','town']
  ];
  const current=totals(g,r);
  for(const [type,key] of actions){
   const quote=homeProjectQuote(g,world,r,type,key,cap,current);
   const reserve=military?370:220;
   if(!quote.ok||f.treasury<quote.price.gold+reserve||f.food<quote.price.food+35)continue;
   queueHomeProject(g,world,r,type,key,cap);
   orders++;
   break;
  }
 }
}
 export function tickHometown(g,world){const root=g.hometown??={version:1,realms:{},buildings:{},workforce:{},founded:[],notables:{},capitalEvents:{},damaged:{},lastTick:-1};if(root.lastTick===g.turn)return;root.lastTick=g.turn;
 tickAiHometown(g,world,root);
 for(const [r,h] of Object.entries(root.realms)){const f=g.factions[r];if(!f)continue;
 tickFair(g,r,h);
 const event=root.pendingEvent;
 if(event?.realm===r&&!permitted(g,event.capital,r))delete root.pendingEvent;
 const occupied=g.provinces[h.capital]?.owner===r&&!permitted(g,h.capital,r);
 const cap=occupied?h.capital:homeCapital(g,world,r);if(!cap){for(const q of h.queue)if(!q.started)changeFunds(g,r,q,1);h.queue=[];continue;}if(h.capital!==cap){h.positions={};h.capital=cap;}const prod=homeProduction(g,r),t=totals(g,r),wf=workforceProfile(g,r);for(const k of materials)h.stock[k]=Math.min(1000+h.level*700+t.storage*100,integer(h.stock[k])+prod[k]);
 h.knowledge=Number(((h.knowledge||0)+(2+t.research*.35)*wf.mult.knowledge).toFixed(1));
 const builderBoost=wf.mult.build>=1.25&&g.turn%2===0?1:0;
 let slots=Math.min(4,1+Math.floor(h.level/3)),researchSlot=1;const finished=new Set();
 for(const q of h.queue){
  if(g.provinces[q.province]?.owner===r&&!permitted(g,q.province,r))continue;
  if(!permitted(g,q.province,r)||(q.type!=='building'&&q.province!==cap)){if(!q.started)changeFunds(g,r,q,1);finished.add(q.id);continue;}if(q.type==='research'){if(!researchSlot)continue;researchSlot--;}else{if(!slots)continue;slots--;}q.started=true;q.remaining-=(q.type==='research'?(wf.mult.knowledge>=1.35&&g.turn%3===0?2:1):(1+builderBoost));if(q.remaining>0)continue;
  if(q.type==='town'){h.level=Math.max(h.level,q.target);recordCapitalMilestone(g,r,'Chartered '+TOWN_NAMES[h.level-1]+' (Town Hall '+h.level+')');}else if(q.type==='research'){h.research[q.key]=Math.max(researchLevel(h,q.key),q.target);if(q.target>=5)recordCapitalMilestone(g,r,'Scholarly breakthrough: '+q.name+' '+q.target);}else {const p=g.provinces[q.province];if(LEGACY.has(q.key)){p.buildings[q.key]=Math.max(homeLevel(g,q.province,q.key),q.target);p.development=Math.min(20,(p.development||1)+1);if(q.key==='farm')p.unrest=Math.max(0,(p.unrest||0)-3);if(q.key==='fort')p.unrest=Math.max(0,(p.unrest||0)-2);}else{const row=root.buildings[q.province]??={};row[q.key]=Math.max(homeLevel(g,q.province,q.key),q.target);}if(['cathedral','citadel','palace','mint','observatory'].includes(q.key)&&q.target===1)recordCapitalMilestone(g,r,'Raised '+q.name);}
  capitalEntry(g,r,'Completed · '+q.name+' '+q.target+(q.location?' · '+q.location:''));
  finished.add(q.id);if(r===g.player&&g.log){g.log.unshift({date:g.year+' · month '+(g.month+1),text:q.name+' level '+q.target+' completed.'});g.log=g.log.slice(0,45);}
 }h.queue=h.queue.filter(q=>!finished.has(q.id));if(!occupied&&r===g.player)stewardBuild(g,world,h,cap);
 }}
const unlocks={pikes:['infantry',2],guard:['infantry',4],longbow:['archery',2],crossbow:['archery',2],handgun:['gunpowder',1],lancers:['cavalry',2],horsebow:['cavalry',2],elephants:['cavalry',3],ram:['siege',1],catapult:['siege',2],bombard:['gunpowder',2]};
export function homeMilitaryUnlocked(g,r,k){const h=active(g,r),d=unlocks[k];return !h||!d||researchLevel(h,d[0])>=d[1];}
export function homeMilitaryRequirement(k){const d=unlocks[k];return d?technologyName(d[0],d[1])+' ('+HOME_RESEARCH[d[0]].name+' '+d[1]+')':'Basic training';}
export function homeEngineQuote(g,r,definition){const h=active(g,r);if(!h||!definition)return null;const price={wood:definition.timber*4,iron:definition.tools*3};return {price,ok:permitted(g,h.capital,r)&&h.stock.wood>=price.wood&&h.stock.iron>=price.iron};}
export function spendHomeEngineMaterials(g,r,definition){const q=homeEngineQuote(g,r,definition);if(!q?.ok)return false;const h=active(g,r);h.stock.wood-=q.price.wood;h.stock.iron-=q.price.iron;return true;}

export function homeBuyMaterial(g,kind,amount=50){const h=active(g,g.player),f=g.factions[g.player];if(!h||!humanControlsRealm(g,g.player)||!materials.includes(kind)||!Number.isInteger(amount)||amount<1||amount>500||!permitted(g,h.capital,g.player))return no('Invalid material purchase.');const cap=1000+h.level*700+totals(g,g.player).storage*100;const qty=Math.min(amount,Math.max(0,cap-h.stock[kind]));const price=qty*({wood:3,stone:4,iron:5}[kind]);if(!qty||f.treasury<price)return no('Insufficient treasury or reserve capacity.');f.treasury-=price;h.stock[kind]+=qty;return ok(qty+' '+kind+' purchased for '+price+' gold.');}

/**
 * Returns deterministic 3D siege courtyard layout info for a Hometown capital
 * province so 3D sieges mirror actual built Hometown structures and plots.
 */
export function homeCapitalLayout(g,provinceId){
 if(!g||!provinceId)return null;
 const entry=Object.entries(g.hometown?.realms||{}).find(([,h])=>h?.capital===provinceId);
 if(!entry)return null;
 const [realmId,h]=entry;
 const spots=homePositions(g,provinceId,h);
 // Preserve legacy placements for imported campaigns and historical reports.
 for(const [k,v] of Object.entries(h.positions||{}))if(HOME_BUILDINGS[k]&&!CAPITAL_KEYS.includes(k)&&Number.isInteger(v))spots[k]=v;
 const buildings=[];
 for(const [key,slot] of Object.entries(spots)){
  const lv=homeLevel(g,provinceId,key);
  if(lv<=0)continue;
  const col=slot%8,row=Math.floor(slot/8);
  buildings.push({
   key,
   name:HOME_BUILDINGS[key]?.name||key,
   effect:HOME_BUILDINGS[key]?.effect||'civic',
   level:lv,
   damaged:Boolean(h.damagedBuildings?.[key]||h.damaged?.[key]),
   slot,
   row,
   col,
   x:Number(((col-3.5)*8.5).toFixed(2)),
   z:Number((-30-row*4.2).toFixed(2))
  });
 }
 return {
  isCapital:true,
  realmId,
  plotTotal:64,
  level:integer(h.level,1),
  gatehouse:homeLevel(g,provinceId,'gatehouse'),
  watchtower:homeLevel(g,provinceId,'watchtower'),
  citadel:homeLevel(g,provinceId,'citadel'),
  fort:homeLevel(g,provinceId,'fort'),
  buildings
 };
}

/**
 * Generates live Steward shortage/deficit forecasts (months to exhaustion) and
 * concrete actionable crown remedies from current production & army upkeep.
 */
export function stewardAdvice(g,world=null,r=g?.player){
 if(!g||!r)return [];
 const f=g.factions?.[r],h=active(g,r);
 if(!f||!h)return [];
 const bd=productionBreakdown(g,world,r);
 const items=[];
 const treasury=Math.floor(f.treasury||0);
 const ownLand=Object.values(g.provinces||{}).filter(p=>p.owner===r&&controller(g,p.id)===r);
 const ownArmies=Object.values(g.armies||{}).filter(a=>a.owner===r);
 let rawUpkeep=0;
 for(const a of ownArmies)rawUpkeep+=Math.max(0,(a.infantry||0)+(a.archers||0)+(a.cavalry||0))*.08;
 const troopCost=Math.round(rawUpkeep);
 if(bd.food.net<0){
  const mo=Math.max(0,Math.floor(bd.food.stored/Math.abs(bd.food.net)));
  items.push({id:'food_deficit',severity:mo<=6?'critical':'warn',title:`Food deficit (${bd.food.net}/mo)`,detail:`Granaries empty in ~${mo} months (${bd.food.stored} stored, −${bd.food.consumption}/mo army drain).`,action:{kind:'worker',key:'farmers|2',label:'Assign +2 Farmers'}});
 }else if(bd.food.stored<120){
  items.push({id:'food_low',severity:'warn',title:'Low food reserves',detail:`Only ${bd.food.stored} food stored ahead of winter or sieges.`,action:{kind:'select',key:'farm',label:'Build Farmstead'}});
 }
 if(troopCost>Math.max(30,treasury*0.25)&&(bd.wood.total<12||troopCost>ownLand.length*28)){
  items.push({id:'treasury_strain',severity:'warn',title:`Heavy military upkeep (${troopCost}g/mo)`,detail:`Mobilized forces strain the royal purse (${treasury}g treasury).`,action:{kind:'worker',key:'merchants|2',label:'Assign +2 Merchants'}});
 }
 if(bd.wood.stock<40||bd.wood.total<6){
  items.push({id:'wood_short',severity:'warn',title:'Timber bottleneck',detail:`${bd.wood.stock} wood in stores (+${bd.wood.total}/mo); construction & rams require steady timber.`,action:{kind:'worker',key:'woodcutters|2',label:'Assign +2 Woodcutters'}});
 }
 if(bd.iron.stock<25&&h.level>=3){
  items.push({id:'iron_short',severity:'info',title:'Iron reserve low',detail:`${bd.iron.stock} iron stored (+${bd.iron.total}/mo); needed for arms & siege engines.`,action:{kind:'worker',key:'miners|2',label:'Assign +2 Miners'}});
 }
 if(!items.length){
  items.push({id:'surplus',severity:'good',title:'Crown magazines in balance',detail:`Food +${bd.food.net}/mo, Timber +${bd.wood.total}/mo, Stone +${bd.stone.total}/mo, Iron +${bd.iron.total}/mo.`,action:{kind:'select',key:'town',label:'Plan next expansion'}});
 }
 return items;
}

// Pillar 8: The Living Capital — Named Citizens & Heroes, Building Events, Siege Readiness & Generation Banner
const hashStr=s=>{let n=2166136261;for(const c of String(s||''))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const NOTABLE_FIRST=['Aldric','Beatrice','Lorenzo','Farid','Klara','Harun','Meera','Tomas','Soraya','Willem','Rohan','Elena','Matteo','Yasmin','Gideon','Nadia'];
const NOTABLE_EPITHETS={
 blacksmith:['the Hammer','of the Foundry','Ironhand','Steelwright'],
 scholar:['the Polymath','the Chronicler','of the Scriptorium','the Astronomer'],
 merchant:['the Silkfactor','Goldscale','of the Quay','the Guildmaster'],
 captain:['Ironwatch','the Gatewarden','Shieldbearer','of the Bastion']
};
export const CAPITAL_NOTABLE_ROLES=[
 {role:'blacksmith',label:'Master Blacksmith',skillKey:'martial',bonusLabel:'+5% Army Combat Power',bio:'Forges tempered steel arms for the capital garrison.'},
 {role:'scholar',label:'Master Scholar',skillKey:'learning',bonusLabel:'+15% Research Speed',bio:'Translates classical treatises and trains royal clerks.'},
 {role:'merchant',label:'Guild Merchant',skillKey:'stewardship',bonusLabel:'+8% Trade & +4% Tax',bio:'Connects capital warehouses to caravan factors abroad.'},
 {role:'captain',label:'Captain of the Watch',skillKey:'martial',bonusLabel:'+8% Capital Defense & +6% Levies',bio:'Drills the city militia and inspects gatehouse bars nightly.'}
];

export function ensureCapitalNotables(g,r=g.player){
 const h=active(g,r);if(!h)return [];
 if(!Array.isArray(h.notables)||!h.notables.length){
  h.notables=CAPITAL_NOTABLE_ROLES.map((def,idx)=>{
   const seed=hashStr(`${r}:${h.capital}:${def.role}:${idx}`);
   const first=NOTABLE_FIRST[seed%NOTABLE_FIRST.length];
   const epList=NOTABLE_EPITHETS[def.role];
   const ep=epList[(seed>>>8)%epList.length];
   return {
    id:`notable_${r}_${def.role}`,
    name:`${first} ${ep}`,
    role:def.role,
    roleLabel:def.label,
    skillKey:def.skillKey,
    skill:11+(seed%6),
    age:26+((seed>>>4)%20),
    bonusLabel:def.bonusLabel,
    bio:def.bio,
    recruited:false,
    alive:true
   };
  });
 }
 return h.notables;
}

export function capitalNotables(g,r=g.player){
 return ensureCapitalNotables(g,r);
}

export function recruitCapitalNotable(g,world,notableId){
 const r=g.player,h=active(g,r),f=g.factions?.[r];
 if(!h||!f||!humanControlsRealm(g,r))return no('Open Hometown as sovereign first.');
 const list=ensureCapitalNotables(g,r);
 const n=list.find(x=>x.id===notableId);
 if(!n||!n.alive)return no('Citizen unavailable.');
 if(n.recruited)return no(`${n.name} already serves in the royal court.`);
 if((f.treasury||0)<40)return no('Need 40 gold to grant a court appointment.');
 f.treasury-=40;
 n.recruited=true;
 if(g.politics?.people){
  const pid='p'+(g.politics.nextPerson||Object.keys(g.politics.people).length+10);
  if(Number.isFinite(g.politics.nextPerson))g.politics.nextPerson++;
  const baseSkills={diplomacy:7,martial:7,stewardship:7,intrigue:6,learning:7};
  baseSkills[n.skillKey]=Math.max(12,n.skill);
  const civicRealm=g.civic?.realms?.[r];
  g.politics.people[pid]={
   id:pid,name:n.name,realm:r,house:'Citizen of '+((world?.provinces?.find(p=>p.id===h.capital)?.name)||h.capital),
   alive:true,age:n.age,sex:n.id.length%2?'female':'male',
   parents:[],children:[],spouse:null,spouses:[],concubines:[],claims:[],bastard:false,legitimized:false,
   skills:baseSkills,
   traits:[n.role==='scholar'?'scholar':n.role==='merchant'?'shrewd':n.role==='captain'?'brave':'diligent'],
   loyalty:78,prestige:20,piety:5,wealth:25,
   civic:{culture:civicRealm?.culture||'Local',faith:civicRealm?.faith||'Local',stress:0},
   memories:[`Elevated from ${n.roleLabel} of the capital to the royal court.`]
  };
  n.personId=pid;
 }
 recordCapitalMilestone(g,r,`Elevated ${n.name} (${n.roleLabel}) to the royal court`);
 if(g.log){g.log.unshift({date:g.year+' · month '+(g.month+1),text:`${n.name} (${n.roleLabel}) joined your royal court from the capital.`});g.log=g.log.slice(0,45);}
 return ok(`${n.name} recruited to the royal court!`);
}

export function capitalSiegeReadiness(g,world,r=g.player){
 const cap=homeCapital(g,world,r);
 if(!cap)return {capital:null,wallsLevel:0,granaryMonths:0,garrisonStrength:0,earlyWarning:false,defendingNotables:[],damagedBuildings:{},damagedCount:0,effectiveDefenseRating:0,status:'No Capital'};
 const h=active(g,r);
 const damaged=h?.damagedBuildings||{};
 const fort=homeLevel(g,cap,'fort');
 const citadel=homeLevel(g,cap,'citadel');
 const gatehouse=homeLevel(g,cap,'gatehouse');
 const watchtower=homeLevel(g,cap,'watchtower');
 const barracks=homeLevel(g,cap,'barracks');
 const granary=homeLevel(g,cap,'granary');
 const warehouse=homeLevel(g,cap,'warehouse');
 const wallsLevel=fort+citadel*2+gatehouse;
 const granaryMonths=4+granary*3+warehouse;
 const dmgList=Object.entries(damaged).filter(([,v])=>v>0);
 const dmgPenalty=dmgList.reduce((n,[,v])=>n+v,0)/Math.max(1,dmgList.length*100);
 const garrisonStrength=Math.max(30,Math.round((60+fort*45+barracks*30+citadel*90+watchtower*20+gatehouse*25)*(1-dmgPenalty*0.35)));
 const defendingNotables=capitalNotables(g,r).filter(n=>n.alive&&!n.recruited);
 const effectiveDefenseRating=Math.max(0,Math.round(wallsLevel*10*(1-dmgPenalty*0.5)));
 const status=dmgList.length?'Damaged — Needs Repair':wallsLevel>=5?'Fortress':wallsLevel>=2?'Defensible':'Vulnerable';
 return {capital:cap,wallsLevel,fort,citadel,gatehouse,watchtower,barracks,granary,granaryMonths,garrisonStrength,earlyWarning:watchtower>0,defendingNotables,damagedBuildings:{...damaged},damagedCount:dmgList.length,effectiveDefenseRating,status};
}

export const CAPITAL_DISTRICT_DEFS={
 market:{key:'market',label:'Market Quarter',buildings:['market','tradehall','bank','guild','mint'],bloc:'merchants',skill:'stewardship',leverageLabel:'Credit & Guild Tolls',siegeNote:'Warehouses and promissory ledgers burned'},
 chapel:{key:'chapel',label:'Sanctuary Precinct',buildings:['chapel','apothecary','hospital'],bloc:'clergy',skill:'learning',leverageLabel:'Pulpit & Legitimacy',siegeNote:'Reliquaries and charitable alms looted'},
 granary:{key:'granary',label:'Granary Ward',buildings:['granary','bakery','mill','warehouse'],bloc:'guilds',skill:'stewardship',leverageLabel:'Famine & Ration Control',siegeNote:'Winter grain stores scorched'},
 barracks:{key:'barracks',label:'Garrison Barracks',buildings:['barracks','archery','stable','workshop','armory','academy','arsenal','fort','gatehouse','watchtower'],bloc:'military',skill:'martial',leverageLabel:'Garrison & Officer Loyalty',siegeNote:'Armory racks and rampart yards battered'},
 palace:{key:'palace',label:'Chancery & Palace',buildings:['palace','school','library','university','archives','citadel'],bloc:'nobility',skill:'diplomacy',leverageLabel:'Court Patronage & Seals',siegeNote:'Chancery halls and noble chambers scarred'},
 farm:{key:'farm',label:'Crown Estates & Farms',buildings:['farm','well','watermill','reservoir','house'],bloc:'nobility',skill:'stewardship',leverageLabel:'Tenant Rents & Harvest',siegeNote:'Suburban estates and barns trampled'}
};

function districtForBuilding(buildingKey){
 if(buildingKey==='town')return 'palace';
 for(const def of Object.values(CAPITAL_DISTRICT_DEFS)){
  if(def.buildings.includes(buildingKey))return def.key;
 }
 return 'palace';
}

function adjustPatronOpinion(g,patronId,rulerId,delta,loyaltyDelta=0,memoryText=''){
 const person=g?.politics?.people?.[patronId];
 if(!person)return;
 if(rulerId&&patronId!==rulerId&&g.politics){
  g.politics.opinions??={};
  g.politics.opinions[patronId]??={};
  const base=Number.isFinite(g.politics.opinions[patronId][rulerId])?g.politics.opinions[patronId][rulerId]:Math.round((person.loyalty??55)-50);
  g.politics.opinions[patronId][rulerId]=clamp(base+delta,-100,100);
 }
 if(loyaltyDelta)person.loyalty=clamp((person.loyalty??55)+loyaltyDelta,0,100);
 if(memoryText){
  person.memories=Array.isArray(person.memories)?person.memories:[];
  person.memories.unshift(memoryText);
  if(person.memories.length>14)person.memories.length=14;
 }
}

function patronOpinionOfRuler(g,person,rulerId){
 if(!person)return 0;
 if(rulerId&&g?.politics?.opinions?.[person.id]&&Number.isFinite(g.politics.opinions[person.id][rulerId])){
  return Math.round(g.politics.opinions[person.id][rulerId]);
 }
 return Math.round((person.loyalty??55)-50);
}

function realmDistrictCandidates(g,r){
 const people=Object.values(g?.politics?.people||{}).filter(p=>p&&p.alive&&p.realm===r);
 const rulerId=g?.politics?.realms?.[r]?.ruler;
 const nonRulers=people.filter(p=>p.id!==rulerId);
 const pool=nonRulers.length?nonRulers:people;
 return pool.sort((a,b)=>a.id.localeCompare(b.id));
}

function pickDefaultDistrictPatron(g,r,def,candidates,taken){
 if(!candidates.length)return null;
 const council=g?.politics?.realms?.[r]?.council||{};
 const preferredRole={market:'steward',chapel:'chaplain',granary:'steward',barracks:'marshal',palace:'chancellor',farm:'steward'}[def.key];
 const roleHolder=preferredRole?council[preferredRole]:null;
 const ranked=[...candidates].sort((a,b)=>{
  const aTaken=taken.has(a.id)?1:0,bTaken=taken.has(b.id)?1:0;
  if(aTaken!==bTaken)return aTaken-bTaken;
  const aRole=(a.id===roleHolder)?1:0,bRole=(b.id===roleHolder)?1:0;
  if(aRole!==bRole)return bRole-aRole;
  const aSkill=(a.skills?.[def.skill]||6)+(def.key==='market'?Math.min(10,Math.floor((a.wealth||0)/35)):0);
  const bSkill=(b.skills?.[def.skill]||6)+(def.key==='market'?Math.min(10,Math.floor((b.wealth||0)/35)):0);
  if(bSkill!==aSkill)return bSkill-aSkill;
  return a.id.localeCompare(b.id);
 });
 return ranked[0]?.id||null;
}

export function capitalDistrictStewards(g,world=null,r=g?.player){
 const cap=homeCapital(g,world,r);
 const h=active(g,r);
 const candidates=realmDistrictCandidates(g,r);
 const rulerId=g?.politics?.realms?.[r]?.ruler||null;
 const f=g?.factions?.[r];
 const storedPatrons=h?(h.patrons??={}):{};
 const storedLosses=h?(h.siegeLosses??={}):{};
 const taken=new Set();
 for(const key of Object.keys(CAPITAL_DISTRICT_DEFS)){
  const existingId=storedPatrons[key];
  const existing=existingId?g?.politics?.people?.[existingId]:null;
  if(existing&&existing.alive&&existing.realm===r)taken.add(existing.id);
 }
 const districts=[];
 const uncompensatedLosses=[];
 const foodStored=Number(f?.food||0);
 const bd=h&&cap?productionBreakdown(g,world,r):null;
 const foodNet=bd?.food?.net??0;
 for(const def of Object.values(CAPITAL_DISTRICT_DEFS)){
  let patronId=storedPatrons[def.key];
  let person=patronId?g?.politics?.people?.[patronId]:null;
  if(!person||!person.alive||person.realm!==r){
   patronId=pickDefaultDistrictPatron(g,r,def,candidates,taken);
   person=patronId?g?.politics?.people?.[patronId]:null;
   if(h&&patronId)storedPatrons[def.key]=patronId;
   if(patronId)taken.add(patronId);
  }
  const level=cap?def.buildings.reduce((sum,bk)=>sum+homeLevel(g,cap,bk),0):0;
  const damagedPct=cap?Math.max(0,...def.buildings.map(bk=>Number(h?.damagedBuildings?.[bk]||0))):0;
  const opinion=patronOpinionOfRuler(g,person,rulerId);
  const loss=storedLosses[def.key]||null;
  const hasUncompLoss=Boolean(loss&&!loss.compensated);
  if(hasUncompLoss)uncompensatedLosses.push({...loss,districtKey:def.key,label:def.label});
  let leverageActive=false;
  let leverageDetail=`Lv ${level} district · ${def.leverageLabel}`;
  if(def.key==='granary'&&(foodStored<140||foodNet<0)){
   leverageActive=true;
   leverageDetail=`Famine Leverage: grain shortages empower ${person?.house||'the ward patron'}`;
  }else if(def.key==='market'&&level>=1){
   leverageActive=opinion<0||Number(g?.causalEconomy?.realms?.[r]?.debt||0)>0;
   leverageDetail=opinion<=-15?'Hostile financier threatens guild credit freeze':`Controls Lv ${level} market brokerage & guild credit`;
  }else if(def.key==='barracks'&&level>=1){
   leverageActive=opinion<0;
   leverageDetail=`Commands Lv ${level} capital garrison patronage & officer favors`;
  }else if(def.key==='chapel'&&level>=1){
   leverageActive=opinion<0;
   leverageDetail=`Shapes sanctuary sermons & crown legitimacy`;
  }else if(def.key==='palace'&&level>=1){
   leverageActive=opinion<0;
   leverageDetail=`Oversees royal chancery seals & court appointments`;
  }else if(def.key==='farm'){
   leverageActive=foodNet<0;
   leverageDetail=`Collects capital estate rents (Lv ${level} rural works)`;
  }
  const blocData=g?.causalPolitics?.realms?.[r]?.blocs?.[def.bloc];
  districts.push({
   key:def.key,
   label:def.label,
   bloc:def.bloc,
   blocLabel:blocData?.name||def.bloc,
   blocApproval:Math.round(blocData?.approval??55),
   level,
   damagedPct:Math.round(damagedPct),
   patronId:person?.id||null,
   patronName:person?.name||'Crown Bailiff',
   patronHouse:person?.house||'Royal Demesne',
   patronRole:person?.role||'Courtier',
   patronSkill:person?.skills?.[def.skill]??6,
   patronWealth:Math.round(person?.wealth??0),
   patronOpinion:opinion,
   leverageLabel:def.leverageLabel,
   leverageActive,
   leverageDetail,
   siegeLoss:loss?{...loss}:null,
   hasUncompLoss
  });
 }
 return {
  capital:cap,
  realm:r,
  districts,
  uncompensatedLosses,
  candidates:candidates.map(p=>({id:p.id,name:p.name,house:p.house||'Court',opinion:patronOpinionOfRuler(g,p,rulerId),stewardship:p.skills?.stewardship||6,martial:p.skills?.martial||6,learning:p.skills?.learning||6,diplomacy:p.skills?.diplomacy||6}))
 };
}

export function assignDistrictPatron(g,world,districtKey,personId){
 const r=g.player,h=active(g,r),f=g.factions?.[r];
 const def=CAPITAL_DISTRICT_DEFS[districtKey];
 if(!def)return no('Unknown capital district.');
 if(!h||!f||!humanControlsRealm(g,r))return no('Open Hometown as sovereign first.');
 if(!permitted(g,h.capital,r))return no('Recover the capital first.');
 const target=g.politics?.people?.[personId];
 if(!target||!target.alive||target.realm!==r)return no('Choose a living courtier or noble of your realm.');
 const view=capitalDistrictStewards(g,world,r);
 const cur=view.districts.find(d=>d.key===districtKey);
 if(cur?.patronId===personId)return no(`${target.name} already holds stewardship of the ${def.label}.`);
 const cost=60;
 if((f.treasury||0)<cost)return no(`Need ${cost} gold to grant ${def.label} stewardship.`);
 f.treasury-=cost;
 const rulerId=g.politics?.realms?.[r]?.ruler||null;
 const prevId=cur?.patronId;
 h.patrons??={};
 h.patrons[districtKey]=personId;
 if(prevId&&prevId!==personId&&g.politics?.people?.[prevId]){
  const prev=g.politics.people[prevId];
  adjustPatronOpinion(g,prevId,rulerId,-16,-10,`Stripped of capital ${def.label} stewardship in ${g.year} in favor of ${target.name}.`);
  prev.grievances=Array.isArray(prev.grievances)?prev.grievances:[];
  prev.grievances.unshift({kind:'district_stripped',district:districtKey,year:g.year,text:`Lost capital ${def.label} patronage.`});
  if(prev.grievances.length>8)prev.grievances.length=8;
 }
 adjustPatronOpinion(g,personId,rulerId,14,8,`Granted stewardship of the capital ${def.label} in ${g.year}.`);
 target.prestige=(target.prestige||0)+8;
 const bloc=g.causalPolitics?.realms?.[r]?.blocs?.[def.bloc];
 if(bloc)bloc.approval=clamp((bloc.approval??55)+4,0,100);
 capitalEntry(g,r,`Grant ${def.label} stewardship to ${target.name} · −${cost} gold`);
 recordCapitalMilestone(g,r,`Granted ${def.label} stewardship to ${target.name} (${target.house||'Court'})`);
 if(g.log){g.log.unshift({date:g.year+' · month '+(g.month+1),text:`${target.name} was granted stewardship of the capital ${def.label}${prevId&&g.politics?.people?.[prevId]?`, displacing ${g.politics.people[prevId].name}`:''}.`});g.log=g.log.slice(0,45);}
 return ok(`${target.name} now stewards the ${def.label}.`);
}

export function compensateDistrictSiegeLoss(g,world,districtKey){
 const r=g.player,h=active(g,r),f=g.factions?.[r];
 const def=CAPITAL_DISTRICT_DEFS[districtKey];
 if(!def)return no('Unknown capital district.');
 if(!h||!f||!humanControlsRealm(g,r))return no('Open Hometown as sovereign first.');
 const loss=h.siegeLosses?.[districtKey];
 if(!loss||loss.compensated)return no(`No uncompensated siege loss recorded for the ${def.label}.`);
 const cost=75;
 if((f.treasury||0)<cost)return no(`Need ${cost} gold to compensate ${def.label} siege losses.`);
 f.treasury-=cost;
 loss.compensated=true;
 loss.compensatedYear=g.year;
 const rulerId=g.politics?.realms?.[r]?.ruler||null;
 const patron=loss.patronId?g.politics?.people?.[loss.patronId]:null;
 if(patron&&patron.alive){
  patron.wealth=(patron.wealth||0)+45;
  adjustPatronOpinion(g,patron.id,rulerId,16,10,`Compensated by the Crown for ${def.label} siege losses (${g.year}).`);
 }
 const bloc=g.causalPolitics?.realms?.[r]?.blocs?.[def.bloc];
 if(bloc)bloc.approval=clamp((bloc.approval??55)+10,0,100);
 f.stability=clamp((f.stability??55)+3,0,100);
 capitalEntry(g,r,`Compensate ${def.label} siege losses · −${cost} gold`);
 recordCapitalMilestone(g,r,`Compensated ${loss.patronName} for siege damage in the ${def.label}`);
 return ok(`Compensated ${loss.patronName} for ${def.label} siege losses (+16 opinion, +10 bloc approval).`);
}

// Phase 7.3 & Pillar 8C + P2.1: Persist siege damage directly onto Living Capital structures, resolve notable citizen defense, and bind identifiable district losers
export function applyCapitalSiegeDamage(g,world,provinceId,result={}){
 const owner=g?.provinces?.[provinceId]?.owner;
 if(!owner)return {ok:false,damaged:[],notableEvent:null,losers:[]};
 const h=active(g,owner);
 if(!h||h.capital!==provinceId)return {ok:false,damaged:[],notableEvent:null,losers:[]};
 const fortDamage=Math.max(0,Number(result.fortDamage??result.structureDamage??(result.siegeBreached?45:result.victory?35:15)));
 if(fortDamage<=0)return {ok:false,damaged:[],notableEvent:null,losers:[]};
 h.damagedBuildings??={};
 const targets=['fort','gatehouse','watchtower','barracks','market','granary'].filter(k=>homeLevel(g,provinceId,k)>0);
 if(!targets.length)targets.push('town');
 const damaged=[];
 for(let i=0;i<Math.min(3,targets.length);i++){
  const key=targets[i];
  const pct=clamp(Math.round(fortDamage*(i===0?1:0.65)),15,90);
  h.damagedBuildings[key]=clamp((h.damagedBuildings[key]||0)+pct,0,100);
  damaged.push({key,damage:h.damagedBuildings[key]});
 }
 const stewards=capitalDistrictStewards(g,world,owner);
 const rulerId=g?.politics?.realms?.[owner]?.ruler||null;
 h.siegeLosses??={};
 const touchedDistricts=new Map();
 for(const item of damaged){
  const dk=districtForBuilding(item.key);
  const prev=touchedDistricts.get(dk);
  if(!prev)touchedDistricts.set(dk,{pct:item.damage,buildings:[item.key]});
  else{prev.pct=Math.max(prev.pct,item.damage);prev.buildings.push(item.key);}
 }
 const losers=[];
 for(const [dk,info] of touchedDistricts.entries()){
  const def=CAPITAL_DISTRICT_DEFS[dk];
  const dist=stewards.districts.find(d=>d.key===dk);
  const patron=dist?.patronId?g?.politics?.people?.[dist.patronId]:null;
  const wealthLost=Math.max(18,Math.min(Math.round(info.pct*1.2),Math.max(18,Math.floor((patron?.wealth||50)*0.55))));
  if(patron&&patron.alive){
   patron.wealth=Math.max(0,(patron.wealth||0)-wealthLost);
   adjustPatronOpinion(g,patron.id,rulerId,-12,-8,`Suffered ${wealthLost}g in capital siege losses to the ${def.label} (${g.year}).`);
   patron.grievances=Array.isArray(patron.grievances)?patron.grievances:[];
   patron.grievances.unshift({kind:'siege_loss',district:dk,year:g.year,wealthLost,text:`${def.siegeNote} (−${wealthLost}g).`});
   if(patron.grievances.length>8)patron.grievances.length=8;
  }
  const bloc=g?.causalPolitics?.realms?.[owner]?.blocs?.[def.bloc];
  if(bloc)bloc.approval=clamp((bloc.approval??55)-10,0,100);
  const entry={
   districtKey:dk,
   label:def.label,
   bloc:def.bloc,
   patronId:patron?.id||null,
   patronName:patron?.name||dist?.patronName||'Local Guilds',
   patronHouse:patron?.house||dist?.patronHouse||'Capital Ward',
   year:g.year,
   turn:g.turn,
   wealthLost,
   damagePct:info.pct,
   buildings:info.buildings,
   note:def.siegeNote,
   compensated:false
  };
  h.siegeLosses[dk]=entry;
  losers.push(entry);
  recordCapitalMilestone(g,owner,`${entry.patronName} (${entry.patronHouse}) suffered −${wealthLost}g in the siege of the ${def.label}`);
 }
 let notableEvent=null;
 const defenders=ensureCapitalNotables(g,owner).filter(n=>n.alive&&!n.recruited);
 if(defenders.length){
  const pick=defenders[hashStr(`${owner}:${provinceId}:${g.turn}:siege`)%defenders.length];
  if(result.victory&&fortDamage>=40){
   pick.alive=false;
   notableEvent=`${pick.name} (${pick.roleLabel}) fell heroically defending the capital walls during the siege.`;
  }else{
   notableEvent=`${pick.name} (${pick.roleLabel}) rallied townsfolk along the ramparts during the siege.`;
  }
  recordCapitalMilestone(g,owner,notableEvent);
  if(owner===g.player&&g.log){g.log.unshift({date:g.year+' · month '+(g.month+1),text:notableEvent});g.log=g.log.slice(0,45);}
 }
 recordCapitalMilestone(g,owner,`Capital siege damaged ${damaged.map(d=>d.key).join(', ')} (${fortDamage}% assault intensity).`);
 return {ok:true,damaged,notableEvent,losers};
}

export function repairCapitalBuilding(g,world,buildingKey){
 const r=g.player,h=active(g,r),f=g.factions?.[r];
 if(!h||!f||!humanControlsRealm(g,r))return no('Open Hometown as sovereign first.');
 if(!permitted(g,h.capital,r))return no('Recover the capital first.');
 const dmg=h.damagedBuildings?.[buildingKey]||0;
 if(dmg<=0)return no('This structure does not require repair.');
 const goldCost=Math.max(25,Math.round(dmg*0.8));
 const woodCost=Math.max(10,Math.round(dmg*0.4));
 const stoneCost=Math.max(10,Math.round(dmg*0.35));
 if((f.treasury||0)<goldCost||(h.stock?.wood||0)<woodCost||(h.stock?.stone||0)<stoneCost){
  return no(`Need ${goldCost}g, ${woodCost} wood, and ${stoneCost} stone to repair.`);
 }
 f.treasury-=goldCost;
 h.stock.wood-=woodCost;
 h.stock.stone-=stoneCost;
 delete h.damagedBuildings[buildingKey];
 capitalEntry(g,r,'Repair '+buildingKey+' · '+amounts({gold:goldCost,wood:woodCost,stone:stoneCost},-1));
 const label=buildingKey==='town'?'Town Hall':(HOME_BUILDINGS[buildingKey]?.name||buildingKey);
 recordCapitalMilestone(g,r,`Repaired siege damage to ${label}`);
 return ok(`${label} repaired and restored to full strength.`);
}

export const CAPITAL_BUILDING_EVENTS=[
 {
  id:'cap_sanctuary_miracle',
  buildings:['chapel','palace'],
  title:'Pilgrims Gather at the Capital Sanctuary',
  text:'Word of a healing miracle at your capital sanctuary draws pilgrims and merchants from neighboring provinces, filling the markets—though local clergy debate its orthodoxy.',
  choices:[
   {id:'patronize',label:'Sponsor the Shrine (+15 Prestige, +35g, +2 Stability)',effects:{gold:35,prestige:15,stability:2}},
   {id:'tax_pilgrims',label:'Levy Pilgrim Tolls (+90g, -2 Stability)',effects:{gold:90,stability:-2}},
   {id:'investigate',label:'Order Clerical Inquiry (+10 Legitimacy, +8 Knowledge)',effects:{legitimacy:10,knowledge:8}}
  ]
 },
 {
  id:'cap_university_thesis',
  buildings:['university','library','school'],
  title:'Controversial Thesis Nailed to the Academy Doors',
  text:'A bold scholar in your capital academy has published a treatise challenging entrenched guild and clerical privileges. Crowds debate it in every tavern.',
  choices:[
   {id:'protect_scholar',label:'Protect Academic Freedom (+18 Knowledge, -3 Stability)',effects:{knowledge:18,stability:-3,prestige:6}},
   {id:'censor',label:'Suppress the Pamphlets (+5 Stability, +5 Legitimacy)',effects:{stability:5,legitimacy:5}},
   {id:'royal_debate',label:'Host a Royal Disputation (+10 Knowledge, +10 Prestige, -25g)',effects:{gold:-25,knowledge:10,prestige:10}}
  ]
 },
 {
  id:'cap_market_cartel',
  buildings:['market','tradehall','guild','bank'],
  title:'Merchant Guild Cartel Dispute',
  text:'Master merchants in your capital market demand a royal monopoly on cloth and spice brokerage, promising higher customs revenue while smaller artisans protest.',
  choices:[
   {id:'grant_charter',label:'Grant Guild Charter (+110g, -4 Stability)',effects:{gold:110,stability:-4}},
   {id:'open_market',label:'Defend Free Craftsmen (+5 Stability, +40g, +5 Legitimacy)',effects:{gold:40,stability:5,legitimacy:5}},
   {id:'royal_brokerage',label:'Establish Crown Brokerage (+65g, +5 Prestige)',effects:{gold:65,prestige:5}}
  ]
 },
 {
  id:'cap_arms_tournament',
  buildings:['barracks','academy','forge','armory'],
  title:'Grand Capital Arms Tournament',
  text:'Knights, crossbowmen, and capital smiths propose a three-day tournament outside the walls to showcase newly forged arms and drill the levies.',
  choices:[
   {id:'fund_tourney',label:'Fund Grand Prizes (-45g, +18 Prestige, +4 Stability)',effects:{gold:-45,prestige:18,stability:4}},
   {id:'drill_militia',label:'Focus on Garrison Drills (+60 Iron/Wood reserves, +3 Stability)',effects:{wood:35,iron:25,stability:3}},
   {id:'recruit_champions',label:'Enlist Winning Retainers (+10 Prestige, +6 Legitimacy)',effects:{prestige:10,legitimacy:6}}
  ]
 }
];

export function tickCapitalEvents(g,world){
 const r=g.player,h=active(g,r);
 if(!h||!humanControlsRealm(g,r))return;
 ensureCapitalNotables(g,r);
 const cap=homeCapital(g,world,r);
 if(!cap||cap!==h.capital)return;
 if(g.hometown.pendingEvent)return;
 const lastTurn=h.lastCapitalEventTurn??-12;
 if(g.turn<6||(g.turn-lastTurn)<9)return;
 const eligible=CAPITAL_BUILDING_EVENTS.filter(ev=>ev.buildings.some(b=>homeLevel(g,cap,b)>0));
 if(!eligible.length)return;
 const pick=eligible[hashStr(`${r}:${g.turn}:capev`)%eligible.length];
 h.lastCapitalEventTurn=g.turn;
 g.hometown.pendingEvent={
  id:pick.id,
  realm:r,
  capital:cap,
  turn:g.turn,
  title:pick.title,
  text:pick.text,
  choices:pick.choices.map(c=>({id:c.id,label:c.label}))
 };
}

export function currentCapitalEvent(g){
 const ev=g?.hometown?.pendingEvent;
 return ev&&ev.realm===g.player?ev:null;
}

export function resolveCapitalEvent(g,choiceId){
 const ev=currentCapitalEvent(g);
 if(!ev)return no('No active capital event.');
 const def=CAPITAL_BUILDING_EVENTS.find(e=>e.id===ev.id);
 const ch=def?.choices.find(c=>c.id===choiceId);
 if(!ch)return no('Invalid choice.');
 const f=g.factions?.[g.player],h=active(g,g.player);
 if(!f||!h||!humanControlsRealm(g,g.player)||h.capital!==ev.capital||!permitted(g,ev.capital,g.player))return no('Capital unavailable.');
 const ef=ch.effects||{};
 if(ef.gold<0&&!(f.treasury>=-ef.gold))return no('Insufficient gold for this choice.');
 capitalEntry(g,g.player,ev.title+' · '+amounts(ef));
 if(f){
  if(ef.gold)f.treasury=(f.treasury??0)+ef.gold;
  if(ef.prestige)f.prestige=Math.max(0,(f.prestige||0)+ef.prestige);
  if(ef.stability)f.stability=clamp((f.stability??50)+ef.stability,0,100);
  if(ef.legitimacy)f.legitimacy=clamp((f.legitimacy??50)+ef.legitimacy,0,100);
 }
 if(h){
  if(ef.knowledge)h.knowledge=Number(((h.knowledge||0)+ef.knowledge).toFixed(1));
  if(ef.wood)h.stock.wood=integer(h.stock.wood)+ef.wood;
  if(ef.iron)h.stock.iron=integer(h.stock.iron)+ef.iron;
  recordCapitalMilestone(g,g.player,`${ev.title}: ${ch.label.split(' (')[0]}`);
 }
 delete g.hometown.pendingEvent;
 return ok(`${ev.title} resolved.`);
}

export function dismissGenerationBanner(g){
 if(g?.hometown?.generationBanner)delete g.hometown.generationBanner;
 return ok('Banner dismissed.');
}

