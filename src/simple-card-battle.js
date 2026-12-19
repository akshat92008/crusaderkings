import {siegeTarget,siegeDamage,siegeBreached,siegeCorridorBreached} from './military-systems.js';
// Banner Lines: deterministic, renderer-independent card battles.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function recordStrike(state,side,key){
 const total=state.tacticalStats??={};
 const sides=state.tacticalBySide??={attacker:{},defender:{}};
 const ledger=sides[side]??={};
 total[key]=(total[key]||0)+1;
 ledger[key]=(ledger[key]||0)+1;
}
const byId=(a,b)=>String(a.id).localeCompare(String(b.id));
export const CARD_BATTLE_LIMIT=100;
export const BATTLE_PRESETS=[
 {id:'balanced',label:'Balanced',desc:'Infantry shields archers · cavalry guards both flanks'},
 {id:'defensive',label:'Defensive',desc:'Compact line anchored back on high ground'},
 {id:'cavalry_assault',label:'Cavalry Assault',desc:'Shock horse & lancers vanguard forward on wings'},
 {id:'flanks',label:'Flanking',desc:'Wide envelopment pincers to isolate enemy wings'},
 {id:'ranged_cover',label:'Ranged Cover',desc:'Braced spears forward shielding concentrated volleys'}
];
export const REGIMENT_ROLE_GUIDE={
 militia:{role:'Numbers & cheap screen',weakness:'Experienced shock troops'},
 skirmishers:{role:'Cheap screen & swift skirmishing',weakness:'Armored heavy infantry'},
 swordsmen:{role:'Balanced frontline melee',weakness:'Heavy armor & focused volleys'},
 spearmen:{role:'Hold line & blunt charges',weakness:'Concentrated ranged fire'},
 pikemen:{role:'Counter mounted charges',weakness:'Flanking & ranged volleys'},
 pikes:{role:'Counter mounted charges',weakness:'Flanking & ranged volleys'},
 shieldmen:{role:'Heavy armor anchor & arrow cover',weakness:'Sustained armor-piercing fire'},
 guard:{role:'Break weaker formations',weakness:'Sustained gunfire & fatigue'},
 bowmen:{role:'Ranged volley support',weakness:'Exposed melee engagements'},
 archers:{role:'Ranged volley support',weakness:'Unprotected cavalry flanks'},
 longbow:{role:'Long-range heavy volleys',weakness:'Exposed melee engagements'},
 crossbow:{role:'Pierce heavy armor',weakness:'Cavalry charges & slow reload'},
 handgun:{role:'Armor penetration & morale shock',weakness:'Fast melee rushes'},
 scouts:{role:'Mobility & flank pursuit',weakness:'Braced spears & pikes'},
 lancers:{role:'Devastating shock charge',weakness:'Braced pike formations'},
 horsebow:{role:'Mounted harassment & skirmishing',weakness:'Counter-mobility & concentrated bows'},
 elephants:{role:'Disruption & heavy shock',weakness:'Javelins, braced pikes & low morale'}
};
export const cardRole=g=>g.specialistId==='horsebow'||g.type==='archers'?'ranged':g.type==='cavalry'?'mounted':'foot';
export function cardFormationChoices(group,choices){
 const role=cardRole(group),allowed=role==='ranged'?['volley_line','longbow_line','skirmish','ambush']:role==='mounted'?['cavalry_wedge','flank','encirclement','elephant_push','skirmish']:['shield_wall','pike_square','flank','ambush','skirmish'];
 return choices.filter(f=>allowed.includes(f.id)||['line','column','deep','loose'].includes(f.id));
}
export function cardRoleHint(g){
 const key=g?.specialistId||g?.kind||g?.type;
 const info=REGIMENT_ROLE_GUIDE[key];
 if(info)return `${info.role} · vulnerable to ${info.weakness.toLowerCase()}`;
 const role=cardRole(g);
 return role==='ranged'?'Ranged support · strong against foot troops':role==='mounted'?'Fast flankers · strong against ranged troops':g.kind==='pikemen'||g.kind==='spearmen'||g.formationId==='pike_square'?'Anti-cavalry · holds the front':'Frontline · holds the field';
}
export function deploymentCells(home){
 const cells=[];for(const z of [14,25,36])for(let x=-54;x<=54;x+=12)cells.push({x,z:z*home});return cells;
}
export function freeDeploymentCell(groups,group,x,z,home){
 if(!Number.isFinite(x)||!Number.isFinite(z)||z*home<9||z*home>43||Math.abs(x)>64)return null;
 const occupied=groups.filter(g=>g!==group&&g.side===group.side&&!g.routed&&!g.reserve);
 const point={x,z};
 return occupied.every(g=>distance(point,g)>7)?point:null;
}
export function toggleCardReserve(groups,g){
 if(!g||g.side!=='attacker'||g.routed)return false;
 if(g.reserve){g.reserve=false;return true;}
 const own=groups.filter(x=>x.side===g.side&&!x.routed);
 if(own.filter(x=>x.reserve).length>=Math.min(3,own.length-1))return false;
 g.reserve=true;return true;
}
export function releaseCardReserves(state){
 const elapsed=state.fieldTime||0;
 for(const side of ['attacker','defender']){
  const own=state.groups.filter(g=>g.side===side&&!g.routed&&g.life>0);
  const reserves=own.filter(g=>g.reserve);
  if(!reserves.length)continue;
  const front=own.filter(g=>!g.reserve);
  const avgLife=front.length?front.reduce((s,g)=>s+(g.life||0),0)/front.length:0;
  const anyRouted=state.groups.some(g=>g.side===side&&g.routed);
  const trigger=side==='attacker'
   ?(elapsed>=12||!front.length)
   :(elapsed>=10||!front.length||avgLife<74||anyRouted);
  if(trigger){
   for(const g of reserves){g.reserve=false;g.deployFlash=.7;}
   if(side==='defender'&&Array.isArray(state.battleEvents)){
    state.battleEvents.push({time:Number(elapsed.toFixed(1)),side:'defender',kind:'reserves',text:'Enemy commander commits fresh tactical reserves!'});
    if(state.battleEvents.length>16)state.battleEvents.splice(0,state.battleEvents.length-16);
   }
  }
 }
}
export function chooseAiBattlePreset(groups,side='defender',opts={}){
 const own=groups.filter(g=>g.side===side&&!g.routed);
 const foe=groups.filter(g=>g.side!==side&&!g.routed);
 if(!own.length)return 'balanced';
 if(opts.siege)return 'defensive';
 const countRole=(arr,r)=>arr.filter(g=>cardRole(g)===r).length;
 const myCav=countRole(own,'mounted'),myRng=countRole(own,'ranged'),myFoot=countRole(own,'foot');
 const foeCav=countRole(foe,'mounted'),foeRng=countRole(foe,'ranged');
 const myPower=own.reduce((n,g)=>n+(g.troopCount||100),0);
 const foePower=foe.reduce((n,g)=>n+(g.troopCount||100),0);
 if(myPower<foePower*0.78||opts.terrain==='hills'||opts.terrain==='mountain')return 'defensive';
 if(myCav>=2&&foeRng>=2)return 'flanks';
 if(myCav>=Math.max(2,myFoot))return 'cavalry_assault';
 if(myRng>=2&&myFoot>=2&&foeCav<2)return 'ranged_cover';
 if(myCav>=1&&foeCav>=1)return 'flanks';
 return 'balanced';
}
export function assignAiReserves(groups,side='defender',opts={}){
 if(opts.siege)return [];
 const own=groups.filter(g=>g.side===side&&!g.routed&&!g.isCommander);
 if(own.length<4)return [];
 const candidates=own.filter(g=>cardRole(g)==='foot'||cardRole(g)==='mounted').sort((a,b)=>(b.troopCount||0)-(a.troopCount||0)||byId(a,b));
 const count=['hard','ruthless'].includes(opts.difficulty)&&own.length>=6?2:1;
 const picked=candidates.slice(0,count);
 for(const g of picked)g.reserve=true;
 return picked;
}
function siegeCrews(groups,side,engines){
 const crews=new Map();
 if(!engines)return crews;
 const assault=groups.filter(g=>g.side===side).sort((a,b)=>
   Number(Boolean(a.isCommander))-Number(Boolean(b.isCommander))||soldiers(b)-soldiers(a)||byId(a,b));
 if(!assault.length)return crews;
 const foot=assault.filter(g=>cardRole(g)==='foot'),ranged=assault.filter(g=>cardRole(g)==='ranged');
 for(const [kind,power,preferred] of [['ram',12,foot],['catapult',20,ranged],['bombard',32,ranged]]){
  const units=preferred.length?preferred:foot.length?foot:assault;
  for(let i=0;i<(engines[kind]||0);i++){
   const unit=units[i%units.length],crew=crews.get(unit.id)||{power:0,artillery:false};
   crew.power+=power;
   crew.artillery||=kind!=='ram';
   crews.set(unit.id,crew);
  }
 }
 return crews;
}

export function coordinateCardBattleAI(state,opts={}){
 const side=opts.side||'defender';
 const foeSide=side==='defender'?'attacker':'defender';
 const live=state.groups.filter(g=>!g.reserve&&!g.routed&&(g.life??100)>0&&(g.troopCount??1)>0);
 const ours=live.filter(g=>g.side===side);
 const foes=live.filter(g=>g.side===foeSide);
 if(!ours.length||!foes.length){state.enemyPosture='Battle decided';return state.enemyPosture;}

 const now=Number.isFinite(state.elapsed)?state.elapsed:(state.fieldTime||0);
 const siegeActive=!!state.siege&&!siegeBreached(state.siege);
 const holdingWalls=siegeActive&&state.siege.assaultSide!==side;
 const assaultSide=state.siege?.assaultSide||'attacker';
 const engines=siegeActive?(assaultSide==='attacker'?state.siege.attackerEngines:state.siege.defenderEngines):null;
 const crews=siegeCrews(live,assaultSide,engines);

 // Automatic enemy commander rally horn when morale wavers (25s cooldown, fair rules).
 const cmd=ours.find(g=>g.isCommander);
 state.rallyCooldowns??={};
 const readyAt=state.rallyCooldowns[side]??-Infinity;
 const waveringCount=ours.filter(g=>(g.morale??75)<56).length;
 const anyRouted=state.groups.some(g=>g.side===side&&g.routed);
 if(cmd&&now>=readyAt&&(waveringCount>=2||(anyRouted&&waveringCount>=1))){
  let rallied=0,sx=0,sz=0;
  for(const g of ours){
   g.morale=clamp((g.morale??70)+22,0,100);
   g.rallyBuffTimer=8;
   rallied++;sx+=g.x;sz+=g.z;
  }
  recordStrike(state,side,'ralliesUsed');
  state.rallyCooldowns[side]=now+25;
  if(rallied>0){
   state.effects??=[];
   state.effects.push({kind:'rally',x:sx/rallied,z:sz/rallied,age:0,duration:1.1});
   state.battleEvents??=[];
   state.battleEvents.push({time:Number(now.toFixed(1)),side,kind:'rally',text:`${cmd.commanderName||'General'} sounds the war horn — ${side==='attacker'?'your':'enemy'} ranks rally!`});
   if(state.battleEvents.length>16)state.battleEvents.splice(0,state.battleEvents.length-16);
  }
 }

 const foot=ours.filter(g=>cardRole(g)==='foot');
 const mounted=ours.filter(g=>cardRole(g)==='mounted');
 const ranged=ours.filter(g=>cardRole(g)==='ranged');
 const foeCav=foes.filter(g=>cardRole(g)==='mounted');
 const foeRng=foes.filter(g=>cardRole(g)==='ranged');
 const foeFoot=foes.filter(g=>cardRole(g)==='foot');

 const threatenedArchers=ranged.length?foeCav.filter(c=>ranged.some(a=>distance(a,c)<24)):[];
 const incomingCav=foeCav.filter(c=>foot.some(f=>distance(f,c)<20));
 const exposedArchers=foeRng.filter(a=>!foeFoot.some(f=>distance(f,a)<9));
 const ourStr=ours.reduce((n,g)=>n+soldiers(g)*(0.5+clamp((g.morale??75)/100,0,1)*0.5),0);
 const foeStr=foes.reduce((n,g)=>n+soldiers(g)*(0.5+clamp((g.morale??75)/100,0,1)*0.5),0);
 const engagedFoes=foeFoot.filter(f=>foot.some(a=>distance(a,f)<7));
 const reservePending=state.groups.some(g=>g.side===side&&g.reserve&&!g.routed);

 let posture='Coordinated advance';
 if(holdingWalls)posture='Siege defense';
 else if(siegeActive&&crews.size)posture='Screening the siege crews';
 else if(threatenedArchers.length&&foot.length)posture='Screen archers';
 else if(incomingCav.length&&foot.length)posture='Anti-cavalry brace';
 else if(exposedArchers.length&&mounted.length)posture='Flank archers';
 else if(engagedFoes.length&&mounted.length)posture='Hammer & anvil';
 else if(ourStr<foeStr*0.72)posture='Defensive regroup';
 else if(reservePending&&now>=7)posture='Holding reserves';

 for(const g of ours){
  g.focusTargetId=null;
  g.siegeHold=false;
  const role=cardRole(g);
  const nearestFoe=foes.slice().sort((a,b)=>distance(g,a)-distance(g,b)||byId(a,b))[0];
  if(!nearestFoe)continue;

  // Recovering units retreat briefly before breaking, then rejoin the line.
  if(g.fieldOrder==='fallback'){
   if((g.morale??75)>=52&&!foes.some(f=>distance(g,f)<11))g.fieldOrder='advance';
   continue;
  }
  if(!holdingWalls&&!g.isCommander&&(g.morale??75)<30&&(g.life??100)>18&&distance(g,nearestFoe)<15){
   g.fieldOrder='fallback';
   g.moveX=clamp(g.x,-56,56);
   g.moveZ=clamp(g.z+(g.homeDirection||-1)*14,-44,44);
   continue;
  }

  if(holdingWalls){
   if(role==='foot'){
    g.formationId=(g.kind==='pikemen'||g.kind==='spearmen')?'pike_square':'shield_wall';
    g.fieldOrder='brace';
   }else if(role==='ranged'){
    g.formationId='volley_line';
    g.fieldOrder='hold';
    const targets=foes.filter(foe=>crews.has(foe.id)&&distance(g,foe)<=(g.range||14));
    const siegeThreat=(targets.length?targets:foes).slice().sort((a,b)=>distance(g,a)-distance(g,b)||byId(a,b))[0];
    if(siegeThreat)g.focusTargetId=siegeThreat.id;
   }else{
    g.fieldOrder='hold';
   }
   continue;
  }

  if(siegeActive&&crews.size&&!crews.has(g.id)&&role==='mounted'){
   g.fieldOrder='hold';
   g.siegeHold=true;
   continue;
  }

  if(role==='foot'){
   if(threatenedArchers.length&&ranged.length){
    const a=ranged.slice().sort((x,y)=>distance(g,x)-distance(g,y))[0];
    const threat=threatenedArchers.slice().sort((x,y)=>distance(a,x)-distance(a,y))[0];
    const d=distance(a,threat)||1;
    const sx=clamp(a.x+(threat.x-a.x)/d*4.5,-58,58);
    const sz=clamp(a.z+(threat.z-a.z)/d*4.5,-42,42);
    g.formationId='pike_square';
    if(distance(g,{x:sx,z:sz})>3.5){g.fieldOrder='move';g.moveX=sx;g.moveZ=sz;}
    else g.fieldOrder='brace';
   }else if(incomingCav.some(c=>distance(g,c)<18)){
    g.formationId='pike_square';
    g.fieldOrder='brace';
   }else if(foeRng.length>=2&&distance(g,nearestFoe)>8){
    g.formationId='shield_wall';
    g.fieldOrder=posture==='Defensive regroup'?'hold':'advance';
   }else if(posture==='Defensive regroup'){
    g.formationId='shield_wall';
    g.fieldOrder=distance(g,nearestFoe)>6?'hold':'advance';
   }else{
    g.formationId=(g.kind==='pikemen'||g.kind==='spearmen')?'pike_square':'shield_wall';
    g.fieldOrder='advance';
   }
  }else if(role==='mounted'){
   if(exposedArchers.length){
    const tgt=exposedArchers.slice().sort((a,b)=>distance(g,a)-distance(g,b))[0];
    g.formationId=g.specialistId==='elephants'?'elephant_push':'cavalry_wedge';
    g.fieldOrder='charge';
    g.focusTargetId=tgt.id;
   }else if(engagedFoes.length){
    // Hammer & anvil: swing around to strike engaged enemy infantry on the flank.
    const tgt=engagedFoes.slice().sort((a,b)=>(a.life||100)-(b.life||100)||distance(g,a)-distance(g,b))[0];
    g.formationId=g.specialistId==='elephants'?'elephant_push':'flank';
    g.fieldOrder='charge';
    g.focusTargetId=tgt.id;
   }else{
    const nonPike=foes.filter(f=>f.formationId!=='pike_square'&&f.kind!=='pikemen').sort((a,b)=>distance(g,a)-distance(g,b))[0];
    g.formationId=g.specialistId==='elephants'?'elephant_push':'cavalry_wedge';
    g.fieldOrder='charge';
    if(nonPike)g.focusTargetId=nonPike.id;
   }
  }else{
   // Ranged units kite closing melee or fire concentrated volleys at high-value targets.
   const closeMelee=foes.filter(f=>cardRole(f)!=='ranged'&&distance(g,f)<11);
   if(closeMelee.length){
    g.formationId='skirmish';
    g.fieldOrder='advance';
   }else{
    g.formationId=g.specialistId==='longbow'?'longbow_line':'volley_line';
    g.fieldOrder=distance(g,nearestFoe)<=Math.max(12,g.range||14)?'hold':'advance';
    const highValue=foeFoot.filter(f=>distance(g,f)<=Math.max(16,(g.range||14)+2)).sort((a,b)=>(b.troopCount||0)-(a.troopCount||0))[0];
    if(highValue)g.focusTargetId=highValue.id;
   }
  }
 }
 state.enemyPosture=posture;
 return posture;
}
export function moveCard(g,p){
 g.x=p.x;g.z=p.z;g.lane=p.x<-12?0:p.x>12?2:1;
 for(const k of ['targetX','orderX','anchorX','moveX'])g[k]=p.x;
 for(const k of ['targetZ','orderZ','anchorZ','moveZ'])g[k]=p.z;
 g.homeDirection=Math.sign(p.z);g.facingX=0;g.facingZ=-g.homeDirection;g.facing=Math.atan2(0,g.facingZ);
 g.deploymentRevision=(g.deploymentRevision||0)+1;
}
export function arrangeCardArmy(groups,side,home,preset='balanced'){
 const cards=groups.filter(g=>g.side===side&&!g.routed),placed=[];
 for(const role of ['foot','mounted','ranged']){
  const set=cards.filter(g=>cardRole(g)===role).sort(byId);
  set.forEach((g,i)=>{
   const offset=(i-(set.length-1)/2)*12;
   let x=role==='mounted'?(i%2?1:-1)*(34-Math.floor(i/2)*10):offset,z=role==='foot'?14:role==='mounted'?25:36;
   if(preset==='defensive'){z=role==='foot'?25:36;x=role==='mounted'?(i%2?1:-1)*40:offset;}
   if(preset==='flanks'){x=role==='mounted'?(i%2?1:-1)*(34-Math.floor(i/2)*10):offset;z=role==='mounted'?14:z;}
   if(preset==='cavalry_assault'){x=role==='mounted'?(i%2?1:-1)*(24+Math.floor(i/2)*10):offset;z=role==='mounted'?14:role==='foot'?25:36;}
   if(preset==='ranged_cover'){z=role==='foot'?14:role==='ranged'?25:36;x=role==='ranged'?offset*0.85:x;}
   const desired={x:clamp(x,-54,54),z:z*home};
   const cell=freeDeploymentCell(placed,g,desired.x,desired.z,home)||deploymentCells(home).sort((a,b)=>distance(a,desired)-distance(b,desired)).find(p=>freeDeploymentCell(placed,g,p.x,p.z,home));
   if(cell){moveCard(g,cell);placed.push(g);}
  });
 }return placed.length===cards.length;
}
const soldiers=g=>g.routed?0:Math.max(0,g.troopCount*clamp(g.life/100,0,1));
export function fieldActiveCount(groups,side){return Math.round(groups.filter(g=>g.side===side&&!g.reserve&&!g.routed).reduce((n,g)=>n+soldiers(g),0));}
export function cardBattleOutcome(groups,elapsed,defenseMode=false,siege=null){
 const strength=side=>groups.filter(g=>g.side===side).reduce((n,g)=>n+soldiers(g),0);
 const a=strength('attacker'),b=strength('defender');
 const breached=!siege||siegeBreached(siege);
 const assaultSide=siege?.assaultSide||'attacker';
 const assaultAlive=assaultSide==='attacker'?a>0:b>0;
 const holdAlive=assaultSide==='attacker'?b>0:a>0;
 if(assaultAlive&&(holdAlive||!breached)&&elapsed<CARD_BATTLE_LIMIT)return null;
 const tie=Math.abs(a-b)<0.5;
 let victory=tie?!!defenseMode:a>b;
 let reason=tie?'deadlock':a<=0||b<=0?'field secured':'time limit';
 if(siege&&!breached){
  victory=assaultSide!=='attacker';
  reason=assaultAlive?'walls held':'assault repelled';
 }else if(siege&&breached&&!holdAlive&&assaultAlive){
  victory=assaultSide==='attacker';
  reason='fortress breached';
 }
 return siege?{victory,reason,attacker:a,defender:b,fortBreached:breached}:{victory,reason,attacker:a,defender:b};
}
export function cardCounter(g,e){
 const a=cardRole(g),b=cardRole(e);
 const gs=g.specialistId||g.kind||g.type,es=e.specialistId||e.kind||e.type;
 if((gs==='handgun'||gs==='crossbow')&&['guard','shieldmen','heavy_infantry'].includes(es))return 1.24;
 if(gs==='elephants'&&b==='foot'&&!(es==='pikes'||e.kind==='pikemen'||e.formationId==='pike_square'))return 1.22;
 if(a==='mounted'&&b==='ranged')return 1.32;
 if(a==='ranged'&&b==='foot')return 1.12;
 if(a==='foot'&&b==='mounted'&&(g.kind==='pikemen'||g.kind==='spearmen'||gs==='pikes'||e.formationId==='pike_square'||g.formationId==='pike_square'||g.fieldOrder==='brace'))return 1.42;
 return 1;
}
export function stepCardBattle(state,dt,terrainInfo=null){
 if(!Number.isFinite(dt)||dt<=0)return;
 state.fieldTime=(state.fieldTime||0)+dt;
 releaseCardReserves(state);
 state.effects=(state.effects||[]).filter(e=>(e.age+=dt)<e.duration);
 state.projectiles=(state.projectiles||[]).filter(p=>(p.t+=dt*2.3)<=1);
 const groups=state.groups.slice().sort(byId),live=groups.filter(g=>!g.reserve&&!g.routed&&g.life>0&&g.troopCount>0);
 const siege=state.siege||null,siegeActive=!!siege&&!siegeBreached(siege),assaultSide=siege?.assaultSide||'attacker';
 const engines=siege?(assaultSide==='attacker'?siege.attackerEngines:siege.defenderEngines):null;
 const crews=siegeActive?siegeCrews(live,assaultSide,engines):new Map();
 const snapshot=new Map(live.map(g=>[g.id,{x:g.x,z:g.z,life:g.life,fx:g.facingX,fz:g.facingZ}])),hits=new Map(),targetLoad=new Map();
 for(const g of groups){
  g.attackPulse=Math.max(0,(g.attackPulse||0)-dt);g.hitFlash=Math.max(0,(g.hitFlash||0)-dt);g.deployFlash=Math.max(0,(g.deployFlash||0)-dt);g.rallyBuffTimer=Math.max(0,(g.rallyBuffTimer||0)-dt);g.skirmishing=false;
  const forming=(g.reformTime||0)>0;
  if(forming)g.reformTime=Math.max(0,g.reformTime-dt);
  if(g.reserve){g.moving=false;g.status='reserve';continue;}
  if(g.routed){
   if(g.isCommander&&!g.commanderShockDone){
    g.commanderShockDone=true;
    for(const ally of groups){if(ally!==g&&ally.side===g.side&&!ally.routed&&distance(g,ally)<=22)ally.morale=clamp((ally.morale??75)-12,10,100);}
   }
   g.routAge=(g.routAge||0)+dt;g.moving=true;g.status='routing';g.statusFlags=['ROUT'];g.troops=0;const home=g.homeDirection||1;g.z=clamp(g.z+home*dt*5,-46,46);continue;
  }
  const enemies=live.filter(e=>e.side!==g.side),pos=snapshot.get(g.id);
  const corridorOpen=siegeCorridorBreached(siege,pos?.x??g.x);
  const structure=siegeActive&&g.side===assaultSide&&!corridorOpen&&!g.siegeHold?siegeTarget(siege,g):null;
  if(!pos||(!enemies.length&&!structure)){g.moving=false;continue;}
  const role=cardRole(g),form=g.formationId||'';
  const terrain=terrainInfo?.(g);
  g.terrainName=terrain?.name||state.terrainType||'plains';g.height=terrain?.height||0;
  const tired=clamp(g.fatigue||0,0,1);
  const reach=role==='ranged'?clamp(g.range||14,8,24):clamp(g.range||2.5,1.5,4),speed=clamp(g.speed||4,2.5,9)*clamp(terrain?.speed??1,.8,1.1)*(1-0.20*tired);
  const crew=crews.get(g.id);
  const individualPower=Number.isFinite(g.siegePower)?g.siegePower:0;
  const regSiegePower=(crew?.power||0)+individualPower;
  const isArtillery=crew?.artillery||individualPower>=20;
  // During an active siege before breach, assaulting regiments attack the gate/towers unless non-artillery archers have an enemy in range.
  const rangedEnemy=structure&&role==='ranged'&&!isArtillery?enemies.filter(e=>distance(pos,snapshot.get(e.id))<=reach).sort((a,b)=>distance(pos,snapshot.get(a.id))-distance(pos,snapshot.get(b.id))||byId(a,b))[0]||null:null;
  if(structure&&!rangedEnemy){
   const dx=structure.x-pos.x,dz=structure.z-pos.z,d=Math.hypot(dx,dz);
   const structReach=isArtillery?Math.max(18,clamp(g.range||14,10,22)):role==='ranged'?clamp(g.range||14,10,22):clamp(g.range||2.5,2.5,4.2);
   const step=Math.min(Math.max(0,d-structReach*.85),speed*dt);
   g.moving=step>0.01;g.vx=d?dx/d*step/dt:0;g.vz=d?dz/d*step/dt:0;
   if(d>0.01){g.facingX=dx/d;g.facingZ=dz/d;g.facing=Math.atan2(g.facingX,g.facingZ);}
   if(g.moving){g.x=clamp(pos.x+g.vx*dt,-64,64);g.z=clamp(pos.z+g.vz*dt,-16.5,46);g.distanceMoved=(g.distanceMoved||0)+step;}
   for(const ally of live){if(ally===g||ally.side!==g.side)continue;const a=snapshot.get(ally.id);let sx=pos.x-a.x,sz=pos.z-a.z,dist=Math.hypot(sx,sz);if(dist>=4.6)continue;if(dist<.001){sx=byId(g,ally)<0?-1:1;sz=0;dist=1;}const push=Math.min(.18,dt*(4.6-dist)*1.35);g.x=clamp(g.x+sx/dist*push,-64,64);g.z=clamp(g.z+sz/dist*push,-16.5,46);}
   g.targetX=structure.x;g.targetZ=structure.z;g.phase=(g.phase||0)+dt*(role==='mounted'?10:5);
   g.cooldown=Math.max(0,(g.cooldown||0)-dt);g.status=g.moving?'advancing':'besieging';
   g.statusFlags=['SIEGE'];
   if(d<=structReach&&g.cooldown<=1e-8){
    g.cooldown=role==='ranged'?1.15:.9;
    g.attackPulse=role==='ranged'?.45:.35;g.attackSerial=(g.attackSerial||0)+1;
    const quality=clamp((g.damage||10)/(g.type==='cavalry'?18:role==='ranged'?9:11),.65,1.65);
    const troopBattering=clamp(soldiers(g)*(role==='ranged'?.014:.044)*quality,.4,18);
    const structDmg=troopBattering+regSiegePower*.34;
    const destroyed=siegeDamage(siege,structure.id,structDmg);
    if(isArtillery||role==='ranged')state.projectiles.push({sx:pos.x,sz:pos.z,tx:structure.x,tz:structure.z,t:0,kind:isArtillery?'shot':'arrow'});
    state.effects.push({kind:'impact',x:structure.x,z:structure.z,age:0,duration:.35});
    if(destroyed){
     state.effects.push({kind:'breach',x:structure.x,z:structure.z,age:0,duration:1.2});
     if(siegeBreached(siege)){siege.breachedAt=state.fieldTime;for(const u of groups)u.cardTargetId=null;}
    }
   }
   continue;
  }
  if(!enemies.length){g.moving=false;continue;}
  const score=e=>distance(pos,snapshot.get(e.id))+(g.lane!==e.lane?3:0)+(role==='mounted'&&cardRole(e)==='ranged'?-7:0)+(role==='mounted'&&(e.formationId==='pike_square'||e.fieldOrder==='brace')?8:0)+(role==='ranged'&&e.formationId==='shield_wall'?5:0)-Math.min(4,(1-(e.life||0)/Math.max(1,e.initialLife||100))*4)+Math.min(14,Math.max(0,(targetLoad.get(e.id)||0)/Math.max(1,soldiers(e))-1)*5);
  // Evaluate each candidate once, retaining the stable ID tie-break from live.
  let best=null,bestScore=Infinity,old=null,oldScore=Infinity,contact=null,near=Infinity;
  for(const candidate of enemies){
   const cost=score(candidate);
   if(cost<bestScore){bestScore=cost;best=candidate}
   if(candidate.id===g.cardTargetId){old=candidate;oldScore=cost}
   if(g.attackMove||g.fieldOrder==='hold'||g.fieldOrder==='brace'){
    const gap=distance(pos,snapshot.get(candidate.id));
    if(gap<=reach&&gap<near){contact=candidate;near=gap}
   }
  }
  const fieldOrder=siegeActive&&g.side===assaultSide&&!g.siegeHold?null:g.fieldOrder;
  const focus=(!siegeActive||g.side!==assaultSide)&&enemies.find(enemy=>enemy.id===g.focusTargetId);
  const e=rangedEnemy||(g.attackMove&&contact?contact:focus)||contact||(old&&oldScore<=bestScore+4?old:best);
  if(!e)continue;
  g.cardTargetId=e.id;
  targetLoad.set(e.id,(targetLoad.get(e.id)||0)+soldiers(g));
  const target=snapshot.get(e.id),dx=target.x-pos.x,dz=target.z-pos.z,d=Math.hypot(dx,dz);
  const anchored=fieldOrder==='move'||fieldOrder==='fallback';
  const moveX=anchored?g.moveX-pos.x:dx,moveZ=anchored?g.moveZ-pos.z:dz;
  const moveDistance=Math.hypot(moveX,moveZ);
  const enemyTerrain=terrainInfo?.(e);
  const pace=(fieldOrder==='charge'||form==='flank'||form==='encirclement')&&role==='mounted'?speed*1.18:speed;
  const travel=anchored?moveDistance:Math.max(0,d-reach*.88);
  let step=(fieldOrder==='hold'||(fieldOrder==='move'&&g.attackMove&&contact))?0:(fieldOrder==='brace'?(d<=14?Math.min(travel,pace*dt*0.45):0):Math.min(travel,pace*dt)),moveDir=1;
  if(!anchored&&fieldOrder!=='hold'&&fieldOrder!=='brace'&&form==='skirmish'&&role==='ranged'&&cardRole(e)==='foot'&&d>0.01&&d<reach*.48){step=Math.min(reach*.48-d,speed*dt*.75);moveDir=-1;g.skirmishing=true;}
  g.moving=step>0.01;
  g.vx=moveDistance?moveDir*moveX/moveDistance*step/dt:0;
  g.vz=moveDistance?moveDir*moveZ/moveDistance*step/dt:0;
  if(anchored&&g.moving){g.facingX=moveX/moveDistance;g.facingZ=moveZ/moveDistance;}
  else if(d>0.01){g.facingX=dx/d;g.facingZ=dz/d;}
  if(g.moving||d>0.01)g.facing=Math.atan2(g.facingX,g.facingZ);
  
  const minZ=siegeActive&&g.side===assaultSide&&!siegeCorridorBreached(siege,pos.x)?-16.5:-46,maxZ=siegeActive&&g.side!==assaultSide?-20.5:46;
  if(g.moving){g.x=clamp(pos.x+g.vx*dt,-64,64);g.z=clamp(pos.z+g.vz*dt,minZ,maxZ);g.distanceMoved=(g.distanceMoved||0)+step;g.fatigue=clamp((g.fatigue||0)+dt*((form==='cavalry_wedge'||form==='flank')?0.024:0.012),0,1);}
  // Soft friendly separation keeps regiment bodies legible without blocking attacks.
  for(const ally of live){if(ally===g||ally.side!==g.side)continue;const a=snapshot.get(ally.id);let sx=pos.x-a.x,sz=pos.z-a.z,dist=Math.hypot(sx,sz);if(dist>=4.6)continue;if(dist<.001){sx=byId(g,ally)<0?-1:1;sz=0;dist=1;}const push=Math.min(.18,dt*(4.6-dist)*1.35);g.x=clamp(g.x+sx/dist*push,-64,64);g.z=clamp(g.z+sz/dist*push,minZ,maxZ);}
  // Resolve arrivals after physical movement. A route belongs to its regiment.
  if(anchored&&moveDistance<=step+.05){
   const next=g.waypoints?.shift();
   if(next){
    g.anchorX=g.moveX=next[0];g.anchorZ=g.moveZ=next[1];
    g.attackMove=!!g.waypointModes?.shift();
    if(!g.attackMove)g.focusTargetId=g.focusTarget=null;
   }else{
    g.fieldOrder=g.order=g.manualOrder||fieldOrder==='fallback'?'hold':'advance';
    g.attackMove=false;
    g.focusTargetId=g.focusTarget=null;
   }
  }
  g.targetX=anchored?g.moveX:target.x;g.targetZ=anchored?g.moveZ:target.z;g.phase=(g.phase||0)+dt*(role==='mounted'?10:5);
  g.cooldown=Math.max(0,(g.cooldown||0)-dt);g.status=g.skirmishing?'skirmishing':fieldOrder==='brace'?'braced':g.moving?'moving':'engaging';
  g.statusFlags=[];
  if(forming)g.statusFlags.push('FORMING');
  if(fieldOrder==='hold')g.statusFlags.push('HOLD');
  if(g.attackMove)g.statusFlags.push('SWEEP');
  if(fieldOrder==='fallback')g.statusFlags.push('FALL BACK');
  if(g.skirmishing)g.statusFlags.push('SKIRMISH');
  if(form==='shield_wall'||form==='pike_square'||fieldOrder==='brace')g.statusFlags.push('BRACED');
  if((form==='cavalry_wedge'||form==='elephant_push')&&!g.chargeSpent&&(g.distanceMoved||0)>=6)g.statusFlags.push('CHARGE');
  if(form==='ambush'&&terrain?.inForestCover)g.statusFlags.push('AMBUSH');
  if(siegeActive&&g.side!==assaultSide)g.statusFlags.push('GARRISON');
  if((g.rallyBuffTimer||0)>0)g.statusFlags.push('RALLIED');
  if(d>reach||g.cooldown>1e-8||fieldOrder==='fallback')continue;
  g.fatigue=clamp((g.fatigue||0)+0.018,0,1);
  g.cooldown=form==='longbow_line'?.95:form==='volley_line'?1.04:role==='ranged'?1.15:.85;
  g.attackPulse=role==='ranged'?.45:.3;g.attackSerial=(g.attackSerial||0)+1;
  const fatiguePenalty=(1-0.22*clamp(g.fatigue||0,0,1))*(forming?.68:1);
  const quality=clamp((g.damage||10)/(g.type==='cavalry'?15:role==='ranged'?10:11),.65,1.65)*fatiguePenalty,protection=clamp(e.armor||1,.75,1.65)*(1-0.12*clamp(e.fatigue||0,0,1));
  const rate=role==='ranged'?.037:role==='mounted'?.05:.046;
  const wallCover=siegeActive&&e.side!==assaultSide?.72:1;
  const cover=role==='ranged'?clamp((enemyTerrain?.rangedMitigation??1)*wallCover,.55,1):1;
  const highGround=(terrain?.height??0)-(enemyTerrain?.height??0)>.75?(form==='longbow_line'||form==='volley_line'?1.16:1.1):1;
  const chargeReady=(form==='cavalry_wedge'||form==='elephant_push')&&!g.chargeSpent&&(g.distanceMoved||0)>=6;
  // Facing comes from the start-of-tick snapshot. A defender engaged
  // by a second line cannot instantly face both attackers.
  const dot=d>.01&&Number.isFinite(target.fx)&&Number.isFinite(target.fz)?
   -(dx*target.fx+dz*target.fz)/d:1;
  const rear=role!=='ranged'&&dot<-.6&&e.formationId!=='pike_square';
  const flanking=rear||(role!=='ranged'&&dot<.25&&e.formationId!=='pike_square')||
   ((form==='flank'||form==='encirclement')&&(targetLoad.get(e.id)||0)>soldiers(g)*1.05);
  const rangedPinPenalty=role==='ranged'&&cardRole(e)!=='ranged'&&d<=4?0.78:1;
  const exposedRangedBonus=role!=='ranged'&&cardRole(e)==='ranged'&&d<=4?1.15:1;
  const offMult=(chargeReady?(form==='elephant_push'?1.36:1.28):1)*(rear?1.35:flanking?(form==='encirclement'?1.26:1.2):1)*(form==='ambush'&&terrain?.inForestCover?1.24:1)*(form==='longbow_line'&&cardRole(e)==='foot'?1.1:1)*rangedPinPenalty*exposedRangedBonus*(1+clamp(g.commanderMartial||0,0,25)*.015);
  const defForm=e.formationId||'';
  const defBraced=e.fieldOrder==='brace';
  const defMult=(defForm==='shield_wall'&&role==='ranged'?.78:defBraced&&role==='ranged'?.84:1)*((defForm==='skirmish'||defForm==='loose')&&role==='ranged'?.75:1)*(defForm==='ambush'&&enemyTerrain?.inForestCover?.84:1)*(defBraced&&role!=='ranged'?.88:1);
  const moraleMult=(chargeReady?1.45:1)*(rear?1.55:flanking?1.3:1)*(defForm==='shield_wall'||defForm==='deep'||defBraced?.82:1);
  if(chargeReady){
   g.chargeSpent=true;
   if(role==='mounted')recordStrike(state,g.side,'cavalryCharges');
  }
  if(flanking)recordStrike(state,g.side,'flankStrikes');
  if(role==='ranged'){
   recordStrike(state,g.side,'volleyHits');
   if(highGround>1)recordStrike(state,g.side,'highGroundShots');
  }
  if(flanking)g.statusFlags.push(rear?'REAR':'FLANK');
  const moraleSwing=0.88+0.24*clamp((g.morale??75)/100,0.2,1);
  let battleVar=1;
  if(Number.isFinite(state.battleSeed)){
   const h=Math.imul((state.battleSeed|0)^Math.round((state.fieldTime||0)*10)^g.id.length,1664525)+1013904223;
   const u=((h>>>0)%1000)/1000;
   battleVar=0.86+u*0.28;
  }
  const loss=soldiers(g)*rate*quality*cardCounter(g,e)*cover*highGround*offMult*defMult*moraleSwing*battleVar/protection;
  const prev=hits.get(e)||{loss:0,morale:0};
  hits.set(e,{loss:prev.loss+loss,morale:prev.morale+loss*moraleMult});
  if((defForm==='pike_square'||defBraced)&&role==='mounted'){
   recordStrike(state,e.side,'bracedCounters');
   const selfPrev=hits.get(g)||{loss:0,morale:0};
   hits.set(g,{loss:selfPrev.loss+loss*.16,morale:selfPrev.morale+loss*.24});
  }
  if(role==='ranged')state.projectiles.push({sx:pos.x,sz:pos.z,tx:target.x,tz:target.z,t:0,kind:'arrow'});
  else state.effects.push({kind:'impact',x:target.x,z:target.z,age:0,duration:.32});
 }
 for(const [g,impact] of hits){const pct=100*impact.loss/Math.max(1,g.troopCount),mPct=100*impact.morale/Math.max(1,g.troopCount);const guard=1+clamp(g.commanderMartial||0,0,25)*.012;const rallyGuard=(g.rallyBuffTimer||0)>0?.6:1;g.life=clamp(g.life-pct,0,100);g.morale=clamp((g.morale??75)-mPct*.55*rallyGuard/guard,0,100);g.hitFlash=.18;}
 for(const g of live){
  if(g.life<=8||soldiers(g)<.5||(g.life<=35&&g.morale<=10)){g.routed=true;g.routAge=0;g.moving=true;g.attackPulse=0;g.status='routing';g.statusFlags=['ROUT'];g.troops=0;state.effects.push({kind:'rout',x:g.x,z:g.z,age:0,duration:.6});}
  else g.troops=Math.round(soldiers(g));
 }
 if(state.effects.length>64)state.effects.splice(0,state.effects.length-64);
 if(state.projectiles.length>128)state.projectiles.splice(0,state.projectiles.length-128);
}
