// Presentation only: preserve all existing controls, labels and event delegation.
const rules=[
 ['war',/\b(war|wars|battle|battles|siege|sieges|invasion|frontier|combat|enemy|attack|defend|defense|retreat|march)\b/i],
 ['marshal',/\b(army|armies|military|regiment|regiments|troop|troops|infantry|archers|cavalry|recruit|levies|naval|fleet|fleets|commander|supply)\b/i],
 ['spymaster',/\b(intrigue|plot|plots|scheme|schemes|spy|spymaster|secret|secrets|hook|hooks|espionage|prisoner|prisoners)\b/i],
 ['marriage',/\b(marriage|marry|betrothal|spouse|consort|wedding|family|children)\b/i],
 ['crown',/\b(dynasty|dynastic|succession|sovereign|ruler|heir|crown|royal house|authority|government|decree|decrees|law|laws|titles|regency|vassal|vassals|realm)\b/i],
 ['diplomacy',/\b(diplomacy|diplomatic|envoy|envoys|alliance|alliances|relations|opinion|gift|treaty|treaties|peace|foreign|proposal|insult)\b/i],
 ['tech',/\b(research|innovation|innovations|technology|education|scholarship|learning|school)\b/i],
 ['food',/\b(food|grain|harvest|farm|farms|famine|provisions)\b/i],
 ['timber',/\b(wood|timber|lumber)\b/i],['stone',/\b(stone|quarry)\b/i],['iron',/\b(iron|ore)\b/i],
 ['trade',/\b(trade|merchant|merchants|market|markets|commerce|tariff|tariffs|goods)\b/i],
 ['gold',/\b(gold|treasury|tax|taxes|income|revenue|wealth|cost|upkeep|debt|balance|economy|economic)\b/i],
 ['build',/\b(build|building|buildings|construction|development|develop|upgrade|holdings|province|provinces)\b/i],
 ['manpower',/\b(population|manpower|workers|workforce)\b/i],
 ['stability',/\b(stability|unrest|loyalty|health|morale|fatigue|control|order)\b/i],
 ['prestige',/\b(prestige|renown|legacy|honor|honour)\b/i],['legitimacy',/\b(legitimacy|faith|religion|piety|culture|heritage)\b/i],
 ['chronicle',/\b(chronicle|history|event|events|dispatch|dispatches|story|stories|journal)\b/i],
 ['chancellor',/\b(council|court|advisor|adviser|character|characters|office|offices|appoint)\b/i]
];
export function paintedIconFor(label){
 const plain=String(label||'').replace(/[_-]/g,' ');
 return rules.find(([,re])=>re.test(plain))?.[0]||null;
}
export const workspaceIcons=Object.freeze({realm:'crown',court:'chancellor',council:'chancellor',dynasty:'prestige',characters:'marshal',vassals:'legitimacy',diplomacy:'diplomacy',political:'spymaster',strategy:'war',military:'marshal',naval:'trade',economy:'gold',trade:'trade',society:'manpower',heritage:'chronicle',identity:'legitimacy',titles:'crown',stories:'chronicle',chronicle:'chronicle',legacy:'prestige',decrees:'legitimacy',search:'chronicle'});
export const hometownIcons=Object.freeze({town:'capital',buildings:'build',research:'tech',provinces:'crown',military:'marshal'});
function addIcon(node,icon,cls){
 if(!icon||node.querySelector('img,.game-art-icon,.campaign-painted-icon,svg'))return;
 const img=node.ownerDocument.createElement('img');img.className='campaign-painted-icon '+cls;
 img.alt='';img.setAttribute('aria-hidden','true');img.loading='lazy';img.src='assets/ui-v2/icons/painted-'+icon+'.png';img.decoding='async';
 node.prepend(img);
}
export function decorateCampaignPanel(root){
 if(!root?.querySelectorAll)return;
 for(const button of root.querySelectorAll('[data-council-task-picker]')){
  if(button.dataset.visualPickerBound)continue; 
  button.dataset.visualPickerBound='1';
  button.addEventListener('click',()=>{const target=button.ownerDocument.getElementById(button.dataset.councilTaskPicker);if(!target)return;for(let p=target.parentElement;p&&p!==root;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});});
 }
 for(const node of root.querySelectorAll('.sectiontitle,.label,.statlist > label,.province-facts .fact > label')){
  if(node.closest('.illustrated-councillor,.court-royal-gallery'))continue;
  addIcon(node,paintedIconFor(node.textContent),'campaign-heading-icon');
 }
 for(const node of root.querySelectorAll('.royal-links button[data-priority-tab],.v2-char-quickbar button[data-priority-tab]')){
  const icon=workspaceIcons[node.dataset.priorityTab];
  if(icon){node.classList.add('picture-workspace-tile');addIcon(node,icon,'campaign-tile-icon');}
 }
 for(const node of root.querySelectorAll('button.rowbtn,button.priority-detail,button.v2-button,.royal-economy nav button')){
  if(node.closest('.illustrated-councillor,.illustrated-decision')||node.hasAttribute('data-character-link')||node.hasAttribute('data-province-link'))continue;
  const name=node.textContent.trim();if(name.length<4||name.length>180)continue;
  const icon=workspaceIcons[node.dataset.priorityTab]||paintedIconFor(name)||paintedIconFor(node.dataset.action);
  addIcon(node,icon,'campaign-action-icon');
 }
}

/** Presentation-only enhancement; the original hometown buttons and delegated actions stay intact. */
export function decorateHometownPanel(root,page){
 if(!root?.querySelectorAll)return;
 for(const node of root.querySelectorAll('.ht-tabs button[data-key]')){
  addIcon(node,hometownIcons[node.dataset.key],'ht-picture-icon');
 }
 for(const card of root.querySelectorAll('.ht-grid > .ht-card,.ht-ledger-card,.ht-mil-chip')){
  const heading=card.querySelector('h3,h4,b');
  if(!heading||card.querySelector('img,.ht-art,.ht-building-art,svg,.ht-picture-icon'))continue;
  const icon=paintedIconFor(heading.textContent)||(page==='research'?'tech':page==='military'?'marshal':page==='buildings'?'build':null);
  if(icon){card.classList.add('ht-illustrated-card');addIcon(heading,icon,'ht-picture-icon');}
 }
}
