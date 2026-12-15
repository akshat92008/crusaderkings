import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,advanceMonth,snapshot,restoreGame} from '../src/simulation.js';
import {buildHistoricalWorld,expandHistoricalWorld,densifyHistoricalWorld} from '../src/historical-world.js';
import {populateGlobalKingdoms} from '../src/world-kingdoms-1450.js';
import {VASSAL_CONTRACT_CLAUSES,vassalContractAction,obligationProfile,feudalHierarchy} from '../src/feudal-obligations.js';
import {revokeTitle,initFeudal} from '../src/feudal-systems.js';
import {estateDisputeAction,initEstateConflicts} from '../src/estate-conflicts.js';
import {intrigueAction,plotPowerBreakdown,counterBlackmailThreats,hookStrength} from '../src/intrigue-systems.js';
import {ensureDeepSystems,joinSociety,advanceSocietyRank,societyMission,contributeToCrusade} from '../src/ck2-deep-systems.js';
import {holyWarCommandView} from '../src/faith-institutions.js';
import {successionLineView} from '../src/succession-systems.js';
import {marriageStrategicPreview} from '../src/dynastic-ties.js';
import {governmentOverviewView} from '../src/government-institutions.js';
import {DLC_EMERGENT_EVENTS,bindEmergentCast,currentEmergentEvent,emergentAction,characterBonds} from '../src/emergent-content.js';
import {explainCharacter} from '../src/character-explain.js';
import {buildMonthlyDispatch} from '../src/dispatch-ui.js';
import {
 renderVassalDirectory,renderIntrigue,renderIdentity,
 renderDynasty,renderInstitutions,renderExpanded,renderCharacter
} from '../src/kingdom-ui.js';

const baseWorld=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const histData=JSON.parse(readFileSync(new URL('../data/historical-polities-1450.json',import.meta.url)));
let cachedAtlas=null;
function fullAtlas(){
 if(!cachedAtlas){
  cachedAtlas=populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(baseWorld,histData))));
 }
 return cachedAtlas;
}

function pickVassal(g,realm){
 const rulerId=g.politics.realms[realm].ruler;
 const [province,holding]=Object.entries(g.politics.holdings).find(([,h])=>h.realm===realm&&h.lord&&h.lord!==rulerId);
 return {province,holding,lord:g.politics.people[holding.lord],ruler:g.politics.people[rulerId]};
}

test('CK2 Mastery Pillar 1: Individual Feudal Contracts, Title Protection, Hook Coercion (0 Tyranny), and Private Vassal War Interventions',()=>{
 const atlas=fullAtlas();
 const g=createGame(atlas,'france',4101);
 const realm='france';
 const f=initFeudal(g,atlas);
 const {province,holding,lord}=pickVassal(g,realm);
 assert.equal(Object.keys(VASSAL_CONTRACT_CLAUSES).length,4);

 // Find actual county title for this province (feudalTier==='county' / id==='c:'+province)
 const countyTitle=Object.values(f.titles).find(t=>t.realm===realm&&t.province===province&&(t.feudalTier==='county'||t.tier==='province'));
 assert.ok(countyTitle,'Expected county title for vassal holding');

 // Grant Title Protection -> blocks arbitrary revokeTitle
 const grantRes=vassalContractAction(g,realm,province,'title_protection:grant');
 assert.equal(grantRes.ok,true);
 assert.equal(holding.contracts.title_protection,true);
 const revRes=revokeTitle(g,atlas,realm,countyTitle.id);
 assert.equal(revRes.ok,false,'Title Revocation Protection contract must block arbitrary title revocation');
 assert.ok(revRes.msg.includes('Title Revocation Protection'),`Unexpected message: ${revRes.msg}`);

 // Advance past 12-month contract negotiation cooldown and grant Border March Charter
 g.turn+=12;
 const beforeProfile=obligationProfile(g,realm,feudalHierarchy(g,realm));
 const marchRes=vassalContractAction(g,realm,province,'march_charter:grant');
 assert.equal(marchRes.ok,true);
 const afterProfile=obligationProfile(g,realm,feudalHierarchy(g,realm));
 assert.ok(afterProfile.levy>beforeProfile.levy,'March charter should raise realm levy obligation profile');
 assert.ok(afterProfile.tax<beforeProfile.tax,'March charter should discount realm tax obligation profile');

 // Hook coercion raises vassal tax obligation with 0 legitimacy loss and consumes hook
 g.intrigue.hooks[realm+':'+lord.id]={realm,person:lord.id,kind:'treason',strength:3,tier:'strong',expires:g.turn+36};
 const legBefore=g.factions[realm].legitimacy;
 const hookTax=vassalContractAction(g,realm,province,'hook-tax');
 assert.equal(hookTax.ok,true);
 assert.equal(g.factions[realm].legitimacy,legBefore,'Hook-coerced tax obligation must cost 0 legitimacy');
 assert.equal(hookStrength(g,realm,lord.id),0,'Hook coercion must consume the held hook');

 // Private Vassal War interventions: enforce-hook, back-defender, tax-spoils
 const otherEntry=Object.entries(g.politics.holdings).find(([pid,h])=>pid!==province&&h.realm===realm&&h.lord&&h.lord!==lord.id&&h.lord!==g.politics.realms[realm].ruler);
 assert.ok(otherEntry);
 const [otherProv,otherHolding]=otherEntry;
 const ec=initEstateConflicts(g);
 ec.claims.dispute_1={id:'dispute_1',realm,claimant:lord.id,defender:otherHolding.lord,origin:province,target:otherProv,status:'feud',started:g.turn,deadline:g.turn+6};
 g.factions[realm].treasury=400;

 // Tax War Spoils
 const treasuryBefore=g.factions[realm].treasury;
 const taxRes=estateDisputeAction(g,realm,'dispute_1','tax-spoils');
 assert.equal(taxRes.ok,true,taxRes.msg);
 assert.ok(g.factions[realm].treasury>treasuryBefore);

 // Back Defender
 const backRes=estateDisputeAction(g,realm,'dispute_1','back-defender');
 assert.equal(backRes.ok,true,backRes.msg);
 assert.ok((ec.retinues[otherProv]?.troops||0)>=35);

 // Enforce Realm Peace via Hook (0g)
 g.intrigue.hooks[realm+':'+lord.id]={realm,person:lord.id,kind:'murder',strength:2,tier:'weak',expires:g.turn+24};
 const enfRes=estateDisputeAction(g,realm,'dispute_1','enforce-hook');
 assert.equal(enfRes.ok,true,enfRes.msg);
 assert.equal(ec.claims.dispute_1.status,'realm peace enforced');
 assert.equal(hookStrength(g,realm,lord.id),0);

 // Vassal Directory UI renders contracts & feud options cleanly
 ec.claims.dispute_2={id:'dispute_2',realm,claimant:lord.id,defender:otherHolding.lord,origin:province,target:otherProv,status:'feud',started:g.turn,deadline:g.turn+6};
 g.intrigue.hooks[realm+':'+lord.id]={realm,person:lord.id,kind:'murder',strength:2,tier:'weak',expires:g.turn+24};
 const vassalHtml=renderVassalDirectory(g,atlas,String,'loyalty');
 assert.ok(vassalHtml.includes('Individual Feudal Contract'));
 assert.ok(vassalHtml.includes('Hook: Raise Tax (0 Tyranny)'));
 assert.ok(vassalHtml.includes('Enforce Realm Peace (Hook, 0g)'));
 assert.ok(vassalHtml.includes('Back Defender'));
 assert.ok(vassalHtml.includes('Tax War Spoils'));
});

test('CK2 Mastery Pillar 2: Secret Societies, Multi-Agent Hook Coercion, Plot Power Breakdown, and Counter-Blackmail Defense',()=>{
 const g=createGame(baseWorld,'england',4102);
 const realm='england';
 const rulerId=g.politics.realms[realm].ruler;
 const {lord}=pickVassal(g,realm);
 const rival=Object.values(g.politics.people).find(p=>p.alive&&p.realm==='france');
 const agent=Object.values(g.politics.people).find(p=>p.alive&&p.realm===realm&&p.id!==rulerId&&p.id!==lord.id);
 assert.ok(rival&&agent);

 // Join Order of Shadows ('assassins_order') -> run mission -> advance rank
 const joinRes=joinSociety(g,'assassins_order');
 assert.equal(joinRes.ok,true,joinRes.msg);
 g.factions[realm].treasury=600;
 const missRes=societyMission(g);
 assert.equal(missRes.ok,true,missRes.msg);
 g.deepSystems.societies.memberships[rulerId].devotion=320;
 const advRes=advanceSocietyRank(g);
 assert.equal(advRes.ok,true,advRes.msg);
 assert.equal(g.deepSystems.societies.memberships[rulerId].rank,2);

 // Start assassination plot -> verify plotPowerBreakdown includes Order of Shadows bonus
 const startRes=intrigueAction(g,baseWorld,'start','assassinate',rival.id);
 assert.equal(startRes.ok,true,startRes.msg);
 const plot=Object.values(g.intrigue.plots).find(x=>x.realm===realm&&x.status==='active');
 assert.ok(plot,'Expected active plot');
 const bd1=plotPowerBreakdown(g,plot);
 assert.ok(bd1.societyBonus>=10,'Order of Shadows membership should grant plot power bonus');

 // Coerce co-conspirator via held hook for 0g -> adds +10% hookedBonus
 g.intrigue.hooks[realm+':'+agent.id]={realm,person:agent.id,kind:'bribe',strength:2,tier:'weak',expires:g.turn+24};
 const tBefore=g.factions[realm].treasury;
 const hookAgent=intrigueAction(g,baseWorld,'agent-hook',plot.id,agent.id);
 assert.equal(hookAgent.ok,true,hookAgent.msg);
 assert.equal(g.factions[realm].treasury,tBefore,'Hook-coerced agent recruitment must cost 0 gold');
 assert.equal(hookStrength(g,realm,agent.id),0);
 const bd2=plotPowerBreakdown(g,plot);
 assert.ok(bd2.hookedBonus>=10,'Hook-coerced co-conspirator should appear in plotPowerBreakdown');
 assert.ok(bd2.chance>bd1.chance,'Coerced co-conspirator should raise plot success chance');

 // Foreign rival holds blackmail hook on ruler -> counterBlackmailThreats detects it -> confess-secret neutralizes it
 g.intrigue.secrets.sec_ruler={id:'sec_ruler',person:rulerId,realm,kind:'adultery',severity:2,known:[realm,'france'],exposed:false};
 g.intrigue.hooks['france:'+rulerId]={realm:'france',person:rulerId,secret:'sec_ruler',kind:'adultery',strength:2,tier:'weak',expires:g.turn+36};
 const threats=counterBlackmailThreats(g,realm);
 assert.equal(threats.length,1);
 assert.ok(threats[0].holders.some(h=>h.toLowerCase().includes('france')));

 // Intrigue UI renders Counter-Blackmail Alert, Secret Societies, and Plot Power Breakdown
 const intrHtml=renderIntrigue(g,String);
 assert.ok(intrHtml.includes('COUNTER-BLACKMAIL ALERT'));
 assert.ok(intrHtml.includes('SECRET SOCIETIES &amp; COURT ORDERS'));
 assert.ok(intrHtml.includes('p1-plot-breakdown'));
 assert.ok(intrHtml.includes('Hooked +'));
 assert.ok(intrHtml.includes('Shadows +'));
 assert.ok(intrHtml.includes('Order of Shadows'));

 const confRes=intrigueAction(g,baseWorld,'confess-secret','sec_ruler');
 assert.equal(confRes.ok,true,confRes.msg);
 assert.equal(counterBlackmailThreats(g,realm).length,0,'Public confession must neutralize foreign blackmail hooks');
});

test('CK2 Mastery Pillar 3: Great Holy Wars, Crusade Contribution War-Chest, Conclave Command & Crown Dispatch Integration',()=>{
 const g=createGame(baseWorld,'france',4103);
 const realm='france';
 g.factions[realm].treasury=500;
 const ds=ensureDeepSystems(g);

 // Activate a Great Holy War / Crusade and contribute supplies
 ds.crusade={
  id:'crusade_test',kind:'Crusade',status:'active',callerFaith:'catholic',
  targetRealm:'ottomans',targetName:'Anatolia',calledBy:'france',warChest:800,
  started:g.turn,expires:g.turn+36,
  participants:['france','england'],
  pledged:{
   france:{realm:'france',contribution:12,troops:1500},
   england:{realm:'england',contribution:20,troops:1800}
  },
  beneficiaries:{}
 };
 const hw1=holyWarCommandView(g,realm);
 assert.ok(hw1.active);
 assert.equal(hw1.pledged,true);
 assert.ok(hw1.conclave.title.includes('College of Cardinals'));
 assert.ok(hw1.leaderboard.length>=2);

 const contribRes=contributeToCrusade(g,realm,25);
 assert.equal(contribRes,true);
 const hw2=holyWarCommandView(g,realm);
 assert.equal(hw2.playerRank,1,'After contributing 25 war-chest points, France should lead Crusade contribution');

 // Render Faith UI & Crown Dispatch -> both surface Great Holy War command
 const faithHtml=renderIdentity(g,baseWorld,String);
 assert.ok(faithHtml.includes('GREAT HOLY WAR &amp; CONCLAVE COMMAND'));
 assert.ok(faithHtml.includes('Send Crusade Supplies'));

 const cards=buildMonthlyDispatch(g,baseWorld);
 assert.ok(cards.some(c=>c.category==='GREAT HOLY WAR'),'Crown Dispatch must surface active Great Holy War');
});

test('CK2 Mastery Pillar 4: Succession Forecast, Partition Split Preview, Claim Ledger & Marriage Line-of-Succession Preview',()=>{
 const g=createGame(baseWorld,'england',4104);
 const realm='england';
 g.politics.realms[realm].law='partition';

 const view=successionLineView(g,realm,baseWorld);
 assert.equal(view.law,'partition');
 assert.ok(view.line.length>=1,'Line of succession must have at least one heir');
 assert.ok(view.partitionForecast&&Array.isArray(view.partitionForecast.splits));
 assert.ok(Array.isArray(view.pressableClaims));
 assert.ok(Array.isArray(view.bloodlines));

 // Verify Dynasty UI surfaces Succession Forecast & Claim Ledger
 const dynHtml=renderDynasty(g,String);
 assert.ok(dynHtml.includes('SUCCESSION FORECAST &amp; CLAIM LEDGER'));
 assert.ok(dynHtml.includes('LINE OF SUCCESSION'));

 // Marriage strategic preview detects foreign heir in line of succession
 const frLine=successionLineView(g,'france',baseWorld);
 const rulerEng=g.politics.people[g.politics.realms.england.ruler];
 if(frLine.line[0]){
  const frHeir=g.politics.people[frLine.line[0].id];
  frHeir.sex=rulerEng.sex==='male'?'female':'male';
  frHeir.age=20;
  const prev=marriageStrategicPreview(g,rulerEng,frHeir,'paternal');
  assert.equal(prev.successionLineRank,1,'Marriage preview should detect 1st in line to foreign throne');
  assert.ok(prev.bullets.some(b=>b.includes('1st in line')),'Marriage preview bullets should explain succession rank');
 }
});

test('CK2 Mastery Pillar 5: Asymmetric Playable Regime Sub-Game Dashboards across All 5 Civilizational Archetypes',()=>{
 const atlas=fullAtlas();
 const checks=[
  ['venice','Patrician Senate & Doge Election Race'],
  ['ming','Censorate Audit & Imperial Examinations'],
  ['vijayanagara','Mandala Samanta Pyramid & Revenue Split'],
  ['england','5-Tier Feudal Pyramid & Vassal Revenue Split'],
  ['ottomans','Dynastic Decadence & Household Retainers']
 ];
 const titles=new Set();
 for(const [realm,expectedTitle] of checks){
  const g=createGame(atlas,realm,4105);
  const ov=governmentOverviewView(g,realm);
  assert.ok(ov.subgame,`Expected subgame dashboard for ${realm}`);
  assert.equal(ov.subgame.title,expectedTitle,`Unexpected subgame title for ${realm}`);
  assert.ok(ov.subgame.rows.length>=1,`Expected live rows for ${realm}`);
  assert.ok(ov.subgame.cta&&ov.subgame.cta.id);
  titles.add(ov.subgame.title);

  const html=renderInstitutions(g,atlas,String);
  assert.ok(html.includes(expectedTitle),`Institutions UI should render ${expectedTitle} for ${realm}`);
 }
 assert.equal(titles.size,5,'All 5 checked civilizational regimes must expose distinct sub-game dashboards');
});

test('CK2 Mastery Pillar 6: Multi-Act Blood Vendetta Story Memory, Persistent Blood Bonds & Enriched Character Dossier',()=>{
 const g=createGame(baseWorld,'england',4106);
 const realm='england';
 g.factions[realm].treasury=600;
 const {province,lord}=pickVassal(g,realm);

 // Confirm Act 1-3 exist in DLC_EMERGENT_EVENTS without disturbing canonical event counts
 assert.ok(DLC_EMERGENT_EVENTS.some(e=>e.id==='em_dlc_blood_vendetta'));
 assert.ok(DLC_EMERGENT_EVENTS.some(e=>e.id==='em_dlc_blood_vendetta_act2_accord'));
 assert.ok(DLC_EMERGENT_EVENTS.some(e=>e.id==='em_dlc_blood_vendetta_act3'));

 // Start Act 1 with bound cast
 const cast=bindEmergentCast(g,realm,{id:'em_dlc_blood_vendetta'});
 g.emergent.realms[realm].active={id:'em_dlc_blood_vendetta',started:g.turn,availableAt:g.turn,expires:g.turn+9,act:1,totalActs:3,cast};
 const ev1=currentEmergentEvent(g,realm);
 assert.equal(ev1.act,1);
 assert.equal(ev1.totalActs,3);

 // Resolve Act 1 (choice 0 -> chains Act 2 accord directly into rs.active with carried cast & priorChoiceLabel)
 const r1=emergentAction(g,baseWorld,'resolve','0');
 assert.equal(r1.ok,true);
 const act2=g.emergent.realms[realm].active;
 assert.equal(act2.id,'em_dlc_blood_vendetta_act2_accord');
 assert.equal(act2.act,2);
 assert.ok(act2.priorChoiceLabel);
 assert.equal(act2.cast.actorId,cast.actorId);

 // Fast-forward turn to availableAt so Act 2 renders and can be resolved
 g.turn=act2.availableAt;
 const storyHtml=renderExpanded(g,baseWorld,String);
 assert.ok(storyHtml.includes('ACT 2 OF 3'));
 assert.ok(storyHtml.includes('Previous chapter'));

 // Resolve Act 2 (choice 0) -> chains Act 3 -> resolve Act 3 (choice 0 -> forges Sworn Ally bond!)
 assert.equal(emergentAction(g,baseWorld,'resolve','0').ok,true);
 const act3=g.emergent.realms[realm].active;
 assert.equal(act3.id,'em_dlc_blood_vendetta_act3');
 g.turn=act3.availableAt;
 assert.equal(emergentAction(g,baseWorld,'resolve','0').ok,true);

 const bonds=characterBonds(g,cast.actorId);
 assert.ok(bonds.some(b=>b.kind==='sworn_ally'),'Act 3 resolution must forge persistent Sworn Ally bond');

 // Enriched Character Dossier surfaces Feudal Tier, Contracts, Society, and Blood Bonds
 vassalContractAction(g,realm,province,'title_protection:grant');
 joinSociety(g,'assassins_order',lord.id);
 const dossier=explainCharacter(g,cast.actorId,baseWorld);
 assert.ok(dossier.identity.feudalTier);
 assert.ok(dossier.bonds.some(b=>b.kind==='sworn_ally'));
 const charHtml=renderCharacter(g,baseWorld,cast.actorId,String);
 assert.ok(charHtml.includes('Sworn Ally'));
 assert.ok(charHtml.includes(dossier.identity.feudalTier));
});

test('CK2 Mastery Full-Atlas Determinism & Save/Restore: Vijayanagara (951) and France (1300426258) stay bit-for-bit identical across all 6 new pillars',()=>{
 const atlas=fullAtlas();
 for(const [realm,seed] of [['vijayanagara',951],['france',1300426258]]){
  const g1=createGame(atlas,realm,seed);
  const g2=createGame(atlas,realm,seed);
  for(let m=0;m<8;m++){
   advanceMonth(g1,atlas);
   advanceMonth(g2,atlas);
  }
  assert.equal(snapshot(g1),snapshot(g2),`Bit-for-bit divergence for ${realm}`);
  const restored=restoreGame(snapshot(g1),atlas);
  for(let m=0;m<4;m++){
   advanceMonth(g1,atlas);
   advanceMonth(restored,atlas);
  }
  assert.equal(snapshot(g1),snapshot(restored),`Save/restore divergence for ${realm}`);

  // All new read-models execute cleanly without throwing or returning NaN
  assert.ok(holyWarCommandView(g1,realm));
  assert.ok(successionLineView(g1,realm,atlas));
  assert.ok(governmentOverviewView(g1,realm).subgame);
  assert.ok(Array.isArray(counterBlackmailThreats(g1,realm)));
  assert.ok(buildMonthlyDispatch(g1,atlas).length>=1);
 }
});
