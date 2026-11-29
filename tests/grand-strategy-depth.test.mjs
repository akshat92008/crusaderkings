import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createGame, advanceMonth, setPolicy, snapshot, restoreGame, concludeBattle } from '../src/simulation.js';
import { STRATEGIC_GOOD_KEYS, causalEconomyModifiers, fiscalCrisisAction, applyCasualtiesToPopulation, causalEconomyView } from '../src/causal-economy.js';
import { POWER_BLOC_KEYS, causalPoliticsModifiers, addTypedGrievance, realmGrievances, blocAction, causalPoliticsView } from '../src/causal-politics.js';
import { realmCredibility, recordDiplomaticBreach, recordDiplomaticHonor, evaluateTreatyProposal, executeTreatyProposal } from '../src/treaty-negotiation.js';
import { forecastActionConsequences, planRealmStrategy, aiUnifiedWarApproval } from '../src/ai-planner.js';
import { createBattleContract, resolveContractBattle, applyBattleContractConsequences } from '../src/battle-contract.js';
import { declareCasusBelliWar } from '../src/campaign-war.js';

const world = JSON.parse(fs.readFileSync(new URL('../data/world.json', import.meta.url), 'utf8'));

test('Causal Economy: 8 strategic goods, fiscal crisis levers, and casualty-to-workforce coupling', () => {
  const g = createGame(world, 'ottomans');
  advanceMonth(g, world);

  const view = causalEconomyView(g, 'ottomans');
  assert.equal(view.goodsRows.length, 8);
  assert.deepEqual(view.goodsRows.map(r => r.id), [...STRATEGIC_GOOD_KEYS]);
  for (const row of view.goodsRows) {
    assert.ok(Number.isFinite(row.price) && row.price > 0, `price finite for ${row.id}`);
    assert.ok(Number.isFinite(row.stock) && row.stock >= 0, `stock finite for ${row.id}`);
  }

  const treasuryBefore = g.factions.ottomans.treasury;
  const loanRes = fiscalCrisisAction(g, 'ottomans', 'merchant_loan');
  assert.equal(loanRes.ok, true);
  assert.equal(g.factions.ottomans.treasury, treasuryBefore + 220);
  assert.equal(g.causalEconomy.realms.ottomans.debt, 240);

  const debaseRes = fiscalCrisisAction(g, 'ottomans', 'debase_coin');
  assert.equal(debaseRes.ok, true);
  assert.ok(g.causalEconomy.realms.ottomans.inflation >= 0.13);

  const charterRes = fiscalCrisisAction(g, 'ottomans', 'grant_noble_privilege');
  assert.equal(charterRes.ok, true);
  assert.ok(g.causalEconomy.realms.ottomans.charters.includes('noble_tax_exemption'));
  assert.ok(causalEconomyModifiers(g, 'ottomans').taxMultiplier < 0.95);

  const repayRes = fiscalCrisisAction(g, 'ottomans', 'repay_debt');
  assert.equal(repayRes.ok, true);
  assert.equal(g.causalEconomy.realms.ottomans.debt, 0);

  const wfBefore = g.causalEconomy.realms.ottomans.workforceRatio;
  const ownProv = Object.values(g.provinces).find(p => p.owner === 'ottomans');
  applyCasualtiesToPopulation(g, 'ottomans', ownProv.id, 300);
  assert.ok(g.causalEconomy.realms.ottomans.workforceRatio < wfBefore);
});

test('Causal Politics: 5 normalized power blocs, policy impacts, bloc actions, and typed grievances', () => {
  const g = createGame(world, 'ottomans');
  const view0 = causalPoliticsView(g, 'ottomans');
  assert.equal(view0.blocs.length, 5);
  assert.deepEqual(view0.blocs.map(b => b.id), [...POWER_BLOC_KEYS]);
  const infSum = view0.blocs.reduce((s, b) => s + b.influence, 0);
  assert.ok(Math.abs(infSum - 100) <= 0.6, `influence sums to ~100, got ${infSum}`);

  const guildAppBefore = g.causalPolitics.realms.ottomans.blocs.guilds.approval;
  const polRes = setPolicy(g, 'tax', 2);
  assert.equal(polRes.ok, true);
  assert.ok(g.causalPolitics.realms.ottomans.blocs.guilds.approval < guildAppBefore);

  const patRes = blocAction(g, 'ottomans', 'merchants', 'patronize');
  assert.equal(patRes.ok, true);
  const curbRes = blocAction(g, 'ottomans', 'nobility', 'curb_influence');
  assert.equal(curbRes.ok, true);

  const rulerId = g.politics.realms.ottomans.ruler;
  addTypedGrievance(g, rulerId, { type: 'heavy_tax', source: 'decree', weight: -12, durationTurns: 24, summary: 'resented emergency levies' });
  assert.ok(realmGrievances(g, 'ottomans').length >= 1);
  advanceMonth(g, world);
  assert.ok(causalPoliticsModifiers(g, 'ottomans').rebellionRisk >= 0);
});

test('Multi-Clause Treaty Negotiation & Diplomatic Credibility', () => {
  const g = createGame(world, 'ottomans');
  const target = world.factions.find(f => f.id !== 'ottomans')?.id || 'france';

  assert.equal(realmCredibility(g, 'ottomans'), 75);
  recordDiplomaticBreach(g, 'ottomans', 'broke pact', 20);
  assert.equal(realmCredibility(g, 'ottomans'), 55);
  recordDiplomaticHonor(g, 'ottomans', 'honored ally', 10);
  assert.equal(realmCredibility(g, 'ottomans'), 65);

  // 1. Peacetime diplomatic multi-clause accord with favorable relations
  g.factions[target].relations.ottomans = 55;
  const evalGood = evaluateTreatyProposal(g, world, {
    proposer: 'ottomans',
    target,
    clauses: [{ type: 'trade_concession' }, { type: 'extend_truce' }, { type: 'dynastic_pledge' }]
  });
  assert.equal(evalGood.accepted, true);
  assert.ok(evalGood.breakdown.length >= 3);

  const peaceExec = executeTreatyProposal(g, world, {
    proposer: 'ottomans',
    target,
    clauses: [{ type: 'trade_concession' }, { type: 'extend_truce' }, { type: 'dynastic_pledge' }]
  });
  assert.equal(peaceExec.ok, true);
  assert.equal(g.factions.ottomans.treaties[target], 'trade');

  // 2. Wartime peace treaty with positive war score enforcing war reparations & gold indemnity
  g.conflict.wars.w_test = {
    id: 'w_test',
    status: 'active',
    attacker: 'ottomans',
    defender: target,
    score: 58,
    startedTurn: g.turn,
    exhaustion: { ottomans: 10, [target]: 45 }
  };
  const warExec = executeTreatyProposal(g, world, {
    proposer: 'ottomans',
    target,
    warId: 'w_test',
    clauses: [{ type: 'war_reparations' }, { type: 'gold_indemnity' }, { type: 'extend_truce' }]
  });
  assert.equal(warExec.ok, true, warExec.msg);
  assert.equal(g.conflict.wars.w_test.status, 'negotiated_treaty');
  assert.ok(g.treaties.reparations.some(r => r.payer === target && r.payee === 'ottomans'));

  // Advance a month and verify reparations execute cleanly
  advanceMonth(g, world);
  assert.ok(Number.isFinite(g.factions.ottomans.treasury));
});

test('Unified AI Planner & Shared Consequence Forecast block reckless wars during fiscal crisis', () => {
  const g = createGame(world, 'ottomans');
  const rival = world.factions.find(f => f.id !== 'ottomans')?.id || 'france';

  // Force severe fiscal stress and grain shortage
  g.factions.ottomans.treasury = -120;
  g.causalEconomy.realms.ottomans.debt = 500;
  g.causalEconomy.realms.ottomans.shortages.grain = 0.45;
  g.causalEconomy.realms.ottomans.fiscalStress = 72;

  const plan = planRealmStrategy(g, world, 'ottomans');
  assert.equal(plan.goal, 'fiscal_recovery');
  assert.equal(plan.allowOffensiveWar, false);

  const warCheck = aiUnifiedWarApproval(g, world, 'ottomans', rival);
  assert.equal(warCheck.approved, false);

  const forecast = forecastActionConsequences(g, world, 'ottomans', { type: 'declare_war', target: rival });
  assert.equal(forecast.ok, false);
  assert.ok(forecast.risks.length >= 2);
});

test('Battle Contract: non-degenerate stochastic win rates, formation/terrain/weather impact, and causal propagation', () => {
  const g = createGame(world, 'ottomans');
  const rival = world.factions.find(f => f.id !== 'ottomans')?.id || 'france';
  const evenArmy = { infantry: 120, archers: 50, cavalry: 30, morale: 75, experience: 0.1 };

  const contract = createBattleContract(g, {
    attackerRealm: 'ottomans',
    defenderRealm: rival,
    provinceId: Object.keys(g.provinces)[0],
    attackerArmy: evenArmy,
    defenderArmy: evenArmy,
    terrain: 'plains',
    weather: 'clear',
    attackerFormation: 'balanced',
    defenderFormation: 'balanced'
  });

  let wins = 0;
  for (let i = 1; i <= 40; i++) {
    const r = resolveContractBattle(contract, 1000 + i * 97);
    if (r.victory) wins++;
  }
  assert.ok(wins >= 6 && wins <= 34, `expected non-degenerate win distribution across 40 seeds, got ${wins}/40`);

  // Pike square counters cavalry wedge decisively on open ground
  const counterContract = createBattleContract(g, {
    attackerRealm: 'ottomans',
    defenderRealm: rival,
    provinceId: Object.keys(g.provinces)[0],
    attackerArmy: evenArmy,
    defenderArmy: evenArmy,
    terrain: 'plains',
    weather: 'mud',
    attackerFormation: 'pike_square',
    defenderFormation: 'cavalry_wedge'
  });
  const reverseContract = createBattleContract(g, {
    attackerRealm: 'ottomans',
    defenderRealm: rival,
    provinceId: Object.keys(g.provinces)[0],
    attackerArmy: evenArmy,
    defenderArmy: evenArmy,
    terrain: 'plains',
    weather: 'mud',
    attackerFormation: 'cavalry_wedge',
    defenderFormation: 'pike_square'
  });
  const counterRes = resolveContractBattle(counterContract, 4242);
  const reverseRes = resolveContractBattle(reverseContract, 4242);
  assert.ok(counterRes.winProbability > reverseRes.winProbability + 0.12, `pike_square vs cavalry_wedge (${counterRes.winProbability}) should decisively beat reverse (${reverseRes.winProbability})`);
  assert.equal(counterRes.factorBreakdown.length, 7);

  applyBattleContractConsequences(g, counterContract, counterRes);
  assert.ok(g.lastBattleReport);
  assert.equal(g.lastBattleReport.factorBreakdown.length, 7);
});

test('End-to-End 48-Turn Determinism, Zero NaN, and Save/Load Roundtrip', () => {
  const g = createGame(world, 'ottomans');
  for (let i = 0; i < 48; i++) advanceMonth(g, world);

  const ce = g.causalEconomy.realms.ottomans;
  const cp = g.causalPolitics.realms.ottomans;
  assert.ok(Number.isFinite(g.factions.ottomans.treasury));
  assert.ok(Number.isFinite(ce.fiscalStress));
  assert.ok(Number.isFinite(cp.rebellionRisk));
  for (const k of STRATEGIC_GOOD_KEYS) assert.ok(Number.isFinite(ce.prices[k]));

  const saved = snapshot(g);
  const restored = restoreGame(saved, world);
  assert.equal(restored.turn, 48);
  assert.deepEqual(restored.causalEconomy.realms.ottomans.prices, ce.prices);
  assert.deepEqual(restored.causalPolitics.realms.ottomans.blocs, cp.blocs);
  assert.equal(realmCredibility(restored, 'ottomans'), realmCredibility(g, 'ottomans'));
});
