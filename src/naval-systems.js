import {humanControlsRealm} from './player-career.js';
// Sea basins are explicitly abstract routes attached to selected starting ports.
// They are not inferred to be real-world coastlines from the synthetic map.
import {controller} from './campaign-war.js';
const cap=(n,a,b)=>Math.max(a,Math.min(b,n)),ok=msg=>({ok:true,msg}),no=msg=>({ok:false,msg});
const BASINS={
 atlantic:['england','france','burgundy','castile','portugal','morocco','scotland','brittany','kalmar'],
 baltic:['imperial','poland','novgorod','kalmar'],
 mediterranean:['aragon','castile','morocco','ottomans','mamluks','genoa','venice','cyprus','zayyanid'],
 indian:['kilwa','gujarat','bengal','vijayanagara','bahmani','malacca'],
 eastAsian:['ming','joseon','ashikaga','dai-viet','majapahit','malacca','ayutthaya','sunda'],
 pacific:['maori','fiji']
};
export const SHIPS={transport:{name:'Transport',cost:120,timber:10,tools:2,capacity:70,power:1,upkeep:3},galley:{name:'War galley',cost:180,timber:14,tools:4,capacity:15,power:16,upkeep:5},warship:{name:'Armed sailing ship',cost:260,timber:20,tools:6,capacity:25,power:26,upkeep:8}};
function war(g,a,b){return Object.values(g.conflict?.wars||{}).find(w=>w.status==='active'&&[w.attacker,w.defender].includes(a)&&[w.attacker,w.defender].includes(b));}
function size(a){return (a.infantry||0)+(a.archers||0)+(a.cavalry||0);}
function note(g,realm,msg){const n=g.naval;n.history.unshift({realm,turn:g.turn,message:msg});n.history=n.history.slice(0,150);if(realm===g.player){g.log.unshift({date:g.year+' · month '+(g.month+1),text:msg});g.log=g.log.slice(0,45);}}
// Abstract coastal-profile hubs, not verified medieval harbors.
const ISLAND_HUBS={aragon:{basin:'mediterranean',bounds:[-1,17,35,44]},ashikaga:{basin:'eastAsian',bounds:[128,146,29,46]},majapahit:{basin:'eastAsian',bounds:[94,141,-12,8]},kalmar:{basin:'atlantic',bounds:[-26,32,53,72]},maori:{basin:'pacific',bounds:[165,180,-49,-33]},fiji:{basin:'pacific',bounds:[175,180,-22,-14]},aboriginal:{basin:'pacific',bounds:[112,154,-45,-10],anchor:[151,-34]}};
const denseWorld=w=>w.meta?.mapVersion==='atlas-1450-v4';
const within=(p,b)=>p.centroid[0]>=b[0]&&p.centroid[0]<=b[1]&&p.centroid[1]>=b[2]&&p.centroid[1]<=b[3];
function ownedGroups(world,r){const by=new Map(world.provinces.filter(p=>p.owner===r).map(p=>[p.id,p])),remaining=new Set(by.keys()),groups=[];while(remaining.size){const first=remaining.values().next().value,q=[first];remaining.delete(first);for(let i=0;i<q.length;i++)for(const n of by.get(q[i]).neighbors||[])if(remaining.delete(n))q.push(n);groups.push(q.map(id=>by.get(id)));}return groups;}
export function atlasIslandPorts(world){const out=[];if(!denseWorld(world))return out;for(const [realm,profile] of Object.entries(ISLAND_HUBS)){const f=world.factions.find(x=>x.id===realm);if(!f)continue;for(const group of ownedGroups(world,realm)){const candidates=group.filter(p=>within(p,profile.bounds));if(!candidates.length)continue;const anchor=profile.anchor||f.capital;candidates.sort((a,b)=>Math.hypot(a.centroid[0]-anchor[0],a.centroid[1]-anchor[1])-Math.hypot(b.centroid[0]-anchor[0],b.centroid[1]-anchor[1])||a.id.localeCompare(b.id));const p=candidates[0];out.push({province:p.id,basin:profile.basin,realm,component:group.length});}}return out;}
function seaDistance(a,b){const rad=Math.PI/180,dlat=(b[1]-a[1])*rad,dlon=(b[0]-a[0])*rad,h=Math.sin(dlat/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(dlon/2)**2;return 12742*Math.asin(Math.sqrt(cap(h,0,1)));}
export function voyageMonths(g,from,to){const a=g.naval?.ports[from],b=g.naval?.ports[to];if(!a?.coordinate||!b?.coordinate)return 3;return cap(Math.ceil(seaDistance(a.coordinate,b.coordinate)/850),1,8);}
function installAtlasPorts(n,world){if(!denseWorld(world)||n.atlasPortVersion===1)return;for(const h of atlasIslandPorts(world)){const p=n.ports[h.province]??={province:h.province,basins:[],level:1};if(!p.basins.includes(h.basin))p.basins.push(h.basin);p.abstractHub=true;}const by=new Map(world.provinces.map(p=>[p.id,p]));for(const p of Object.values(n.ports))if(by.has(p.province))p.coordinate=by.get(p.province).centroid.slice();n.atlasPortVersion=1;}
export function initNaval(g,world){if(g.naval?.version===1){installAtlasPorts(g.naval,world);return g.naval;}const n=g.naval={version:1,next:1,ports:{},fleets:{},voyages:{},blockades:{},history:[],lastTick:-1};
 for(const [basin,realms] of Object.entries(BASINS))for(const realm of realms){const f=world.factions.find(x=>x.id===realm);if(!f)continue;const land=world.provinces.filter(p=>p.owner===realm);if(!land.length)continue;const candidates=land.slice().sort((a,b)=>Math.hypot(a.centroid[0]-f.capital[0],a.centroid[1]-f.capital[1])-Math.hypot(b.centroid[0]-f.capital[0],b.centroid[1]-f.capital[1])).slice(0,['portugal','castile','morocco','mamluks','ming','joseon','bengal','gujarat','malacca','majapahit','kilwa','dai-viet','ayutthaya','novgorod'].includes(realm)?2:1);for(const p of candidates){const port=n.ports[p.id]??={province:p.id,basins:[],level:1};port.basins.push(basin);}}
 installAtlasPorts(n,world);return n;}
export function fleetStats(f){let capacity=0,power=0,upkeep=0,count=0;for(const [id,d] of Object.entries(SHIPS)){const k=f.ships[id]||0;capacity+=d.capacity*k;power+=d.power*k;upkeep+=d.upkeep*k;count+=k;}return {capacity,power,upkeep,count};}
export function navalUpkeep(g,realm){return Object.values(g.naval?.fleets||{}).filter(f=>f.realm===realm).reduce((n,f)=>n+fleetStats(f).upkeep,0);}
export function portBlocked(g,id){const b=g.naval?.blockades[id];if(!b)return false;const f=g.naval.fleets[b.fleet],owner=g.provinces[id]?.owner;return !!(f&&f.status==='blockade'&&f.target===id&&war(g,f.realm,owner));}
export function fleetDestinations(g,f){const n=g.naval,p=n?.ports[f.port];if(!p||f.status!=='docked')return [];return Object.values(n.ports).filter(q=>q.province!==f.port&&q.basins.some(b=>p.basins.includes(b))&&controller(g,q.province)===f.realm&&g.provinces[q.province]?.owner===f.realm&&!portBlocked(g,q.province));}
export function blockadeTargets(g,f){const n=g.naval,p=n?.ports[f.port];if(!p||f.status!=='docked')return [];return Object.values(n.ports).filter(q=>q.province!==f.port&&q.basins.some(b=>p.basins.includes(b))&&war(g,f.realm,g.provinces[q.province]?.owner)&&!portBlocked(g,q.province));}
function dock(g,f){f.status='docked';f.target=null;f.remaining=0;}
function returnPort(g,f){const origin=g.naval.ports[f.port],safe=p=>g.provinces[p.province]?.owner===f.realm&&controller(g,p.province)===f.realm&&(!g.naval.atlasPortVersion||!portBlocked(g,p.province));if(origin&&safe(origin))return f.port;return Object.values(g.naval.ports).filter(p=>safe(p)&&(!g.naval.atlasPortVersion||p.basins.some(b=>origin?.basins.includes(b)))).sort((a,b)=>g.naval.atlasPortVersion?voyageMonths(g,f.port,a.province)-voyageMonths(g,f.port,b.province)||a.province.localeCompare(b.province):0)[0]?.province;}
function endBlockade(g,f){if(g.naval.blockades[f.target]?.fleet===f.id)delete g.naval.blockades[f.target];const port=returnPort(g,f);if(port){f.port=port;dock(g,f);}else delete g.naval.fleets[f.id];}
export function clearWarBlockades(g,w){
 const n=g.naval;if(!n||!w)return;
 for(const f of Object.values(n.fleets||{})){
  if(!['blockade','approach'].includes(f.status)||!f.target)continue;
  const targetOwner=g.provinces?.[f.target]?.owner;
  if(!targetOwner||war(g,f.realm,targetOwner))continue;
  if((f.realm===w.attacker&&targetOwner===w.defender)||(f.realm===w.defender&&targetOwner===w.attacker)){
   endBlockade(g,f);
  }
 }
}
export function embarked(g,id){return !!g.naval?.voyages[id];}
function buildShip(g,realm,port,kind){const n=g.naval,p=n.ports[port],d=SHIPS[kind],local=g.economy?.provinces[port],faction=g.factions[realm];if(!p||!d||!local||g.provinces[port]?.owner!==realm||controller(g,port)!==realm||portBlocked(g,port))return no('Select an unblocked friendly port.');
 let f=Object.values(n.fleets).find(x=>x.realm===realm&&x.port===port&&x.status==='docked');
 if(f&&fleetStats(f).count>=p.level*5||faction.treasury<d.cost||local.stock.timber<d.timber||local.stock.tools<d.tools)return no('Insufficient gold or resources, or port fleet capacity reached.');
 if(!f){const id='f'+n.next++;f=n.fleets[id]={id,realm,port,status:'docked',target:null,remaining:0,ships:{transport:0,galley:0,warship:0}};}
 faction.treasury-=d.cost;local.stock.timber-=d.timber;local.stock.tools-=d.tools;f.ships[kind]++;return ok(d.name+' constructed.');}
function startVoyage(g,f,to,armyId){const n=g.naval,a=g.armies[armyId];if(f.status!=='docked'||!fleetDestinations(g,f).some(p=>p.province===to)||(armyId&&(!a||a.contingent||a.owner!==f.realm||a.province!==f.port||embarked(g,a.id)||size(a)>fleetStats(f).capacity))||portBlocked(g,f.port))return no('Need a docked fleet, sufficient transport capacity, an army at the port and a friendly destination in the same sea basin.');
 f.status='voyage';f.target=to;f.remaining=voyageMonths(g,f.port,to);if(a)n.voyages[a.id]={army:a.id,fleet:f.id,from:f.port,to,started:g.turn};return ok('Fleet underway; arrival in '+f.remaining+' month'+(f.remaining===1?'':'s')+'.');}
function startBlockade(g,f,to){if(!blockadeTargets(g,f).some(p=>p.province===to)||fleetStats(f).power<16||portBlocked(g,f.port))return no('A war fleet and enemy port in the same basin are required.');f.status='approach';f.target=to;f.remaining=g.naval.atlasPortVersion?Math.max(1,voyageMonths(g,f.port,to)-1):2;return ok('Fleet sailing to blockade target.');}
export function navalAction(g,world,action,id,extra,third){const n=initNaval(g,world),realm=g.player,f=g.factions[realm],p=n.ports[id],fleet=n.fleets[id];
 if(action==='ship')return buildShip(g,realm,id,extra);
 if(action==='port'){const local=g.economy.provinces[id];if(!p||g.provinces[id]?.owner!==realm||controller(g,id)!==realm||p.level>=3||f.treasury<300*p.level||local.stock.timber<12)return no('Port upgrade requires friendly control, gold and 12 timber.');f.treasury-=300*p.level;local.stock.timber-=12;p.level++;return ok('Port upgraded.');}
 if(!fleet||fleet.realm!==realm)return no('Select your fleet.');
 if(action==='voyage')return startVoyage(g,fleet,extra,third);
 if(action==='blockade')return startBlockade(g,fleet,extra);
 if(action==='break-blockade')return breakBlockade(g,fleet);
 if(action==='recall'&&['blockade','approach'].includes(fleet.status)){endBlockade(g,fleet);return ok('Fleet recalled.');}
 return no('Unknown naval order.');}
function breakBlockade(g,fleet){
 const n=g.naval,block=n.blockades[fleet.port],enemy=n.fleets[block?.fleet];
 if(fleet.status!=='docked'||!enemy||!portBlocked(g,fleet.port)||fleetStats(fleet).power<16)return no('Need a docked war fleet at a blockaded port.');
 const win=navalFight(g,fleet,enemy);
 if(win){
  if(n.fleets[enemy.id])endBlockade(g,enemy);
  else delete n.blockades[fleet.port];
  return ok('Blockade broken.');
 }
 return ok('Sortie defeated.');
}

function manageRivalFleets(g){
 const n=g.naval,orders=new Set(),threats=new Map();
 const fleets=Object.values(n.fleets).sort((a,b)=>a.id.localeCompare(b.id));
 const docked=new Map();
 for(const fleet of fleets){
  const current=docked.get(fleet.port);
  if(fleet.status==='docked'&&(!current||fleetStats(fleet).power>fleetStats(current).power))docked.set(fleet.port,fleet);
 }
 for(const fleet of fleets){
  const owner=g.provinces[fleet.target]?.owner;
  if(!owner||!['approach','blockade'].includes(fleet.status)||!war(g,fleet.realm,owner))continue;
  const current=threats.get(fleet.target);
  if(!current||fleetStats(fleet).power>fleetStats(current).power)threats.set(fleet.target,fleet);
 }
 // React before an approach resolves. An occupied shipyard cannot build relief.
 for(const [port,enemy] of threats){
  const realm=g.provinces[port].owner,f=g.factions[realm],fleet=docked.get(port);
  if(!f||humanControlsRealm(g,realm)||orders.has(realm)||controller(g,port)!==realm)continue;
  const hostile=fleetStats(enemy).power,ours=fleet?fleetStats(fleet).power:0;
  if(ours>hostile*1.1&&portBlocked(g,port)){
   if(breakBlockade(g,fleet).ok)orders.add(realm);
   continue;
  }
  if(ours>=hostile/1.1||portBlocked(g,port))continue;
  const reinforcement=fleets.find(other=>other.realm===realm&&other.port!==port&&
   !threats.has(other.port)&&fleetStats(other).power>=hostile/1.1&&
   voyageMonths(g,other.port,port)<=enemy.remaining&&fleetDestinations(g,other).some(p=>p.province===port));
  if(reinforcement&&startVoyage(g,reinforcement,port).ok){orders.add(realm);continue;}
  for(const kind of ['warship','galley']){
   if(f.treasury>=SHIPS[kind].cost+180&&buildShip(g,realm,port,kind).ok){orders.add(realm);break;}
  }
 }
 if(g.turn%6!==0)return;
 const active=Object.values(g.conflict?.wars||{}).filter(w=>w.status==='active');
 for(const port of Object.values(n.ports)){
  const realm=g.provinces[port.province]?.owner,f=g.factions[realm],fleet=docked.get(port.province);
  if(!f||realm==='independent'||humanControlsRealm(g,realm)||orders.has(realm)||f.treasury<500||
     controller(g,port.province)!==realm||threats.has(port.province))continue;
  const fronts=active.filter(w=>w.attacker===realm||w.defender===realm);
  if(!fronts.length)continue;
  const targets=Object.values(n.ports).filter(other=>other.province!==port.province&&
   other.basins.some(b=>port.basins.includes(b))&&war(g,realm,g.provinces[other.province]?.owner)&&
   controller(g,other.province)!==realm&&!portBlocked(g,other.province));
  if(!targets.length)continue;
  let best=null;
  for(const target of targets){
   const defense=docked.get(target.province),power=defense?fleetStats(defense).power:0;
   const score=(g.provinces[target.province]?.development||0)*2-power*.6-
    voyageMonths(g,port.province,target.province)*3+(fronts.some(w=>w.goal===target.province)?24:0);
   if(!best||score>best.score)best={port:target.province,power,score};
  }
  const ourPower=fleet?fleetStats(fleet).power:0;
  const capital=g.kingdom?.courts?.[realm]?.capital;
  const threatAtHome=targets.some(t=>fleetStats(docked.get(t.province)||{ships:{}}).power>=16);
  const reserve=port.province===capital&&threatAtHome?26:0;
  if(fleet&&ourPower>=16&&ourPower>best.power*1.15+reserve&&
     (!reserve||fleets.some(other=>other!==fleet&&other.realm===realm&&other.port===port.province&&
       other.status==='docked'&&fleetStats(other).power>=reserve))){
   if(startBlockade(g,fleet,best.port).ok)orders.add(realm);
   continue;
  }
  if(ourPower>=Math.max(26,best.power*1.15+reserve))continue;
  for(const kind of ['warship','galley']){
   if(f.treasury>=SHIPS[kind].cost+250&&buildShip(g,realm,port.province,kind).ok){orders.add(realm);break;}
  }
 }
}

function navalFight(g,attacker,defender){const a=fleetStats(attacker).power,d=fleetStats(defender).power;const win=a>d*1.1;const loser=win?defender:attacker,winner=win?attacker:defender;
 for(const k of Object.keys(SHIPS)){loser.ships[k]=Math.floor(loser.ships[k]*.45);winner.ships[k]=Math.ceil(winner.ships[k]*.8);}
 if(!fleetStats(loser).count){delete g.naval.fleets[loser.id];if(loser.target&&g.naval.blockades[loser.target]?.fleet===loser.id)delete g.naval.blockades[loser.target];}note(g,attacker.realm,win?'Naval engagement won.':'Naval engagement lost.');note(g,defender.realm,win?'Enemy fleet won the naval engagement.':'Defending fleet repelled the enemy.');return win;}
export function tickNaval(g,world){const n=initNaval(g,world);if(n.lastTick===g.turn)return;n.lastTick=g.turn;
 manageRivalFleets(g);
 for(const f of Object.values(n.fleets).sort((a,b)=>Number(b.status==='voyage')-Number(a.status==='voyage'))){if(!n.fleets[f.id])continue;if(f.status==='voyage'){if(--f.remaining>0)continue;const v=Object.values(n.voyages).find(x=>x.fleet===f.id),a=g.armies[v?.army],dest=g.provinces[f.target]?.owner===f.realm&&controller(g,f.target)===f.realm&&!portBlocked(g,f.target)?f.target:returnPort(g,f);
  if(a&&dest)a.province=dest;else if(a)delete g.armies[a.id];if(v)delete n.voyages[v.army];if(dest){f.port=dest;dock(g,f);note(g,f.realm,'Fleet completed its voyage to '+dest+'.');}else delete n.fleets[f.id];continue;}
 if(f.status==='approach'){if(!war(g,f.realm,g.provinces[f.target]?.owner)){endBlockade(g,f);continue;}if(--f.remaining>0)continue;
 const defender=Object.values(n.fleets).filter(x=>x.realm===g.provinces[f.target]?.owner&&x.port===f.target&&x.status==='docked'&&fleetStats(x).power>0).sort((a,b)=>fleetStats(b).power-fleetStats(a).power||a.id.localeCompare(b.id))[0];
 if(defender&&!navalFight(g,f,defender)){if(n.fleets[f.id])endBlockade(g,f);continue;}if(portBlocked(g,f.target)){endBlockade(g,f);continue;}f.status='blockade';n.blockades[f.target]={fleet:f.id,realm:f.realm,started:g.turn};note(g,f.realm,'Blockade established at '+f.target+'.');continue;}
 if(f.status==='blockade'){if(!portBlocked(g,f.target)){endBlockade(g,f);continue;}const p=g.provinces[f.target];p.unrest=cap(p.unrest+1,0,100);continue;}
 if(f.status==='docked'&&(g.provinces[f.port]?.owner!==f.realm||controller(g,f.port)!==f.realm)){const dest=returnPort(g,f);if(dest)f.port=dest;else delete n.fleets[f.id];}}

}
