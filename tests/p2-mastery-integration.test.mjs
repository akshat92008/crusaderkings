import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,advanceMonth,snapshot,restoreGame} from '../src/simulation.js';
import {buildHistoricalWorld,expandHistoricalWorld,densifyHistoricalWorld} from '../src/historical-world.js';
import {populateGlobalKingdoms} from '../src/world-kingdoms-1450.js';
import {
 openHometown,homeCapital,CAPITAL_DISTRICT_DEFS,capitalDistrictStewards,
 assignDistrictPatron,applyCapitalSiegeDamage,compensateDistrictSiegeLoss
} from '../src/hometown.js';
import {
 initCausalEconomy,personalCreditorView,fiscalCrisisAction,causalEconomyView,tickCausalEconomy
} from '../src/causal-economy.js';
import {renderCausalEconomyPanel} from '../src/ui/grand-strategy-panels.js';
import {
 initMilitary,commanderCandidates,commanderDevotionView,armyReadiness,
 resolveBattleCommanders,militaryAction
} from '../src/military-systems.js';
import {
 initDiplomacy,addDiplomaticThreat,joinCoalition,diplomaticThreatView,diplomacyAction
} from '../src/diplomacy-systems.js';
import {renderMilitary,renderDiplomacyFacing,renderCharacterDossier} from '../src/kingdom-ui.js';
import {explainCharacter} from '../src/character-explain.js';
import {buildMonthlyDispatch} from '../src/dispatch-ui.js';

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const baseWorld=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const histData=JSON.parse(readFileSync(new URL('../data/historical-polities-1450.json',import.meta.url)));
let cachedAtlas=null;
function fullAtlas(){
 if(!cachedAtlas){
  cachedAtlas=populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(baseWorld,histData))));
 }
 return cachedAtlas;
}

test('P2.1 Old World Living Capital District Beneficiaries, Stewardship Grants, and Identifiable Siege Losers',()=>{
 const atlas=fullAtlas();
 const g=createGame(atlas,'france',5101);
 assert.equal(openHometown(g,atlas).ok,true);
 const cap=homeCapital(g,atlas,'france');
 assert.ok(cap,'Expected controlled French capital');

 const st=capitalDistrictStewards(g,atlas,'france');
 assert.equal(st.districts.length,Object.keys(CAPITAL_DISTRICT_DEFS).length);
 assert.equal(st.districts.length,6);
 for(const d of st.districts){
  assert.ok(d.patronId,'Every district must bind to an identifiable living character');
  assert.ok(d.patronName&&d.patronName!=='Crown Bailiff','District must have a real named patron');
 }

 // Reassign Market Quarter stewardship to a different living courtier -> +14 op new, -16 op displaced, -60g
 const market=st.districts.find(d=>d.key==='market');
 const alt=st.candidates.find(c=>c.id!==market.patronId);
 assert.ok(alt,'Expected alternate candidate for district patronage');
 g.factions.france.treasury=500;
 const oldPatron=g.politics.people[market.patronId];
 const newPatron=g.politics.people[alt.id];
 const rulerId=g.politics.realms.france.ruler;
 const oldOpBefore=g.politics.opinions?.[oldPatron.id]?.[rulerId]??Math.round((oldPatron.loyalty??55)-50);
 const grantRes=assignDistrictPatron(g,atlas,'market',alt.id);
 assert.equal(grantRes.ok,true);
 assert.equal(g.factions.france.treasury,440);
 assert.equal(capitalDistrictStewards(g,atlas,'france').districts.find(d=>d.key==='market').patronId,alt.id);
 assert.ok((g.politics.opinions[oldPatron.id][rulerId])<oldOpBefore,'Displaced patron must lose opinion');
 assert.ok(oldPatron.grievances.some(gr=>gr.kind==='district_stripped'),'Displaced patron must record grievance');
 assert.ok((newPatron.memories||[]).some(m=>m.includes('Market Quarter')),'New patron must remember grant');

 // Character dossier surfaces Capital Stewardship
 const dossier=explainCharacter(g,alt.id,atlas);
 assert.ok(dossier.capitalDistricts.some(cd=>cd.key==='market'),'Character dossier must include Capital Stewardship');
 assert.ok(renderCharacterDossier(g,atlas,alt.id,esc).includes('Capital Stewardship'));

 // Siege damage creates identifiable district losers with personal wealth loss, grievance, dispatch alert, and compensation
 g.provinces[cap].buildings.market=Math.max(1,g.provinces[cap].buildings.market||0);
 g.provinces[cap].buildings.barracks=Math.max(1,g.provinces[cap].buildings.barracks||0);
 const siegeRes=applyCapitalSiegeDamage(g,atlas,cap,{victory:true,fortDamage:45});
 assert.equal(siegeRes.ok,true);
 assert.ok(siegeRes.losers.length>=1,'Siege must produce identifiable losing district patrons');
 const loser=siegeRes.losers[0];
 assert.ok(loser.patronId&&loser.wealthLost>=18);
 assert.ok(g.politics.people[loser.patronId].grievances.some(gr=>gr.kind==='siege_loss'));

 const dispatchCards=buildMonthlyDispatch(g,atlas);
 assert.ok(dispatchCards.some(c=>c.category==='CAPITAL SIEGE LOSS'),'Crown Dispatch must alert uncompensated capital siege losses');

 // Compensate siege loss -> clears uncompensated state, costs 75g, boosts opinion
 const compRes=compensateDistrictSiegeLoss(g,atlas,loser.districtKey);
 assert.equal(compRes.ok,true);
 const stAfter=capitalDistrictStewards(g,atlas,'france');
 assert.equal(stAfter.uncompensatedLosses.some(l=>l.districtKey===loser.districtKey),false);
});

test('P2.2 EU5 Personal Creditors, Succession/Hostility Credit Freeze, Claimant Funding, Appease & Seize Assets',()=>{
 const atlas=fullAtlas();
 const g=createGame(atlas,'ottomans',5202);
 initCausalEconomy(g);
 g.factions.ottomans.treasury=300;

 const cred0=personalCreditorView(g,'ottomans');
 assert.ok(cred0.creditorId,'Must identify a living personal financier');
 assert.equal(cred0.creditFrozen,false,'Turn 0 credit must start open');

 // Normal merchant loan succeeds and enriches the financier
 const wealthBefore=g.politics.people[cred0.creditorId].wealth||0;
 const loan1=fiscalCrisisAction(g,'ottomans','merchant_loan');
 assert.equal(loan1.ok,true);
 assert.ok(g.politics.people[cred0.creditorId].wealth>wealthBefore,'Lending must enrich the personal creditor');

 // Hostile creditor triggers Credit Freeze & blocks merchant_loan + appears in Crown Dispatch
 const rulerId=g.politics.realms.ottomans.ruler;
 g.politics.opinions??={};
 g.politics.opinions[cred0.creditorId]??={};
 g.politics.opinions[cred0.creditorId][rulerId]=-30;
 g.politics.people[cred0.creditorId].wealth=180;
 const credHostile=personalCreditorView(g,'ottomans');
 assert.equal(credHostile.creditFrozen,true,'Hostile financier must freeze credit');
 assert.equal(credHostile.claimantFundingRisk,true,'Wealthy hostile financier must pose claimant funding risk');

 const blockedLoan=fiscalCrisisAction(g,'ottomans','merchant_loan');
 assert.equal(blockedLoan.ok,false,'Credit freeze must block merchant_loan');
 assert.ok(blockedLoan.msg.includes('frozen guild credit'));

 // Claimants receive funding during tickCausalEconomy
 g.conflict??={wars:{},claims:{},factions:{},truces:{}};
 g.conflict.factions.test_claimant={id:'test_claimant',realm:'ottomans',kind:'claimant',name:'Pretender League',pressure:20,strength:20,active:true};
 tickCausalEconomy(g,atlas);
 assert.ok(g.conflict.factions.test_claimant.pressure>=24,'Hostile financier must funnel funds to active claimant faction');

 const econHtml=renderCausalEconomyPanel(g,esc);
 assert.ok(econHtml.includes('Personal Creditor &amp; Market Financier'));
 assert.ok(econHtml.includes('Appease Financier'));
 assert.ok(buildMonthlyDispatch(g,atlas).some(c=>c.category==='CREDIT FREEZE'));

 // Appease Financier lifts credit freeze and reopens loans
 const appease=fiscalCrisisAction(g,'ottomans','appease_creditor');
 assert.equal(appease.ok,true);
 assert.equal(personalCreditorView(g,'ottomans').creditFrozen,false,'Appeasement must reopen credit');
 assert.equal(fiscalCrisisAction(g,'ottomans','merchant_loan').ok,true,'Loan must succeed after appeasement');

 // Seize Creditor Assets yields +260g, cancels debt, adds +12 tyranny, and freezes credit for 24 months
 const treasuryPre=g.factions.ottomans.treasury;
 const debtPre=g.causalEconomy.realms.ottomans.debt;
 const seize=fiscalCrisisAction(g,'ottomans','seize_creditor_assets');
 assert.equal(seize.ok,true);
 assert.equal(g.factions.ottomans.treasury,treasuryPre+260);
 assert.ok(g.causalEconomy.realms.ottomans.debt<debtPre);
 assert.equal(personalCreditorView(g,'ottomans').seizureFreeze,true);
 assert.equal(fiscalCrisisAction(g,'ottomans','merchant_loan').ok,false);
});

test('P2.3 Three Kingdoms Living Commanders, Battlefield Duels, Sworn Battle-Brothers, Devotion & Triumphs',()=>{
 const atlas=fullAtlas();
 const g=createGame(atlas,'vijayanagara',5303);
 initMilitary(g);
 g.factions.vijayanagara.treasury=500;

 const playerArmies=Object.values(g.armies).filter(a=>a.owner==='vijayanagara');
 assert.ok(playerArmies.length>=1,'Expected Vijayanagara starting army');
 const armyA=playerArmies[0];
 const cands=commanderCandidates(g,armyA.id);
 assert.ok(cands.length>=2,'Expected at least 2 commander candidates');
 const cmd1=cands[0];
 assert.equal(militaryAction(g,atlas,'commander',armyA.id,cmd1.id).ok,true);

 // Create a second allied army with a co-commander to test Sworn Battle-Brothers, and an enemy commanded army for Duel + Blood Nemesis
 const splitRes=militaryAction(g,atlas,'split',armyA.id,0.5);
 assert.equal(splitRes.ok,true);
 const armyB=g.armies[splitRes.armyId];
 const cmd2=commanderCandidates(g,armyB.id)[0];
 assert.ok(cmd2);
 assert.equal(militaryAction(g,atlas,'commander',armyB.id,cmd2.id).ok,true);

 const enemyArmy=Object.values(g.armies).find(a=>a.owner!=='vijayanagara');
 assert.ok(enemyArmy);
 const enemyCands=commanderCandidates(g,enemyArmy.id);
 const enemyCmd=enemyCands[0];
 assert.ok(enemyCmd);
 g.military.armies[enemyArmy.id].commander=enemyCmd.id;

 const powerBefore=armyReadiness(g,armyA).power;
 // Resolve 3 victorious field battles -> rises devotion >= 65 (+8% power bonus), forges sworn_ally and blood_nemesis
 let sawDuel=false,sawSworn=false;
 for(let i=0;i<3;i++){
  const evs=resolveBattleCommanders(g,'vijayanagara',[enemyArmy],{loserRemaining:0.5,fieldBattle:true,winnerArmies:[armyA,armyB]});
  if(evs.some(e=>e.kind==='duel'))sawDuel=true;
  if(evs.some(e=>e.kind==='sworn_ally'))sawSworn=true;
 }
 assert.equal(sawDuel,true,'Field battle with opposing living commanders must trigger a commander duel');
 assert.equal(sawSworn,true,'Co-commanding victors must forge a Sworn Battle-Brother bond');

 const devView=commanderDevotionView(g,armyA.id);
 assert.ok(devView.devotion>=65,`Expected devotion >= 65 after 3 victories, got ${devView.devotion}`);
 assert.equal(devView.powerBonus,0.08,'Devotion >= 65 must grant +8% power bonus');
 assert.ok(armyReadiness(g,armyA).power>powerBefore,'Army readiness power must rise with devotion');
 assert.ok(devView.swornAllies.length>=1,'Commander devotion view must expose Sworn Battle-Brothers');
 assert.ok(devView.bloodNemeses.length>=1,'Commander devotion view must expose Blood Nemeses');

 // Render Military panel shows devotion box and Campaign Triumph button
 const milHtml=renderMilitary(g,atlas,esc);
 assert.ok(milHtml.includes('Army Devotion to'));
 assert.ok(milHtml.includes('Award Campaign Triumph'));

 // Award Campaign Triumph (90g) -> secures triumphActive, +18 op, +10 morale
 const treasPre=g.factions.vijayanagara.treasury;
 const triumphRes=militaryAction(g,atlas,'reward-commander',armyA.id);
 assert.equal(triumphRes.ok,true);
 assert.equal(g.factions.vijayanagara.treasury,treasPre-90);
 assert.equal(commanderDevotionView(g,armyA.id).triumphActive,true);

 // Dismissing a celebrated commander WITHOUT active triumph creates slighted-commander grievance
 g.politics.people[cmd1.id].triumphUntil=0;
 const rulerId=g.politics.realms.vijayanagara.ruler;
 const opPreDismiss=g.politics.opinions?.[cmd1.id]?.[rulerId]??Math.round((cmd1.loyalty??55)-50);
 const dismissRes=militaryAction(g,atlas,'dismiss-commander',armyA.id);
 assert.equal(dismissRes.ok,true);
 assert.ok(dismissRes.msg.includes('slighted'),'Dismissing a celebrated commander must warn of slighted resentment');
 assert.ok(g.politics.opinions[cmd1.id][rulerId]<opPreDismiss);
 assert.ok(g.politics.people[cmd1.id].grievances.some(gr=>gr.kind==='slighted_commander'));
});

test('P2.4 Dynamic Diplomatic Coalitions, Threat Ledger & Detente Envoy Counter-Play',()=>{
 const atlas=fullAtlas();
 const g=createGame(atlas,'france',5404);
 initDiplomacy(g);
 g.factions.france.treasury=400;

 // Pick a non-allied living rival realm (not at war)
 const rival=Object.keys(g.factions).find(id=>id!=='france'&&id!=='independent'&&Object.values(g.provinces).some(p=>p.owner===id)&&!(g.factions.france.atWarWith||[]).includes(id)&&!['alliance','marriage'].includes(g.factions.france.treaties?.[id]));
 assert.ok(rival,'Expected valid rival realm');

 addDiplomaticThreat(g,'france',42);
 g.factions[rival].relations.france=0;
 g.factions.france.relations[rival]=0;
 assert.equal(joinCoalition(g,rival,'france').ok,true);

 const tv=diplomaticThreatView(g,'france');
 assert.equal(tv.threat,42);
 assert.equal(tv.tier,'Containment Risk');
 assert.ok(tv.members.some(m=>m.id===rival),'Coalition member must appear in diplomaticThreatView');

 // Diplomacy UI and Crown Dispatch surface coalition threat & detente envoy
 const dipHtml=renderDiplomacyFacing(g,rival,esc);
 assert.ok(dipHtml.includes('Coalition Threat &amp; Diplomatic Standing'));
 assert.ok(dipHtml.includes('Send Detente Envoy'));
 assert.ok(buildMonthlyDispatch(g,atlas).some(c=>c.category==='CONTAINMENT THREAT'));

 // Send Detente Envoy (100g) -> -12 threat, +14 relations, pulls rival out of coalition (relations >= 10)
 const detRes=diplomacyAction(g,atlas,'detente-envoy',rival);
 assert.equal(detRes.ok,true);
 assert.equal(detRes.threat,30);
 assert.equal(detRes.leftCoalition,true,'Detente raising relations to +14 must pull rival out of coalition');
 assert.equal(g.factions.france.treasury,300);
 assert.equal(diplomaticThreatView(g,'france').members.some(m=>m.id===rival),false);
 // 6-month cooldown blocks immediate spam
 assert.equal(diplomacyAction(g,atlas,'detente-envoy',rival).ok,false);
});

test('P2 Determinism & Save/Restore across Vijayanagara (951) and France (1300426258)',()=>{
 const atlas=fullAtlas();
 for(const [realm,seed] of [['vijayanagara',951],['france',1300426258]]){
  const g1=createGame(atlas,realm,seed);
  const g2=createGame(atlas,realm,seed);
  openHometown(g1,atlas);
  openHometown(g2,atlas);
  for(let m=0;m<4;m++){
   advanceMonth(g1,atlas);
   advanceMonth(g2,atlas);
  }
  assert.deepEqual(capitalDistrictStewards(g1,atlas,realm).districts.map(d=>d.patronId),capitalDistrictStewards(g2,atlas,realm).districts.map(d=>d.patronId));
  assert.deepEqual(personalCreditorView(g1,realm),personalCreditorView(g2,realm));
  assert.deepEqual(diplomaticThreatView(g1,realm),diplomaticThreatView(g2,realm));

  // Snapshot / restore round-trip preserves all P2 state
  const snap=snapshot(g1);
  const restored=restoreGame(snap,atlas);
  assert.deepEqual(capitalDistrictStewards(restored,atlas,realm).districts.map(d=>d.patronId),capitalDistrictStewards(g1,atlas,realm).districts.map(d=>d.patronId));
  assert.deepEqual(personalCreditorView(restored,realm),personalCreditorView(g1,realm));
  assert.deepEqual(diplomaticThreatView(restored,realm),diplomaticThreatView(g1,realm));
 }
});
