import {homeFarmProfile,homeLocalStorageBonus} from './hometown.js';
import {humanControlsRealm} from './player-career.js';
import {controller} from './campaign-war.js';
import {portBlocked} from './naval-systems.js';
import {
 getProvinceProsperity,prosperityModifiers,buildTradePost,tradePostIncome,
 startGreatWork,upgradeGreatWork,greatWorkModifiers
} from './ck2-deep-systems.js';
export {
 getProvinceProsperity,prosperityModifiers,buildTradePost,tradePostIncome,
 startGreatWork,upgradeGreatWork,greatWorkModifiers
};
// Regional goods, settlement industries, treasury credit and local crises.
const cap=(n,a,b)=>Math.max(a,Math.min(b,n)),ok=msg=>({ok:true,msg}),no=msg=>({ok:false,msg});
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
export const GOODS={grain:{name:'Grain',price:3},timber:{name:'Timber',price:4},ore:{name:'Iron ore',price:5},fiber:{name:'Textile fiber',price:4},salt:{name:'Salt',price:5},tools:{name:'Tools',price:9},cloth:{name:'Cloth',price:8},provisions:{name:'Preserved provisions',price:7}};
export const INDUSTRIES={
 granary:{name:'Granary',cost:180,desc:'Larger grain and provision stocks; famine resistance.'},
 sawmill:{name:'Sawmill',cost:180,desc:'Timber output +5 per level.',output:'timber',amount:5},
 mine:{name:'Mine',cost:230,desc:'Ore output +5 per level in ore-bearing provinces.',output:'ore',amount:5,requires:'ore'},
 loom:{name:'Weaving workshop',cost:220,desc:'Converts 3 fiber into 2 cloth per level.',input:'fiber',use:3,output:'cloth',amount:2},
 smithy:{name:'Smithy',cost:280,desc:'Converts 3 ore and 1 timber into 2 tools per level.',input:'ore',use:3,second:'timber',output:'tools',amount:2},
 saltery:{name:'Preservation workshop',cost:210,desc:'Converts 3 grain and 1 salt into 2 provisions per level.',input:'grain',use:3,second:'salt',output:'provisions',amount:2},
 infirmary:{name:'Infirmary',cost:250,desc:'Reduces disease severity and population losses.'},
 caravan:{name:'Caravanserai',cost:230,desc:'Raises trade route capacity.'},
 irrigation:{name:'Irrigation works',cost:240,desc:'Grain output +5 per level; drought resistance.',output:'grain',amount:5},
 warehouse:{name:'Warehouse',cost:200,desc:'Expands storage capacity for all goods.'}
};
export const SETTLEMENTS=['Village','Market town','City'];
export const HOLDING_TYPES=Object.freeze(['castle','city','temple']);
export const HOLDING_BUILDINGS=Object.freeze({
 curtain_wall:{name:'Curtain walls',holding:'castle',cost:170,max:3,desc:'Strengthens castle garrison defense and levy readiness.',levy:.02,defense:6},
 keep:{name:'Stone keep',holding:'castle',cost:220,max:3,desc:'Increases feudal levy output and lordly authority.',levy:.03,tax:.01},
 stables:{name:'Lordly stables',holding:'castle',cost:190,max:3,desc:'Expands cavalry stables and military mobilization.',levy:.025},
 guild_hall:{name:'Guild hall',holding:'city',cost:180,max:3,desc:'Boosts urban tax revenue and commercial output.',tax:.03,trade:.02},
 trade_port:{name:'Merchant quay',holding:'city',cost:200,max:3,desc:'Expands urban trade capacity and merchant yield.',trade:.04},
 counting_house:{name:'Counting house',holding:'city',cost:190,max:3,desc:'Improves municipal tax collection and credit.',tax:.035},
 scriptorium:{name:'Monastic scriptorium',holding:'temple',cost:170,max:3,desc:'Accelerates scholarship and clerical revenue.',research:1,tax:.01},
 hospitium:{name:'Hospitium infirmary',holding:'temple',cost:160,max:3,desc:'Supports epidemic recovery and local trust.',trust:1},
 sanctuary_precinct:{name:'Sanctuary precinct',holding:'temple',cost:180,max:3,desc:'Deepens temple devotion, piety and endowments.',tax:.02,devotion:1}
});
export const CRISES={epidemic:{name:'Epidemic',months:8},drought:{name:'Drought',months:6},famine:{name:'Famine',months:6},fire:{name:'Settlement fire',months:4},flood:{name:'Flood',months:5}};
const RAW=['grain','timber','ore','fiber','salt'];
function defaultHoldings(){
 return {
  castle:{level:1,buildings:{curtain_wall:0,keep:0,stables:0}},
  city:{level:1,buildings:{guild_hall:0,trade_port:0,counting_house:0}},
  temple:{level:1,buildings:{scriptorium:0,hospitium:0,sanctuary_precinct:0}}
 };
}
function ensureProvinceEco(l){
 if(!l)return l;
 l.holdings??=defaultHoldings();
 for(const ht of HOLDING_TYPES){l.holdings[ht]??={level:1,buildings:{}};l.holdings[ht].buildings??={};}
 for(const [bk,def] of Object.entries(HOLDING_BUILDINGS))l.holdings[def.holding].buildings[bk]??=0;
 l.devastation??=0;
 return l;
}
function resources(p){const n=hash(p.id);const main=p.terrain==='highlands'?'ore':p.terrain==='forest'?'timber':'grain';return [...new Set([main,RAW[n%RAW.length],RAW[(n>>>8)%RAW.length]])];}
function note(g,realm,message){const e=g.economy;e.history.unshift({realm,turn:g.turn,message});e.history=e.history.slice(0,200);if(realm===g.player){g.log.unshift({date:g.year+' · month '+(g.month+1),text:message});g.log=g.log.slice(0,45);}}
function random(e){e.seed=(Math.imul(e.seed,1664525)+1013904223)>>>0;return e.seed/4294967296;}
const own=(g,realm)=>Object.values(g.provinces).filter(p=>p.owner===realm);
export function initEconomy(g,world){if(g.economy?.version===1){for(const l of Object.values(g.economy.provinces||{}))ensureProvinceEco(l);return g.economy;}const e=g.economy={version:1,next:1,seed:145099,lastTick:-1,provinces:{},realms:{},routes:{},loans:{},crises:{},history:[],prices:Object.fromEntries(Object.entries(GOODS).map(([k,v])=>[k,v.price]))};
 for(const f of world.factions)e.realms[f.id]={inflation:0,credit:70,tariff:1,lastDebase:-120,lastRelief:-120,tradeNet:0,lastPolicy:-24,merchantGuild:false};
 for(const p of world.provinces){e.provinces[p.id]=ensureProvinceEco({resources:resources(p),tier:p.development>=9?1:0,industries:Object.fromEntries(Object.keys(INDUSTRIES).map(k=>[k,0])),stock:Object.fromEntries(Object.keys(GOODS).map(k=>[k,k==='grain'?24:8])),shortage:0,output:{},lastRelief:-12,devastation:0});}
 return e;}
function local(g,id){return ensureProvinceEco(g.economy?.provinces[id]);}
export function provinceHoldingModifiers(g,id){
 const l=local(g,id),out={tax:0,levy:0,trade:0,research:0,defense:0,trust:0,devotion:0};if(!l?.holdings)return out;
 for(const [bk,def] of Object.entries(HOLDING_BUILDINGS)){const lvl=l.holdings[def.holding]?.buildings?.[bk]||0;if(!lvl)continue;for(const k of Object.keys(out))if(def[k])out[k]+=def[k]*lvl;}
 return out;
}
export function economyModifiers(g,realm){
 const s=g.economy?.realms[realm];if(!s)return {cost:1,tax:1,levy:1,trade:1};
 const land=own(g,realm);
 let hTax=0,hLevy=0,hTrade=0,devPenalty=0;
 if(land.length){
  for(const p of land){
   const l=g.economy?.provinces?.[p.id];if(!l)continue;
   const hm=provinceHoldingModifiers(g,p.id);hTax+=hm.tax;hLevy+=hm.levy;hTrade+=hm.trade;
   devPenalty+=(l.devastation||0)/250;
  }
  hTax/=land.length;hLevy/=land.length;hTrade/=land.length;devPenalty/=land.length;
 }
 const tax=Math.max(.5,(1-s.inflation/250)*(1+hTax)*(1-devPenalty));
 return {cost:1+s.inflation/100,tax,levy:1+hLevy,trade:1+hTrade};
}
export function industryCost(g,realm,id,kind){const p=local(g,id),r=INDUSTRIES[kind];return r&&p?Math.round(r.cost*(1+p.industries[kind])*economyModifiers(g,realm).cost):0;}
function capacity(p,good){return 60+p.tier*25+p.industries.warehouse*40+(['grain','provisions'].includes(good)?p.industries.granary*40:0)+(p.homeStorage?.[good]||0);}
function add(p,good,n){p.stock[good]=cap(p.stock[good]+n,0,capacity(p,good));}
export function embargoed(g,a,b){
 return !!(g.economy?.realms[a]?.embargoes?.[b]||g.economy?.realms[b]?.embargoes?.[a]);
}
function embargo(g,realm,other){
 const e=g.economy,s=e.realms[realm],key=[realm,other].sort().join('|');
 if(realm===other||!e.realms[other]||!humanControlsRealm(g,realm))return no('Invalid trading partner.');
 const bans=s.embargoes??={};
 if(bans[other]){
  if(g.turn<bans[other].until)return no('The embargo must stand for six months.');
  delete bans[other];
  return ok('Embargo lifted. Eligible shipments resume next month.');
 }
 if(!g.kingdom.tradePacts[key])return no('A merchant pact is required.');
 bans[other]={until:g.turn+6};
 const f=g.factions[other];
 f.relations[realm]=cap((f.relations[realm]||0)-12,-100,100);
 return ok('Embargo imposed. Both courts forfeit bilateral merchant income.');
}
function needs(g,id,good){
 const p=g.provinces[id],l=g.economy.provinces[id],i=l.industries;
 const mouths=Math.max(3,Math.ceil(p.population/35));
 const demand={grain:mouths+3*i.saltery,ore:3*i.smithy+l.tier,timber:i.smithy+1+l.tier,
  fiber:3*i.loom+1+l.tier,salt:1+i.saltery+l.tier,provisions:l.shortage?mouths:0,tools:Math.max(1,l.tier),cloth:Math.max(1,l.tier)};
 return Math.min(capacity(l,good),8+4*demand[good]+2*l.tier);
}
export function localPrice(g,id,good){
 const l=g.economy.provinces[id],target=needs(g,id,good);
 const scarcity=(target-l.stock[good])/target;
 const shock=(good==='grain'||good==='provisions')?Math.min(.45,l.shortage*.09):0;
 const pressure=1+scarcity*.65+shock+(l.devastation||0)/300+(portBlocked(g,id)?.25:0);
 return Math.max(1,Math.round(g.economy.prices[good]*cap(pressure,.55,2.4)));
}
// Use the destination bid and origin ask for both previews and real settlements.
export function shipmentQuote(g,from,to,good){
 const a=g.economy.provinces[from],b=g.economy.provinces[to];
 const seller=g.provinces[from].owner,buyer=g.provinces[to].owner,foreign=buyer!==seller;
 const ask=localPrice(g,from,good),bid=localPrice(g,to,good);
 const price=Math.round((ask+bid)/2);
 const tax=foreign?([0,.05,.12][g.economy.realms[buyer].tariff]??.05):0;
 const reserve=foreign?needs(g,from,good):8;
 const available=Math.max(0,a.stock[good]-reserve);
 const room=Math.max(0,(foreign?needs(g,to,good):capacity(b,good))-b.stock[good]);
 const limit=5+3*(a.industries.caravan+b.industries.caravan)+a.tier+b.tier;
 const budget=foreign?Math.max(0,g.factions[buyer].treasury-100):Infinity;
 const reason=foreign&&embargoed(g,seller,buyer)?'embargo':
  portBlocked(g,from)||portBlocked(g,to)?'blockade':
  available<1?'local reserve':room<1?'demand met':foreign&&bid<=ask?'no price advantage':
  budget<price?'buyer reserve':'';
 const qty=reason?0:Math.floor(Math.min(available,room,limit,budget/price));
 const value=foreign?price*qty:0,fee=Math.round(value*tax);
 return {ask,bid,price,qty,value,fee,net:value-fee,reason};
}
export function exportOffers(g,world,realm,land=own(g,realm)){
 const e=g.economy,offers=[];
 const partners=new Set(Object.values(g.kingdom.tradePacts).filter(p=>p.partners.includes(realm)).flatMap(p=>p.partners));
 partners.delete(realm);
 if(!partners.size)return offers;
 const active=new Set(Object.values(e.routes).filter(r=>r.realm===realm&&r.status==='active').map(r=>[r.from,r.to,r.good].join('|')));
 const targets=Object.values(g.provinces).filter(p=>partners.has(p.owner));
 for(const p of land){
  const goods=Object.keys(GOODS).filter(k=>e.provinces[p.id].stock[k]>needs(g,p.id,k));
  if(!goods.length)continue;
  for(const t of targets){
   if(!routeAllowed(g,world,realm,p.id,t.id))continue;
   for(const good of goods){
    if(active.has([p.id,t.id,good].join('|')))continue;
    const q=shipmentQuote(g,p.id,t.id,good);
    if(q.net>0)offers.push({from:p.id,to:t.id,good,...q});
   }
  }
 }
 return offers.sort((a,b)=>b.net-a.net||b.bid-a.bid);
}

function war(g,a,b){return Object.values(g.conflict?.wars||{}).some(w=>w.status==='active'&&((w.attacker===a&&w.defender===b)||(w.attacker===b&&w.defender===a)));}
function routeAllowed(g,world,realm,from,to){const a=g.provinces[from],b=g.provinces[to];if(!a||!b||controller(g,from)!==realm||controller(g,to)!==b.owner||portBlocked(g,from)||portBlocked(g,to)||a.owner!==realm||from===to||b.owner==='independent'||!g.economy.realms[b.owner]||war(g,realm,b.owner))return false;
 if(b.owner===realm)return !!world.provinces.find(p=>p.id===from)?.neighbors.includes(to);
 const treaty=g.kingdom.tradePacts[[realm,b.owner].sort().join('|')];return !!treaty&&!embargoed(g,realm,b.owner)&&(g.factions[realm].relations[b.owner]||0)>=-30;}
export function tradeDestinations(g,world,realm,from){return Object.values(g.provinces).filter(p=>routeAllowed(g,world,realm,from,p.id));}
function createRoute(g,world,realm,from,to,good){const e=g.economy,f=g.factions[realm];if(!Object.hasOwn(GOODS,good)||!routeAllowed(g,world,realm,from,to))return no('Select a connected domestic destination or a foreign trade-treaty partner.');
 if(Object.values(e.routes).some(r=>r.realm===realm&&r.from===from&&r.to===to&&r.good===good&&r.status==='active'))return no('This trade route already exists.');
 if(Object.values(e.routes).filter(r=>r.realm===realm&&r.status==='active').length>=Math.max(2,own(g,realm).length*2)+(e.realms[realm].merchantGuild?2:0))return no('Trade route limit reached.');
 if(f.treasury<90)return no('Need 90 gold to establish a route.');f.treasury-=90;const id='t'+e.next++;e.routes[id]={id,realm,from,to,good,flexible:!humanControlsRealm(g,realm),status:'active',lastVolume:0,lastValue:0,total:0,started:g.turn};return ok('Merchant route established.');}
function flow(g,world,r){const e=g.economy,owner=g.provinces[r.to]?.owner;
 r.lastVolume=r.lastValue=r.lastNet=r.lastFee=0;
 delete r.suspended;
 if(!owner||g.provinces[r.from]?.owner!==r.realm||war(g,r.realm,owner)){r.status='closed';r.closed=g.turn;return;}
 if(embargoed(g,r.realm,owner)){r.suspended='embargo';return;}
 if(portBlocked(g,r.from)||portBlocked(g,r.to)){r.suspended='blockade';return;}
 if(!routeAllowed(g,world,r.realm,r.from,r.to)){r.status='closed';r.closed=g.turn;return;}
 let q=shipmentQuote(g,r.from,r.to,r.good);
 // Keep the paid merchant charter within its original pair of realms.
 // Player routes remain fixed unless explicitly delegated.
 if(!q.qty&&owner!==r.realm&&r.flexible&&(r.nextReview??0)<=g.turn){
  r.nextReview=g.turn+3;
  const alternative=exportOffers(g,world,r.realm).find(o=>g.provinces[o.to].owner===owner);
  if(alternative){
   Object.assign(r,{from:alternative.from,to:alternative.to,good:alternative.good});
   q=alternative;
  }
 }
 const a=local(g,r.from),b=local(g,r.to);
 if(!q.qty){r.suspended=q.reason;return;}
 add(a,r.good,-q.qty);add(b,r.good,q.qty);
 if(q.net){
  g.factions[owner].treasury-=q.net;g.factions[r.realm].treasury+=q.net;
  e.realms[owner].tradeNet-=q.net;e.realms[r.realm].tradeNet+=q.net;
 }
 Object.assign(r,{lastVolume:q.qty,lastValue:q.value,lastNet:q.net,lastFee:q.fee,total:r.total+q.qty});
}
function loan(g,realm,amount){const e=g.economy,s=e.realms[realm],f=g.factions[realm];if(![300,600,1200].includes(amount)||s.credit<30||Object.values(e.loans).some(l=>l.realm===realm&&['active','defaulted'].includes(l.status)))return no('One loan at a time, with credit of at least 30.');if(amount>Math.max(300,own(g,realm).length*450))return no('Loan exceeds the realm credit limit.');
 const id='l'+e.next++,rate=s.credit>=70?1:s.credit>=45?2:3;e.loans[id]={id,realm,principal:amount,remaining:amount,rate,interest:0,start:g.turn,due:g.turn+24,status:'active'};f.treasury+=amount;note(g,realm,'A '+amount+' gold loan was issued at '+rate+'% monthly interest.');return ok('Loan received. Interest accrues monthly; repay within 24 months.');}
function repay(g,realm,id){const e=g.economy,l=e.loans[id],f=g.factions[realm],s=e.realms[realm];if(!l||l.realm!==realm||l.status!=='active'||f.treasury<l.remaining+l.interest)return no('Insufficient funds or no active loan.');f.treasury-=l.remaining+l.interest;l.status='repaid';l.closed=g.turn;s.credit=cap(s.credit+8,0,100);return ok('Loan repaid in full.');}
function serviceLoans(g){const e=g.economy;for(const l of Object.values(e.loans)){if(l.status!=='active')continue;const f=g.factions[l.realm],s=e.realms[l.realm];if(g.turn>l.start)l.interest+=Math.ceil(l.remaining*l.rate/100);
 if(g.turn>=l.due){if(repay(g,l.realm,l.id).ok)continue;const due=l.remaining+l.interest,paid=Math.min(due,Math.max(0,f.treasury));f.treasury-=paid;l.remaining=due-paid;l.interest=0;l.status='defaulted';l.closed=g.turn;s.credit=cap(s.credit-35,0,100);s.inflation=cap(s.inflation+5,0,40);f.legitimacy=cap(f.legitimacy-10,0,100);f.stability=cap(f.stability-8,0,100);note(g,l.realm,'The crown defaulted on a loan. Credit, legitimacy and stability fell.');}}}
function crisis(g,id,kind,severity=35){const e=g.economy,p=g.provinces[id];if(!p||!CRISES[kind]||e.crises[id])return false;e.crises[id]={province:id,kind,severity:cap(severity,5,90),started:g.turn,remaining:CRISES[kind].months,reliefTurn:-12};note(g,p.owner,CRISES[kind].name+' in '+id+'.');return true;}
function stepCrises(g,world){const e=g.economy,active=Object.values(e.crises);
 for(const x of active){const p=g.provinces[x.province],l=local(g,x.province),f=g.factions[p.owner];if(!p||!l)continue;
 const hosp=(l.holdings?.temple?.buildings?.hospitium||0)*3;
 const protection=x.kind==='epidemic'?l.industries.infirmary*5+hosp:x.kind==='drought'||x.kind==='famine'?l.industries.irrigation*3+l.industries.granary*3:0;
 const severity=Math.max(0,x.severity-protection);p.unrest=cap(p.unrest+Math.floor(severity/24),0,100);
 if(x.kind==='epidemic'||x.kind==='famine'){p.population=cap(p.population-Math.floor(severity/35),4,800);}
 if(x.kind==='fire'&&g.turn===x.started+1&&severity>=30){const kind=Object.keys(l.industries).find(k=>l.industries[k]>0);if(kind)l.industries[kind]--;}
 if(x.kind==='flood'||x.kind==='drought')add(l,'grain',-Math.ceil(severity/12));
 if(f&&p.owner!=='independent'&&x.kind==='famine')f.food=cap(f.food-5,-1000,50000);
 if(x.kind==='epidemic'&&severity>=45&&Object.keys(e.crises).length<20&&random(e)<.14){const neighbors=world.provinces.find(q=>q.id===p.id)?.neighbors||[];const target=neighbors.find(id=>!e.crises[id]);if(target)crisis(g,target,'epidemic',Math.max(20,Math.floor(severity*.65)));}
 x.severity=cap(x.severity-(2+protection*.3),0,90);x.remaining--;if(x.remaining<=0||x.severity<=0){delete e.crises[p.id];note(g,p.owner,CRISES[x.kind].name+' subsided in '+p.id+'.');}
 }
 if(g.turn%6===0&&Object.keys(e.crises).length<12){const candidates=world.provinces.filter(p=>!e.crises[p.id]&&g.provinces[p.id]?.owner!=='independent');if(candidates.length&&random(e)<.65){const p=candidates[Math.floor(random(e)*candidates.length)],k=['epidemic','drought','fire','flood'][Math.floor(random(e)*4)];crisis(g,p.id,k,30+Math.floor(random(e)*25));}}
}
function produce(g,id){const p=g.provinces[id],l=local(g,id);if(!p||!l)return;const x=g.economy.crises[id];l.output={};l.homeStorage=Object.fromEntries(Object.keys(GOODS).map(good=>[good,homeLocalStorageBonus(g,id,good)]));
 const devFactor=1-(l.devastation||0)/160;
 const factor=(x&&['drought','flood','epidemic'].includes(x.kind)?1-x.severity/150:1)*devFactor*(portBlocked(g,id)?0.8:1);const farmFactor=homeFarmProfile(g,id).grainFactor;
 for(const good of RAW){let qty=good==='grain'?3+p.buildings.farm*2:1; if(l.resources.includes(good))qty+=4;qty=Math.max(0,Math.floor(qty*factor*(good==='grain'?farmFactor:1)));add(l,good,qty);l.output[good]=qty;}
 if(controller(g,id)!==p.owner||portBlocked(g,id)){add(l,'grain',-2);}
 for(const [kind,rule] of Object.entries(INDUSTRIES)){const level=l.industries[kind];if(!level||!rule.output)continue;let n=level;if(rule.input){n=Math.min(n,Math.floor(l.stock[rule.input]/rule.use));if(rule.second)n=Math.min(n,Math.floor(l.stock[rule.second]));add(l,rule.input,-n*rule.use);if(rule.second)add(l,rule.second,-n);}
 const qty=Math.floor(n*rule.amount*factor*(rule.output==='grain'?farmFactor:1));add(l,rule.output,qty);l.output[rule.output]=(l.output[rule.output]||0)+qty;}
}
export function shareGrain(g,world){
 const stores=g.economy.provinces;
 for(const l of Object.values(stores))l.grainTransfer=0;
 for(const {id,neighbors} of world.provinces){
  const p=g.provinces[id],l=stores[id];
  if(!p||!l||p.owner==='independent')continue;
  let gap=Math.max(3,Math.ceil(p.population/35))-l.stock.grain-l.stock.provisions;
  if(gap<=0||controller(g,id)!==p.owner||portBlocked(g,id))continue;
  for(const from of neighbors||[]){
   const donor=stores[from];
   if(!donor||g.provinces[from]?.owner!==p.owner||controller(g,from)!==p.owner||portBlocked(g,from))continue;
   const qty=Math.min(gap,5,donor.stock.grain-needs(g,from,'grain'),capacity(l,'grain')-l.stock.grain);
   if(qty<=0)continue;
   donor.stock.grain-=qty;l.stock.grain+=qty;
   donor.grainTransfer-=qty;l.grainTransfer+=qty;
   gap-=qty;
   if(gap<=0)break;
  }
 }
}
function consume(g,id){
 const p=g.provinces[id],l=g.economy.provinces[id];
 if(!p||!l)return;
 const demand=Math.max(3,Math.ceil(p.population/35));if(l.stock.grain<demand){const missing=demand-l.stock.grain;add(l,'grain',-l.stock.grain);const supplied=Math.min(missing,l.stock.provisions);add(l,'provisions',-supplied);l.shortage=supplied<missing?l.shortage+1:Math.max(0,l.shortage-1);}else{add(l,'grain',-demand);l.shortage=Math.max(0,l.shortage-1);}
 // Households draw raw inputs every month. Supplied trades pay a local tax premium.
 const demandUnits=Math.max(1,l.tier);
 l.workshopBonus=(l.stock.tools>=demandUnits?.04:0)+(l.stock.cloth>=demandUnits?.03:0);
 for(const good of ['cloth','tools'])add(l,good,-demandUnits);
 for(const good of ['timber','fiber','salt'])add(l,good,-(1+l.tier));
 add(l,'ore',-l.tier);
 if(l.shortage>=4){p.unrest=cap(p.unrest+2,0,100);if(l.shortage>=8&&!g.economy.crises[id]&&p.owner!=='independent')crisis(g,id,'famine',30);}
}
function stepDevastation(g){
 const warring=new Set(Object.values(g.conflict?.wars||{}).filter(w=>w.status==='active').flatMap(w=>[w.attacker,w.defender]));
 for(const [id,p] of Object.entries(g.provinces||{})){
  const l=local(g,id);if(!l)continue;
  const occupied=controller(g,id)!==p.owner;
  const construction=g.identity?.provinceTech?.[id]?.levels?.construction||1;
  if(occupied){l.devastation=cap((l.devastation||0)+5,0,100);}
  else if(warring.has(p.owner)&&p.unrest>=55){l.devastation=cap((l.devastation||0)+2,0,100);}
  else if((l.devastation||0)>0){l.devastation=cap(l.devastation-(2+Math.max(0,construction-1)),0,100);}
 }
}
function setPrices(g){const e=g.economy,all=Object.values(e.provinces);for(const [k,v] of Object.entries(GOODS)){const avg=all.reduce((n,p)=>n+p.stock[k],0)/Math.max(1,all.length);e.prices[k]=Math.max(1,Math.round(v.price*cap(1.5-avg/100,.65,1.6)));}}
export function holdingBuildingCost(g,realm,id,kind){const l=local(g,id),def=HOLDING_BUILDINGS[kind];if(!l||!def)return 0;const lvl=l.holdings?.[def.holding]?.buildings?.[kind]||0;return Math.round(def.cost*(lvl+1)*economyModifiers(g,realm).cost);}
export function economyAction(g,world,action,id,extra,third){const e=initEconomy(g,world),realm=g.player,s=e.realms[realm],f=g.factions[realm],p=g.provinces[id],l=local(g,id);
 if(action==='embargo')return embargo(g,realm,id);
 if(action==='export'){
  if(!humanControlsRealm(g,realm))return no('Only the sovereign may open exports.');
  const offer=exportOffers(g,world,realm).find(q=>q.from===id&&q.to===extra&&q.good===third);
  return offer?createRoute(g,world,realm,id,extra,third):no('Prices or stocks changed. Review current offers.');
 }
 if(action==='route')return createRoute(g,world,realm,id,extra,third);
 if(action==='flex-route'){
  const r=e.routes[id];
  if(!r||r.realm!==realm||r.status!=='active'||!humanControlsRealm(g,realm)||g.provinces[r.to]?.owner===realm)return no('Select your own foreign route.');
  r.flexible=!r.flexible;
  return ok(r.flexible?'Merchants may find new cargo within the same pact.':'Route fixed to the current cargo and ports.');
 }
 if(action==='close-route'){const r=e.routes[id];if(!r||r.realm!==realm||r.status!=='active')return no('No active route.');r.status='closed';r.closed=g.turn;return ok('Trade route closed.');}
 if(action==='loan')return loan(g,realm,Number(id));
 if(action==='repay'){const l=e.loans[id];if(l?.realm===realm&&l.status==='defaulted'){if(f.treasury<l.remaining)return no('Insufficient gold to settle arrears.');f.treasury-=l.remaining;l.remaining=0;l.status='settled';l.closed=g.turn;s.credit=cap(s.credit+12,0,100);return ok('Defaulted loan arrears settled.');}return repay(g,realm,id);}
 if(action==='debase'){if(g.turn-s.lastDebase<24||s.inflation>=30)return no('Debasement limited to once every two years and below 30% inflation.');s.lastDebase=g.turn;s.inflation=cap(s.inflation+8,0,40);f.treasury+=250;f.legitimacy=cap(f.legitimacy-3,0,100);return ok('250 gold raised through debasement; inflation increased.');}
 if(action==='stabilize'){if(f.treasury<180||s.inflation<=0)return no('Need inflation and 180 gold.');f.treasury-=180;s.inflation=cap(s.inflation-6,0,40);return ok('Currency stabilized.');}
 if(action==='guild'){if(s.merchantGuild||f.treasury<250)return no('Guild already chartered or need 250 gold.');f.treasury-=250;s.merchantGuild=true;s.credit=cap(s.credit+10,0,100);return ok('Merchant guild chartered; credit improved.');}
 if(action==='tariff'){const n=Number(id);if(![0,1,2].includes(n)||s.tariff===n||g.turn-s.lastPolicy<12)return no('Tariff policy may be changed once per year.');s.tariff=n;s.lastPolicy=g.turn;return ok('Tariff policy changed.');}
 if(action==='trade-post')return buildTradePost(g,id,realm);
 if(action==='great-work')return startGreatWork(g,id,extra,realm);
 if(action==='upgrade-great-work')return upgradeGreatWork(g,id,realm);
 if(!p||p.owner!==realm||controller(g,id)!==realm||!l)return no('Select an owned settlement.');
 if(action==='holding-building'){
  const def=HOLDING_BUILDINGS[extra];if(!def)return no('Unknown holding building.');
  const hb=l.holdings[def.holding],lvl=hb.buildings[extra]||0;if(lvl>=def.max)return no(def.name+' already at maximum level.');
  const cost=holdingBuildingCost(g,realm,id,extra);if(f.treasury<cost)return no('Need '+cost+' gold.');
  f.treasury-=cost;hb.buildings[extra]=lvl+1;hb.level=Math.max(hb.level,1+Math.floor(Object.values(hb.buildings).reduce((a,b)=>a+b,0)/3));
  if(def.trust&&g.civic?.provinces?.[id])g.civic.provinces[id].localTrust=cap((g.civic.provinces[id].localTrust||50)+def.trust*3,0,100);
  if(def.devotion&&g.civic?.provinces?.[id])g.civic.provinces[id].devotion=cap((g.civic.provinces[id].devotion||50)+def.devotion*4,0,100);
  note(g,realm,def.name+' constructed in '+def.holding+' of '+id+'.');return ok(def.name+' constructed.');
 }
 if(action==='rebuild'){
  if((l.devastation||0)<=0||f.treasury<100)return no('Requires devastated controlled province and 100 gold.');
  f.treasury-=100;l.devastation=cap(l.devastation-30,0,100);p.unrest=cap(p.unrest-5,0,100);
  note(g,realm,'Reconstruction reduced devastation in '+id+'.');return ok('Province reconstructed.');
 }
 if(action==='industry'){const r=INDUSTRIES[extra],level=l.industries[extra];if(!r||level>=3||r.requires&&!l.resources.includes(r.requires))return no('Industry unavailable or at maximum level.');const cost=industryCost(g,realm,id,extra);if(f.treasury<cost)return no('Need '+cost+' gold.');f.treasury-=cost;l.industries[extra]++;return ok(r.name+' upgraded.');}
 if(action==='settlement'){const cost=350*(l.tier+1);if(l.tier>=2||p.development<5+l.tier*4||f.treasury<cost)return no('Settlement upgrade needs sufficient development and '+cost+' gold.');f.treasury-=cost;l.tier++;p.development=cap(p.development+1,1,20);return ok('Settlement upgraded to '+SETTLEMENTS[l.tier]+'.');}
 if(action==='relief'){const x=e.crises[id];if(!x||g.turn-x.reliefTurn<3||f.treasury<120)return no('Relief requires an active crisis, 120 gold, and a three-month interval.');f.treasury-=120;x.reliefTurn=g.turn;x.severity=cap(x.severity-18,0,90);p.unrest=cap(p.unrest-6,0,100);add(l,'grain',12);return ok('Emergency relief delivered.');}
 return no('Unknown economic action.');
}
// Choose one affordable project per review. Keep cash for the next loan payment.
export function investmentPlan(g,realm,land=own(g,realm)){
 const e=g.economy,f=g.factions[realm];
 const debt=Object.values(e.loans).filter(l=>l.realm===realm&&['active','defaulted'].includes(l.status))
  .reduce((n,l)=>n+l.remaining+l.interest+Math.max(0,l.due-g.turn)*Math.ceil(l.remaining*l.rate/100),0);
 const budget=f.treasury-350-debt;
 if(budget<180)return null;
 const factor=1+e.realms[realm].inflation/100;
 let best=null;
 for(const p of land){
  if(controller(g,p.id)!==realm||portBlocked(g,p.id))continue;
  const l=e.provinces[p.id];
  for(const [kind,rule] of Object.entries(INDUSTRIES)){
   const level=l.industries[kind],cost=Math.round(rule.cost*(1+level)*factor);
   if(!rule.output||cost>budget||level>=3||rule.requires&&!l.resources.includes(rule.requires))continue;
   if(rule.input&&(l.stock[rule.input]<8+rule.use||rule.second&&l.stock[rule.second]<9))continue;
   const good=rule.output;
   const gap=needs(g,p.id,good)-l.stock[good];
   if(gap<=0||level&&l.output[good]===0)continue;
   const input=rule.input?localPrice(g,p.id,rule.input)*rule.use+(rule.second?localPrice(g,p.id,rule.second):0):0;
   const value=localPrice(g,p.id,good)*Math.min(rule.amount,gap)-input;
   const emergency=good==='grain'&&l.shortage>0;
   const score=(emergency?100:0)+value/cost;
   if(score>0&&(!best||score>best.score))best={id:p.id,kind,cost,score};
  }
 }
 return best;
}
function investSurplus(g,world,realm,land){
 const e=g.economy,f=g.factions[realm];
 const plan=investmentPlan(g,realm,land);
 const indebted=Object.values(e.loans).some(l=>l.realm===realm&&['active','defaulted'].includes(l.status));
 if(!indebted&&!land.some(p=>e.provinces[p.id].shortage)){
  const offer=exportOffers(g,world,realm,land).find(q=>q.net*12>=90&&q.net/90>(plan?.score||0));
  if(offer&&createRoute(g,world,realm,offer.from,offer.to,offer.good).ok)return;
 }
 if(plan){
  f.treasury-=plan.cost;
  e.provinces[plan.id].industries[plan.kind]++;
  return;
 }
 if(f.treasury<700||indebted)return;
 // Invest in a tax office where population and market activity support it.
 const p=land.filter(p=>controller(g,p.id)===realm&&e.provinces[p.id].holdings.city.buildings.counting_house<3)
  .sort((a,b)=>b.population-a.population)[0];
 if(!p)return;
 const cost=holdingBuildingCost(g,realm,p.id,'counting_house');
 if(f.treasury-cost>=350){
  f.treasury-=cost;
  const city=e.provinces[p.id].holdings.city;
  city.buildings.counting_house++;
  city.level=Math.max(city.level,1+Math.floor(Object.values(city.buildings).reduce((a,b)=>a+b,0)/3));
 }
}
export function tickEconomy(g,world){const e=initEconomy(g,world);if(e.lastTick===g.turn)return;e.lastTick=g.turn;
 for(const s of Object.values(e.realms)){s.tradeNet=0;s.tradeInfluence=0;}
 stepDevastation(g);
 for(const id of Object.keys(g.provinces))produce(g,id);
 shareGrain(g,world);
 for(const id of Object.keys(g.provinces))consume(g,id);
 setPrices(g);for(const r of Object.values(e.routes))if(r.status==='active')flow(g,world,r);serviceLoans(g);stepCrises(g,world);
 if(g.turn%12===0)for(const [realm,s] of Object.entries(e.realms)){if(g.factions[realm].treasury>=0){s.inflation=cap(s.inflation-1,0,40);s.credit=cap(s.credit+1,0,100);}}
 if(g.turn%6===0)for(const [realm,s] of Object.entries(e.realms)){if(humanControlsRealm(g,realm))continue;const f=g.factions[realm],land=own(g,realm);if(!land.length)continue;
 if(f.treasury>400){const p=land.find(p=>e.crises[p.id]&&e.crises[p.id].severity>=35);if(p){f.treasury-=120;e.crises[p.id].severity=cap(e.crises[p.id].severity-18,0,90);add(local(g,p.id),'grain',12);}}
 if(f.treasury>=350)investSurplus(g,world,realm,land);
 const arrears=Object.values(e.loans).find(l=>l.realm===realm&&l.status==='defaulted');if(arrears&&f.treasury>arrears.remaining+150){f.treasury-=arrears.remaining;arrears.remaining=0;arrears.status='settled';arrears.closed=g.turn;s.credit=cap(s.credit+12,0,100);}else if(f.treasury<100&&s.credit>=55&&g.turn%12===0)loan(g,realm,300);
 }
 for(const map of [e.routes,e.loans])for(const [id,x] of Object.entries(map))if(x.closed!==undefined&&x.status!=='defaulted'&&g.turn-x.closed>120)delete map[id];
}

// Pillar 9: Banker Faction Debt Ultimatum, Famine Dilemma & Transparent Ledger Breakdown
export function economicLedgerBreakdown(g,realm=g?.player){
 const e=g?.economy,s=e?.realms?.[realm],f=g?.factions?.[realm];
 const activeLoans=Object.values(e?.loans||{}).filter(l=>l.realm===realm&&['active','defaulted'].includes(l.status));
 const totalDebt=activeLoans.reduce((sum,l)=>sum+(l.remaining||0)+(l.interest||0),0);
 const monthlyInterest=activeLoans.filter(l=>l.status==='active').reduce((sum,l)=>sum+Math.ceil((l.remaining||0)*(l.rate||1)/100),0);
 const inflation=s?.inflation||0;
 const credit=s?.credit??70;
 const tariffLabel=['Free Trade (0%)','Balanced (5%)','Protectionist (12%)'][s?.tariff??1]||'Balanced (5%)';
 const crises=Object.values(e?.crises||{}).filter(c=>g?.provinces?.[c.province]?.owner===realm);
 return {
  treasury:Math.round(f?.treasury||0),
  totalDebt,
  monthlyInterest,
  activeLoans,
  inflation,
  credit,
  tariffLabel,
  merchantGuild:Boolean(s?.merchantGuild),
  tradeNet:Math.round(s?.tradeNet||0),
  crises
 };
}

// Phase 9.3: Transparent Resource & Deficit Diagnostic Forecast
export function economicForecast(g,realm=g?.player,stats=null){
 const f=g?.factions?.[realm];
 const ledger=economicLedgerBreakdown(g,realm);
 const ownLand=own(g,realm);
 const armies=Object.values(g?.armies||{}).filter(a=>a.owner===realm);
 const troops=armies.reduce((n,a)=>n+Math.max(0,(a.infantry||0)+(a.archers||0)+(a.cavalry||0)),0);
 const baseFood=ownLand.reduce((n,p)=>n+Math.max(1,Math.round((p.population||10)*0.08+(p.buildings?.farm||0)*8)),0);
 const armyFoodDrain=Math.round(troops*0.025);
 const crisisSpoilage=ledger.crises.filter(c=>c.kind==='famine'||c.kind==='drought').length*12;
 const foodNet=stats&&Number.isFinite(stats.foodDelta)?stats.foodDelta:(stats&&Number.isFinite(stats.food)?stats.food:(baseFood-armyFoodDrain-crisisSpoilage));
 const storedFood=Math.floor(f?.food||0);
 const monthsUntilFoodShortage=foodNet<0?Math.max(0,Math.floor(Math.max(0,storedFood)/Math.abs(foodNet))):null;

 const goldNet=stats&&Number.isFinite(stats.balance)?stats.balance:0;
 const monthsUntilBankruptcy=goldNet<0?Math.max(0,Math.floor(Math.max(0,ledger.treasury)/Math.abs(goldNet))):null;

 const suggestions=[];
 if(foodNet<0||storedFood<100){
  suggestions.push({id:'food_action',severity:monthsUntilFoodShortage!==null&&monthsUntilFoodShortage<=4?'danger':'warn',text:'Food reserves declining — build Farms, shift Workforce to Farmers, or reduce standing army upkeep.'});
 }
 if(goldNet<0||ledger.treasury<60){
  suggestions.push({id:'gold_action',severity:monthsUntilBankruptcy!==null&&monthsUntilBankruptcy<=4?'danger':'warn',text:'Treasury balance negative — charter Macro Trade Caravans, adjust taxation, or stabilize currency.'});
 }
 if(ledger.inflation>=12){
  suggestions.push({id:'inflation_action',severity:'warn',text:`Inflation at ${ledger.inflation}% is eroding tax revenue — use Stabilize Currency when treasury permits.`});
 }
 if(ledger.totalDebt>=250){
  suggestions.push({id:'debt_action',severity:'warn',text:`Active sovereign debt (${ledger.totalDebt}g, −${ledger.monthlyInterest}g/mo interest) — repay loans before Banker Consortium pressure escalates.`});
 }
 if(!suggestions.length){
  suggestions.push({id:'healthy',severity:'ok',text:'Crown treasury and royal granaries are in healthy surplus.'});
 }
 return {
  food:{gross:baseFood,armyDrain:armyFoodDrain,spoilage:crisisSpoilage,net:foodNet,stored:storedFood,monthsUntilShortage:monthsUntilFoodShortage},
  gold:{treasury:ledger.treasury,net:goldNet,monthlyInterest:ledger.monthlyInterest,supplySurcharge:stats?.supplyLineUpkeep||0,monthsUntilBankruptcy},
  inflation:ledger.inflation,
  totalDebt:ledger.totalDebt,
  suggestions
 };
}

export const GRAIN_IMPORT_COST=140, GRAIN_IMPORT_SUPPLY=160;
export function importEmergencyGrain(g,realm){
   const f=g.factions[realm];
   f.treasury=Math.round((f.treasury||0)-GRAIN_IMPORT_COST);
   f.food=cap((f.food||0)+GRAIN_IMPORT_SUPPLY,-1000,50000);
   f.stability=cap((f.stability||50)+3,0,100);
   note(g,realm,'Emergency grain shipments purchased from foreign ports.');
   f.lastGrainImport=g.turn;
}

export function tickEconomicDilemmas(g){
 const e=g?.economy;if(!e||!humanControlsRealm(g,g.player))return;
 const realm=g.player,f=g.factions?.[realm],s=e.realms?.[realm];
 if(!f||!s||e.pendingDilemma)return;
 const last=e.lastDilemmaTurn??-18;
 if(g.turn<4||(g.turn-last)<12)return;
 const ledger=economicLedgerBreakdown(g,realm);
 const hasFamine=ledger.crises.some(c=>c.kind==='famine'||c.kind==='drought')||(f.food||0)<40;
 if(hasFamine&&(f.food||0)<120){
  e.lastDilemmaTurn=g.turn;
  e.pendingDilemma={
   id:'famine_rationing',
   realm,
   turn:g.turn,
   title:'Granary Crisis: Famine Stalks the Realm',
   text:'Harvests have failed and royal granaries run perilously low. Your Marshal and Steward clash over who receives the remaining grain stores.',
   choices:[
    {id:'feed_army',label:'Feed the Army First (+10 Army Morale, +8 Provincial Unrest, -25 Food)'},
    {id:'feed_civilians',label:'Open Granaries to Civilians (-8 Provincial Unrest, +6 Legitimacy, -15 Army Morale)'},
    {id:'import_grain',label:'Emergency Grain Imports (-140g, +160 Food, +3 Stability)'}
   ]
  };
  return;
 }
 if(ledger.totalDebt>=300||(f.treasury||0)<-120){
  e.lastDilemmaTurn=g.turn;
  e.pendingDilemma={
   id:'banker_ultimatum',
   realm,
   turn:g.turn,
   title:'The Banking Houses Demand Satisfaction',
   text:`Creditors hold ${ledger.totalDebt}g in crown notes (treasury ${Math.round(f.treasury||0)}g). The consortium threatens to freeze royal credit unless you act immediately.`,
   choices:[
    {id:'debase_coinage',label:'Debase the Coinage (+220g, +7% Inflation, +5 Unrest)'},
    {id:'emergency_tax',label:'Levy Emergency War Tax (+150g, -6 Stability, -4 Legitimacy)'},
    {id:'guild_monopoly',label:'Grant Banker Monopoly Charter (+180g, +12 Credit, -8 Prestige)'}
   ]
  };
 }
}

export function currentEconomicDilemma(g){
 const d=g?.economy?.pendingDilemma;
 return d&&d.realm===g.player?d:null;
}

export function resolveEconomicDilemma(g,choiceId){
 const d=currentEconomicDilemma(g);
 if(!d)return no('No active economic dilemma.');
 const realm=g.player,f=g.factions?.[realm],s=g.economy?.realms?.[realm];
 if(!f||!s)return no('Invalid realm.');
 const land=own(g,realm);
 const armies=Object.values(g.armies||{}).filter(a=>a.owner===realm);
 if(d.id==='famine_rationing'){
  if(choiceId==='feed_army'){
   for(const a of armies)a.morale=cap((a.morale||70)+10,0,100);
   for(const p of land)p.unrest=cap((p.unrest||0)+8,0,100);
   f.food=cap((f.food||0)-25,-1000,50000);
   note(g,realm,'Famine decree: armies provisioned while rural unrest climbed.');
  }else if(choiceId==='feed_civilians'){
   for(const a of armies)a.morale=cap((a.morale||70)-15,10,100);
   for(const p of land)p.unrest=cap((p.unrest||0)-8,0,100);
   f.legitimacy=cap((f.legitimacy||50)+6,0,100);
   note(g,realm,'Famine decree: royal granaries opened to starving subjects.');
  }else{
   importEmergencyGrain(g,realm);
  }
 }else if(d.id==='banker_ultimatum'){
  if(choiceId==='debase_coinage'){
   f.treasury=Math.round((f.treasury||0)+220);
   s.inflation=cap((s.inflation||0)+7,0,40);
   for(const p of land)p.unrest=cap((p.unrest||0)+5,0,100);
   note(g,realm,'Royal mint debased the silver coinage to satisfy creditors (+7% inflation).');
  }else if(choiceId==='emergency_tax'){
   f.treasury=Math.round((f.treasury||0)+150);
   f.stability=cap((f.stability||50)-6,0,100);
   f.legitimacy=cap((f.legitimacy||50)-4,0,100);
   note(g,realm,'Emergency tax assessment collected to calm the banking houses.');
  }else{
   f.treasury=Math.round((f.treasury||0)+180);
   s.credit=cap((s.credit||50)+12,0,100);
   s.merchantGuild=true;
   f.prestige=Math.max(0,(f.prestige||0)-8);
   note(g,realm,'Banker consortium granted royal customs monopoly in exchange for relief.');
  }
 }
 delete g.economy.pendingDilemma;
 return ok(`${d.title} resolved.`);
}

