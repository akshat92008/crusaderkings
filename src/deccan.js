// This optional court chapter follows real assignments and capital construction.
import {changeOpinion} from './chronicle-systems.js';
import {recordGrievance} from './character-agency.js';
import {assignCouncilTask,councilTaskTargets,COUNCIL_TASKS} from './council-tasks.js';
import {recordCapitalMilestone,homeCapital,homeLevel,homeProjectQuote,openHometown,queueHomeProject} from './hometown.js';
import {humanControlsRealm} from './player-career.js';

const realm='vijayanagara';
const routes={
 treaty:{role:'chancellor',kind:'relations',building:'market',label:'Dispatch an envoy across the Krishna to Bidar',cost:30},
 defence:{role:'marshal',kind:'train',building:'granary',label:'Drill the Hampi garrison and border horse',cost:40}
};
const fail=msg=>({ok:false,msg});
const ok=msg=>({ok:true,msg});
function eligible(g){
 return g.player===realm && g.factions.bahmani && humanControlsRealm(g,realm);
}
function remember(g,chapter,text){
 chapter.lines.push({year:g.year,text});
 if(chapter.lines.length>24)chapter.lines.shift();
 g.log.unshift({date:String(g.year),text});
 g.log.length=Math.min(30,g.log.length);
}
export function deccanOrder(g,world,action){
 if(!eligible(g))return fail('A ruling Vijayanagara court is required.');
 const f=g.factions[realm],court=g.politics.realms[realm];
 const chapter=g.deccan;
 if(!chapter){
  if(!Object.hasOwn(routes,action))return fail('Choose a council assignment.');
  const route=routes[action];
  const target=action==='treaty'?'bahmani':councilTaskTargets(g,realm,'marshal','train')[0];
  if(!target)return fail('Bring a field army home to train.');
  const capital=homeCapital(g,world);
  const baseline=capital?homeLevel(g,capital,route.building):0;
  const result=assignCouncilTask(g,realm,route.role,route.kind,target);
  if(!result.ok)return result;
  const task=g.councilTasks.realms[realm][route.role];
  const name=g.politics.people[task.person].name;
  g.deccan={capital,baseline,route:action,name,person:task.person,stage:'working',ruler:court.ruler,lines:[]};
  remember(g,g.deccan,name+' accepted the commission for '+route.cost+' gold.');
  return result;
 }
 const route=routes[chapter.route];
 const report=chapter.battle;
 if(report?.pending && ['relief','levies'].includes(action)){
  const cost=report.cost;
  if(action==='relief'&&f.treasury<cost)return fail('Insufficient gold for the families.');
  const home=g.provinces[homeCapital(g,world)];
  if(!home||home.owner!==realm)return fail('Regain control of the capital first.');
  const minister=g.politics.people[chapter.person];
  if(action==='relief'){
   f.treasury-=cost;
   home.unrest=Math.max(0,home.unrest-6);
   if(minister?.alive)changeOpinion(g,minister.id,court.ruler,10);
  }else{
   home.unrest=Math.min(100,home.unrest+6);
   if(minister?.alive&&minister.realm===realm&&minister.id!==court.ruler){
    changeOpinion(g,minister.id,court.ruler,-15);
    if(!report.victory)recordGrievance(g,minister.id,court.ruler,'abandoned families after defeat',45);
   }
  }
  report.pending=false;
  report.decision=action;
  const msg=action==='relief'?'The crown released '+cost+' gold to bereaved households across Hampi and the Raichur march.':'The royal treasury withheld stipends from the families of the fallen.';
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
  remember(g,chapter,'The royal stewards commissioned a '+route.building+' expansion in the capital.');
  return result;
 }
 if(chapter.stage!=='petition'||!['honour','charter'].includes(action))return fail('Review the current petition.');
 const person=g.politics.people[chapter.person];
 if(action==='honour'){
  if(f.treasury<100)return fail('The pension requires 100 gold.');
  if(!person?.alive||person.realm!==realm)return fail('The original minister is unavailable. Issue a public charter.');
  f.treasury-=100;
  changeOpinion(g,person.id,court.ruler,25);
  person.wealth=(person.wealth||0)+100;
  f.legitimacy=Math.min(100,f.legitimacy+5);
  remember(g,chapter,chapter.name+' received 100 gold from the Sangama treasury. The court endorsed the crown.');
 }else{
  f.stability=Math.min(100,f.stability+5);
  f.prestige=Math.max(0,f.prestige-3);
  remember(g,chapter,'A royal shasana charter steadied the merchant guilds and temples at the cost of court ceremony.');
 }
 chapter.ruler=court.ruler;
 recordCapitalMilestone(g,realm,chapter.lines.at(-1).text);
 chapter.stage='closed';
 chapter.verdict=action;
 return ok('The petition has been recorded for your heir.');
}

export function advanceDeccan(g){
 const c=g.deccan;
 if(!c||!eligible(g)||!Object.hasOwn(routes,c.route))return;
 const route=routes[c.route],court=g.politics.realms[realm];
 if(c.stage==='working'&&g.councilTasks.realms[realm]?.[route.role]?.person!==c.person){
  g.log.unshift({date:String(g.year),text:c.name+' could not complete the commission. Choose a new assignment in the Deccan court.'});
  delete g.deccan;
  return;
 }
 if(c.stage==='build'){
  const home=g.hometown?.realms?.[realm];
  const id=home?.capital;
  const level=id?homeLevel(g,id,route.building):0;
  if(id&&g.provinces[id]?.owner===realm&&id===c.capital&&level>c.baseline){
   c.stage='petition';
   remember(g,c,'The '+route.building+' was upgraded through Living Capital. The minister asks for recognition.');
  }else if(id&&home.queue.some(q=>q.type==='building'&&q.key===route.building&&q.province===id)){
   Object.assign(c,{stage:'building',id,level});
  }else if(home&&g.provinces[home.capital]?.owner===realm&&level>=10){
   c.stage='petition';
   remember(g,c,'The capital already has a fully upgraded '+route.building+'. The council requests recognition.');
  }
 }
 if(c.stage==='building'){
  const home=g.hometown?.realms?.[realm];
  if(g.provinces[c.id]?.owner===realm&&homeLevel(g,c.id,route.building)>c.level){
   c.stage='petition';
   remember(g,c,'The '+route.building+' opened. The council asks who deserves the credit.');
  }else if(!home?.queue.some(q=>q.key===route.building&&q.province===c.id))c.stage='build';
 }
 if(c.stage==='closed'&&!c.inherited&&court.ruler&&court.ruler!==c.ruler){
  const f=g.factions[realm],minister=g.politics.people[c.person];
  if(c.verdict==='charter'){
   f.stability=Math.min(100,f.stability+3);
   remember(g,c,'The charter endured. Local support steadied the new reign.');
  }else if(minister?.alive&&court.council[route.role]===c.person){
   f.legitimacy=Math.min(100,f.legitimacy+3);
   remember(g,c,c.name+' publicly endorsed the successor.');
  }else remember(g,c,'The minister left office before the succession. The pension bought no endorsement.');
  c.inherited=true;
 }
}

export function recordDeccanBattle(g,enemy,province,victory,losses){
 const c=g.deccan;
 if(!c||!eligible(g)||!g.factions[enemy]||enemy===realm)return;
 const name=g.factions[enemy].name||enemy;
 const event={enemy,province,victory,losses,turn:g.turn};
 (c.campaigns??=[]).unshift(event);
 c.campaigns.length=Math.min(12,c.campaigns.length);
 remember(g,c,(victory?'Victory':'Defeat')+' against '+(enemy==='bahmani'?'the Bahmani court':name)+'. '+losses+' of our troops lost.');
 // Further battles add to the outstanding claim instead of erasing unpaid casualties.
 if(c.battle?.pending){
  c.battle.losses+=losses;
  c.battle.victory&&=victory;
 }else c.battle={...event,pending:losses>0};
 c.battle.cost=Math.ceil(c.battle.losses/2);
}

export function deccanPanel(g,world,esc){
 if(!eligible(g))return '';
 const c=g.deccan;
 const button=(action,label)=>'<button type="button" class="v2-button" data-action="deccan" data-type="'+action+'">'+esc(label)+'</button>';
 let body='';
 if(!c){
  body='<p>Across the Krishna River, the Bahmani court at Bidar measures the strength of Mallikarjuna Raya’s young reign. Dispatch a royal envoy to quiet the Raichur frontier or drill the household forces along the Hampi ridges—either path demands a lasting capital work.</p>';
  for(const [key,r] of Object.entries(routes)){
   const advisor=g.politics.people[g.politics.realms[realm].council[r.role]];
   const task=COUNCIL_TASKS[r.role][r.kind];
   body+=button(key,(advisor?.name||'Vacant office')+' · '+r.label+' · '+task.cost+' gold → '+r.building);
  }
  body+='<p>After issuing the commission, advance time until your minister returns. Then raise the civic work in your Living Capital and decree whether credit rests with the minister or the realm.</p>';
 }else{
  if(!Object.hasOwn(routes,c.route))return '';
  const route=routes[c.route];
  body=c.lines.map(line=>'<p>'+esc(String(line.year)+' · '+line.text)+'</p>').join('');
  if(c.battle?.pending)body+='<h4>Families of the fallen</h4><p>'+c.battle.losses+' casualties await a ruling.</p>'+
   button('relief','Pay '+c.battle.cost+' gold · capital unrest −6, minister opinion +10')+
   button('levies','Withhold relief · unrest +6, minister opinion −15'+(c.battle.victory?'':' and a grievance'));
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
  if(c.stage==='petition')body+=button('honour','Honour the minister · −100 gold, +5 legitimacy, +25 opinion. Retain them to endorse your heir.')+button('charter','Issue a royal shasana charter · +5 stability, −3 prestige. Guild backing endures past succession.');
 }
 body+='<details><summary>How to fight a border battle</summary>Select a field army’s province and march into a connected hostile province across the Deccan frontier. During deployment choose Begin Attack to command the regiments live or Auto-resolve to finish immediately. Select a regiment and use Move to point to reposition it. Return here after casualties to rule on relief for the fallen.</details>';
 return '<section class="realm-overview deccan"><h3>The Deccan court</h3>'+body+'</section>';
}
