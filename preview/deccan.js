import {readCampaignSeed} from '../src/campaign-seed.js';
import {removePoliticalCharacter} from '../src/dynastic-politics.js';
import {advanceReign} from '../src/living-reign.js';
import {pledgeView} from '../src/estate-pledges.js';
import {conflictAction,ACTIVE_FACTION_STATUSES} from '../src/political-conflict.js';
import {personalOpinion} from '../src/chronicle-systems.js';
import world from '../data/world.json';
import {createGame,advanceMonth,snapshot,restoreGame,recruit,recruitmentQuote,startMarch,concludeBattle,armySize} from '../src/simulation.js';
import {deccanPanel,deccanOrder} from '../src/deccan.js';
import {innerCourtAction,reignPanel} from '../src/living-reign.js';
import {homeCapital} from '../src/hometown.js';
import {createBattleContract,resolveContractBattle} from '../src/battle-contract.js';

const el=id=>document.getElementById(id);
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const start=(realm='vijayanagara')=>createGame(structuredClone(world),realm,readCampaignSeed(el('campaign-seed')));
let g=start(),quotes={},battle=null,notes=[],selected=null;
const local=()=>selected&&g.provinces[selected]?.owner===g.player?selected:homeCapital(g,world);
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
function successionStart(){
 const next=start('ottomans');
 const old=next.livingReign.ruler;
 innerCourtAction(next,'guard','',old);
 for(let i=0;i<12;i++)advanceMonth(next,world);
 const sign=pledgeView(next,next.livingReign)?.choices[0]?.[0];
 if(!sign||!innerCourtAction(next,sign,'',old).ok)return next;
 removePoliticalCharacter(next,world,old);
 advanceReign(next);
 return next;
}
function politics(){
 const c=g.politics.realms[g.player],people=g.politics.people;
 const ruler=people[c.ruler],heir=people[c.heir];
 const lords=Object.entries(g.politics.holdings).filter(([,h])=>h.realm===g.player&&people[h.lord]?.alive);
 const factions=Object.values(g.conflict.factions).filter(x=>x.realm===g.player&&ACTIVE_FACTION_STATUSES.includes(x.status));
 const names=lords.map(([id,h])=>'<p>'+esc(people[h.lord].name)+' · '+esc(meta(id)?.name||id)+'<br> Loyalty '+Math.round(h.loyalty)+' · Their opinion '+personalOpinion(g,h.lord,c.ruler)+' · Yours '+personalOpinion(g,c.ruler,h.lord)+'</p>').join('');
 const verdict={claimant:'Install the claimant',liberty:'Reduce crown authority',independence:'Release rebel territory',council:'Make council votes binding',religious:'Adopt pluralism'};
 return '<h4>Line of succession</h4><p>'+esc(ruler?.name)+' · '+ruler?.age+' years · '+Math.round(g.factions[g.player].legitimacy)+' legitimacy<br>Heir · '+esc(heir?.name||'Undecided')+(heir?' · '+heir.age+' years':'')+'</p>'+
  factions.map(x=>{
   const action=(kind,label)=>button('faction:'+x.id+':'+kind,label);
   return '<h4>'+esc(x.kind)+' faction · '+esc(x.status)+'</h4><p>'+esc(people[x.leader]?.name||'Local leaders')+' · pressure '+Math.round(x.pressure)+'%'+(x.claimant?' · backs '+esc(people[x.claimant]?.name):'')+'</p>'+
   (x.status==='civil war'?action('mobilize','Mobilize · 150 gold'):action('negotiate','Negotiate · 150 gold, pressure −30')+
   (x.status==='ultimatum'?action('refuse','Refuse and enter civil war'):''))+
   action('accept',verdict[x.kind]||'Concede demands');
  }).join('')+'<details><summary>Landed families · '+lords.length+'</summary>'+names+'</details>';
}
function draw(message=''){
 const f=g.factions[g.player],id=local(),p=g.provinces[id];
 el('realm').textContent=f.name;
 el('guide').textContent=!homeCapital(g,world)?'Your capital is unavailable. Recover control to resume the project, or start a new reign.':g.player==='vijayanagara'?'Choose a minister, complete a capital project and settle the petition. Battles use formation orders.':'Open the inner court, choose your first oath and watch estate loyalty. The next ruler inherits your promises.';
 const army=Object.values(g.armies).filter(a=>a.owner===g.player&&a.province===id).reduce((n,a)=>n+armySize(a),0);
 el('stats').textContent=['Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[g.month]+' '+g.year,Math.floor(f.treasury)+' gold',Math.floor(f.food)+' food',army+' stationed','Seed '+(g.campaignSeed??'legacy')].join('   ·   ');
 el('note').textContent=message;
 el('advance').disabled=!!battle;
 el('court').inert=!!battle;
 const open=el('court').querySelector?.('#petitions')?.open || !!g.estatePledges?.[g.player]?.active || g.player!=='vijayanagara';
 el('court').innerHTML=politics()+deccanPanel(g,world,esc).replace(/<details><summary>How to fight[\s\S]*?<\/details>/,'')+
 '<details id="petitions" '+(open?'open':'')+'><summary>Inner court and petitions</summary>'+reignPanel(g,esc)+'</details>';
 if(battle){
  const b=battle;
  el('army').innerHTML='<h3>'+esc(meta(b.to).name)+'</h3><p>'+b.attackTroops+' against '+(b.defenseTroops+b.defenseGarrison)+' · '+esc(meta(b.to).terrain)+'</p><p>Scouts report a '+b.formation.replaceAll('_',' ')+'. Shield walls counter cavalry, skirmishers counter shields, cavalry counters skirmishers. Choose a formation to resolve the battle.</p>'+
   ['shield_wall','skirmish_screen','cavalry_wedge','cancel'].map(x=>button(x,x.replaceAll('_',' '))).join('');
 }else if(p){
  const home=g.hometown?.realms[g.player];
  const seats=world.provinces.filter(v=>g.provinces[v.id]?.owner===g.player);
  el('army').innerHTML=(seats.length>1?'<details><summary>Choose province · '+seats.length+'</summary>'+seats.map(v=>button('seat-'+v.id,v.name,v.id===id)).join('')+'</details>':'')+'<h3>'+esc(meta(id).name)+'</h3><p>Unrest '+Math.round(p.unrest)+'%'+(home?' · '+home.queue.length+' projects queued':'')+'</p>'+
  ['infantry','archers','cavalry'].map(type=>{
   const q=quotes[type]=recruitmentQuote(g,id,type);
   return button(type,type+' · '+(q.available?q.count+' for '+q.cost+' gold + '+q.foodCost+' food':q.reason),!q.available);
  }).join('')+'<h4>Border marches</h4><p>Choose a neighbouring province to inspect the opposing force. Friendly marches move immediately.</p>'+
  meta(id).neighbors.map(to=>button('march-'+to,meta(to).name+' · '+g.factions[g.provinces[to].owner].name,!army)).join('')+
  '<h4>Field armies</h4>'+Object.values(g.armies).filter(a=>a.owner===g.player&&a.province!==id&&meta(a.province)?.neighbors.includes(id)).map(a=>button('recall-'+a.province,'Return from '+meta(a.province).name)).join('');
  }else{
  const seats=world.provinces.filter(v=>g.provinces[v.id]?.owner===g.player);
  el('army').innerHTML='<p>The capital has fallen.</p>'+(seats.length?'<h4>Remaining provinces</h4>'+seats.map(v=>button('seat-'+v.id,v.name)).join(''):'<p>No provinces remain. Choose New reign or load a save.</p>');
 }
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
 }else if(k?.startsWith('seat-'))selected=k.slice(5);
 else if(k?.startsWith('faction:')){
  const [,fid,kind]=k.split(':');
  if(['accept','refuse'].includes(kind)&&!confirm('Confirm this faction decision?'))return;
  msg=conflictAction(g,world,kind,fid).msg;
  advanceReign(g);
 }else if(action==='deccan')msg=deccanOrder(g,world,type).msg;
 else if(action==='inner-court')msg=innerCourtAction(g,type,id,ruler).msg;
 else if(k==='advance')advanceMonth(g,world);
 else if(k==='save'||k==='load'){
  try{
   if(k==='save'){localStorage.setItem('reign-deccan-v1',snapshot(g));msg='Saved on this device.';}
   else {const raw=localStorage.getItem('reign-deccan-v1');if(raw){g=restoreGame(raw,world);selected=null;}msg=raw?'Save restored.':'No local save yet.';}
  }catch{msg='Local storage unavailable or full.';}
 }else if(k==='restart'){if(el('campaign-seed').value.trim()&&readCampaignSeed(el('campaign-seed'))===null)return;if(!confirm('Replace the current campaign? Save first to keep it.'))return;const pick=el('choice').value;g=pick==='accession'?successionStart():start(pick);notes=[];selected=null;quotes={};}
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
