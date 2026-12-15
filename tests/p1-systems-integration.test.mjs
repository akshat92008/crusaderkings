import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,advanceMonth,snapshot,restoreGame} from '../src/simulation.js';
import {buildHistoricalWorld,expandHistoricalWorld,densifyHistoricalWorld} from '../src/historical-world.js';
import {populateGlobalKingdoms} from '../src/world-kingdoms-1450.js';
import {intrigueAction,heldHooks,hookStrength,tickIntrigue} from '../src/intrigue-systems.js';
import {requestVassalPetition,pendingVassalPetitions} from '../src/vassal-courts.js';
import {faithPoliticalImpact,faithCharterAction} from '../src/faith-institutions.js';
import {tickCausalPolitics} from '../src/causal-politics.js';
import {marriageTerms,marriageStrategicPreview} from '../src/dynastic-ties.js';
import {governmentOverviewView} from '../src/government-institutions.js';
import {bindEmergentCast,currentEmergentEvent,emergentAction,formatEmergentChoicePreview} from '../src/emergent-content.js';
import {buildMonthlyDispatch} from '../src/dispatch-ui.js';
import {explainCharacter} from '../src/character-explain.js';
import {renderIntrigue,renderIdentity,renderInstitutions,renderExpanded,renderCharacter} from '../src/kingdom-ui.js';

const baseWorld=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const histData=JSON.parse(readFileSync(new URL('../data/historical-polities-1450.json',import.meta.url)));
let cachedAtlas=null;
function fullAtlas(){
 if(!cachedAtlas){
  cachedAtlas=populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(baseWorld,histData))));
 }
 return cachedAtlas;
}

function pickVassal(g,realm='england'){
 const rulerId=g.politics.realms[realm].ruler;
 const [province,holding]=Object.entries(g.politics.holdings).find(([,h])=>h.realm===realm&&h.lord&&h.lord!==rulerId);
 return {province,holding,lord:g.politics.people[holding.lord],ruler:g.politics.people[rulerId]};
}

test('P1.1: Deep intrigue hooks withdraw petitions, surface in dossier & UI with accurate 5y/gold labels, and AI rulers cash hooks deterministically',()=>{
 const g=createGame(baseWorld,'england',101);
 const realm='england';
 const {province,lord}=pickVassal(g,realm);
 g.turn=36;

 // Create a pending vassal petition + Strong Hook on the lord
 assert.ok(requestVassalPetition(g,realm,lord.id,province,'tax',['Test tax demand']).ok);
 assert.ok(pendingVassalPetitions(g,realm).some(x=>x.person===lord.id));
 g.intrigue.hooks[realm+':'+lord.id]={realm,person:lord.id,kind:'murder',strength:3,tier:'strong',expires:g.turn+36};

 // Character dossier surfaces the hook, fear, and forecast
 const dossier=explainCharacter(g,lord.id,baseWorld);
 assert.equal(dossier.hookStatus.strength,3);
 assert.equal(dossier.hookStatus.tier,'strong');
 assert.equal(dossier.hookStatus.hasPendingPetition,true);
 assert.ok(dossier.fears[0].label.includes('Strong Hook'));
 assert.ok(dossier.decisionForecasts[0].decision.includes('Cash Strong Hook'));

 // Intrigue & character UI render accurate labels (5y, 195g, Withdraw Petition)
 const intrigueHtml=renderIntrigue(g,String);
 assert.ok(intrigueHtml.includes('Block Rebellion (5y)'));
 assert.ok(!intrigueHtml.includes('Block Rebellion (10y)'));
 assert.ok(intrigueHtml.includes('Extort Tribute (195g)'));
 assert.ok(intrigueHtml.includes('Withdraw Pending Petition'));

 const charHtml=renderCharacter(g,baseWorld,lord.id,String);
 assert.ok(charHtml.includes('Strong Crown Hook Held'));
 assert.ok(charHtml.includes('Withdraw Petition'));

 // Execute hook-petition -> withdraws petition & consumes hook
 const res=intrigueAction(g,baseWorld,'hook-petition',lord.id);
 assert.equal(res.ok,true);
 assert.equal(hookStrength(g,realm,lord.id),0);
 assert.equal(pendingVassalPetitions(g,realm).some(x=>x.person===lord.id),false);

 // AI ruler hook cashing: give France (AI) a hook on a petitioner and tick yearly intrigue
 const aiRealm='france';
 const aiVassal=pickVassal(g,aiRealm);
 assert.ok(requestVassalPetition(g,aiRealm,aiVassal.lord.id,aiVassal.province,'autonomy',['AI petition']).ok);
 g.intrigue.hooks[aiRealm+':'+aiVassal.lord.id]={realm:aiRealm,person:aiVassal.lord.id,kind:'treason',strength:3,tier:'strong',expires:g.turn+36};
 g.turn=48;
 g.intrigue.lastTick=47;
 tickIntrigue(g,baseWorld,()=>true);
 assert.equal(pendingVassalPetitions(g,aiRealm).some(x=>x.person===aiVassal.lord.id),false,'AI ruler should cash hook to withdraw pending petition');
 assert.equal(heldHooks(g,aiRealm).some(h=>h.person===aiVassal.lord.id),false);
});

test('P1.2: Living religion & clergy politics drive causalPolitics clergy mood, dossier factors, and Faith Politics Ledger UI',()=>{
 const g=createGame(baseWorld,'france',202);
 const realm='france';
 const {lord}=pickVassal(g,realm);
 lord.traits=['zealous'];

 // Baseline impact for Catholic France
 const baseImpact=faithPoliticalImpact(g,realm);
 assert.ok(baseImpact);
 assert.equal(baseImpact.system,'catholic');
 assert.equal(baseImpact.favorLabel,'Papal Favor');
 assert.equal(baseImpact.excommunicated,false);

 // Simulate excommunication -> clergy approval drops on causalPolitics tick and devout lord opposes sovereign
 g.identity.realms[realm].faithSystem={system:'catholic',faith:g.civic.realms[realm].faith,papalFavor:25,curiaSeats:1,investiture:'royal',excommunicated:true,excommunicatedUntil:g.turn+36,history:[]};
 const exImpact=faithPoliticalImpact(g,realm);
 assert.equal(exImpact.excommunicated,true);
 assert.ok(exImpact.clergyApprovalDrift<-1.5);
 assert.equal(exImpact.legitimacyQuarterly,-1);

 const clergyBefore=g.causalPolitics.realms[realm].blocs.clergy.approval;
 g.turn+=1;
 tickCausalPolitics(g,baseWorld);
 assert.ok(g.causalPolitics.realms[realm].blocs.clergy.approval<clergyBefore,'Excommunication must erode clergy bloc approval');

 const dossier=explainCharacter(g,lord.id,baseWorld);
 assert.ok(dossier.rulerStance.factors.some(f=>f.label.includes('excommunicated')),'Zealous lord dossier should explain excommunication penalty');

 const faithHtml=renderIdentity(g,baseWorld,String);
 assert.ok(faithHtml.includes('FAITH POLITICS &amp; CLERGY LEDGER'));
 assert.ok(faithHtml.includes('Excommunicated by Rome'));
});

test('P1.3: Strategic marriage preview calculates claims, alliance/faction pacification, and intrigue hook leverage',()=>{
 const g=createGame(baseWorld,'england',303);
 const rA='england',rB='france';
 const rulerA=g.politics.people[g.politics.realms[rA].ruler];
 const targetB=Object.values(g.politics.people).find(p=>p.alive&&p.realm===rB&&p.age>=18&&p.sex!==rulerA.sex)||g.politics.people[g.politics.realms[rB].ruler];

 // Make relations frosty (-15) so normal marriage is declined
 g.factions[rA].relations[rB]=-15;
 g.factions[rB].relations[rA]=-15;
 const noHook=marriageTerms(g,rulerA,targetB);
 assert.equal(noHook.accepted,false);

 // Add a Strong Hook on the foreign sovereign -> compels acceptance (+45)
 const foreignRulerId=g.politics.realms[rB].ruler;
 g.intrigue.hooks[rA+':'+foreignRulerId]={realm:rA,person:foreignRulerId,kind:'treason',strength:3,tier:'strong',expires:g.turn+36};
 const withHook=marriageTerms(g,rulerA,targetB);
 assert.equal(withHook.accepted,true);
 assert.ok(withHook.hookUsed);
 assert.equal(withHook.hookUsed.bonus,45);

 const preview=marriageStrategicPreview(g,rulerA,targetB,'paternal');
 assert.equal(preview.accepted,true);
 assert.ok(preview.claims.some(c=>c.realm===rB),'Foreign royal marriage should preview inherited claim on foreign realm');
 assert.ok(preview.strategicScore>=60);
 assert.ok(preview.bullets.some(b=>b.includes('Strong Hook')));
});

test('P1.4: Distinct government identity surfaces unique pillars, live metrics, and signature powers across diverse regimes',()=>{
 const atlas=fullAtlas();
 const gEng=createGame(atlas,'england',951);
 const gFr=createGame(atlas,'france',951);
 const gVij=createGame(atlas,'vijayanagara',951);
 const gMing=createGame(atlas,'ming',951);
 const gVen=createGame(atlas,'venice',951);

 const ovEng=governmentOverviewView(gEng,'england');
 const ovFr=governmentOverviewView(gFr,'france');
 const ovVij=governmentOverviewView(gVij,'vijayanagara');
 const ovMing=governmentOverviewView(gMing,'ming');
 const ovVen=governmentOverviewView(gVen,'venice');

 assert.equal(ovEng.type,'feudal');
 assert.equal(ovEng.metricLabel,'Estate Compacts');
 assert.equal(ovFr.type,'centralized');
 assert.equal(ovFr.metricLabel,'Censorate & Offices');
 assert.equal(ovVij.type,'regional');
 assert.equal(ovVij.metricLabel,'Samanta Mandala');
 assert.ok(ovVij.signatureActions.some(a=>a.id==='regional:samanta'));
 assert.equal(ovMing.type,'imperial');
 assert.equal(ovMing.metricLabel,'Censorate & Offices');
 assert.equal(ovVen.type,'republic');
 assert.equal(ovVen.metricLabel,'Patrician Senate');

 // Verify distinct institutional loops and UI rendering
 assert.notEqual(ovEng.politicsLoop,ovVij.politicsLoop);
 assert.notEqual(ovFr.politicsLoop,ovEng.politicsLoop);
 assert.notEqual(ovMing.economyLoop,ovVen.economyLoop);
 const instHtml=renderInstitutions(gVij,atlas,String);
 assert.ok(instHtml.includes('GOVERNMENT &amp; INSTITUTIONAL IDENTITY'));
 assert.ok(instHtml.includes('Regional Mandala'));
 assert.ok(instHtml.includes('Charter Regional Samantas'));
});

test('P1.5: Character-anchored emergent events bind living cast, grant real hooks/effects, preview choices, and surface in Crown Dispatch',()=>{
 const g=createGame(baseWorld,'england',505);
 const realm='england';
 const {province,lord}=pickVassal(g,realm);
 g.factions[realm].treasury=500;

 // Activate blackmail whispers emergent event with deterministic bound cast
 const cast=bindEmergentCast(g,realm,{id:'emergent_blackmail_whispers'});
 assert.ok(cast.actorId&&cast.actorName);
 g.emergent.realms[realm].active={id:'emergent_blackmail_whispers',started:g.turn,availableAt:g.turn,expires:g.turn+9,cast};

 const ev=currentEmergentEvent(g,realm);
 assert.ok(ev.cast.actorName);
 const preview0=formatEmergentChoicePreview(ev.choices[0],ev.cast,ev.id,0);
 assert.ok(preview0.includes('Gains Weak Hook on '+ev.cast.actorName));

 // Render stories UI -> includes character link & choice preview
 const storiesHtml=renderExpanded(g,baseWorld,String);
 assert.ok(storiesHtml.includes('Figures &amp; Places'));
 assert.ok(storiesHtml.includes('Gains Weak Hook on'));

 // Resolving choice 0 grants an actual intrigue hook on the bound actor!
 const res=emergentAction(g,baseWorld,'resolve','0');
 assert.equal(res.ok,true);
 assert.ok(hookStrength(g,realm,cast.actorId)>=2,'Emergent blackmail event should grant real intrigue hook on bound character');

 // Crown Dispatch surfaces pending petitions, hooks, and heresy crises
 requestVassalPetition(g,realm,lord.id,province,'trade',['Dispatch test']);
 g.identity.heresies??={};
 g.identity.heresies[province]={province,name:'Test Dissenters',parentFaith:g.civic.realms[realm].faith,severity:50,started:g.turn};
 const cards=buildMonthlyDispatch(g,baseWorld);
 assert.ok(cards.some(c=>c.category==='VASSAL PETITION'));
 assert.ok(cards.some(c=>c.category==='HOOK LEVERAGE'));
 assert.ok(cards.some(c=>c.category==='HERESY SPREAD'));
});

test('P1 Full-Atlas Determinism & Save/Restore: Vijayanagara (951) and France (1300426258) remain bit-for-bit deterministic with zero NaN',()=>{
 const atlas=fullAtlas();
 for(const [realm,seed] of [['vijayanagara',951],['france',1300426258]]){
  const g1=createGame(atlas,realm,seed);
  const g2=createGame(atlas,realm,seed);
  for(let m=0;m<12;m++){
   advanceMonth(g1,atlas);
   advanceMonth(g2,atlas);
  }
  assert.equal(snapshot(g1),snapshot(g2),`P1 independent runs diverged for ${realm} (${seed})`);

  const resumed=restoreGame(snapshot(g1),atlas);
  for(let m=0;m<6;m++){
   advanceMonth(g1,atlas);
   advanceMonth(resumed,atlas);
  }
  assert.equal(snapshot(g1),snapshot(resumed),`P1 save/restore diverged for ${realm} (${seed})`);

  // Verify P1 read-models work cleanly on live 18-month full-atlas state
  assert.ok(faithPoliticalImpact(g1,realm));
  assert.ok(governmentOverviewView(g1,realm));
  assert.ok(buildMonthlyDispatch(g1,atlas).length>=1);
  for(const f of Object.values(g1.factions)){
   assert.ok(Number.isFinite(f.treasury)&&Number.isFinite(f.stability)&&Number.isFinite(f.legitimacy));
  }
 }
});
