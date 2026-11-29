import {decorateHometownPanel} from './ui/illustrated-panels.js';
import {provinceArt} from './ui/asset-registry.js';
import {assetImage} from './game-art.js';
import {technologyName,EFFECT_TEXT} from './hometown-technologies.js';
import {landscape,townAdornment,ambientTown} from './hometown-scene.js';
import {recruit,recruitmentQuote,empireStats} from './simulation.js';
import {HOME_BUILDINGS,HOME_RESEARCH,TOWN_NAMES,TOWN_STAGE_NOTES,WORKFORCE_ROLES,workforceProfile,assignWorker,hometownModifiers,homeRealm,homeCapital,homeLevel,homeQuote,homeProduction,productionBreakdown,homeMilitaryUnlocked,homeMilitaryRequirement,queueHome,bulkHome,bulkHomePreview,cancelHome,placeHome,moveHome,homePositions,openHometown,homeBuyMaterial,homeEngineQuote,homeFarmProfile,homeProvinceMaterials,homeBuildingBenefit,townVisualTier,stewardAdvice,capitalNotables,recruitCapitalNotable,capitalSiegeReadiness,repairCapitalBuilding,dismissGenerationBanner} from './hometown.js';
import {townArt,hydrateTownArt,buildingComplex} from './hometown-art.js';
import {REGIMENTS,ENGINES,regimentOptions,militaryAction} from './military-systems.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Math.floor(x||0).toLocaleString(),money=p=>Object.entries(p||{}).map(([k,v])=>num(v)+' '+k).join(' · ');
const signed=(v,dec=0)=>{const n=Number(v||0);return (n>=0?'+':'')+(dec>0?n.toFixed(dec):Math.round(n).toLocaleString());};
const openSections=new Set();
let page='town',selected='town',province='',group='all',query='',bulkKey='farm',zoom='fit',htMode='inspect',buildGroup='all',ledgerOpen=false;
function button(label,action,key='',id='',disabled=false){return '<button type="button" class="ht-button" data-ht="'+esc(action)+'" data-key="'+esc(key)+'" data-id="'+esc(id)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';}
function project(g,world,type,key,provinceId){
 const quote=homeQuote(g,world,type,key,provinceId);
 const action=type==='research'?`Research ${quote.name}`:quote.target===1?'Build':`Upgrade to level ${quote.target}`;
 if(!quote.price)return `<p class="ht-note">${esc(quote.msg)}</p>`;
 const h=homeRealm(g),f=g.factions[g.player];
 const owned={gold:f?.treasury||0,food:f?.food||0,wood:h?.stock?.wood||0,stone:h?.stock?.stone||0,iron:h?.stock?.iron||0};
 const costPills=Object.entries(quote.price).filter(([,v])=>v>0).map(([k,v])=>{
  const ok=(owned[k]||0)>=v;
  return `<span class="ht-cost-chip ${ok?'ok':'short'}">${ok?'✓ ':'✕ '}${num(v)} ${esc(k)}</span>`;
 }).join('');
 let comparison='';
 if(type==='building'){
  const level=homeLevel(g,provinceId,key),d=HOME_BUILDINGS[key];
  const province=g.provinces[provinceId];
  const next={
   ...g,
   provinces:{...g.provinces,[provinceId]:{...province,buildings:{...province.buildings,[key]:quote.target}}},
   hometown:{...g.hometown,buildings:{...g.hometown.buildings,[provinceId]:{...g.hometown.buildings?.[provinceId],[key]:quote.target}}}
  };
  const current=homeBuildingBenefit(g,provinceId,key);
  const future=homeBuildingBenefit(next,provinceId,key);
  const art=d?buildingComplex(key,artName(d),level,false):'';
  const artNext=d?buildingComplex(key,artName(d),quote.target,false):'';
  comparison=`<div class="ht-project-levels"><span>${art}<span>Now <b>${level||'Unbuilt'}</b></span></span><span aria-hidden="true">→</span><span>${artNext}<span>After <b>Lv ${quote.target}</b></span></span></div>`;
  if(current!==future)comparison+=`<p class="ht-note"><b>After upgrade:</b> ${esc(future)}</p>`;
 }
 return `${comparison}<div class="ht-cost-row">${costPills}<span class="ht-cost-chip time">${quote.months} mo</span></div>${quote.ok?'':`<p class="ht-note ht-project-shortage">${esc(quote.msg)}</p>`}${button(action,'queue',type+'|'+key,provinceId,!quote.ok)}`;
}
function artName(d){return d.id==='goldmine'?'goldmine':d.art;}
function stageBadgeText(bd){const th=bd.townHall;const tier=townVisualTier(th.level);if(!th.nextLevel)return tier.name+' · Imperial Seat Complete (10/10)';const u=th.nextUnlocks.map(x=>x.name);return tier.name+' ('+th.level+'/10) · Next: '+th.nextName+(u.length?' (unlocks '+u.slice(0,2).join(', ')+(u.length>2?' +'+(u.length-2):'')+')':'');}
function levelPreview(h){const pips='<div class="ht-stage-progress"><span class="ht-stage-pill">Stage '+h.level+'/10</span><div class="ht-stage-pips" aria-label="Town Hall stage '+h.level+' of 10">'+Array.from({length:10},(_,i)=>'<i class="'+(i<h.level?'done':i===h.level?'next':'')+'"></i>').join('')+'</div></div>';if(h.level>=10)return pips+'<p class="ht-note">All Town Hall stages unlocked.</p>';const next=h.level+1;const unlocked=Object.values(HOME_BUILDINGS).filter(b=>b.unlock===next).map(b=>b.name);return pips+'<p class="ht-note">Next stage: '+esc(TOWN_NAMES[next-1])+' · '+(unlocked.length?'Unlocks '+esc(unlocked.join(', ')):'Raises building and research level limits')+' · '+Math.min(4,1+Math.floor(next/3))+' construction slots.</p>';}
function workerImpactPill(roleId,mult){const map={farmers:['Food',mult.food],woodcutters:['Timber',mult.wood],miners:['Ore/Stone',mult.iron],builders:['Build',mult.build],merchants:['Trade',mult.trade],scholars:['Knowledge',mult.knowledge],soldiers:['Levy',mult.recruit]};const [lbl,val]=map[roleId]||['Output',1];const cls=val>1.02?'pos':val<0.98?'neg':'neutral';return '<span class="ht-work-pill '+cls+'">'+lbl+' ×'+val.toFixed(2)+'</span>';}
function ledgerBar(bd){
 const wf=bd.workforce,m=wf.mult;
 const wfSummary=wf.manual?'Manual ('+Object.entries({Food:m.food,Wood:m.wood,Ore:m.iron,Trade:m.trade,Know:m.knowledge}).filter(([,v])=>Math.abs(v-1)>=0.03).map(([k,v])=>k+' ×'+v.toFixed(2)).join(' · ')||'Balanced)':('Auto · '+wf.total+' hands');
 const row=(lbl,val,cls='')=>'<div class="ht-chain-row"><span>'+lbl+'</span><b class="'+cls+'">'+val+'</b></div>';
 const foodLocalDetail=['well','mill','watermill','bakery','reservoir'].filter(k=>bd.food.localByBuilding[k]>0).map(k=>HOME_BUILDINGS[k].name+' +'+bd.food.localByBuilding[k].toFixed(1)).join(' · ');
 return '<section class="ht-ledger" aria-label="Monthly production ledger">'+
  '<div class="ht-ledger-bar"><div class="ht-ledger-title"><strong>Monthly Production Ledger &amp; Chains</strong><div class="ht-ledger-summary">'+
   '<span class="ht-ledger-pill '+(bd.food.net>=0?'pos':'neg')+'">Food '+signed(bd.food.net)+'/mo</span>'+
   '<span class="ht-ledger-pill">Timber +'+num(bd.wood.total)+'/mo</span>'+
   '<span class="ht-ledger-pill">Stone +'+num(bd.stone.total)+'/mo</span>'+
   '<span class="ht-ledger-pill">Iron +'+num(bd.iron.total)+'/mo</span>'+
   '<span class="ht-ledger-pill">Knowledge +'+bd.knowledge.monthly.toFixed(1)+'/mo</span>'+
   '<span class="ht-ledger-pill">Workforce Bonus: '+esc(wfSummary)+'</span>'+
  '</div></div><button type="button" class="ht-work-btn ht-ledger-toggle" data-ht="ledger" aria-expanded="'+ledgerOpen+'">'+(ledgerOpen?'Hide chains':'Inspect chains')+'</button></div>'+
  '<div class="ht-ledger-body"'+(ledgerOpen?'':' hidden')+'><div class="ht-ledger-grid">'+
   '<article class="ht-ledger-card"><h4>Food Chain</h4>'+
    row('Population base','+'+bd.food.populationBase.toFixed(1),'pos')+
    row('Farms','+'+bd.food.farms.toFixed(1),'pos')+
    row('Local infra'+(foodLocalDetail?' ('+esc(foodLocalDetail)+')':' (Well/Mill/Bakery/Reservoir)'),'+'+bd.food.localBuildings.toFixed(1),bd.food.localBuildings>0?'pos':'')+
    row('Agricultural research','+'+bd.food.research.toFixed(1),bd.food.research>0?'pos':'')+
    row('Farmers ('+bd.food.farmers+' · ×'+bd.food.workforceMult.toFixed(2)+')',signed(bd.food.workforce,1),bd.food.workforce>=0?'pos':'neg')+
    row('Army upkeep ('+num(bd.food.troops)+' troops)','−'+num(bd.food.consumption),bd.food.consumption>0?'neg':'')+
    '<div class="ht-chain-total"><span>Net Food / month</span><b class="'+(bd.food.net>=0?'pos':'neg')+'">'+signed(bd.food.net)+'</b></div></article>'+
   '<article class="ht-ledger-card"><h4>Timber Chain</h4>'+
    row('Crown &amp; provinces ('+bd.wood.base+' + '+bd.wood.provincial+')','+'+(bd.wood.base+bd.wood.provincial),'pos')+
    row('Lumber camps'+(bd.wood.depositBonus>0?' (+Timber deposit)':''),'+'+(bd.wood.buildings+bd.wood.depositBonus).toFixed(1),bd.wood.buildings>0?'pos':'')+
    row('Forestry research (×'+bd.wood.researchMult.toFixed(2)+')','+'+bd.wood.researchBonus.toFixed(1),bd.wood.researchBonus>0?'pos':'')+
    row('Woodcutters ('+bd.wood.workforceCount+' · ×'+bd.wood.workforceMult.toFixed(2)+')',signed(bd.wood.workforceDelta,1),bd.wood.workforceDelta>=0?'pos':'neg')+
    '<div class="ht-chain-total"><span>Timber / mo (Stock '+num(bd.wood.stock)+'/'+num(bd.wood.cap)+')</span><b class="pos">+'+num(bd.wood.total)+'</b></div></article>'+
   '<article class="ht-ledger-card"><h4>Stone Chain</h4>'+
    row('Crown &amp; provinces ('+bd.stone.base+' + '+bd.stone.provincial+')','+'+(bd.stone.base+bd.stone.provincial),'pos')+
    row('Stone quarries','+'+bd.stone.buildings.toFixed(1),bd.stone.buildings>0?'pos':'')+
    row('Masonry research (×'+bd.stone.researchMult.toFixed(2)+')','+'+bd.stone.researchBonus.toFixed(1),bd.stone.researchBonus>0?'pos':'')+
    row('Miners &amp; Smiths ('+bd.stone.workforceCount+' · ×'+bd.stone.workforceMult.toFixed(2)+')',signed(bd.stone.workforceDelta,1),bd.stone.workforceDelta>=0?'pos':'neg')+
    '<div class="ht-chain-total"><span>Stone / mo (Stock '+num(bd.stone.stock)+'/'+num(bd.stone.cap)+')</span><b class="pos">+'+num(bd.stone.total)+'</b></div></article>'+
   '<article class="ht-ledger-card"><h4>Iron Chain</h4>'+
    row('Crown &amp; provinces ('+bd.iron.base+' + '+bd.iron.provincial+')','+'+(bd.iron.base+bd.iron.provincial),'pos')+
    row('Mines ('+bd.iron.byBuilding.iron+') &amp; Foundries ('+bd.iron.byBuilding.foundry+')'+(bd.iron.depositBonus>0?' (+Ore)':''),'+'+(bd.iron.buildings+bd.iron.depositBonus).toFixed(1),bd.iron.buildings>0?'pos':'')+
    row('Mining research (×'+bd.iron.researchMult.toFixed(2)+')','+'+bd.iron.researchBonus.toFixed(1),bd.iron.researchBonus>0?'pos':'')+
    row('Miners &amp; Smiths ('+bd.iron.workforceCount+' · ×'+bd.iron.workforceMult.toFixed(2)+')',signed(bd.iron.workforceDelta,1),bd.iron.workforceDelta>=0?'pos':'neg')+
    '<div class="ht-chain-total"><span>Iron / mo (Stock '+num(bd.iron.stock)+'/'+num(bd.iron.cap)+')</span><b class="pos">+'+num(bd.iron.total)+'</b></div></article>'+
   '<article class="ht-ledger-card"><h4>Knowledge Chain</h4>'+
    row('Royal court base','+'+bd.knowledge.base,'pos')+
    row('School/Library/Univ/Archives','+'+bd.knowledge.buildingBonus.toFixed(1),bd.knowledge.buildingBonus>0?'pos':'')+
    row('Education &amp; Engineering','+'+bd.knowledge.researchBonus.toFixed(1),bd.knowledge.researchBonus>0?'pos':'')+
    row('Scholars ('+bd.knowledge.scholars+' · ×'+bd.knowledge.workforceMult.toFixed(2)+')',signed(bd.knowledge.workforceDelta,1),bd.knowledge.workforceDelta>=0?'pos':'neg')+
    '<div class="ht-chain-total"><span>Knowledge / mo (Cost −'+bd.knowledge.costDiscountPct+'%)</span><b class="pos">+'+bd.knowledge.monthly.toFixed(1)+'</b></div></article>'+
   '<article class="ht-ledger-card"><h4>Workforce &amp; Military</h4>'+
    row('Builders (build speed)','×'+m.build.toFixed(2),m.build>=1.25?'pos':'')+
    row('Merchants (trade yield)','×'+m.trade.toFixed(2),m.trade>1.02?'pos':m.trade<0.98?'neg':'')+
    row('Garrison &amp; Levies','×'+bd.military.recruitMult.toFixed(2),bd.military.recruitMult>1.02?'pos':'')+
    row('Defense &amp; Fort ('+bd.military.garrisonBase+' base)','×'+bd.military.defenseMult.toFixed(2),bd.military.defenseMult>1.02?'pos':'')+
    row('Siege &amp; Arsenal power','×'+bd.military.siegeMult.toFixed(2),bd.military.siegeMult>1.02?'pos':'')+
    '<div class="ht-chain-total"><span>Active Engines</span><b>'+(bd.military.unlockedEngines.length?esc(bd.military.unlockedEngines.join(', ')):'Research locked')+'</b></div></article>'+
  '</div></div></section>';
}
function militaryReadinessCard(bd){
 const infra=bd.military.infrastructure;
 const items=[['archery','Archery range','Unlocks archers'],['stable','Stable','Unlocks cavalry'],['workshop','Siege workshop','Siege engines & +power'],['arsenal','Royal arsenal','Master siege & defense']];
 return '<section class="ht-card ht-military-highlights"><h3>Military &amp; Siege Readiness</h3><p class="ht-note">Defense ×'+bd.military.defenseMult.toFixed(2)+' · Siege ×'+bd.military.siegeMult.toFixed(2)+' · Army Power ×'+bd.military.powerMult.toFixed(2)+'</p><div class="ht-mil-chips">'+items.map(([k,lbl,note])=>{const d=infra[k];const active=d.capitalLevel>0;const unlocked=d.unlockedByTownHall;return '<button type="button" class="ht-mil-chip '+(active?'active':unlocked?'ready':'locked')+'" data-ht="select" data-key="'+k+'"><b>'+esc(lbl)+'</b><small>'+(active?'Lv '+d.capitalLevel+' active':unlocked?'Ready to build (TH '+d.unlock+')':'Requires Town Hall '+d.unlock)+' · '+esc(note)+'</small></button>';}).join('')+'</div></section>';
}
let lastScene3dState=null,ht3dCache=null;
function syncHometown3D(root){
 const scroll=root.querySelector('.ht-scene-scroll');
 if(!scroll||root.hidden||!lastScene3dState)return;
 let vp=scroll.querySelector('.ht-3d-viewport');
 if(!vp){vp=document.createElement('div');vp.className='ht-3d-viewport';scroll.prepend(vp);}
 if(ht3dCache?.failed)return;
 if(!ht3dCache){
  const canvas=document.createElement('canvas');
  canvas.className='ht-3d-canvas';
  ht3dCache={canvas,scene:null,loading:true,failed:false,lastZoom:zoom};
  vp.appendChild(canvas);
  import('./hometown-3d.js').then(({Hometown3DScene})=>{
   if(!ht3dCache||ht3dCache.failed)return;
   try{
    ht3dCache.scene=new Hometown3DScene(ht3dCache.canvas,{onPick:(tileIdx,key)=>{
     if(htMode!=='inspect'&&tileIdx!=null&&(!key||htMode==='build'||htMode==='relocate')){
      const tileBtn=root.querySelector('.ht-tile[data-id="'+tileIdx+'"]');
      if(tileBtn&&!tileBtn.disabled){tileBtn.click();return;}
     }
     if(key){
      const bBtn=root.querySelector('.ht-building[data-ht="select"][data-key="'+key+'"]');
      if(bBtn){bBtn.click();return;}
      selected=key;root.dispatchEvent(new CustomEvent('ht-3d-redraw'));
     }
    }});
    ht3dCache.loading=false;
    ht3dCache.scene.setZoomPreset(zoom);
    if(lastScene3dState)ht3dCache.scene.syncState(lastScene3dState);
    root.querySelector('.ht-scene-scroll')?.classList.add('ht-3d-active');
   }catch(_err){
    ht3dCache.failed=true;ht3dCache.loading=false;
    vp.remove();scroll.classList.remove('ht-3d-active');
   }
  }).catch(()=>{if(ht3dCache){ht3dCache.failed=true;ht3dCache.loading=false;}vp.remove();});
  return;
 }
 if(!ht3dCache.loading&&ht3dCache.scene){
  if(ht3dCache.canvas.parentElement!==vp)vp.appendChild(ht3dCache.canvas);
  scroll.classList.add('ht-3d-active');
  if(ht3dCache.lastZoom!==zoom){ht3dCache.lastZoom=zoom;ht3dCache.scene.setZoomPreset(zoom);}
  ht3dCache.scene.syncState(lastScene3dState);
 }
}
function disposeHometown3D(){
 if(ht3dCache?.scene){try{ht3dCache.scene.dispose();}catch(_e){}}
 ht3dCache=null;
}
function scene(g,w,h,p,ambientState={}){const spots=homePositions(g,p,h),built=Object.keys(spots),used=new Set([27,...Object.values(spots)]);const farmLevel=homeLevel(g,p,'farm');const hasBuild=h.queue.some(q=>q.province===p&&q.type!=='research');
 const xy=i=>({x:400+(i%8-Math.floor(i/8))*45,y:110+(i%8+Math.floor(i/8))*23});
 const tiles=Array.from({length:64},(_,i)=>{const {x,y}=xy(i);const occupied=used.has(i);const canGhost=!occupied&&(htMode==='build'||htMode==='relocate')&&selected!=='town'&&HOME_BUILDINGS[selected];const ghost=canGhost?'<span class="ht-ghost-preview" aria-hidden="true">'+buildingComplex(selected,artName(HOME_BUILDINGS[selected]),Math.max(1,homeLevel(g,p,selected)),false)+'<b>Place here</b></span>':'';return '<button class="ht-tile '+(occupied?'ht-plot-occupied':'ht-plot-open')+(canGhost?' ht-tile-preview':'')+'" style="left:'+x+'px;top:'+y+'px" data-ht="move" data-id="'+i+'" data-occupied="'+(occupied?1:0)+'" '+(canGhost?'':'disabled')+' aria-label="'+(occupied?'Plot '+(i+1)+' occupied':'Move or place '+esc(selected==='town'?'structure':HOME_BUILDINGS[selected]?.name||selected)+' on plot '+(i+1))+'">'+ghost+'</button>';}).join('');
 const all=[{k:'town',i:27,l:h.level,art:'village_hall',name:'Town Hall'},...built.filter(k=>spots[k]!==undefined).map(k=>({k,i:spots[k],l:homeLevel(g,p,k),art:artName(HOME_BUILDINGS[k]),name:HOME_BUILDINGS[k].name}))].sort((a,b)=>xy(a.i).y-xy(b.i).y||a.i-b.i);
 const tier=townVisualTier(h.level),activeCitizens=(ambientState.workforceTotal||0),activeJobs=h.queue.filter(q=>q.province===p&&q.type!=='research');
 lastScene3dState={realmId:g.player,townLevel:h.level,selected,mode:htMode,buildings:all.map(o=>({key:o.k,tile:o.i,level:o.l,building:h.queue.some(q=>q.province===p&&(o.k==='town'?q.type==='town':q.type==='building'&&q.key===o.k))}))};
 return '<div class="ht-scene-shell"><div class="ht-scene-toolbar"><div><b>Capital settlement · '+esc(tier.name)+'</b><small>'+built.filter(k=>homeLevel(g,p,k)>0).length+' structures · '+(64-used.size)+' open plots · '+activeCitizens+' active citizens'+(activeJobs.length?' · ⚒ '+activeJobs.length+' under construction':'')+' · '+esc(tier.desc)+'</small></div><div class="ht-zoom-controls">'+['fit','near','detail'].map(k=>'<button data-ht="zoom" data-key="'+k+'" aria-pressed="'+(zoom===k)+'">'+({fit:'Fit',near:'100%',detail:'140%'})[k]+'</button>').join('')+'</div></div><div class="ht-scene-scroll"><div class="ht-stage"><div class="ht-scene">'+landscape(h.level,spots,farmLevel)+ambientTown(h.level,hasBuild,ambientState)+tiles+all.map(o=>{const {x,y}=xy(o.i),job=h.queue.find(q=>q.province===p&&(o.k==='town'?q.type==='town':q.type==='building'&&q.key===o.k)),progress=job?Math.max(0,Math.min(100,Math.round((job.months-job.remaining)/Math.max(1,job.months)*100))):0;return '<button class="ht-building '+(selected===o.k?'chosen':'')+(o.l===0?' planned':'')+(o.k==='town'?' ht-hall':'')+(job?' ht-under-construction':'')+'" style="left:'+x+'px;top:'+y+'px;z-index:'+Math.floor(y)+';--growth:'+(o.k==='town'?1.12+o.l*.03:1+o.l*.025)+'" data-ht="select" data-key="'+o.k+'" aria-label="'+esc(o.name)+' level '+o.l+'">'+(o.k==='town'?townAdornment(o.l):'')+buildingComplex(o.k,o.art,o.l,!!job)+'<span class="ht-building-label">'+esc(o.name)+' · '+(o.l||'Queued')+'</span>'+(job?'<span class="ht-build-progress" aria-label="Construction progress '+progress+' percent"><i style="width:'+progress+'%"></i></span><span class="ht-job-label">⚒ '+job.remaining+' mo ('+progress+'%)</span>':'')+'</button>';}).join('')+'</div></div></div><p class="ht-scene-help">'+(htMode==='relocate'?'Relocate mode: click an open plot to move '+(selected==='town'?'the Town Hall (stays centered)':(HOME_BUILDINGS[selected]?.name||'selected building')):htMode==='build'?'Build mode: pick a structure above, then click an open diamond plot':'Select a building to inspect its direct economic/military impact and upgrade it')+'. Drag 3D village to orbit or scroll wheel to zoom.</p></div>';
}
function fitTown(root,previous=null){const scroll=root.querySelector('.ht-scene-scroll'),stage=root.querySelector('.ht-stage'),map=root.querySelector('.ht-scene');if(!scroll||!stage||!map)return;const scale=zoom==='fit'?Math.min(1,Math.max(.25,(scroll.clientWidth-2)/800)):zoom==='near'?1:1.4;stage.style.width=Math.round(800*scale)+'px';stage.style.height=Math.round(520*scale)+'px';map.style.transform='scale('+scale+')';if(previous&&previous.zoom===zoom){scroll.scrollLeft=previous.left;scroll.scrollTop=previous.top;}else{scroll.scrollLeft=Math.max(0,(scroll.scrollWidth-scroll.clientWidth)/2);scroll.scrollTop=Math.max(0,(scroll.scrollHeight-scroll.clientHeight)/2);}scroll.dataset.zoom=zoom;}
export function renderHometown(g,w,root){const h=homeRealm(g);if(!h)return;
 for(const detail of root.querySelectorAll('[data-capital-section]')){
  if(detail.open)openSections.add(detail.dataset.capitalSection);
  else openSections.delete(detail.dataset.capitalSection);
 }
 const previousScene=root.querySelector('.ht-scene-scroll'),oldScroll=previousScene?{left:previousScene.scrollLeft,top:previousScene.scrollTop,zoom:previousScene.dataset.zoom}:null;const cap=homeCapital(g,w);if(!cap){root.innerHTML='<header class="ht-header"><h2>Hometown unavailable: no controlled capital</h2>'+button('Close','close')+'</header>';return;}
 if(!g.provinces[province]||g.provinces[province].owner!==g.player)province=cap;
 const f=g.factions[g.player],stats=empireStats(g,g.player),bd=productionBreakdown(g,w,g.player),land=Object.values(g.provinces).filter(p=>p.owner===g.player),names=Object.fromEntries(w.provinces.map(p=>[p.id,p.name||p.id]));
 let body='';
 function workforceCard(g){const wf=bd.workforce;return '<section class="ht-workforce-card"><div class="ht-mode-row"><strong>Workforce Allocation ('+wf.total+' hands)</strong><button type="button" class="ht-work-btn" data-ht="worker" data-key="auto|0" '+(wf.manual?'':'disabled')+'>Auto balance</button></div><p class="ht-note">'+(wf.manual?'Manual allocation active':'Auto balanced from provincial population')+'. Shift hands between farming, timber, mines, building, trade merchants, scholars & garrison levies.</p>'+WORKFORCE_ROLES.map(role=>'<div class="ht-work-row"><span class="ht-work-role"><span><b>'+esc(role.label)+'</b> <small class="ht-note">· '+esc(role.effect)+'</small></span>'+workerImpactPill(role.id,wf.mult)+'</span><button type="button" class="ht-work-btn" data-ht="worker" data-key="'+role.id+'|-2" '+(wf.assigned[role.id]<=1?'disabled':'')+'>−2</button><b>'+wf.assigned[role.id]+'</b><button type="button" class="ht-work-btn" data-ht="worker" data-key="'+role.id+'|2">+2</button></div>').join('')+'</section>';}
 function stewardCard(g){const adv=stewardAdvice(g,w,g.player);return '<section class="ht-card ht-steward-card"><h3>Steward Shortage &amp; Action Advice</h3>'+adv.map(a=>'<div class="ht-steward-item ht-sev-'+a.severity+'"><div><b>'+esc(a.title)+'</b><p class="ht-note">'+esc(a.detail)+'</p></div>'+(a.action?button(a.action.label,a.action.kind,a.action.key):'')+'</div>').join('')+'</section>';}
 function notablesCard(g){
  const list=capitalNotables(g,g.player);
  if(!list.length)return '';
  return '<section class="ht-card ht-notables-card"><h3>Notable Capital Citizens &amp; Heroes</h3><p class="ht-note">Living citizens enrich your capital passively and can be elevated to the royal court for 40 gold.</p>'+list.map(n=>'<div class="ht-steward-item"><div><b>'+esc(n.name)+'</b> <small>('+esc(n.roleLabel)+' · Age '+n.age+')</small><p class="ht-note">'+esc(n.bonusLabel)+' — '+esc(n.bio)+'</p></div>'+(n.recruited?'<span class="ht-cost-chip ok">In Royal Court</span>':button('Recruit to Court (40g)','recruit-notable','',n.id,(f.treasury||0)<40))+'</div>').join('')+'</section>';
 }
 function siegeReadinessCard(g){
  const sr=capitalSiegeReadiness(g,w,g.player);
  const dmgEntries=Object.entries(sr.damagedBuildings||{}).filter(([,v])=>v>0);
  const dmgHtml=dmgEntries.length?'<div class="ht-siege-damage-list"><p class="ht-note"><b>Persistent Siege Damage:</b> Repair damaged structures to restore full capital defenses and production.</p>'+dmgEntries.map(([bKey,pct])=>{const bName=HOME_BUILDINGS[bKey]?.name||bKey;return '<div class="ht-steward-item ht-sev-warn"><div><b>'+esc(bName)+'</b> <small>('+Math.round(pct)+'% damaged)</small></div>'+button('Repair '+bName,'repair-building',bKey)+'</div>';}).join('')+'</div>':'';
  return '<section class="ht-card ht-siege-card"><h3>Capital Under Siege Readiness · '+esc(sr.status)+'</h3><p class="ht-note">Walls rating <b>'+sr.wallsLevel+'</b> (Effective <b>'+(sr.effectiveDefenseRating??sr.wallsLevel)+'</b> · Fort Lv '+sr.fort+', Citadel Lv '+sr.citadel+', Gatehouse Lv '+sr.gatehouse+') · Garrison <b>'+num(sr.garrisonStrength)+'</b> · Granary stores <b>'+sr.granaryMonths+' mo</b> · Watchtower '+(sr.earlyWarning?'Active (early warning)':'None')+' · '+sr.defendingNotables.length+' notable citizen defenders.</p>'+dmgHtml+'</section>';
 }
 if(page==='town'){const d=HOME_BUILDINGS[selected],groups=['all',...new Set(Object.values(HOME_BUILDINGS).map(x=>x.effect))];const drawerItems=Object.values(HOME_BUILDINGS).filter(x=>buildGroup==='all'||x.effect===buildGroup);const founded=Array.isArray(h.founded)?h.founded:[];const srNow=capitalSiegeReadiness(g,w,g.player);const ambientState={besieged:Boolean(g.sieges&&Object.values(g.sieges).some(s=>s.province===cap)),famine:(bd.food.net<0&&(f.food||0)<120)||(f.food||0)<60,damagedCount:srNow.damagedCount||0,prosperous:(f.treasury||0)>=700&&bd.food.net>=0&&!(srNow.damagedCount>0),workforceTotal:bd.workforce?.total||0};const genBanner=g.hometown?.generationBanner&&g.hometown.generationBanner.realm===g.player?`<section class="ht-card ht-gen-banner passage-of-time-overlay" role="status" aria-live="polite"><div class="passage-era-badge">✦ PASSAGE OF TIME · GENERATIONAL SUCCESSION (${g.hometown.generationBanner.year})</div><h3>A New Generation Takes the Throne</h3><p class="passage-lineage">${esc(g.hometown.generationBanner.from||'Prior Sovereign')} ⟶ <b>${esc(g.hometown.generationBanner.to||'New Sovereign')}</b> · Capital Stage ${h.level}/10</p><p class="ht-note">${esc(g.hometown.generationBanner.text)}</p>${button('Dismiss Chronicle Notice','dismiss-banner')}</section>`:'';body=genBanner+'<div class="ht-mode-bar"><div class="ht-mode-row">'+[['inspect','Upgrade'],['build','Build'],['relocate','Relocate']].map(([k,lbl])=>'<button type="button" class="ht-button" data-ht="mode" data-key="'+k+'" aria-pressed="'+(htMode===k)+'">'+lbl+'</button>').join('')+'<label>Structure <select data-ht-change="selection"><option value="town" '+(selected==='town'?'selected':'')+'>Town Hall</option>'+Object.values(HOME_BUILDINGS).map(b=>'<option value="'+b.id+'" '+(selected===b.id?'selected':'')+'>'+esc(b.name)+' (Lv '+homeLevel(g,cap,b.id)+')</option>').join('')+'</select></label></div>'+(htMode==='build'?'<div class="ht-mode-row" style="margin-top:8px">'+groups.map(k=>'<button type="button" class="ht-work-btn" data-ht="bgroup" data-key="'+esc(k)+'" aria-pressed="'+(buildGroup===k)+'">'+esc(k)+'</button>').join('')+'</div><div class="ht-build-drawer">'+drawerItems.map(b=>{const lv=homeLevel(g,cap,b.id),locked=h.level<b.unlock;return '<button type="button" class="ht-build-chip '+(selected===b.id?'active':'')+'" data-ht="select" data-key="'+b.id+'"><div><b>'+esc(b.name)+'</b><small>Lv '+lv+'/'+(locked?'TH '+b.unlock+' req':h.level)+' · '+esc(b.effect)+'</small></div></button>';}).join('')+'</div>':'')+'</div>'+'<div class="ht-town-layout">'+scene(g,w,h,cap,ambientState)+'<div><section class="ht-card ht-town-inspector"><h3>'+esc(selected==='town'?'Town Hall':d?.name||'Town Hall')+'</h3>'+(selected==='town'?'<p>'+TOWN_NAMES[h.level-1]+' · Level '+h.level+'/10</p><p class="ht-note">'+esc(TOWN_STAGE_NOTES[Math.max(0,h.level-1)]||'')+'</p>'+project(g,w,'town','town',cap)+levelPreview(h):d?'<p>Level '+homeLevel(g,cap,selected)+' / '+h.level+' · '+esc(EFFECT_TEXT[d.effect]||d.effect)+'</p><p>'+esc(homeBuildingBenefit(g,cap,selected))+'</p>'+project(g,w,'building',selected,cap)+(homeLevel(g,cap,selected)>0?'<button type="button" class="ht-button" data-ht="mode" data-key="relocate">Relocate on map</button>':'')+'':'')+'</section>'+notablesCard(g)+siegeReadinessCard(g)+'<details class="ht-advanced"'+(openSections.has('management')?' open':'')+' data-capital-section="management"><summary>Workforce and stewardship</summary>'+stewardCard(g)+workforceCard(g)+militaryReadinessCard(bd)+'</details>'+(founded.length?'<section class="ht-card"><h3>Capital Annals</h3>'+founded.slice(0,5).map(e=>'<p class="ht-note"><b>'+e.year+'</b> — '+esc(e.text)+'</p>').join('')+'</section>':'')+'</div></div>';}
 if(page==='buildings'){const ds=Object.values(HOME_BUILDINGS).filter(d=>group==='all'||d.effect===group);body='<div class="ht-toolbar"><label>Province <select data-ht-change="province">'+land.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===province?'selected':'')+'>'+esc(names[p.id]||p.id)+'</option>').join('')+'</select></label><label>Category <select data-ht-change="group">'+['all',...new Set(Object.values(HOME_BUILDINGS).map(d=>d.effect))].map(k=>'<option '+(k===group?'selected':'')+'>'+k+'</option>').join('')+'</select></label></div><div class="ht-grid">'+ds.map(d=>'<article class="ht-card">'+buildingComplex(d.id,artName(d),homeLevel(g,province,d.id))+'<h3>'+esc(d.name)+'</h3><p>Level '+homeLevel(g,province,d.id)+' · Unlock Town Hall '+d.unlock+'</p><p>'+esc(homeBuildingBenefit(g,province,d.id))+'</p>'+project(g,w,'building',d.id,province)+'</article>').join('')+'</div>';}
 if(page==='research'){body='<p>Research benefits your whole realm. Each branch has ten sequential levels, requires infrastructure, and unlocks military or economic improvements.</p><div class="ht-grid">'+Object.values(HOME_RESEARCH).map(d=>'<article class="ht-card"><h3>'+esc(d.name)+'</h3><p>Level '+(h.research[d.id]||0)+'/10 · '+esc(EFFECT_TEXT[d.effect])+'</p><p><b>'+esc((h.research[d.id]||0)>=10?'All technologies researched':technologyName(d.id,(h.research[d.id]||0)+1))+'</b></p><progress max="10" value="'+(h.research[d.id]||0)+'"></progress><details><summary>All technology ranks</summary><ol class="ht-tech-list">'+Array.from({length:10},(_,i)=>'<li class="'+(i<(h.research[d.id]||0)?'done':'')+'">'+esc(technologyName(d.id,i+1))+'</li>').join('')+'</ol></details>'+project(g,w,'research',d.id,cap)+'</article>').join('')+'</div>';}
 if(page==='provinces'){const preview=bulkHomePreview(g,w,bulkKey);const rows=land.filter(p=>String(names[p.id]||p.id).toLowerCase().includes(query.toLowerCase()));const provinceById=new Map(w.provinces.map(p=>[p.id,p]));body='<div class="ht-toolbar"><label>Find province <input data-ht-change="query" value="'+esc(query)+'"></label><label>Bulk project <select data-ht-change="bulk">'+Object.values(HOME_BUILDINGS).map(d=>'<option value="'+d.id+'" '+(d.id===bulkKey?'selected':'')+'>'+esc(d.name)+'</option>').join('')+'</select></label>' +button('Queue '+preview.count+' province upgrades','bulk',bulkKey,'',!preview.count)+'</div><p class="ht-note">Total: '+esc(money(preview.sum))+' · '+preview.skipped+' skipped.</p><p class="ht-note">Crown-funded upgrades apply only to legally owned, unoccupied provinces. Every project has its own cost; skipped provinces are reported. Existing lords are not replaced.</p><div class="ht-provinces">'+rows.map(p=>{const lord=g.politics?.people?.[g.politics?.holdings?.[p.id]?.lord],farm=homeFarmProfile(g,p.id),materials=homeProvinceMaterials(g,p.id);return '<article class="ht-card ht-province-picture">'+assetImage(provinceArt(provinceById.get(p.id)||p,f),'ht-province-art')+'<h3>'+esc(names[p.id]||p.id)+'</h3><p>'+esc(lord?.name||'Unassigned local administration')+' · Population '+num(p.population)+'k · Development '+p.development+'</p><p>Farm '+homeLevel(g,p.id,'farm')+' · Market '+homeLevel(g,p.id,'market')+' · Fort '+homeLevel(g,p.id,'fort')+' · Barracks '+homeLevel(g,p.id,'barracks')+'</p><p class="ht-yields">Food '+farm.food.toFixed(1)+' · Timber '+materials.wood.toFixed(1)+' · Stone '+materials.stone.toFixed(1)+' · Iron '+materials.iron.toFixed(1)+' / month</p>'+button('Manage buildings','province','',p.id)+'</article>';}).join('')+'</div>';}
 if(page==='military'){const allowed=regimentOptions(g,g.player),armies=Object.values(g.armies).filter(a=>a.owner===g.player&&a.province===cap),infra=bd.military.infrastructure;const milBanner='<section class="ht-card ht-military-infra"><h3>Siege Workshop, Arsenal &amp; Garrisons</h3><p class="ht-note">Capital defense ×'+bd.military.defenseMult.toFixed(2)+' ('+bd.military.garrisonBase+' base fort garrison) · Siege power ×'+bd.military.siegeMult.toFixed(2)+' · Army readiness ×'+bd.military.powerMult.toFixed(2)+' · Recruitment ×'+bd.military.recruitMult.toFixed(2)+'</p><div class="ht-mil-chips">'+[['barracks','Barracks','Infantry & Lv2 Archers'],['archery','Archery range','Unlocks Archers'],['stable','Stable','Unlocks Cavalry'],['workshop','Siege workshop','Siege engines & +power'],['arsenal','Royal arsenal','Master siege & defense'],['citadel','Citadel','Capital stronghold']].map(([k,lbl,note])=>{const d=infra[k];const active=d.capitalLevel>0;const unlocked=d.unlockedByTownHall;return '<div class="ht-mil-chip '+(active?'active':unlocked?'ready':'locked')+'"><b>'+esc(lbl)+'</b><small>'+(active?'Lv '+d.capitalLevel+' (Realm '+d.realmLevels+')':unlocked?'TH '+d.unlock+' unlocked':'Requires TH '+d.unlock)+' · '+esc(note)+'</small></div>';}).join('')+'</div></section>';body='<p>Research unlocks specialization for eligible cultural regiments and campaign siege equipment. Existing field troops are preserved. Train troops here or in the province view.</p><div class="ht-card"><h3>Raise troops at the capital</h3>'+['infantry','archers','cavalry'].map(t=>{const q=recruitmentQuote(g,cap,t);return q?button(q.available?'Recruit '+q.count+' '+t+' · '+q.cost+' gold':t+': '+q.reason,'recruit',t,cap,!q.available||f.treasury<q.cost):'';}).join('')+'</div>'+milBanner+'<div class="ht-grid">'+Object.entries(REGIMENTS).map(([k,d])=>'<article class="ht-card"><h3>'+esc(d.name)+'</h3><p>'+esc(homeMilitaryRequirement(k))+'</p><p>'+(!homeMilitaryUnlocked(g,g.player,k)?'Research locked':allowed.includes(k)?'Available for specialization':'Unavailable to this doctrine')+'</p>'+armies.map(a=>button('Train army '+a.id,'military','specialize|'+k,a.id,!allowed.includes(k))).join('')+'</article>').join('')+Object.entries(ENGINES).map(([k,d])=>{const unlocked=homeMilitaryUnlocked(g,g.player,k);const shopNote=k==='bombard'?(infra.arsenal.capitalLevel>0?'Royal Arsenal Lv '+infra.arsenal.capitalLevel:'Royal Arsenal TH 10'):(infra.workshop.capitalLevel>0?'Siege Workshop Lv '+infra.workshop.capitalLevel:'Siege Workshop TH 7');return '<article class="ht-card"><h3>'+esc(d.name)+'</h3><span class="ht-unlock-badge '+(unlocked?'pos':'neg')+'">'+(unlocked?'Engine Unlocked':'Locked')+' · '+esc(shopNote)+'</span><p>'+esc(homeMilitaryRequirement(k))+' · '+d.cost+' gold · '+(homeEngineQuote(g,g.player,d)?esc(money(homeEngineQuote(g,g.player,d).price)):'local tools and timber')+'</p>'+armies.map(a=>button('Construct for '+a.id,'military','engine|'+k,a.id,!unlocked)).join('')+'</article>';}).join('')+'</div>';}
 root.innerHTML='<header class="ht-header"><div><small>'+(g.player==='vijayanagara'?'KARNATA ROYAL CAPITAL · HAMPĪ / VIJAYANAGARA':'ROYAL HOMETOWN')+'</small><h2>'+esc(f.name)+' · '+esc(names[cap]||cap)+'</h2><p>Town Hall '+h.level+' · '+TOWN_NAMES[h.level-1]+' · '+g.year+' / '+(g.month+1)+'</p><div class="ht-stage-badge">'+esc(stageBadgeText(bd))+'</div></div>'+'<div class="ht-header-actions">'+button('Advance month','advance')+button('Return to world map','close')+'</div></header><div class="ht-resources">'+[['Gold',f.treasury,stats.balance,0,'painted-gold.png'],['Food',f.food,bd.food.net,0,'painted-food.png'],['Wood',h.stock.wood,bd.wood.total,0,'painted-timber.png'],['Stone',h.stock.stone,bd.stone.total,0,'painted-stone.png'],['Iron',h.stock.iron,bd.iron.total,0,'painted-iron.png'],['Knowledge',h.knowledge||0,bd.knowledge.monthly,1,'painted-tech.png']].map(([k,v,n,dec,ic])=>'<div><small><img class="ht-res-icon" src="assets/ui-v2/icons/'+ic+'" alt="" width="18" height="18">'+k+'</small><b>'+num(v)+'</b>'+(n===undefined?'':'<small>'+signed(n,dec)+'/month</small>')+'</div>').join('')+'</div><nav class="ht-tabs" aria-label="Capital management">'+Object.entries({town:'Settlement',buildings:'Buildings',research:'Research',provinces:'Provinces',military:'Garrison'}).map(([key,label])=>'<button data-ht="tab" data-key="'+key+'" aria-pressed="'+(page===key)+'">'+label+'</button>').join('')+'</nav><div class="ht-content">'+body+'</div><section class="ht-queue"><h3>Project queue ('+h.queue.length+')</h3><p class="ht-note">Time advances with campaign months. '+Math.min(4,1+Math.floor(h.level/3))+' simultaneous construction slots and one research slot.</p>'+(h.queue.length?h.queue.map(q=>'<div class="ht-job"><span>'+esc(q.name)+' '+q.target+' · '+esc(names[q.province]||q.province)+' · '+q.remaining+' mo · '+(q.started?'In progress':'Queued')+'<progress max="'+q.months+'" value="'+(q.months-q.remaining)+'" aria-label="'+esc(q.name)+' construction progress"></progress></span>'+button('Cancel','cancel','',q.id,q.started)+'</div>').join(''):'<p>No projects queued.</p>')+'</section><details class="ht-advanced"'+(openSections.has('production')?' open':'')+' data-capital-section="production"><summary>Production and market</summary><div class="ht-food-summary">Food production '+num(bd.food.gross)+' · Army consumption '+num(bd.food.consumption)+' · Net '+signed(bd.food.net)+' / month</div>'+ledgerBar(bd)+'<div class="ht-trade">'+['wood','stone','iron'].map(k=>button('Buy 50 '+k+' · '+(50*({wood:3,stone:4,iron:5}[k]))+' gold','buy',k)).join('')+'</div></details><footer class="ht-credit"><a href="assets/hometown/CREDITS.txt" target="_blank" rel="noopener">Hometown artwork credits and licenses</a></footer>';
 decorateHometownPanel(root,page);fitTown(root,oldScroll);hydrateTownArt(root);syncHometown3D(root);}
export function bindHometown(root,getGame,getWorld,notify,save,refresh,close,advance){const redraw=()=>renderHometown(getGame(),getWorld(),root);
 let drag=null,suppressClick=false;
 root.addEventListener('ht-3d-redraw',redraw);
 root.addEventListener('pointerdown',e=>{if(e.target.closest('.ht-3d-canvas'))return;const sc=e.target.closest('.ht-scene-scroll');if(!sc||e.button!==0)return;drag={sc,x:e.clientX,y:e.clientY,left:sc.scrollLeft,top:sc.scrollTop,moved:false};});
 root.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)>8||Math.abs(dy)>8){drag.moved=true;drag.sc.classList.add('dragging');drag.sc.scrollLeft=drag.left-dx;drag.sc.scrollTop=drag.top-dy;}});
 root.addEventListener('pointerup',()=>{if(drag){suppressClick=drag.moved;drag.sc.classList.remove('dragging');drag=null;if(suppressClick)setTimeout(()=>{suppressClick=false;},0);}});
 root.addEventListener('wheel',e=>{if(e.target.closest('.ht-3d-canvas'))return;const sc=e.target.closest('.ht-scene-scroll');if(!sc)return;const order=['fit','near','detail'],cur=order.indexOf(zoom),next=e.deltaY<0?Math.min(order.length-1,cur+1):Math.max(0,cur-1);if(next!==cur){e.preventDefault();zoom=order[next];redraw();}},{passive:false});
 root.addEventListener('click',e=>{if(suppressClick)return;const b=e.target.closest('[data-ht]');if(!b||b.disabled)return;const a=b.dataset.ht,k=b.dataset.key,id=b.dataset.id,g=getGame(),w=getWorld();if(!g)return;let r;
 if(a==='close'){disposeHometown3D();close();return;}if(a==='zoom'){if(['fit','near','detail'].includes(k)){zoom=k;redraw();}return;}if(a==='advance'){advance();return;}if(a==='tab'){page=k;redraw();return;}if(a==='ledger'){ledgerOpen=!ledgerOpen;redraw();return;}if(a==='mode'){if(['inspect','build','relocate'].includes(k)){htMode=k;redraw();}return;}if(a==='bgroup'){buildGroup=k||'all';redraw();return;}if(a==='select'){selected=k;redraw();return;}if(a==='province'){province=id;group='all';page='buildings';redraw();return;}
 if(a==='worker'){const [role,delta]=k.split('|');if(assignWorker(g,g.player,role,Number(delta||0))){save(false);refresh();}return;}
 if(a==='recruit-notable'){r=recruitCapitalNotable(g,w,id);}
 if(a==='repair-building'){r=repairCapitalBuilding(g,w,k);}
 if(a==='dismiss-banner'){r=dismissGenerationBanner(g);}
 if(a==='queue'){const [type,key]=k.split('|');r=queueHome(g,w,type,key,id);}if(a==='bulk')r=bulkHome(g,w,k);if(a==='cancel')r=cancelHome(g,id);if(a==='move'&&htMode!=='inspect'){const cap=homeCapital(g,w);r=(htMode==='relocate'&&selected!=='town'&&cap&&homeLevel(g,cap,selected)>0)?moveHome(g,w,selected,id):placeHome(g,w,selected,id);}if(a==='military'){const [action,key]=k.split('|');r=militaryAction(g,w,action,id,key);}if(a==='recruit')r=recruit(g,id,k);if(a==='buy')r=homeBuyMaterial(g,k,50);if(r){notify(r.msg);if(r.ok){save(false);refresh();}else redraw();}});
 root.addEventListener('change',e=>{const a=e.target.dataset.htChange;if(a==='province')province=e.target.value;if(a==='group')group=e.target.value;if(a==='bulk')bulkKey=e.target.value;if(a==='selection')selected=e.target.value;if(a==='query')query=e.target.value;if(a)redraw();});if(typeof MutationObserver!=='undefined'){new MutationObserver(()=>{if(root.hidden)disposeHometown3D();}).observe(root,{attributes:true,attributeFilter:['hidden']});}if(typeof ResizeObserver!=='undefined'){let lastWidth=-1;new ResizeObserver(()=>{if(root.hidden)return;const width=root.clientWidth;if(width!==lastWidth){lastWidth=width;fitTown(root);}}).observe(root);}}
