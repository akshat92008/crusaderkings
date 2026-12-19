import {armyOutliner,successionWarningSummary} from './campaign-hud.js';
import {realmWarContext} from './campaign-context.js';
import {activePlots,PLOTS} from './intrigue-systems.js';
const keys={character:'characters',province:'provinces'};
function ids(g,kind){return Array.isArray(g.uiPins?.[keys[kind]])?g.uiPins[keys[kind]]:[];}
export function pinned(g,kind,id){return ids(g,kind).includes(id);}
export function toggleCampaignPin(g,kind,id){const key=keys[kind];if(!['character','province'].includes(kind)||typeof id!=='string'||!(kind==='character'?g.politics?.people?.[id]:g.provinces?.[id]))return {ok:false,msg:'This item cannot be pinned.'};const current=ids(g,kind);const remove=current.includes(id);if(!remove&&current.length>=20)return {ok:false,msg:'Remove a pin before adding another (limit 20 per category).'};g.uiPins={characters:ids(g,'character'),provinces:ids(g,'province'),[key]:remove?current.filter(x=>x!==id):[...current,id]};return {ok:true,msg:remove?'Removed from outliner.':'Pinned to outliner.'};}
export function campaignOutliner(g,world){const names=new Map((world.provinces||[]).map(p=>[p.id,p.name||p.id]));const armies=armyOutliner(g).map(a=>({...a,label:names.get(a.province)||a.province}));const characters=[...new Set(ids(g,'character'))].map(id=>g.politics?.people?.[id]).filter(Boolean).map(p=>({id:p.id,name:p.name,detail:(p.alive?'Living':'Deceased')+' · '+(g.factions[p.realm]?.name||p.realm)}));const provinces=[...new Set(ids(g,'province'))].filter(id=>g.provinces?.[id]).map(id=>({id,name:names.get(id)||id,detail:g.factions[g.provinces[id].owner]?.name||'Independent'}));const wars=realmWarContext(g).map(w=>({id:w.id,name:g.factions[w.opponent]?.name||w.opponent,score:w.ourScore||0}));const warning=successionWarningSummary(g);const successionWarnings=warning?[warning]:[];const sieges=Object.values(g.deepSystems?.sieges||{})
 .filter(s=>s.status==='active'&&[s.attacker,s.defender].includes(g.player))
 .map(s=>({id:s.provinceId,name:names.get(s.provinceId)||s.provinceId,detail:(s.defender===g.player?'Defending':'Besieging')+' · '+Math.round(s.progress)+'% · '+s.garrison+' garrison'}));
 const works=Object.values(g.deepSystems?.greatWorks||{})
 .filter(w=>w.status==='constructing'&&g.provinces?.[w.provinceId]?.owner===g.player)
 .map(w=>({id:w.provinceId,name:w.name,detail:(names.get(w.provinceId)||w.provinceId)+' · Stage '+w.stage+' of '+w.maxStage}));
 const plots=activePlots(g,g.player).map(p=>({id:p.target,name:PLOTS[p.kind]?.name||p.kind,detail:(g.politics?.people?.[p.target]?.name||p.target)+' · '+Math.max(0,p.due-g.turn)+' months'}));
 return {armies,characters,provinces,wars,sieges,works,plots,successionWarnings,count:armies.length+characters.length+provinces.length+wars.length+sieges.length+works.length+plots.length};}
export function renderPinButton(g,kind,id,esc){const on=pinned(g,kind,id);return '<button class="rowbtn pin-button" data-action="pin" data-type="'+esc(kind)+'" data-id="'+esc(id)+'" aria-pressed="'+on+'">'+(on?'★ Unpin from outliner':'☆ Pin to outliner')+'</button>';}
export function renderCampaignOutliner(o,esc){const section=(title,items,empty)=>'<section class="outliner-group"><h4>'+title+'</h4>'+(items.join('')||'<p class="smallnote">'+empty+'</p>')+'</section>';const row=(attr,id,name,detail)=>'<button class="outliner-row" '+attr+'="'+esc(id)+'"><b>'+esc(name)+'</b><small>'+esc(detail)+'</small></button>';const warnings=(o.successionWarnings||[]).length?section('Succession alerts',o.successionWarnings.map(w=>'<button class="outliner-row" data-priority-tab="dynasty"><b>⚠ '+esc(w.label)+'</b><small>'+esc(w.detail)+'</small></button>'),''):'';const extra=(title,items,attr)=>items?.length?section(title,items.map(p=>row(attr,p.id,p.name,p.detail)),''):'';
 return warnings+extra('Sieges',o.sieges,'data-province-link')+extra('Great works',o.works,'data-province-link')+extra('Schemes',o.plots,'data-character')+section('Armies',o.armies.map(a=>row('data-province-link',a.province,a.troops+' troops',a.label+(a.embarked?' · at sea':a.unassigned?' · commander needed':''))),'No armies raised.')+section('Wars',o.wars.map(w=>'<button class="outliner-row" data-priority-tab="political" data-section-link="WARS AND PEACE"><b>'+esc(w.name)+'</b><small>War score '+esc(w.score)+'</small></button>'),'No active wars.')+section('Pinned characters',o.characters.map(p=>row('data-character',p.id,p.name,p.detail)),'Pin a character from their profile.')+section('Pinned provinces',o.provinces.map(p=>row('data-province-link',p.id,p.name,p.detail)),'Pin a province from its inspector.');}

const dockKey='reign1450.outliner.v2';
export function refreshOutliner(container,html){
 let saved={};
 try {saved=JSON.parse(localStorage.getItem(dockKey))||{};} catch {}
 const scroll=container.scrollTop;
 const active=document.activeElement;
 const focus=container.contains(active)?active?.dataset?.sectionName:null;
 if(container.dataset.initialized&&container._rendered===html)return;
 container.innerHTML=html;
 container._rendered=html;
 container.dataset.initialized='1';
 for(const section of container.querySelectorAll('.outliner-group')){
  const title=section.querySelector('h4'),name=title.textContent;
  const details=document.createElement('details'),summary=document.createElement('summary');
  details.className='outliner-group';
  details.open=saved[name]!==false;
  summary.dataset.sectionName=name;
  summary.textContent=name+'  ·  '+section.querySelectorAll('button').length;
  title.remove();
  details.append(summary,...section.childNodes);
  section.replaceWith(details);
  if(focus===name)summary.focus({preventScroll:true});
  details.addEventListener('toggle',()=>{
   if(!details.isConnected)return;
   try {
    const next=JSON.parse(localStorage.getItem(dockKey))||{};
    next[name]=details.open;
    localStorage.setItem(dockKey,JSON.stringify(next));
   } catch {}
  });
 }
 container.scrollTop=scroll;
}

export function groupPriorities(priorities){
 const groups=new Map();
 for(const p of priorities){
  const key=[p.tab,p.level,p.label].join('|');
  if(!groups.has(key))groups.set(key,{...p,key,count:0,details:new Set()});
  const group=groups.get(key);
  group.count++;
  if(p.detail)group.details.add(p.detail);
 }
 const rank={urgent:0,attention:1};
 return [...groups.values()].sort((a,b)=>(rank[a.level]??2)-(rank[b.level]??2))
  .map(p=>({...p,label:p.label+(p.count>1?' ×'+p.count:''),detail:[...p.details].join(' · ')}));
}
