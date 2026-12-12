// A succession takes priority over the annual council summary.
export function showYearReview(game,legacy,cards,esc,openTab){
 const dialog=document.createElement('dialog');
 dialog.className='reign-review';
 const f=game.factions[game.player];
 const heading=legacy?legacy.rulerName+(legacy.epithet?' '+legacy.epithet:''):f.name;
 dialog.innerHTML='<form method="dialog"><small>'+esc(legacy?'THE ROYAL CHRONICLE':'CROWN DISPATCH · '+game.year)+'</small><h2>'+esc(heading)+'</h2>'+
 (legacy?'<p>'+esc(legacy.retrospective)+'</p><div class="reign-stats"><b>'+Math.max(0,legacy.endYear-legacy.startYear)+' years</b><b>'+legacy.objectivesCompleted+' objectives</b><b>'+(legacy.provinceDelta>0?'+':'')+legacy.provinceDelta+' provinces</b></div>'+
 (legacy.completedObjectives||[]).map(title=>'<p>◆ '+esc(title)+'</p>').join('')+
 '<p>'+esc(legacy.debtNote||'')+'</p>':
 cards.slice(0,3).map((c,i)=>'<button type="button" data-advice="'+i+'"><b>'+esc(c.title)+'</b><span>'+esc(c.body||c.detail||c.text||'')+'</span></button>').join(''))+
 '<button class="goldbtn" autofocus>Return to the realm</button></form>';
 dialog.addEventListener('click',e=>{
  const btn=e.target.closest('[data-advice]');
  if(!btn)return;
  dialog.close();
  const tab=cards[Number(btn.dataset.advice)]?.tab;
  if(tab)openTab(tab);
 });
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);
 dialog.showModal();
}
