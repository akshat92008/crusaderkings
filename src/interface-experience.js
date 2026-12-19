export const FLAGSHIP_OPENERS = Object.freeze({
 vijayanagara: Object.freeze({
  badge: 'Karnata Opening',
  capitalLabel: 'Vijayanagara',
  crownLabel: 'Open Deccan court',
  crownHint: 'Commission a Bahmani envoy or train the home army in The Deccan court',
  battleHint: 'Test royal elephants and formations against a Bahmani border force',
  firstDecision: 'First decision: Open The Deccan court to send an envoy to Bahmani or drill your home army.',
  showcaseRivals: Object.freeze(['bahmani'])
 }),
 france: Object.freeze({
  badge: 'Valois Opening',
  capitalLabel: 'Paris',
  crownLabel: 'Open Estates',
  crownHint: 'Bind the great peers or drill the compagnies d’ordonnance in The Estates of the Dauphin',
  battleHint: 'Drill heavy lances against Burgundy or England in a practice field battle',
  firstDecision: 'First decision: Open The Estates of the Dauphin to dispatch a peerage envoy or drill the ordonnance.',
  showcaseRivals: Object.freeze(['burgundy', 'england', 'brittany'])
 }),
 ottomans: Object.freeze({
  badge: 'Sublime Porte Opening',
  capitalLabel: 'Edirne',
  crownLabel: 'Open Divan',
  crownHint: 'Send a chaush envoy or drill the household corps in The Divan of Edirne',
  battleHint: 'Test Janissary volleys against Mamluk or Venetian border forces',
  firstDecision: 'First decision: Open The Divan of Edirne to dispatch a chaush envoy or drill the household corps.',
  showcaseRivals: Object.freeze(['mamluks', 'venice', 'qara'])
 }),
 ming: Object.freeze({
  badge: 'Grand Ming Opening',
  capitalLabel: 'Beijing',
  crownLabel: 'Open Secretariat',
  crownHint: 'Affirm tributary seals or drill the northern garrison in The Grand Secretariat',
  battleHint: 'Test banner crossbows against Oirat or Joseon frontier forces',
  firstDecision: 'First decision: Open The Grand Secretariat to affirm tributary seals or drill capital banners.',
  showcaseRivals: Object.freeze(['oirats', 'joseon', 'dai-viet'])
 })
});

export function createPageHistory(limit=40){let entries=[{tab:'realm',character:null,section:''}],cursor=0;return {reset(){entries=[{tab:'realm',character:null,section:''}];cursor=0;},visit(entry){const current=entries[cursor];if(current.tab===entry.tab&&current.character===entry.character&&current.section===entry.section)return;entries=entries.slice(0,cursor+1);entries.push({...entry});if(entries.length>limit)entries.shift();cursor=entries.length-1;},back(){if(cursor>0)cursor--;return {...entries[cursor]};},forward(){if(cursor<entries.length-1)cursor++;return {...entries[cursor]};},get canBack(){return cursor>0;},get canForward(){return cursor<entries.length-1;}};}

export function campaignGuide(g,stats){
 const p=g.player,f=g.factions[p],r=g.politics?.realms?.[p];
 const unassigned=Object.values(g.armies||{}).filter(a=>a.owner===p&&(a.infantry+a.archers+a.cavalry)>0&&!g.naval?.voyages?.[a.id]&&!g.military?.armies?.[a.id]?.commander).length;
 const h=g.hometown?.realms?.[p];
 const builtAny=(h?.level||1)>1||(h?.queue?.length||0)>0||Object.values(g.hometown?.buildings||{}).some(row=>Object.values(row||{}).some(v=>v>0));
 const councilAssigned=Object.keys(g.councilTasks?.realms?.[p]||{}).length>0;
 const treatyOrPact=Object.keys(f?.treaties||{}).length>0||Object.keys(g.diplomacy?.pacts||{}).some(k=>k.includes(p));
 const steps=[
  {tab:'dynasty',label:'Know your succession',detail:'Inspect your ruler, royal heir and succession law.',done:!!r?.heir},
  {tab:'military',label:'Prepare your armies',detail:'Assign commanders before marching into danger.',done:unassigned===0},
  {tab:'economy',label:'Balance your treasury',detail:'Compare monthly revenue, Steward deficit advice, and food supply.',done:f.treasury>=0&&stats.balance>=0},
  {tab:'council',label:'Staff your Royal Council',detail:'Assign active councilor missions or enable council auto-delegation.',done:Object.keys(r?.council||{}).length>0&&councilAssigned},
  {tab:'realm',label:'Develop your Living Capital',detail:'Open Hometown on map to expand farms, buildings, and workforce.',done:builtAny},
  {tab:'diplomacy',label:'Secure frontier diplomacy',detail:'Review neighbors, non-aggression pacts, or alliances.',done:treatyOrPact}
 ];
 const hasPostStartChronicle=(g.chronicles?.history||[]).some(x=>x.realm===p&&(x.turn||0)>0);
 const hasExtraCrossroad=(g.crossroads?.realms?.[p]?.adopted||[]).some(id=>id!=='gunpowder_foundry');
 const chapterActive=!!g.courtChapters?.[p];
 if(p==='vijayanagara'){
  steps.push({tab:'stories',label:'Karnata Flagship (First 15 Min)',detail:'Patronize Amara-Nayaka estates, inspect War Elephants in 2D Battle Showcase, and build temple anicuts.',done:!!g.deccan||hasExtraCrossroad||hasPostStartChronicle});
 }else if(p==='france'){
  steps.push({tab:'realm',label:'Valois Flagship (First 15 Min)',detail:'Open The Estates of the Dauphin to dispatch a royal embassy or drill the compagnies d’ordonnance, then charter a landmark in Paris.',done:chapterActive||hasPostStartChronicle});
 }else if(p==='ottomans'){
  steps.push({tab:'realm',label:'Sublime Porte Flagship (First 15 Min)',detail:'Open The Divan of Edirne to send a chaush envoy or drill the household corps, then endow imperial fountains or Rumelian bastions.',done:chapterActive||hasPostStartChronicle});
 }else if(p==='ming'){
  steps.push({tab:'realm',label:'Grand Ming Flagship (First 15 Min)',detail:'Open The Grand Secretariat to affirm tributary seals or drill Beijing’s banners, then expand tuntian estates or northern watch-forts.',done:chapterActive||hasPostStartChronicle});
 }
 return steps;
}

export function speedDelay(value){return [750,1500,2500].includes(Number(value))?Number(value):1500;}
