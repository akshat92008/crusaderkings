import world from '../data/world.json';
import {createGame,advanceMonth,snapshot,restoreGame,recruit,recruitmentQuote,startMarch,concludeBattle,armySize} from '../src/simulation.js';
import {deccanPanel,deccanOrder} from '../src/deccan.js';
import {innerCourtAction,reignPanel} from '../src/living-reign.js';
import {homeCapital} from '../src/hometown.js';
import {createBattleContract,resolveContractBattle} from '../src/battle-contract.js';

const el=id=>document.getElementById(id);
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const start=()=>{const g=createGame(structuredClone(world),'vijayanagara');g.courtSeed=crypto.getRandomValues(new Uint32Array(1))[0];return g;};
let g=start(),quotes={},battle=null,notes=[];
const local=()=>homeCapital(g,world);
const meta=id=>world.provinces.find(p=>p.id===id);
const troops=(ids,extra=0)=>{
 const group={infantry:extra,archers:0,cavalry:0,morale:75,id:ids[0]};
 for(const id of ids)for(const k of ['infantry','archers','cavalry'])group[k]+=g.armies[id]?.[k]||0;
 group.morale=g.armies[ids[0]]?.morale??75;
 return group;
};
function resolve(formation){
 const b=battle;
 const contract=createBattleContract(g,{attackerRealm:g.player,defenderRealm:b.enemy,provinceId:b.to,
  attackerArmy:troops(b.playerArmies),defenderArmy:troops(b.enemyArmies,b.defenseGarrison),
  terrain:meta(b.to).terrain,attackerFormation:formation,defenderFormation:b.formation});
 const report=resolveContractBattle(contract,g.seed+g.turn*31);
 const out=concludeBattle(g,b,{fieldBattle:true,victory:report.victory,attackerRemaining:report.attackerRemaining,enemyRemaining:report.defenderRemaining},world);
 battle=null;
 return out.ok?(report.victory?'Victory':'Defeat')+' at '+meta(b.to).name+' · '+Math.round(100*report.attackerRemaining)+'% strength remaining.':out.msg;
}
const button=(id,label,disabled=false)=>'<button data-order="'+esc(id)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
function draw(message=''){
 const f=g.factions[g.player],id=local(),p=g.provinces[id];
 const army=Object.values(g.armies).filter(a=>a.owner===g.player&&a.province===id).reduce((n,a)=>n+armySize(a),0);
 el('stats').textContent=['Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[g.month]+' '+g.year,Math.floor(f.treasury)+' gold',Math.floor(f.food)+' food',army+' at home'].join('   ·   ');
 el('note').textContent=message;
 el('advance').disabled=!!battle;
 el('court').inert=!!battle;
 el('court').innerHTML=deccanPanel(g,world,esc).replace(/<details><summary>How to fight[\s\S]*?<\/details>/,'')+
 '<details><summary>Inner court and petitions</summary>'+reignPanel(g,esc)+'</details>';
 if(battle){
  const b=battle;
  el('army').innerHTML='<h3>'+esc(meta(b.to).name)+'</h3><p>'+b.attackTroops+' against '+(b.defenseTroops+b.defenseGarrison)+' · '+esc(meta(b.to).terrain)+'</p><p>Scouts report a '+b.formation.replaceAll('_',' ')+'. Shield walls counter cavalry, skirmishers counter shields, cavalry counters skirmishers. Choose a formation to resolve the battle.</p>'+
   ['shield_wall','skirmish_screen','cavalry_wedge','cancel'].map(x=>button(x,x.replaceAll('_',' '))).join('');
 }else if(p){
  const home=g.hometown?.realms[g.player];
  el('army').innerHTML='<h3>'+esc(meta(id).name)+'</h3><p>Unrest '+Math.round(p.unrest)+'%'+(home?' · '+home.queue.length+' projects queued':'')+'</p>'+
  ['infantry','archers','cavalry'].map(type=>{
   const q=quotes[type]=recruitmentQuote(g,id,type);
   return button(type,type+' · '+(q.available?q.count+' for '+q.cost+' gold + '+q.foodCost+' food':q.reason),!q.available);
  }).join('')+'<h4>Border marches</h4><p>Choose a neighbouring province to inspect the opposing force. Friendly marches move immediately.</p>'+
  meta(id).neighbors.map(to=>button('march-'+to,meta(to).name+' · '+g.factions[g.provinces[to].owner].name,!army)).join('')+
  '<h4>Field armies</h4>'+Object.values(g.armies).filter(a=>a.owner===g.player&&a.province!==id&&meta(a.province)?.neighbors.includes(id)).map(a=>button('recall-'+a.province,'Return from '+meta(a.province).name)).join('');
 }else el('army').textContent='The capital has fallen.';
 el('ledger').innerHTML=g.log.slice(0,6).map(x=>'<p>'+esc(x.text)+'</p>').join('');
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');
 if(!btn||btn.disabled||!btn.isConnected)return;
 const {order:k,action,type,id,ruler}=btn.dataset;
 let msg='';
 if(k==='export'){
  const feedback=prompt('What was confusing? Which decision mattered most? Would you play again?');
  if(feedback===null)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,turn:g.turn,feedback,notes},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='Deccan-feedback.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
 }
 if(battle){
  if(k==='cancel')battle=null;
  else if(['shield_wall','skirmish_screen','cavalry_wedge'].includes(k))msg=resolve(k);
  else return;
 }else if(action==='deccan')msg=deccanOrder(g,world,type).msg;
 else if(action==='inner-court')msg=innerCourtAction(g,type,id,ruler).msg;
 else if(k==='advance')advanceMonth(g,world);
 else if(k==='save'||k==='load'){
  try{
   if(k==='save'){localStorage.setItem('reign-deccan-v1',snapshot(g));msg='Saved on this device.';}
   else {const raw=localStorage.getItem('reign-deccan-v1');if(raw)g=restoreGame(raw,world);msg=raw?'Save restored.':'No local save yet.';}
  }catch{msg='Local storage unavailable or full.';}
 }else if(k==='restart'){if(!confirm('Start a fresh reign?'))return;g=start();notes=[];}
 else if(Object.hasOwn(quotes,k))msg=recruit(g,local(),k,quotes[k]).msg;
 else if(k?.startsWith('march-')||k?.startsWith('recall-')){
  const r=k.startsWith('march-')?startMarch(g,world,local(),k.slice(6)):startMarch(g,world,k.slice(7),local());
  if(r.type==='battle'){battle=r;r.formation=['shield_wall','skirmish_screen','cavalry_wedge'][(g.turn+r.defenseTroops)%3];}
  else msg=r.msg;
 }else return;
 notes.push([g.turn,k||type,msg]);if(notes.length>250)notes.shift();
 draw(msg);
});
draw();
