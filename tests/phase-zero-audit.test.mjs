import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, advanceMonth, empireStats } from '../src/simulation.js';
import { buildHistoricalWorld, expandHistoricalWorld, densifyHistoricalWorld } from '../src/historical-world.js';
import { populateGlobalKingdoms } from '../src/world-kingdoms-1450.js';
import {
 ValidationResult,
 WorldQuery,
 dispatchCommand,
 SimulationTick,
 hashCanonicalGameState
} from '../src/contracts/simulation-contract.js';
import { borderBattleOutcome, battleCausalBreakdown } from '../src/border-battle.js';
import { runEventAudit } from '../scripts/audit_events.mjs';

const baseWorld = JSON.parse(readFileSync(new URL('../data/world.json', import.meta.url), 'utf8'));
const hist = JSON.parse(readFileSync(new URL('../data/historical-polities-1450.json', import.meta.url), 'utf8'));
const world = populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(baseWorld, hist))));

test('Phase Zero contract layer enforces canonical determinism, WorldQuery, Command, and SimulationTick', () => {
 const g1 = createGame(world, 'vijayanagara');
 const g2 = createGame(world, 'vijayanagara');
 g1.kingdom.difficulty = 'peaceful';
 g2.kingdom.difficulty = 'peaceful';

 for (let m = 0; m < 12; m++) {
  const tick1 = SimulationTick(g1, world);
  const tick2 = SimulationTick(g2, world);
  assert.equal(tick1.validation.ok, true);
  assert.equal(tick1.ledger.balance, tick2.ledger.balance);
 }
 assert.equal(hashCanonicalGameState(g1), hashCanonicalGameState(g2));

 const q = new WorldQuery(g1, world);
 assert.ok(q.ownedProvinces().length >= 1);
 assert.equal(q.realmStats().balance, q.ledger().balance);

 const bad = dispatchCommand(g1, world, { type: 'UNKNOWN_OP' });
 assert.equal(bad.ok, false);
 assert.equal(bad.code, 'UNKNOWN_COMMAND');

 const okPolicy = dispatchCommand(g1, world, { type: 'SET_POLICY', payload: { key: 'tax', value: 0 } });
 assert.equal(okPolicy.ok, true);
 assert.equal(ValidationResult(true, 'ok').ok, true);
});

test('EconomicLedger matches advanceMonth balance delta and enforces zero revenue for 0-province realms', () => {
 const g = createGame(world, 'england');
 const before = g.factions.england.treasury;
 const stats = empireStats(g, 'england');
 assert.ok(stats.ledger);
 assert.equal(stats.ledger.balance, stats.balance);
 advanceMonth(g, world);
 assert.equal(g.factions.england.treasury, Math.round(before + stats.ledger.balance));

 // Unlanded realm must have zero income and upkeep
 const emptyStats = empireStats(g, 'unlanded_test');
 assert.equal(emptyStats.income, 0);
 assert.equal(emptyStats.upkeep, 0);
 assert.equal(emptyStats.ledger.income, 0);
});

test('Capped logistic borderBattleOutcome produces bounded comparable probabilities and causal breakdowns', () => {
 const even = borderBattleOutcome(500, 500, 0.49, { terrainDelta: -0.2, commanderDelta: 4 });
 assert.ok(even.winProbability >= 0.04 && even.winProbability <= 0.96);
 assert.ok(Array.isArray(even.breakdown) && even.breakdown.length >= 1);
 assert.ok(even.causalSummary.length > 0);

 const crushed = borderBattleOutcome(100, 300, 0.5, { terrainDelta: -0.5 });
 assert.ok(crushed.winProbability >= 0.04);

 const causal = battleCausalBreakdown({ attack: 1200, defense: 900, commanderDelta: 5, supplyDelta: -0.2 });
 assert.ok(causal.summary.includes('numbers'));
 assert.ok(causal.summary.includes('commander'));
});

test('Build-time event quality audit confirms zero duplicate IDs and zero orphan follow-up chains', () => {
 const audit = runEventAudit({ simulateHorizons: false });
 assert.ok(audit.totalIds >= 3000);
 assert.equal(audit.duplicateIds.length, 0);
 assert.equal(audit.orphanFollowUps.length, 0);
 assert.ok(audit.qualityTiers.tierA > 500);
});
