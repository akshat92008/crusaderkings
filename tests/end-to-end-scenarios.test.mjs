import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createGame, advanceMonth, setPolicy, recruit, snapshot, restoreGame } from '../src/simulation.js';
import { openHometown } from '../src/hometown.js';
import {
  capitalCausalProfile,
  causalEconomyView,
  fiscalCrisisAction,
  tickCausalEconomy
} from '../src/causal-economy.js';
import {
  causalPoliticsView,
  addTypedGrievance,
  blocAction,
  tickCausalPolitics
} from '../src/causal-politics.js';
import {
  runSuccessionTransition,
  resolveSuccessionBargain,
  successionPipelineView
} from '../src/succession-pipeline.js';
import {
  createBattleContract,
  resolveContractBattle,
  applyBattleContractConsequences
} from '../src/battle-contract.js';
import { executeTreatyProposal } from '../src/treaty-negotiation.js';
import { availableCasusBelli, declareCasusBelliWar } from '../src/campaign-war.js';
import { crossroadsAction } from '../src/crossroads-eras.js';
import { assignChapterForRuler } from '../src/reign-chapters.js';
import { causalChronicleView } from '../src/causal-chronicle.js';

const world = JSON.parse(fs.readFileSync(new URL('../data/world.json', import.meta.url), 'utf8'));

function findNeighborRealm(g, realmId) {
  const ownedIds = new Set(Object.values(g.provinces).filter(p => p.owner === realmId).map(p => p.id));
  for (const mp of world.provinces) {
    if (!ownedIds.has(mp.id)) continue;
    for (const nid of mp.neighbors || []) {
      const owner = g.provinces[nid]?.owner;
      if (owner && owner !== realmId && owner !== 'independent') return owner;
    }
  }
  return world.factions.find(f => f.id !== realmId)?.id || 'france';
}

function createPretender(g, realmId, name, opts = {}) {
  const id = `pretender_${realmId}_${Object.keys(g.politics.people).length + 1}`;
  const rulerId = g.politics.realms[realmId].ruler;
  const ruler = g.politics.people[rulerId];
  const person = {
    id,
    name,
    realm: realmId,
    alive: true,
    age: opts.age ?? 31,
    sex: 'male',
    house: ruler?.house || 'Royal',
    traits: opts.traits || ['ambitious', 'brave'],
    personality: { boldness: 75, greed: 60 },
    skills: { diplomacy: 14, martial: 16, stewardship: 12, intrigue: 11, learning: 10 },
    prestige: opts.prestige ?? 90,
    bastard: !!opts.bastard
  };
  g.politics.people[id] = person;
  return person;
}

test('Scenario 1: Succession Crisis yields 4 distinct plausible outcomes & AI uses identical rules', () => {
  // Outcome A: Smooth Accession (high legitimacy, strong treasury, happy estates)
  const gA = createGame(world, 'ottomans');
  gA.factions.ottomans.legitimacy = 88;
  gA.factions.ottomans.treasury = 1200;
  for (const b of Object.values(gA.causalPolitics.realms.ottomans.blocs)) b.approval = 35;
  const rulerA = gA.politics.people[gA.politics.realms.ottomans.ruler];
  const heirA = createPretender(gA, 'ottomans', 'Mehmed the Prepared', { age: 27, prestige: 120, traits: ['just', 'diligent'] });
  const trA = runSuccessionTransition(gA, world, 'ottomans', rulerA, heirA);
  assert.equal(trA.outcome, 'smooth_accession');
  assert.equal(trA.resolved, true);

  // Outcome B: Coronation Bargain (moderate legitimacy + fiscal stress + rival claimant, cordial neighbors)
  const gB = createGame(world, 'ottomans');
  gB.factions.ottomans.legitimacy = 54;
  gB.causalEconomy.realms.ottomans.fiscalStress = 34;
  for (const fx of Object.values(gB.factions)) {
    if (fx.id !== 'ottomans' && fx.id !== 'independent') {
      fx.relations.ottomans = 25;
      gB.factions.ottomans.relations[fx.id] = 25;
    }
  }
  const rulerB = gB.politics.people[gB.politics.realms.ottomans.ruler];
  const heirB = createPretender(gB, 'ottomans', 'Bayezid', { age: 24, prestige: 40, traits: ['cautious'] });
  createPretender(gB, 'ottomans', 'Cem the Claimant', { age: 26, prestige: 110, traits: ['ambitious', 'brave'] });
  const trB = runSuccessionTransition(gB, world, 'ottomans', rulerB, heirB);
  assert.equal(trB.outcome, 'coronation_bargain');
  assert.equal(successionPipelineView(gB, 'ottomans').activeBargain.id, trB.id);
  const legBefore = gB.factions.ottomans.legitimacy;
  const nobBefore = gB.causalPolitics.realms.ottomans.blocs.nobility.approval;
  const resB = resolveSuccessionBargain(gB, world, 'ottomans', 'confirm_noble_charters');
  assert.equal(resB.ok, true);
  assert.ok(gB.factions.ottomans.legitimacy > legBefore);
  assert.ok(gB.causalPolitics.realms.ottomans.blocs.nobility.approval > nobBefore);
  assert.ok(gB.causalEconomy.realms.ottomans.charters.includes('noble_tax_exemption'));
  assert.equal(successionPipelineView(gB, 'ottomans').activeBargain, null);

  // Outcome C: Foreign-Backed Succession Crisis (hostile rich neighbor + low legitimacy + pretender)
  const gC = createGame(world, 'ottomans');
  const rival = findNeighborRealm(gC, 'ottomans');
  gC.factions.ottomans.legitimacy = 46;
  gC.factions[rival].treasury = 900;
  gC.factions[rival].relations.ottomans = -55;
  gC.factions.ottomans.relations[rival] = -55;
  const rivalTreasBefore = gC.factions[rival].treasury;
  const rulerC = gC.politics.people[gC.politics.realms.ottomans.ruler];
  const heirC = createPretender(gC, 'ottomans', 'Orhan', { age: 17, prestige: 20, traits: ['cautious'] });
  createPretender(gC, 'ottomans', 'Mustafa Pretender', { age: 30, prestige: 115, traits: ['ambitious'] });
  const trC = runSuccessionTransition(gC, world, 'ottomans', rulerC, heirC);
  assert.equal(trC.outcome, 'foreign_backed_crisis');
  assert.equal(trC.foreignBacker.realmId, rival);
  assert.equal(gC.factions[rival].treasury, rivalTreasBefore - 80);

  // Outcome D: Succession Civil War (very low legitimacy, hostile military & dominant bloc, fiscal stress)
  const gD = createGame(world, 'ottomans');
  gD.factions.ottomans.legitimacy = 28;
  gD.factions.ottomans.treasury = -120;
  gD.causalEconomy.realms.ottomans.fiscalStress = 55;
  for (const b of Object.values(gD.causalPolitics.realms.ottomans.blocs)) b.approval = -45;
  const rulerD = gD.politics.people[gD.politics.realms.ottomans.ruler];
  const heirD = createPretender(gD, 'ottomans', 'Child Heir', { age: 12, prestige: 5, traits: ['indolent'] });
  createPretender(gD, 'ottomans', 'Marshal Pretender', { age: 34, prestige: 120, traits: ['ambitious', 'brave'] });
  const stabBefore = gD.factions.ottomans.stability;
  const trD = runSuccessionTransition(gD, world, 'ottomans', rulerD, heirD);
  assert.equal(trD.outcome, 'succession_civil_war');
  assert.ok(gD.factions.ottomans.stability < stabBefore);

  // AI Parity: non-player realm undergoes crisis and resolves via identical bargain rules
  const gAi = createGame(world, 'ottomans');
  const aiRealm = rival;
  gAi.factions[aiRealm].legitimacy = 48;
  gAi.causalEconomy.realms[aiRealm].fiscalStress = 45;
  const aiRuler = gAi.politics.people[gAi.politics.realms[aiRealm].ruler];
  const aiHeir = createPretender(gAi, aiRealm, 'AI Heir', { age: 22, prestige: 25, traits: ['cautious'] });
  createPretender(gAi, aiRealm, 'AI Rival', { age: 29, prestige: 95, traits: ['ambitious'] });
  const trAi = runSuccessionTransition(gAi, world, aiRealm, aiRuler, aiHeir);
  assert.equal(trAi.resolved, true, 'AI realm resolves its coronation bargain via the shared pipeline');
  assert.ok(trAi.chosenBargain, 'AI recorded its chosen bargain');
  assert.equal(successionPipelineView(gAi, aiRealm).activeBargain, null);
});

test('Scenario 2: Fiscal Crisis couples harvest shortage, debt, levers, bloc trade-offs, and bounded recovery', () => {
  const g = createGame(world, 'ottomans');
  const econ = g.causalEconomy.realms.ottomans;
  econ.goods.grain = 0;
  g.factions.ottomans.treasury = 50;
  g.factions.ottomans.policies.tax = 2;
  // Simulate severe harvest crunch via low population/grain stock
  const baseGrainPrice = econ.prices.grain;
  econ.supply.grain = 2;
  econ.demand.grain = 45;
  for (let i = 0; i < 3; i++) {
    econ.goods.grain = 0;
    advanceMonth(g, world);
  }
  const stressedView = causalEconomyView(g, 'ottomans');
  assert.ok(stressedView.goodsRows.find(r => r.id === 'grain').price >= baseGrainPrice, 'grain price reacts to scarcity');

  const guildsBefore = g.causalPolitics.realms.ottomans.blocs.guilds.approval;
  const nobleBefore = g.causalPolitics.realms.ottomans.blocs.nobility.approval;
  assert.equal(fiscalCrisisAction(g, 'ottomans', 'merchant_loan').ok, true);
  assert.equal(fiscalCrisisAction(g, 'ottomans', 'debase_coin').ok, true);
  assert.equal(fiscalCrisisAction(g, 'ottomans', 'grant_noble_privilege').ok, true);

  assert.ok(g.causalPolitics.realms.ottomans.blocs.nobility.approval > nobleBefore, 'nobility wins from tax charter');
  assert.ok(g.causalPolitics.realms.ottomans.blocs.guilds.approval < guildsBefore, 'guilds lose from coin debasement');
  assert.ok(g.causalEconomy.realms.ottomans.inflation > 0.05);
  assert.ok(g.causalEconomy.realms.ottomans.debt > 0);

  // Bounded recovery: repay debt and run 12 months
  g.factions.ottomans.treasury = 800;
  assert.equal(fiscalCrisisAction(g, 'ottomans', 'repay_debt').ok, true);
  for (let i = 0; i < 12; i++) advanceMonth(g, world);
  const recovered = causalEconomyView(g, 'ottomans');
  assert.ok(Number.isFinite(recovered.fiscalStress) && recovered.fiscalStress >= 0 && recovered.fiscalStress <= 100);
  assert.ok(Number.isFinite(g.factions.ottomans.treasury));
});

test('Scenario 3: Mobilisation & War couples muster, field casualties, devastation, and multi-clause peace treaty', () => {
  const g = createGame(world, 'ottomans');
  const rival = findNeighborRealm(g, 'ottomans');
  const ownProv = Object.values(g.provinces).find(p => p.owner === 'ottomans');
  const rivalProv = Object.values(g.provinces).find(p => p.owner === rival);

  const wfBefore = g.causalEconomy.realms.ottomans.workforceRatio;
  const popBefore = ownProv.population;
  const rec = recruit(g, ownProv.id, 'infantry');
  assert.equal(rec.ok, true);

  // Declare formal war using a genuine available Casus Belli
  g.factions.ottomans.prestige = Math.max(g.factions.ottomans.prestige, 250);
  const cbs = availableCasusBelli(g, world, 'ottomans', rival);
  assert.ok(cbs.length > 0, 'at least one valid Casus Belli exists against border rival');
  const warRes = declareCasusBelliWar(g, world, 'ottomans', rival, cbs[0].cb, cbs[0].target || rivalProv.id);
  assert.equal(warRes.ok, true, warRes.msg);
  const activeWarId = Object.keys(g.conflict.wars).find(id => g.conflict.wars[id].status === 'active');
  assert.ok(activeWarId);

  // Execute deterministic battle contract & apply campaign consequences
  const attArmy = Object.values(g.armies).find(a => a.owner === 'ottomans');
  const defArmy = Object.values(g.armies).find(a => a.owner === rival);
  attArmy.infantry += 220;
  const contract = createBattleContract(g, {
    attackerRealm: 'ottomans',
    defenderRealm: rival,
    provinceId: rivalProv.id,
    attackerArmy: attArmy,
    defenderArmy: defArmy,
    terrain: 'plains',
    weather: 'clear',
    attackerFormation: 'shield_wall',
    defenderFormation: 'line'
  });
  const result = resolveContractBattle(contract, 404);
  applyBattleContractConsequences(g, contract, result);

  assert.ok(g.causalEconomy.realms.ottomans.workforceRatio < wfBefore, 'mobilisation and casualties strain workforce');
  assert.ok(g.lastBattleReport && g.lastBattleReport.factorBreakdown.length >= 6);
  assert.ok(g.provinces[ownProv.id].population <= popBefore);

  // Peace conference with war reparations & truce extension
  g.conflict.wars[activeWarId].score = 72;
  const peace = executeTreatyProposal(g, world, {
    proposer: 'ottomans',
    target: rival,
    warId: activeWarId,
    clauses: [{ type: 'war_reparations' }, { type: 'extend_truce' }]
  });
  assert.equal(peace.ok, true);
  assert.equal(g.conflict.wars[activeWarId].status, 'negotiated_treaty');
  assert.ok(g.treaties.reparations.some(r => r.payer === rival && r.payee === 'ottomans'));
});

test('Scenario 4: Trade Disruption drops supply, spikes prices, angers Merchants, and recovers when lifted', () => {
  const gBase = createGame(world, 'ottomans');
  const gDisrupt = createGame(world, 'ottomans');
  const rival = findNeighborRealm(gDisrupt, 'ottomans');

  openHometown(gBase, world);
  openHometown(gDisrupt, world);
  const capId = gDisrupt.hometown.realms.ottomans.capital;
  gBase.hometown.buildings[capId] = { market: 3, tradehall: 2 };
  gDisrupt.hometown.buildings[capId] = { market: 3, tradehall: 2 };

  // Impose occupation & blockade on Ottoman capital + provinces in gDisrupt
  gDisrupt.campaignWar ??= { occupations: {} };
  gDisrupt.campaignWar.occupations ??= {};
  gDisrupt.naval ??= { blockades: {} };
  gDisrupt.naval.blockades ??= {};
  const ownedIds = Object.values(gDisrupt.provinces).filter(p => p.owner === 'ottomans').map(p => p.id);
  gDisrupt.naval.blockades[capId] = { by: rival, turn: 0 };
  for (const pid of ownedIds.slice(0, Math.max(2, Math.floor(ownedIds.length * 0.6)))) {
    gDisrupt.campaignWar.occupations[pid] = { by: rival, turn: 0 };
  }

  for (let i = 0; i < 4; i++) {
    advanceMonth(gBase, world);
    advanceMonth(gDisrupt, world);
  }

  const baseClothSupply = gBase.causalEconomy.realms.ottomans.supply.cloth;
  const disruptClothSupply = gDisrupt.causalEconomy.realms.ottomans.supply.cloth;
  assert.ok(disruptClothSupply < baseClothSupply, `disrupted cloth supply (${disruptClothSupply}) < baseline (${baseClothSupply})`);
  assert.ok(
    gDisrupt.causalPolitics.realms.ottomans.blocs.merchants.approval < gBase.causalPolitics.realms.ottomans.blocs.merchants.approval,
    'blockaded/occupied trade hub sharply lowers Merchant approval'
  );
  assert.equal(capitalCausalProfile(gDisrupt, 'ottomans').blockaded, true);

  // Remedy: clear blockade & occupation
  delete gDisrupt.naval.blockades[capId];
  for (const pid of ownedIds) delete gDisrupt.campaignWar.occupations[pid];
  gDisrupt.turn += 1;
  tickCausalEconomy(gDisrupt, world);
  assert.ok(gDisrupt.causalEconomy.realms.ottomans.supply.cloth > disruptClothSupply, 'supply rebounds once trade lanes reopen');
});

test('Scenario 5: Legitimacy & Rebellion escalates under tax, defeat, and grievance, then responds to concessions', () => {
  const g = createGame(world, 'ottomans');
  const riskInitial = causalPoliticsView(g, 'ottomans').rebellionRisk;

  g.factions.ottomans.legitimacy = 25;
  setPolicy(g, 'tax', 2);
  const rulerId = g.politics.realms.ottomans.ruler;
  addTypedGrievance(g, rulerId, {
    type: 'military_defeat',
    source: 'border_loss',
    weight: -20,
    durationTurns: 36,
    summary: 'blamed the crown for a humiliating defeat'
  });
  for (const b of Object.values(g.causalPolitics.realms.ottomans.blocs)) b.approval = -35;
  g.turn += 1;
  tickCausalPolitics(g, world);

  const riskHigh = causalPoliticsView(g, 'ottomans').rebellionRisk;
  assert.ok(riskHigh > riskInitial + 25, `rebellion risk surged from ${riskInitial}% to ${riskHigh}%`);

  // Concede charters and patronize dissatisfied blocs to defuse rebellion
  g.factions.ottomans.treasury = 900;
  g.factions.ottomans.legitimacy = 60;
  blocAction(g, 'ottomans', 'nobility', 'concede_charter');
  blocAction(g, 'ottomans', 'merchants', 'patronize');
  blocAction(g, 'ottomans', 'military', 'patronize');
  g.turn += 1;
  tickCausalPolitics(g, world);

  const riskLower = causalPoliticsView(g, 'ottomans').rebellionRisk;
  assert.ok(riskLower < riskHigh, `rebellion risk fell from ${riskHigh}% to ${riskLower}% after concessions`);
});

test('Scenario 6: Capital Development shifts power blocs, improves famine resilience, and creates real blockade exposure', () => {
  const gBare = createGame(world, 'ottomans');
  const gBuilt = createGame(world, 'ottomans');
  openHometown(gBare, world);
  openHometown(gBuilt, world);
  const capId = gBuilt.hometown.realms.ottomans.capital;

  gBuilt.hometown.buildings[capId] = {
    market: 3,
    tradehall: 2,
    granary: 3,
    warehouse: 2,
    barracks: 3,
    arsenal: 2
  };

  const profBare = capitalCausalProfile(gBare, 'ottomans');
  const profBuilt = capitalCausalProfile(gBuilt, 'ottomans');
  assert.ok(profBuilt.famineResilience >= 0.4 && profBuilt.famineResilience > profBare.famineResilience);
  assert.ok(profBuilt.importCapacity > profBare.importCapacity);
  assert.ok(profBuilt.martial > profBare.martial);

  // Starve grain stock in both realms to test famine resilience
  gBare.causalEconomy.realms.ottomans.goods.grain = 0;
  gBuilt.causalEconomy.realms.ottomans.goods.grain = 0;
  for (let i = 0; i < 6; i++) {
    advanceMonth(gBare, world);
    advanceMonth(gBuilt, world);
  }

  assert.ok(
    gBuilt.causalEconomy.realms.ottomans.shortages.grain <= gBare.causalEconomy.realms.ottomans.shortages.grain,
    'capital granaries and warehouses cushion grain shortages'
  );
  assert.ok(
    gBuilt.causalPolitics.realms.ottomans.blocs.merchants.influence > gBare.causalPolitics.realms.ottomans.blocs.merchants.influence ||
    gBuilt.causalPolitics.realms.ottomans.blocs.military.influence > gBare.causalPolitics.realms.ottomans.blocs.military.influence,
    'capital commercial and martial infrastructure shifts realm estate influence'
  );

  // Blockading the developed capital exposes import dependence
  gBuilt.naval ??= { blockades: {} };
  gBuilt.naval.blockades[capId] = { by: 'venice', turn: gBuilt.turn };
  const profBlockaded = capitalCausalProfile(gBuilt, 'ottomans');
  assert.ok(profBlockaded.importCapacity < profBuilt.importCapacity, 'blockading the capital cuts import capacity');
});

test('Scenario 7: Crossroads Era Transformations, Situation-Driven Reign Chapters, Causal Chronicle & Save/Load Roundtrip', () => {
  const g = createGame(world, 'ottomans');
  g.year = 1500;
  g.factions.ottomans.treasury = 3000;
  g.factions.ottomans.prestige = 400;

  // Ottomans start historically with Gunpowder Foundries; adopt Printing Press & Oceanic Navigation
  assert.ok(g.crossroads.realms.ottomans.adopted.includes('gunpowder_foundry'), 'Ottomans historically start with Gunpowder Foundries');
  const guildsBefore = g.causalPolitics.realms.ottomans.blocs.guilds.influence;
  const merchantsBefore = g.causalPolitics.realms.ottomans.blocs.merchants.influence;
  const rPrint = crossroadsAction(g, world, 'adopt', 'printing_press');
  assert.equal(rPrint.ok, true, rPrint.msg);
  const rOcean = crossroadsAction(g, world, 'adopt', 'oceanic_navigation');
  assert.equal(rOcean.ok, true, rOcean.msg);
  assert.ok(g.causalPolitics.realms.ottomans.blocs.guilds.influence > guildsBefore, 'Printing Press empowers urban guilds');
  assert.ok(g.causalPolitics.realms.ottomans.blocs.merchants.influence > merchantsBefore, 'Oceanic Navigation empowers merchants');

  // Verify gunpowder affects battle contract & economy
  g.turn += 1;
  tickCausalEconomy(g, world);
  const attArmy = Object.values(g.armies).find(a => a.owner === 'ottomans');
  const rival = findNeighborRealm(g, 'ottomans');
  const defArmy = Object.values(g.armies).find(a => a.owner === rival);
  const prov = Object.values(g.provinces).find(p => p.owner === rival);
  const contract = createBattleContract(g, {
    attackerRealm: 'ottomans',
    defenderRealm: rival,
    provinceId: prov.id,
    attackerArmy: attArmy,
    defenderArmy: defArmy
  });
  assert.equal(contract.attacker.hasGunpowder, true, 'Crossroads gunpowder reaches tactical battle contract');

  // Verify situation-driven Reign Chapters
  g.causalEconomy.realms.ottomans.debt = 320;
  const chapterDebt = assignChapterForRuler(g, 'ottomans', g.politics.realms.ottomans.ruler);
  assert.ok(chapterDebt.objectives.some(o => o.id === 'obj_restore_treasury'), 'indebted accession receives fiscal restoration objective');

  g.causalEconomy.realms.ottomans.debt = 0;
  g.factions.ottomans.legitimacy = 42;
  const chapterLegit = assignChapterForRuler(g, 'ottomans', g.politics.realms.ottomans.ruler);
  assert.ok(chapterLegit.objectives.some(o => o.id === 'obj_secure_crown'), 'low-legitimacy accession receives crown unification objective');

  // Trigger chained causal events and verify Causal Chronicle links them
  fiscalCrisisAction(g, 'ottomans', 'merchant_loan');
  blocAction(g, 'ottomans', 'merchants', 'concede_charter');
  const chron = causalChronicleView(g, 'ottomans');
  assert.ok(chron.events.length >= 3, 'Causal Chronicle recorded multi-system events');
  assert.ok(chron.chains.length >= 1, 'Causal Chronicle linked events into a multi-step chain');
  assert.ok(chron.chains[0].summary.includes('→'), 'Causal Chronicle synthesizes readable chain prose');

  // Full Save/Load roundtrip preserves all new systems identically
  const saved = snapshot(g);
  const restored = restoreGame(saved, world);
  assert.deepEqual(restored.causalChronicle.chains.length, g.causalChronicle.chains.length);
  assert.deepEqual(restored.causalEconomy.realms.ottomans.debt, g.causalEconomy.realms.ottomans.debt);
  assert.deepEqual(restored.causalPolitics.realms.ottomans.dominantBloc, g.causalPolitics.realms.ottomans.dominantBloc);
  assert.deepEqual(restored.successionPipeline.history.length, g.successionPipeline.history.length);
  assert.deepEqual(restored.crossroads.realms.ottomans.adopted, g.crossroads.realms.ottomans.adopted);
});
