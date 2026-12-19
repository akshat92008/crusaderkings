// Bespoke court chapters for France, the Ottoman Empire, and Ming China.
// Each chapter follows real council assignments, Living Capital upgrades,
// battle casualty rulings, petitions, and succession continuity without
// touching Vijayanagara's src/deccan.js or affecting AI/observer campaigns.
import {changeOpinion} from './chronicle-systems.js';
import {recordGrievance} from './character-agency.js';
import {assignCouncilTask,councilTaskTargets,COUNCIL_TASKS} from './council-tasks.js';
import {recordCapitalMilestone,homeCapital,homeLevel,homeProjectQuote,openHometown,queueHomeProject} from './hometown.js';
import {humanControlsRealm} from './player-career.js';

const fail=msg=>({ok:false,msg});
const ok=msg=>({ok:true,msg});

export const COURT_CHAPTERS={
 france:{
  title:'The Estates of the Dauphin',
  intro:'With the English war winding down, the great peers weigh royal authority. Bind a rival duchy through diplomacy or drill the compagnies d’ordonnance, then raise a landmark in Paris.',
  routes:{
   peerage:{
    role:'chancellor',kind:'relations',building:'market',
    targets:['burgundy','brittany','england','castile'],
    label:'Dispatch a royal embassy to the great peers',
    doneText:'The embassy secured pledges from the rival court.',
    buildText:'The court chartered a Paris market expansion.',
    guideLabel:'Paris market guilds'
   },
   ordonnance:{
    role:'marshal',kind:'train',building:'fort',
    targets:null,
    label:'Drill the compagnies d’ordonnance',
    doneText:'The royal companies completed their muster and gained discipline.',
    buildText:'The crown commissioned royal bastion works in Paris.',
    guideLabel:'Loire & Paris bastions'
   }
  },
  relief:{heading:'Widows of the Crown',divisor:2.1,unrestDelta:6,opinionGain:10,opinionLoss:15,grievanceWeight:48,
   paidMsg:cost=>'The crown granted '+cost+' gold in royal alms to bereaved households.',
   refusedMsg:'The estates withheld pensions from the families of the fallen.',
   grievance:'abandoned fallen companies after defeat'},
  petition:{
   pensionGold:120,legitimacyGain:6,opinionGain:28,prestigeGain:0,
   honourLabel:'Grant a royal pension',
   honourMsg:(name,gold)=>name+' received '+gold+' gold in royal annuities. The peers bowed to the crown.',
   charterName:'Charter of the Estates',
   charterStability:6,charterPrestigeLoss:4,
   charterMsg:'The Charter of the Estates calmed the realm at the cost of royal ceremony.',
   successionCharterStability:4,
   successionCharterMsg:'The Charter of the Estates endured, steadying the Dauphin’s accession.',
   successionHonourLegitimacy:4,
   successionHonourMsg:name=>name+' rallied the peers behind the new king.',
   successionLostMsg:'The minister left the royal council before succession; the annuity bought no pledge.'
  },
  cancelMsg:name=>name+' left the royal council before completing the Estates commission. Choose a new order.',
  battleHint:'Select a field army’s province and march into a connected hostile province. Command the deployment live or auto-resolve. After losses, return here to answer the widows of the crown.'
 },
 ottomans:{
  title:'The Divan of Edirne',
  intro:'The Porte bridges Rumelia and Anatolia while rivals watch the straits. Send a chaush envoy across the frontier or drill the household troops, then sponsor a civic or fortress work in Edirne.',
  routes:{
   porte:{
    role:'chancellor',kind:'relations',building:'well',
    targets:['mamluks','venice','qara','aq-qoyunlu'],
    label:'Send a chaush envoy to a rival court',
    doneText:'The envoy returned from the frontier with ceremonial assurances.',
    buildText:'The Divan endowed imperial aqueducts and fountains in Edirne.',
    guideLabel:'imperial fountains'
   },
   janissary:{
    role:'marshal',kind:'train',building:'fort',
    targets:null,
    label:'Drill the household corps of Edirne',
    doneText:'The household regiments finished manoeuvres with sharpened morale.',
    buildText:'The Porte raised new stone bastions along the Edirne citadel.',
    guideLabel:'Rumelian bastions'
   }
  },
  relief:{heading:'Households of the Fallen',divisor:1.8,unrestDelta:7,opinionGain:12,opinionLoss:16,grievanceWeight:45,
   paidMsg:cost=>'The Porte disbursed '+cost+' gold from the vakıf chest to fallen households.',
   refusedMsg:'The Divan refused stipends to the families of the fallen.',
   grievance:'denied vakıf relief after defeat'},
  petition:{
   pensionGold:110,legitimacyGain:5,opinionGain:26,prestigeGain:2,
   honourLabel:'Award a timar stipend',
   honourMsg:(name,gold)=>name+' received '+gold+' gold in imperial favour. The Divan praised the Sultan.',
   charterName:'Kanunname Decree',
   charterStability:5,charterPrestigeLoss:2,
   charterMsg:'The Kanunname Decree anchored provincial justice with modest ceremonial concession.',
   successionCharterStability:3,
   successionCharterMsg:'The Kanunname Decree held firm, keeping the provinces orderly at accession.',
   successionHonourLegitimacy:4,
   successionHonourMsg:name=>name+' proclaimed the heir before the assembled Divan.',
   successionLostMsg:'The pasha left office before the throne passed; the favour carried no endorsement.'
  },
  cancelMsg:name=>name+' departed the Divan before finishing the commission. Issue a new decree.',
  battleHint:'March a field army from its province into an adjacent hostile territory. Direct the battle personally or auto-resolve. Return here afterward to settle stipends for the fallen.'
 },
 ming:{
  title:'The Grand Secretariat',
  intro:'Mandate rests on harmony at the frontier and full granaries around Beijing. Reaffirm tributary ties or inspect the northern garrisons, then complete an imperial work in the capital.',
  routes:{
   tributary:{
    role:'chancellor',kind:'relations',building:'farm',
    targets:['joseon','dai-viet','ayutthaya','oirats'],
    label:'Dispatch a tributary envoy to the frontier',
    doneText:'The envoy exchanged tribute seals and reaffirmed border harmony.',
    buildText:'The Secretariat expanded imperial tuntian estates outside Beijing.',
    guideLabel:'tuntian grain estates'
   },
   frontier:{
    role:'marshal',kind:'train',building:'fort',
    targets:null,
    label:'Inspect and drill the capital garrison',
    doneText:'The capital banners completed northern frontier drills.',
    buildText:'The Ministry of Works reinforced the northern walls of Beijing.',
    guideLabel:'northern watch-forts'
   }
  },
  relief:{heading:'Imperial Condolence Relief',divisor:1.7,unrestDelta:6,opinionGain:11,opinionLoss:14,grievanceWeight:44,
   paidMsg:cost=>'The Treasury distributed '+cost+' gold in condolence silver to bereaved banners.',
   refusedMsg:'The Secretariat withheld condolence silver from the fallen households.',
   grievance:'withheld condolence silver after defeat'},
  petition:{
   pensionGold:130,legitimacyGain:7,opinionGain:24,prestigeGain:0,
   honourLabel:'Bestow a Grand Secretary stipend',
   honourMsg:(name,gold)=>name+' received '+gold+' gold in imperial silver. The Secretariat upheld the Mandate.',
   charterName:'Edict of Harmony',
   charterStability:7,charterPrestigeLoss:3,
   charterMsg:'The Edict of Harmony calmed local officials while curbing court display.',
   successionCharterStability:4,
   successionCharterMsg:'The Edict of Harmony steadied the ministries across the transition of reigns.',
   successionHonourLegitimacy:5,
   successionHonourMsg:name=>name+' attested the Mandate for the new Emperor.',
   successionLostMsg:'The minister retired from the Secretariat before the succession; no endorsement followed.'
  },
  cancelMsg:name=>name+' left the Grand Secretariat before completing the assignment. Select a new commission.',
  battleHint:'Select a garrison army’s province and march into a neighboring hostile district. Fight the battle live or auto-resolve, then return here to rule on condolence silver.'
 }
};

export const CHAPTER_REALMS=Object.freeze(Object.keys(COURT_CHAPTERS));

function eligible(g){
 const realm=g?.player;
 if(!realm||!Object.hasOwn(COURT_CHAPTERS,realm))return null;
 if(!humanControlsRealm(g,realm))return null;
 return realm;
}
function store(g,realm){
 return g.courtChapters?.[realm]||null;
}
function remember(g,chapter,text){
 chapter.lines.push({year:g.year,text});
 if(chapter.lines.length>24)chapter.lines.shift();
 g.log.unshift({date:String(g.year),text});
 g.log.length=Math.min(30,g.log.length);
}
function pickTarget(g,realm,route){
 if(route.kind==='train')return councilTaskTargets(g,realm,'marshal','train')[0]||null;
 const legal=councilTaskTargets(g,realm,route.role,route.kind);
 if(route.targets){
  const preferred=route.targets.find(id=>legal.includes(id));
  if(preferred)return preferred;
 }
 return legal[0]||null;
}

export function courtChapterOrder(g,world,action){
 const realm=eligible(g);
 if(!realm)return fail('No bespoke court chapter is active for this realm.');
 const spec=COURT_CHAPTERS[realm],f=g.factions[realm],court=g.politics.realms[realm];
 const chapter=store(g,realm);
 if(!chapter){
  if(!Object.hasOwn(spec.routes,action))return fail('Choose a council commission.');
  const route=spec.routes[action];
  const target=pickTarget(g,realm,route);
  if(!target)return fail(route.kind==='train'?'Bring a field army home to drill.':'No eligible foreign court is available.');
  const capital=homeCapital(g,world);
  const baseline=capital?homeLevel(g,capital,route.building):0;
  const result=assignCouncilTask(g,realm,route.role,route.kind,target);
  if(!result.ok)return result;
  const task=g.councilTasks.realms[realm][route.role];
  const name=g.politics.people[task.person]?.name||'Minister';
  const targetName=g.factions[target]?.name||target;
  g.courtChapters??={};
  const next={realm,capital,baseline,route:action,kind:route.kind,target,doneText:route.doneText,name,person:task.person,stage:'working',ruler:court.ruler,lines:[]};
  g.courtChapters[realm]=next;
  remember(g,next,name+' accepted the commission'+(route.kind==='relations'?' toward '+targetName:'')+' for '+COUNCIL_TASKS[route.role][route.kind].cost+' gold.');
  return result;
 }
 const route=spec.routes[chapter.route];
 const report=chapter.battle;
 if(report?.pending&&['relief','levies'].includes(action)){
  const cost=report.cost;
  if(action==='relief'&&f.treasury<cost)return fail('Insufficient gold for the relief stipend.');
  const home=g.provinces[homeCapital(g,world)];
  if(!home||home.owner!==realm)return fail('Regain control of the capital first.');
  const minister=g.politics.people[chapter.person];
  if(action==='relief'){
   f.treasury-=cost;
   home.unrest=Math.max(0,home.unrest-spec.relief.unrestDelta);
   if(minister?.alive)changeOpinion(g,minister.id,court.ruler,spec.relief.opinionGain);
  }else{
   home.unrest=Math.min(100,home.unrest+spec.relief.unrestDelta);
   if(minister?.alive&&minister.realm===realm&&minister.id!==court.ruler){
    changeOpinion(g,minister.id,court.ruler,-spec.relief.opinionLoss);
    if(!report.victory)recordGrievance(g,minister.id,court.ruler,spec.relief.grievance,spec.relief.grievanceWeight);
   }
  }
  report.pending=false;
  report.decision=action;
  const msg=action==='relief'?spec.relief.paidMsg(cost):spec.relief.refusedMsg;
  remember(g,chapter,msg);
  recordCapitalMilestone(g,realm,msg);
  return ok(msg);
 }
 if(!route||chapter.stage==='closed')return fail('This chapter has ended.');
 if(action==='review'&&chapter.stage==='build')return openHometown(g,world);
 if(action==='build'&&chapter.stage==='build'){
  const opened=openHometown(g,world);
  if(!opened.ok)return opened;
  const id=homeCapital(g,world);
  const level=homeLevel(g,id,route.building);
  const result=queueHomeProject(g,world,realm,'building',route.building,id);
  if(!result.ok)return result;
  Object.assign(chapter,{stage:'building',id,level});
  remember(g,chapter,route.buildText);
  return result;
 }
 if(chapter.stage!=='petition'||!['honour','charter'].includes(action))return fail('Review the current petition.');
 const person=g.politics.people[chapter.person];
 const pet=spec.petition;
 if(action==='honour'){
  if(f.treasury<pet.pensionGold)return fail('The stipend requires '+pet.pensionGold+' gold.');
  if(!person?.alive||person.realm!==realm)return fail('The original minister is unavailable. Issue the public charter instead.');
  f.treasury-=pet.pensionGold;
  changeOpinion(g,person.id,court.ruler,pet.opinionGain);
  person.wealth=(person.wealth||0)+pet.pensionGold;
  f.legitimacy=Math.min(100,f.legitimacy+pet.legitimacyGain);
  if(pet.prestigeGain)f.prestige=(f.prestige||0)+pet.prestigeGain;
  remember(g,chapter,pet.honourMsg(chapter.name,pet.pensionGold));
 }else{
  f.stability=Math.min(100,f.stability+pet.charterStability);
  f.prestige=Math.max(0,f.prestige-pet.charterPrestigeLoss);
  remember(g,chapter,pet.charterMsg);
 }
 chapter.ruler=court.ruler;
 recordCapitalMilestone(g,realm,chapter.lines.at(-1).text);
 chapter.stage='closed';
 chapter.verdict=action;
 return ok('The petition has been recorded for your heir.');
}

export function completeChapterTask(g,realm,task){
 const spec=COURT_CHAPTERS[realm];
 const c=store(g,realm);
 if(!spec||!c||c.stage!=='working'||c.person!==task.person)return false;
 const route=spec.routes[c.route];
 if(!route||task.kind!==route.kind)return false;
 if(route.kind==='relations'&&c.target&&task.target!==c.target)return false;
 c.stage='build';
 remember(g,c,route.doneText);
 return true;
}

export function advanceCourtChapters(g){
 const realm=eligible(g);
 if(!realm)return;
 const c=store(g,realm);
 const spec=COURT_CHAPTERS[realm];
 if(!c||!spec||!Object.hasOwn(spec.routes,c.route))return;
 const route=spec.routes[c.route],court=g.politics.realms[realm];
 if(c.stage==='working'&&g.councilTasks.realms[realm]?.[route.role]?.person!==c.person){
  g.log.unshift({date:String(g.year),text:spec.cancelMsg(c.name)});
  g.log.length=Math.min(30,g.log.length);
  delete g.courtChapters[realm];
  return;
 }
 if(c.stage==='build'){
  const home=g.hometown?.realms?.[realm];
  const id=home?.capital;
  const level=id?homeLevel(g,id,route.building):0;
  if(id&&g.provinces[id]?.owner===realm&&id===c.capital&&level>c.baseline){
   c.stage='petition';
   remember(g,c,'The '+route.building+' upgrade was completed through Living Capital. The minister asks for recognition.');
  }else if(id&&home.queue.some(q=>q.type==='building'&&q.key===route.building&&q.province===id)){
   Object.assign(c,{stage:'building',id,level});
  }else if(home&&g.provinces[home.capital]?.owner===realm&&level>=10){
   c.stage='petition';
   remember(g,c,'The capital already holds a fully upgraded '+route.building+'. The council requests recognition.');
  }
 }
 if(c.stage==='building'){
  const home=g.hometown?.realms?.[realm];
  if(g.provinces[c.id]?.owner===realm&&homeLevel(g,c.id,route.building)>c.level){
   c.stage='petition';
   remember(g,c,'The '+route.building+' opened. The council asks who deserves credit.');
  }else if(!home?.queue.some(q=>q.key===route.building&&q.province===c.id))c.stage='build';
 }
 if(c.stage==='closed'&&!c.inherited&&court.ruler&&court.ruler!==c.ruler){
  const f=g.factions[realm],minister=g.politics.people[c.person],pet=spec.petition;
  if(c.verdict==='charter'){
   f.stability=Math.min(100,f.stability+pet.successionCharterStability);
   remember(g,c,pet.successionCharterMsg);
  }else if(minister?.alive&&court.council[route.role]===c.person){
   f.legitimacy=Math.min(100,f.legitimacy+pet.successionHonourLegitimacy);
   remember(g,c,pet.successionHonourMsg(c.name));
  }else{
   remember(g,c,pet.successionLostMsg);
  }
  c.inherited=true;
 }
}

export function recordChapterBattle(g,enemy,province,victory,losses){
 const realm=eligible(g);
 if(!realm||!g.factions[enemy]||enemy===realm)return;
 const c=store(g,realm);
 const spec=COURT_CHAPTERS[realm];
 if(!c||!spec)return;
 const name=g.factions[enemy].name||enemy;
 const event={enemy,province,victory,losses,turn:g.turn};
 (c.campaigns??=[]).unshift(event);
 c.campaigns.length=Math.min(12,c.campaigns.length);
 remember(g,c,(victory?'Victory':'Defeat')+' against '+name+'. '+losses+' of our troops lost.');
 if(c.battle?.pending){
  c.battle.losses+=losses;
  c.battle.victory&&=victory;
 }else c.battle={...event,pending:losses>0};
 c.battle.cost=Math.ceil(c.battle.losses/spec.relief.divisor);
}

export function courtChapterPanel(g,world,esc){
 const realm=eligible(g);
 if(!realm)return '';
 const spec=COURT_CHAPTERS[realm];
 const c=store(g,realm);
 const button=(action,label)=>'<button type="button" class="v2-button" data-action="court-chapter" data-type="'+action+'">'+esc(label)+'</button>';
 let body='';
 if(!c){
  body='<p>'+esc(spec.intro)+'</p>';
  for(const [key,r] of Object.entries(spec.routes)){
   const advisor=g.politics.people[g.politics.realms[realm].council[r.role]];
   const task=COUNCIL_TASKS[r.role][r.kind];
   body+=button(key,(advisor?.name||'Vacant office')+' · '+r.label+' · '+task.cost+' gold → '+r.building);
  }
  body+='<p>After assigning a minister, advance time. Return here to commission the capital work and decide who earns the credit.</p>';
 }else{
  if(!Object.hasOwn(spec.routes,c.route))return '';
  const route=spec.routes[c.route],pet=spec.petition;
  body=c.lines.map(line=>'<p>'+esc(String(line.year)+' · '+line.text)+'</p>').join('');
  if(c.battle?.pending){
   body+='<h4>'+esc(spec.relief.heading)+'</h4><p>'+c.battle.losses+' casualties await a ruling.</p>'+
    button('relief','Pay '+c.battle.cost+' gold · capital unrest −'+spec.relief.unrestDelta+', minister opinion +'+spec.relief.opinionGain)+
    button('levies','Withhold relief · unrest +'+spec.relief.unrestDelta+', minister opinion −'+spec.relief.opinionLoss+(c.battle.victory?'':' and a grievance'));
  }
  if(c.stage==='working'){
   const task=g.councilTasks.realms[realm]?.[route.role];
   body+='<p>Advance time to finish the council assignment. '+(task?task.progress+' / '+task.required+' progress.':'')+'</p>';
  }
  if(c.stage==='build'){
   const id=homeCapital(g,world);
   const quote=g.hometown?.realms?.[realm]&&id?homeProjectQuote(g,world,realm,'building',route.building,id):null;
   body+=!id?'<p>Capital project suspended. Regain control of the capital to resume construction.</p>':!quote?button('review','Review capital resources'):quote.ok?button('build','Upgrade '+route.building+' · '+Object.entries(quote.price).filter(([,v])=>v>0).map(([k,v])=>v+' '+k).join(' · ')):
    '<p>'+esc(quote?.msg||'Open your Living Capital to review construction costs.')+'</p>';
  }
  if(c.stage==='building')body+='<p>Advance time while the capital project is built.</p>';
  if(c.stage==='petition'){
   body+=button('honour',pet.honourLabel+' · −'+pet.pensionGold+' gold, +'+pet.legitimacyGain+' legitimacy'+(pet.prestigeGain?', +'+pet.prestigeGain+' prestige':'')+', +'+pet.opinionGain+' opinion. Retain them for succession support.')+
    button('charter','Issue the '+pet.charterName+' · +'+pet.charterStability+' stability, −'+pet.charterPrestigeLoss+' prestige. Survives succession.');
  }
 }
 body+='<details><summary>How to fight a border battle</summary>'+esc(spec.battleHint)+'</details>';
 return '<section class="realm-overview court-chapter" data-chapter-realm="'+esc(realm)+'"><h3>'+esc(spec.title)+'</h3>'+body+'</section>';
}
