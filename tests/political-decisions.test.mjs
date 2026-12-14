import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame, advanceMonth, snapshot, restoreGame} from '../src/simulation.js';
import {tickVassalCourts, pendingVassalPetitions, petitionTerms, resolveVassalPetition, estateGuarantees} from '../src/vassal-courts.js';
import {changeOpinion, personalOpinion} from '../src/opinions.js';
import {removePoliticalCharacter} from '../src/dynastic-politics.js';
import {buildHistoricalWorld, expandHistoricalWorld, densifyHistoricalWorld} from '../src/historical-world.js';
import {populateGlobalKingdoms} from '../src/world-kingdoms-1450.js';
import {obligationProfile} from '../src/feudal-obligations.js';
import {renderVassalDirectory} from '../src/kingdom-ui.js';

const world=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const realm='england';

function estateScenario(){
 const g=createGame(world,realm,0);
 const [province,estate]=Object.entries(g.politics.holdings).find(([,h])=>h.realm===realm&&h.lord!==g.politics.realms[realm].ruler);
 const lord=g.politics.people[estate.lord];
 const crown=g.politics.realms[realm].ruler;
 lord.traits=['just','diligent'];
 g.agency.people[lord.id]??={};
 g.agency.people[lord.id].agenda='secure household';
 g.factions[realm].treasury=900;
 g.turn=6;
 return {g,province,estate,lord,crown};
}

test('the full campaign displays the cost and effect of the actual relief order',()=>{
 const {g,province,estate,lord,crown}=estateScenario();
 estate.loyalty=70;
 estate.wealth=20;
 g.provinces[province].unrest=65;
 tickVassalCourts(g);
 const x=pendingVassalPetitions(g,realm).find(p=>p.person===lord.id);
 assert.equal(x?.kind,'relief');
 const terms=petitionTerms(g,x);
 assert.equal(terms.cost,90);
 assert.match(terms.summary,/Local unrest 65/);
 assert.match(renderVassalDirectory(g,world,String,'loyalty'),/Fund relief \(90 gold\)/);
 const saved=restoreGame(snapshot(g),world);
 assert.equal(petitionTerms(saved,saved.vassalCourts.petitions[x.id]).grant,terms.grant);
 const initial=personalOpinion(saved,crown,lord.id);
 const lordOpinion=personalOpinion(saved,lord.id,crown);
 const treasury=saved.factions[realm].treasury;
 assert.ok(resolveVassalPetition(saved,realm,x.id,'accept').ok);
 assert.equal(saved.provinces[province].unrest,53);
 assert.equal(saved.factions[realm].treasury,treasury-90);
 assert.equal(personalOpinion(saved,crown,lord.id),initial);
 assert.ok(personalOpinion(saved,lord.id,crown)>lordOpinion);
 assert.equal(resolveVassalPetition(saved,realm,x.id,'accept').ok,false);
});

test('a crown grievance changes the same lord’s demand and the tax concession affects actual revenue',()=>{
 const {g,province,estate,lord,crown}=estateScenario();
 estate.tax=2;
 estate.autonomy=1;
 estate.loyalty=40;
 estate.wealth=60;
 g.provinces[province].unrest=10;
 const rival=restoreGame(snapshot(g),world);
 changeOpinion(rival,lord.id,crown,-90);
 tickVassalCourts(g);
 tickVassalCourts(rival);
 const petition=state=>pendingVassalPetitions(state,realm).find(x=>x.person===lord.id);
 assert.equal(petition(g)?.kind,'tax');
 assert.equal(petition(rival)?.kind,'autonomy');
 const before=obligationProfile(g,realm).tax;
 assert.ok(resolveVassalPetition(g,realm,petition(g).id,'accept').ok);
 assert.ok(obligationProfile(g,realm).tax<before);
});

test('seed 0 and legacy campaign difficulty survive the constructor and save path',()=>{
 const g=createGame(world,realm,{seed:0,difficulty:'hard'});
 const saved=restoreGame(snapshot(g),world);
 assert.equal(saved.campaignSeed,0);
 assert.equal(saved.kingdom.difficulty,'hard');
 assert.throws(()=>createGame(world,realm,-1),/Invalid campaign seed/);
});

test('a tax guarantee survives accession and breaking it angers the lord at the successor',()=>{
 const {g,province,estate,lord,crown}=estateScenario();
 estate.tax=2;
 estate.loyalty=30;
 tickVassalCourts(g);
 const petition=pendingVassalPetitions(g,realm).find(x=>x.person===lord.id);
 assert.equal(petition.kind,'tax');
 assert.ok(resolveVassalPetition(g,realm,petition.id,'accept').ok);
 assert.ok(removePoliticalCharacter(g,world,crown));
 const successor=g.politics.realms[realm].ruler;
 assert.notEqual(successor,crown);
 const saved=restoreGame(snapshot(g),world);
 assert.ok(estateGuarantees(saved,realm).some(x=>x.province===province));
 const before=personalOpinion(saved,lord.id,successor);
 saved.politics.holdings[province].tax=2;
 saved.turn++;
 tickVassalCourts(saved);
 assert.ok(personalOpinion(saved,lord.id,successor)<before);
 assert.ok(saved.politics.people[lord.id].grievances.some(x=>x.against===successor&&x.reason.includes('tax guarantee')));
 assert.ok(!estateGuarantees(saved,realm).some(x=>x.province===province));
});

test('the historical atlas produces varied petitions and a deterministic resumed campaign',()=>{
 const history=JSON.parse(readFileSync(new URL('../data/historical-polities-1450.json',import.meta.url)));
 const atlas=populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(world,history))));
 const campaign=createGame(atlas,'france',1300426258);
 for(let month=0;month<24;month++)advanceMonth(campaign,atlas);
 const counts=new Map();
 for(const petition of Object.values(campaign.vassalCourts.petitions)){
  counts.set(petition.kind,(counts.get(petition.kind)||0)+1);
 }
 assert.ok(counts.size>=3);
 const total=[...counts.values()].reduce((sum,count)=>sum+count,0);
 assert.ok((counts.get('council')||0)<total/2,'Council requests still dominate atlas politics');
 const resumed=restoreGame(snapshot(campaign),atlas);
 for(let month=0;month<3;month++){
  advanceMonth(campaign,atlas);
  advanceMonth(resumed,atlas);
 }
 assert.equal(snapshot(campaign)===snapshot(resumed),true);
});
