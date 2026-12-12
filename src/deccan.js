// This optional court chapter follows real assignments and capital construction.
import {assignCouncilTask,councilTaskTargets} from './council-tasks.js';
import {homeCapital,homeLevel,homeProjectQuote,openHometown,queueHomeProject} from './hometown.js';
import {humanControlsRealm} from './player-career.js';

const realm='vijayanagara';
const routes={
 treaty:{role:'chancellor',kind:'relations',building:'market',label:'Send an envoy to the Bahmani court',cost:30},
 defence:{role:'marshal',kind:'train',building:'granary',label:'Train the home army',cost:40}
};
const fail=msg=>({ok:false,msg});
const ok=msg=>({ok:true,msg});
function eligible(g){
 return g.player===realm && g.factions.bahmani && humanControlsRealm(g,realm);
}
function remember(g,chapter,text){
 chapter.lines.push({year:g.year,text});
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
  const result=assignCouncilTask(g,realm,route.role,route.kind,target);
  if(!result.ok)return result;
  const task=g.councilTasks.realms[realm][route.role];
  const name=g.politics.people[task.person].name;
  g.deccan={route:action,name,person:task.person,stage:'working',ruler:court.ruler,lines:[]};
  remember(g,g.deccan,name+' accepted the commission for '+route.cost+' gold.');
  return result;
 }
 const route=routes[chapter.route];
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
  remember(g,chapter,'The court commissioned a '+route.building+' upgrade.');
  return result;
 }
 if(chapter.stage!=='petition'||!['honour','charter'].includes(action))return fail('Review the current petition.');
 const person=g.politics.people[chapter.person];
 if(action==='honour'){
  if(f.treasury<100)return fail('The pension requires 100 gold.');
  if(!person?.alive||person.realm!==realm)return fail('The original minister is unavailable. Issue a public charter.');
  f.treasury-=100;
  person.wealth=(person.wealth||0)+100;
  f.legitimacy=Math.min(100,f.legitimacy+5);
  remember(g,chapter,chapter.name+' received 100 gold. The court endorsed the crown.');
 }else{
  f.stability=Math.min(100,f.stability+5);
  f.prestige=Math.max(0,f.prestige-3);
  remember(g,chapter,'A public charter strengthened local order at the cost of court prestige.');
 }
 chapter.stage='closed';
 chapter.verdict=action;
 return ok('The petition has been recorded for your heir.');
}

export function advanceDeccan(g){
 const c=g.deccan;
 if(!c||!eligible(g)||!Object.hasOwn(routes,c.route))return;
 const route=routes[c.route],court=g.politics.realms[realm];
 if(c.stage==='working'&&g.councilTasks.realms[realm]?.[route.role]?.person!==c.person){
  delete g.deccan;
  return;
 }
 if(c.stage==='build'){
  const home=g.hometown?.realms?.[realm];
  if(home&&g.provinces[home.capital]?.owner===realm&&homeLevel(g,home.capital,route.building)>=10){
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

export function deccanPanel(g,world,esc){
 if(!eligible(g))return '';
 const c=g.deccan;
 const button=(action,label)=>'<button type="button" class="v2-button" data-action="deccan" data-type="'+action+'">'+esc(label)+'</button>';
 let body='';
 if(!c){
  body='<p>The Bahmani court is watching. Invest in diplomatic ties or prepare your army. Both paths call for a capital project.</p>';
  for(const [key,r] of Object.entries(routes))body+=button(key,r.label+' · '+r.cost+' gold → '+r.building);
 }else{
  if(!Object.hasOwn(routes,c.route))return '';
  const route=routes[c.route];
  body=c.lines.map(line=>'<p>'+esc(String(line.year)+' · '+line.text)+'</p>').join('');
  if(c.stage==='working')body+='<p>Advance time to finish the council assignment.</p>';
  if(c.stage==='build'){
   const id=homeCapital(g,world);
   const quote=g.hometown?.realms?.[realm]&&id?homeProjectQuote(g,world,realm,'building',route.building,id):null;
   body+=!quote?button('review','Review capital resources'):quote.ok?button('build','Upgrade '+route.building+' · '+Object.entries(quote.price).filter(([,v])=>v>0).map(([k,v])=>v+' '+k).join(' · ')):
    '<p>'+esc(quote?.msg||'Open your Living Capital to review construction costs.')+'</p>';
  }
  if(c.stage==='building')body+='<p>Advance time while the capital project is built.</p>';
  if(c.stage==='petition')body+=button('honour','Honour the minister · −100 gold, +5 legitimacy. Retain them for succession support.')+button('charter','Grant a public charter · +5 stability, −3 prestige. The charter survives succession.');
 }
 return '<section class="realm-overview deccan"><h3>The Deccan court</h3>'+body+'</section>';
}
