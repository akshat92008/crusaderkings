import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,advanceMonth,snapshot,restoreGame} from '../src/simulation.js';
import {buildHistoricalWorld,expandHistoricalWorld,densifyHistoricalWorld} from '../src/historical-world.js';
import {populateGlobalKingdoms} from '../src/world-kingdoms-1450.js';
import {
 tickVassalCourts,
 pendingVassalPetitions,
 petitionTerms,
 requestVassalPetition,
 resolveVassalPetition,
 estateGuarantees
} from '../src/vassal-courts.js';
import {
 evaluateCharacterProfile,
 advanceCareerArc,
 petitionVoteModifier
} from '../src/character-decisions.js';
import {tickAgency,recordGrievance,characterLifeView} from '../src/character-agency.js';
import {councilVotes} from '../src/political-conflict.js';
import {claimantSupport} from '../src/claimant-support.js';
import {addClaim} from '../src/feudal-systems.js';
import {removePoliticalCharacter,personalMarriage} from '../src/dynastic-politics.js';
import {changeOpinion} from '../src/opinions.js';
import {explainCharacter} from '../src/character-explain.js';
import {renderCharacter,renderVassalDirectory} from '../src/kingdom-ui.js';
import {authorityLevel} from '../src/realm-authority.js';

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
 const lord=g.politics.people[holding.lord];
 const ruler=g.politics.people[rulerId];
 return {province,holding,lord,ruler};
}

test('P0.1 + P0.3: all new petition kinds resolve with real cross-system consequences',()=>{
 const g=createGame(baseWorld,'england',42);
 const realm='england';
 const {province,holding,lord,ruler}=pickVassal(g,realm);
 g.factions[realm].treasury=2000;
 g.turn=36;

 // 1. Trade charter -> boosts merchants bloc & creates trade guarantee
 const merchantsBefore=g.causalPolitics.realms[realm].blocs.merchants.approval;
 assert.ok(requestVassalPetition(g,realm,lord.id,province,'trade',['Commercial estate']).ok);
 let pet=pendingVassalPetitions(g,realm).find(x=>x.person===lord.id);
 assert.equal(pet.kind,'trade');
 assert.ok(petitionTerms(g,pet).factionRisk);
 assert.ok(resolveVassalPetition(g,realm,pet.id,'accept').ok);
 assert.ok(g.causalPolitics.realms[realm].blocs.merchants.approval>merchantsBefore);
 assert.ok(estateGuarantees(g,realm).some(q=>q.kind==='trade'&&q.province===province));

 // 2. Military command -> appoints lord to army commander & boosts military bloc
 g.turn+=40;
 lord.skills.martial=5;
 const milBefore=g.causalPolitics.realms[realm].blocs.military.approval;
 assert.ok(requestVassalPetition(g,realm,lord.id,province,'command',['Proven captain']).ok);
 pet=pendingVassalPetitions(g,realm).find(x=>x.person===lord.id);
 const cmdTerms=petitionTerms(g,pet);
 assert.ok(resolveVassalPetition(g,realm,pet.id,'accept').ok);
 assert.ok(g.causalPolitics.realms[realm].blocs.military.approval>milBefore);
 if(cmdTerms.armyId){
  assert.equal(g.military.armies[cmdTerms.armyId].commander,lord.id);
 }

 // 3. Religious patronage -> boosts clergy bloc, lord piety, and creates patronage guarantee
 g.turn+=40;
 const clergyBefore=g.causalPolitics.realms[realm].blocs.clergy.approval;
 const pietyBefore=lord.piety||0;
 assert.ok(requestVassalPetition(g,realm,lord.id,province,'patronage',['Temple devotion']).ok);
 pet=pendingVassalPetitions(g,realm).find(x=>x.person===lord.id);
 assert.ok(resolveVassalPetition(g,realm,pet.id,'accept').ok);
 assert.ok(g.causalPolitics.realms[realm].blocs.clergy.approval>clergyBefore);
 assert.ok((lord.piety||0)>pietyBefore);
 assert.ok(estateGuarantees(g,realm).some(q=>q.kind==='patronage'&&q.province===province));

 // 4. Political reform -> lowers high crown authority or enables binding council
 g.turn+=40;
 g.authority.realms[realm].level=2;
 assert.equal(authorityLevel(g,realm),2);
 assert.ok(requestVassalPetition(g,realm,lord.id,province,'reform',['Opposes high authority']).ok);
 pet=pendingVassalPetitions(g,realm).find(x=>x.person===lord.id);
 assert.ok(resolveVassalPetition(g,realm,pet.id,'accept').ok);
 assert.equal(authorityLevel(g,realm),1);

 // 5. Family marriage & inheritance charter -> creates marriage guarantee & protects succession
 g.turn+=40;
 holding.successionLaw='reversion';
 assert.ok(requestVassalPetition(g,realm,lord.id,province,'marriage',['Protect family']).ok);
 pet=pendingVassalPetitions(g,realm).find(x=>x.person===lord.id);
 assert.ok(resolveVassalPetition(g,realm,pet.id,'accept').ok);
 assert.equal(holding.successionLaw,'customary');
 assert.ok(estateGuarantees(g,realm).some(q=>q.kind==='marriage'&&q.province===province));

 // 6. Redress (sanction rival) -> fines rival estate and records grievance
 g.turn+=40;
 const otherEntry=Object.entries(g.politics.holdings).find(([pid,h])=>h.realm===realm&&h.lord&&h.lord!==ruler.id&&h.lord!==lord.id);
 if(otherEntry){
  const [otherProv,otherHolding]=otherEntry;
  const rival=g.politics.people[otherHolding.lord];
  otherHolding.wealth=200;
  recordGrievance(g,lord.id,rival.id,'border insult',45);
  assert.ok(requestVassalPetition(g,realm,lord.id,province,'redress',['Vendetta'],{target:rival.id}).ok);
  pet=pendingVassalPetitions(g,realm).find(x=>x.person===lord.id);
  assert.ok(resolveVassalPetition(g,realm,pet.id,'accept').ok);
  assert.ok(otherHolding.wealth<200);
 }
 assert.ok((g.vassalCourts.consequences||[]).length>=5);
});

test('P0.2 + P0.3: ambitious governor executes full lifetime career arc, splits insider vs opposition, and passes standing to heir',()=>{
 const g=createGame(baseWorld,'england',77);
 const realm='england';
 const {province,holding,lord,ruler}=pickVassal(g,realm);
 lord.traits=['ambitious','brave'];
 lord.skills.martial=5;
 lord.age=28;
 lord.wealth=40;
 holding.wealth=60;
 lord.spouse=null;

 const peers=Object.values(g.politics.people).filter(p=>p.alive&&p.realm===realm&&p.id!==lord.id);
 g.turn=6;
 tickAgency(g);
 let life=characterLifeView(g,lord.id);
 assert.equal(life.careerArc.stage,'accumulate_wealth');

 // Stage 1 -> 2: Accumulate estate/personal wealth
 lord.wealth=150;
 advanceCareerArc(g,lord,g.agency.people[lord.id],[[province,holding]],peers,ruler);
 assert.equal(g.agency.people[lord.id].careerArc.stage,'powerful_marriage');

 // Stage 2 -> 3: Forge a strategic marriage
 const match=peers.find(q=>!q.spouse&&q.sex!==lord.sex&&q.age>=18&&q.house!==lord.house&&q.id!==ruler.id);
 if(match){
  lord.wealth=220;
  personalMarriage(g,lord.id,match.id);
 }else{
  lord.age=49;
 }
 advanceCareerArc(g,lord,g.agency.people[lord.id],[[province,holding]],peers,ruler);
 assert.equal(g.agency.people[lord.id].careerArc.stage,'court_allies');

 // Stage 3 -> 4: Secure allies at court via household compact
 const ally=peers.find(q=>q.id!==ruler.id&&q.age>=18);
 g.agency.people[lord.id].compact={partner:ally.id,until:g.turn+60};
 g.agency.people[ally.id]??={influence:15,bonds:{},goals:{},memories:[]};
 g.agency.people[ally.id].compact={partner:lord.id,until:g.turn+60};
 changeOpinion(g,lord.id,ally.id,30);
 changeOpinion(g,ally.id,lord.id,30);
 advanceCareerArc(g,lord,g.agency.people[lord.id],[[province,holding]],peers,ruler);
 assert.equal(g.agency.people[lord.id].careerArc.stage,'seek_office_or_command');

 // Fork A (Insider): Crown grants command petition -> insider power broker + positive council vote modifier
 const insiderGame=restoreGame(snapshot(g),baseWorld);
 insiderGame.turn=40;
 insiderGame.factions[realm].treasury=900;
 assert.ok(requestVassalPetition(insiderGame,realm,lord.id,province,'command',['Ambitious governor']).ok);
 const inPet=pendingVassalPetitions(insiderGame,realm).find(x=>x.person===lord.id);
 assert.ok(resolveVassalPetition(insiderGame,realm,inPet.id,'accept').ok);
 assert.equal(insiderGame.agency.people[lord.id].careerArc.stage,'power_broker');
 assert.equal(insiderGame.agency.people[lord.id].careerArc.path,'insider');
 const insiderMod=petitionVoteModifier(insiderGame,lord.id);
 assert.ok(insiderMod.delta>0);
 insiderGame.politics.realms[realm].council.marshal=lord.id;
 const inVote=councilVotes(insiderGame,realm,'law').find(v=>v.id===lord.id);
 assert.ok(inVote.reasons.some(r=>r.includes('Granted command petition')||r.includes('Crown-backed insider')));

 // Fork B (Opposition): Crown rejects command petition -> opposition power broker + backs rival claimant
 const oppGame=restoreGame(snapshot(g),baseWorld);
 oppGame.turn=40;
 assert.ok(requestVassalPetition(oppGame,realm,lord.id,province,'command',['Ambitious governor']).ok);
 const oppPet=pendingVassalPetitions(oppGame,realm).find(x=>x.person===lord.id);
 assert.ok(resolveVassalPetition(oppGame,realm,oppPet.id,'reject').ok);
 assert.equal(oppGame.agency.people[lord.id].careerArc.stage,'power_broker');
 assert.equal(oppGame.agency.people[lord.id].careerArc.path,'opposition');
 const oppMod=petitionVoteModifier(oppGame,lord.id);
 assert.ok(oppMod.delta<0);

 // Verify opposition broker pushes claimantSupport up
 const pretender=Object.values(oppGame.politics.people).find(p=>p.alive&&p.realm===realm&&p.id!==ruler.id&&p.id!==lord.id&&p.age>=18);
 addClaim(oppGame,pretender.id,realm,{titleId:'k:'+realm,strength:'strong',heritable:false});
 oppGame.politics.holdings[province].loyalty=35;
 changeOpinion(oppGame,lord.id,pretender.id,30);
 const support=claimantSupport(oppGame,realm,[[province,oppGame.politics.holdings[province]]]);
 const lordClaimVote=support.find(v=>v.lord===lord.id);
 assert.ok(lordClaimVote);
 assert.equal(lordClaimVote.factors['opposition broker'],10);
 assert.equal(lordClaimVote.factors['spurned petition'],8);

 // Generational inheritance: child inherits political standing & career arc momentum on death
 insiderGame.agency.people[lord.id].influence=64;
 insiderGame.politics.people[lord.id].influence=64;
 const heirId=insiderGame.politics.people[lord.id].children?.[0];
 if(heirId&&insiderGame.politics.people[heirId]?.alive){
  assert.ok(removePoliticalCharacter(insiderGame,baseWorld,lord.id));
  const heirAg=insiderGame.agency.people[heirId];
  assert.ok(heirAg?.inheritedStanding,'Heir should inherit political standing');
  assert.ok(heirAg.inheritedStanding.inheritedInfluence>0);
  assert.equal(heirAg.careerArc.stage,'court_allies');
 }
});

test('P0.4: explainCharacter answers all 8 CK3 questions and renders cleanly into Character Dossier UI',()=>{
 const g=createGame(baseWorld,'england',99);
 const realm='england';
 const {province,holding,lord}=pickVassal(g,realm);
 g.turn=12;
 lord.traits=['greedy','ambitious'];
 holding.tax=2;
 holding.loyalty=42;
 tickAgency(g);
 tickVassalCourts(g);

 const dossier=explainCharacter(g,lord.id,baseWorld);
 assert.ok(dossier);
 // 1. Who they are
 assert.equal(dossier.identity.id,lord.id);
 assert.ok(dossier.identity.archetype);
 assert.ok(dossier.identity.tags.length>=1);
 // 2. What they want
 assert.ok(dossier.wants.primaryLabel);
 assert.ok(dossier.wants.reasons.length>=1);
 assert.ok(dossier.wants.careerArc);
 // 3. Why they like/dislike the ruler
 assert.equal(dossier.rulerStance.isRuler,false);
 assert.ok(Array.isArray(dossier.rulerStance.factors));
 // 4. Who supports them
 assert.equal(typeof dossier.supporters.count,'number');
 // 5. What they own
 assert.ok(dossier.possessions.holdings.some(h=>h.id===province));
 // 6. What they fear
 assert.ok(dossier.fears.length>=1);
 // 7. What they are planning
 assert.ok(dossier.currentPlans.items.length>=1);
 // 8. How they might respond to decisions
 assert.ok(dossier.decisionForecasts.length>=2);

 const charHtml=renderCharacter(g,baseWorld,lord.id,String);
 assert.match(charHtml,/CHARACTER DOSSIER/);
 assert.match(charHtml,/What They Want/);
 assert.match(charHtml,/Who Supports Them/);
 assert.match(charHtml,/What They Own/);
 assert.match(charHtml,/What They Fear/);
 assert.match(charHtml,/What They Are Planning/);
 assert.match(charHtml,/How They Might Respond to Your Decisions/);

 const vassalHtml=renderVassalDirectory(g,baseWorld,String,'loyalty');
 assert.ok(vassalHtml.includes('VASSALS'));
});

test('P0.1 + P0.5: full historical atlas runs for Vijayanagara (951) & France (1300426258) are diverse, stable, and bit-for-bit reproducible',()=>{
 const atlas=fullAtlas();
 for(const [realm,seed] of [['vijayanagara',951],['france',1300426258]]){
  const g1=createGame(atlas,realm,seed);
  const g2=createGame(atlas,realm,seed);
  for(let m=0;m<12;m++){
   advanceMonth(g1,atlas);
   advanceMonth(g2,atlas);
  }
  // Exact bit-for-bit determinism across independent runs
  assert.equal(snapshot(g1),snapshot(g2),`Independent runs diverged for ${realm} seed ${seed}`);

  // Exact bit-for-bit determinism across mid-run save & restore
  const resumed=restoreGame(snapshot(g1),atlas);
  for(let m=0;m<6;m++){
   advanceMonth(g1,atlas);
   advanceMonth(resumed,atlas);
  }
  assert.equal(snapshot(g1),snapshot(resumed),`Save/restore diverged for ${realm} seed ${seed}`);

  // Continue to 30 months for full diversity, career-arc, and stability verification
  for(let m=0;m<12;m++)advanceMonth(g1,atlas);

  const pKinds=new Map();
  for(const pet of Object.values(g1.vassalCourts.petitions||{})){
   pKinds.set(pet.kind,(pKinds.get(pet.kind)||0)+1);
  }
  const totalPetitions=[...pKinds.values()].reduce((a,b)=>a+b,0);
  const maxKindShare=Math.max(...pKinds.values())/Math.max(1,totalPetitions);
  assert.ok(pKinds.size>=6,`Expected >=6 distinct petition kinds for ${realm}, got ${pKinds.size}: ${JSON.stringify([...pKinds])}`);
  assert.ok(maxKindShare<=0.45,`Single petition kind exceeded 45% for ${realm}: ${Math.round(maxKindShare*100)}% (${JSON.stringify([...pKinds])})`);

  // Character decision diversity & career arc progress
  const intentKinds=new Set();
  const arcStages=new Set();
  for(const ax of Object.values(g1.agency.people||{})){
   if(ax.intention?.kind)intentKinds.add(ax.intention.kind);
   if(ax.careerArc?.stage)arcStages.add(ax.careerArc.stage);
  }
  assert.ok(intentKinds.size>=5,`Expected >=5 distinct household intentions for ${realm}, got ${[...intentKinds].join(',')}`);
  assert.ok(arcStages.size>=4,`Expected >=4 career arc stages active for ${realm}, got ${[...arcStages].join(',')}`);

  // Zero NaN / corrupt numeric state invariant
  for(const f of Object.values(g1.factions)){
   assert.ok(Number.isFinite(f.treasury)&&Number.isFinite(f.stability)&&Number.isFinite(f.legitimacy),`Corrupt faction stats in ${realm}`);
  }
  for(const p of Object.values(g1.politics.people)){
   if(!p?.alive)continue;
   assert.ok(Number.isFinite(p.wealth)&&Number.isFinite(p.influence??10),`Corrupt character stats for ${p.id}`);
  }

  // Compact legacy save path preserves new P0 fields
  const legacy=JSON.parse(snapshot(g1));
  delete legacy.replayVersion;
  delete legacy.replayNames;
  const compactJson=snapshot(legacy);
  const parsedCompact=JSON.parse(compactJson);
  const anyArc=Object.values(parsedCompact.agency?.people||{}).some(x=>x.careerArc);
  assert.ok(anyArc,`Compact save dropped careerArc for ${realm}`);
 }
});
