#!/usr/bin/env node
/**
 * Reign 1450 — 20-Seed Parallel Automated Endurance Benchmark (10 / 25 / 50 / 100 Years).
 * Evaluates all health metrics from the Grand Strategy Integration Plan across 20 deterministic seeds:
 *   1. Realm extinction rate by horizon (10y / 25y / 50y / 100y)
 *   2. Median treasury & treasury-to-revenue ratio
 *   3. Army-size-to-revenue ratio
 *   4. Zero unintended landless sovereigns
 *   5. Population growth & devastation plausibility
 *   6. War frequency & duration
 *   7. Succession crisis frequency
 *   8. Rebellion frequency & rebellion risk distribution
 *   9. Inflation bounds & trade concentration
 *  10. AI insolvency recovery rate
 *  11. Battle win-rate distribution across force/terrain/weather matchups
 *  12. Save/load determinism round-trip
 *  13. CPU simulation throughput (ms / game year)
 */
import fs from 'node:fs';
import os from 'node:os';
import { performance } from 'node:perf_hooks';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { createGame, advanceMonth, snapshot, restoreGame, empireStats, armySize } from '../src/simulation.js';
import { createBattleContract, resolveContractBattle } from '../src/battle-contract.js';

import {productionWorld,campaignEvidence} from './campaign-fixture.mjs';
import {hashCanonicalGameState} from '../src/contracts/simulation-contract.js';

const fullWorld = productionWorld();
const horizons = [1, 5, 10, 25, 50, 100];

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function runSeed(world, seed, years = 100) {
  const starts = ['england','france','ottomans','vijayanagara','ming','venice','hungary','portugal'];
  const player = starts[seed-1] ?? world.factions[(seed * 37) % world.factions.length].id;
  const difficulty = ['normal','hard','peaceful','normal','ruthless'][(seed-1)%5];
  const g = createGame(world, player, {seed,difficulty});
  const timings = [];
  const initialPop = Object.values(g.provinces).reduce((s, p) => s + p.population, 0);
  const initialRealms = world.factions.length;
  const checkpoints = {};
  let nanCount = 0;
  let landlessSovereigns = 0;
  let insolventEvents = 0;
  let insolventRecoveries = 0;
  const wasInsolvent = new Set();

  const t0 = performance.now();
  const totalMonths = years * 12;

  for (let m = 1; m <= totalMonths; m++) {
    const monthStart = performance.now();
    advanceMonth(g, world);
    timings.push(performance.now()-monthStart);
    if (g.turn !== m) throw Error('Campaign stalled at month '+m);
    for (const army of Object.values(g.armies)) {
      if (!g.provinces[army.province]) throw Error('Invalid location for army '+army.id);
    }

    for (const f of Object.values(g.factions)) {
      if (f.id === 'independent') continue;
      if (!Number.isFinite(f.treasury) || !Number.isFinite(f.legitimacy) || !Number.isFinite(f.stability)) {
        nanCount++;
      }
      if (f.treasury < -150) {
        if (!wasInsolvent.has(f.id)) {
          wasInsolvent.add(f.id);
          insolventEvents++;
        }
      } else if (wasInsolvent.has(f.id) && f.treasury >= 20) {
        wasInsolvent.delete(f.id);
        insolventRecoveries++;
      }
    }

    if (m % 12 === 0) {
      const yr = m / 12;
      if (horizons.includes(yr) || yr === years) {
        const landedCounts = new Map();
        for (const p of Object.values(g.provinces)) {
          landedCounts.set(p.owner, (landedCounts.get(p.owner) || 0) + 1);
        }
        let aliveRealms = 0;
        const treasuries = [];
        const treasToRev = [];
        const armyToRev = [];
        const rebellionRisks = [];
        const inflations = [];

        for (const f of world.factions) {
          const owned = landedCounts.get(f.id) || 0;
          if (owned > 0) {
            aliveRealms++;
            const st = empireStats(g, f.id);
            const rev = Math.max(10, Math.abs(st.income || 20));
            const troops = Object.values(g.armies).filter(a => a.owner === f.id).reduce((s, a) => s + armySize(a), 0);
            treasuries.push(g.factions[f.id].treasury);
            treasToRev.push(g.factions[f.id].treasury / rev);
            armyToRev.push(troops / rev);
            rebellionRisks.push(g.causalPolitics?.realms?.[f.id]?.rebellionRisk ?? 0);
            inflations.push(g.causalEconomy?.realms?.[f.id]?.inflation ?? 0);
          } else {
            const strayArmies = Object.values(g.armies).filter(a => a.owner === f.id && armySize(a) > 0);
            if (strayArmies.length && !g.landless?.characters) landlessSovereigns++;
          }
        }

        const popNow = Object.values(g.provinces).reduce((s, p) => s + p.population, 0);
        const wars = Object.values(g.conflict?.wars || {});
        const finishedWars = wars.filter(w => w.status !== 'active');
        const avgWarMonths = finishedWars.length
          ? finishedWars.reduce((s, w) => s + Math.max(1, (w.ended ?? g.turn) - (w.started ?? 0)), 0) / finishedWars.length
          : 0;

        const ranks=timings.splice(0).sort((a,b)=>a-b);
        const latency=q=>Math.round(ranks[Math.ceil(q*ranks.length)-1]);
        checkpoints[yr] = {
          latencyMs: {p50:latency(.5),p95:latency(.95),p99:latency(.99)},
          heapBytes: process.memoryUsage().heapUsed,
          characters: Object.keys(g.politics.people).length,
          independent: landedCounts.get('independent') || 0,
          extinctionRate: Number(((initialRealms - aliveRealms) / initialRealms).toFixed(3)),
          medianTreasury: Math.round(median(treasuries)),
          medianTreasuryToRev: Number(median(treasToRev).toFixed(2)),
          medianArmyToRev: Number(median(armyToRev).toFixed(2)),
          popRatio: Number((popNow / Math.max(1, initialPop)).toFixed(3)),
          totalWars: wars.length,
          avgWarMonths: Number(avgWarMonths.toFixed(1)),
          successions: (g.successionPipeline?.history || []).length,
          medianRebellionRisk: Math.round(median(rebellionRisks)),
          maxInflation: Number(Math.max(0, ...inflations).toFixed(3))
        };
      }
    }
  }

  const elapsedMs = performance.now() - t0;
  const saved = snapshot(g);
  const restored = restoreGame(saved, world);
  const roundtripOk =
    hashCanonicalGameState(g) === hashCanonicalGameState(restored) &&
    restored.year === g.year &&
    restored.turn === g.turn &&
    Object.keys(restored.provinces).length === Object.keys(g.provinces).length &&
    (restored.causalChronicle?.events?.length || 0) === (g.causalChronicle?.events?.length || 0);

  return {
    ...campaignEvidence(world,g,totalMonths),
    saveBytes: Buffer.byteLength(saved),
    player,
    elapsedMs,
    msPerYear: elapsedMs / years,
    nanCount,
    landlessSovereigns,
    insolventEvents,
    insolventRecoveries,
    roundtripOk,
    checkpoints
  };
}

if (!isMainThread) {
  const { seeds, years } = workerData;
  const out = seeds.map(s => runSeed(fullWorld, s, years));
  parentPort.postMessage(out);
  process.exit(0);
}

function runBattleDistributionCheck(world) {
  const g = createGame(world, 'ottomans', 1450);
  const realms = world.factions.slice(0, 4).map(f => f.id);
  const terrains = ['plains', 'hills', 'forest', 'mountains'];
  const weathers = ['clear', 'rain', 'mud', 'snow'];
  let attackerWins = 0;
  const total = 40;
  for (let i = 0; i < total; i++) {
    const aRealm = realms[i % realms.length];
    const dRealm = realms[(i + 1) % realms.length];
    const prov = world.provinces[i % world.provinces.length];
    const att = { infantry: 140 + (i % 5) * 20, archers: 45, cavalry: 35, morale: 76, experience: 0.15 };
    const def = { infantry: 145 + ((i + 2) % 5) * 18, archers: 45, cavalry: 30, morale: 76, experience: 0.15 };
    const contract = createBattleContract(g, {
      attackerRealm: aRealm,
      defenderRealm: dRealm,
      provinceId: prov.id,
      attackerArmy: att,
      defenderArmy: def,
      terrain: terrains[i % terrains.length],
      weather: weathers[i % weathers.length]
    });
    const res = resolveContractBattle(contract, 700 + i * 31);
    if (res.victory) attackerWins++;
  }
  return { total, attackerWins, attackerWinRate: Number((attackerWins / total).toFixed(3)) };
}

function runFullWorldSanityCheck() {
  const t0 = performance.now();
  const g = createGame(fullWorld, 'ottomans', 1450);
  for (let m = 0; m < 24; m++) advanceMonth(g, fullWorld);
  const elapsedMs = performance.now() - t0;
  const badNumbers = Object.values(g.factions).filter(
    f => f.id !== 'independent' && (!Number.isFinite(f.treasury) || !Number.isFinite(f.legitimacy) || !Number.isFinite(f.stability))
  ).length;
  const saved = snapshot(g);
  const restored = restoreGame(saved, fullWorld);
  return {
    ...campaignEvidence(fullWorld,g,24),
    provinces: fullWorld.provinces.length,
    years: 2,
    elapsedMs: Math.round(elapsedMs),
    badNumbers,
    roundtripOk: restored.year === g.year && restored.turn === g.turn
  };
}

const SEEDS = Number(process.env.ENDURANCE_SEEDS || 20);
const YEARS = Number(process.env.ENDURANCE_YEARS || 100);
for (const n of [SEEDS, YEARS]) {
  if (!Number.isSafeInteger(n) || n < 1) throw Error('Expected positive integer seeds and years');
}
const WORKERS = Math.min(os.availableParallelism(), SEEDS, 4);
console.log(`=== Reign 1450 Parallel Endurance Harness (${SEEDS} seeds x ${YEARS} years · ${fullWorld.factions.length} realms / ${fullWorld.provinces.length} provinces · ${WORKERS} workers) ===`);
const wallStart = performance.now();

const buckets = Array.from({ length: WORKERS }, () => []);
for (let s = 1; s <= SEEDS; s++) buckets[(s - 1) % WORKERS].push(s);

const workerPromises = buckets.map(seeds => new Promise((resolve, reject) => {
  const w = new Worker(fileURLToPath(import.meta.url), {
    workerData: { seeds, years: YEARS }
  });
  w.on('message', resolve);
  w.on('error', reject);
}));

const nested = await Promise.all(workerPromises);
const results = nested.flat().sort((a, b) => a.seed - b.seed);
const battleDist = runBattleDistributionCheck(fullWorld);
const fullWorldCheck = runFullWorldSanityCheck();
const wallSec = Number(((performance.now() - wallStart) / 1000).toFixed(1));

const summaryByHorizon = {};
for (const yr of new Set([...horizons, YEARS])) {
  if (yr > YEARS) continue;
  const cps = results.map(r => r.checkpoints[yr]).filter(Boolean);
  summaryByHorizon[`${yr}y`] = {
    avgExtinctionRate: Number((cps.reduce((s, c) => s + c.extinctionRate, 0) / cps.length).toFixed(3)),
    medianTreasury: Math.round(median(cps.map(c => c.medianTreasury))),
    medianTreasuryToRev: Number(median(cps.map(c => c.medianTreasuryToRev)).toFixed(2)),
    medianArmyToRev: Number(median(cps.map(c => c.medianArmyToRev)).toFixed(2)),
    avgPopRatio: Number((cps.reduce((s, c) => s + c.popRatio, 0) / cps.length).toFixed(3)),
    avgWars: Number((cps.reduce((s, c) => s + c.totalWars, 0) / cps.length).toFixed(1)),
    avgWarMonths: Number((cps.reduce((s, c) => s + c.avgWarMonths, 0) / cps.length).toFixed(1)),
    avgSuccessions: Number((cps.reduce((s, c) => s + c.successions, 0) / cps.length).toFixed(1)),
    medianRebellionRisk: Math.round(median(cps.map(c => c.medianRebellionRisk))),
    maxInflation: Number(Math.max(...cps.map(c => c.maxInflation)).toFixed(3))
  };
}

const totalNaNs = results.reduce((s, r) => s + r.nanCount, 0);
const totalLandless = results.reduce((s, r) => s + r.landlessSovereigns, 0);
const totalInsolvent = results.reduce((s, r) => s + r.insolventEvents, 0);
const totalRecovered = results.reduce((s, r) => s + r.insolventRecoveries, 0);
const allRoundtripsOk = results.every(r => r.roundtripOk);
const avgMsPerYear = Number((results.reduce((s, r) => s + r.msPerYear, 0) / results.length).toFixed(2));

const report = {
  seeds: SEEDS,
  years: YEARS,
  wallSeconds: wallSec,
  horizons: summaryByHorizon,
  campaigns: results,
  totals: {
    nanCount: totalNaNs,
    unintendedLandlessSovereigns: totalLandless,
    insolventEvents: totalInsolvent,
    insolventRecoveries: totalRecovered,
    saveRoundtripPassRate: `${results.filter(r => r.roundtripOk).length}/${results.length}`,
    avgCpuMsPerGameYear: avgMsPerYear
  },
  battleDistribution: battleDist,
  fullWorldCheck
};

console.log(JSON.stringify(report, null, 2));

const failures = [];
if (totalNaNs > 0) failures.push(`NaN/Infinity detected (${totalNaNs})`);
if (!allRoundtripsOk) failures.push('One or more save/load roundtrips failed');
if (fullWorldCheck.badNumbers > 0 || !fullWorldCheck.roundtripOk) failures.push('Full world sanity check failed');
if (battleDist.attackerWinRate <= 0.1 || battleDist.attackerWinRate >= 0.9) {
  failures.push(`Degenerate battle win-rate distribution: ${battleDist.attackerWinRate}`);
}
const h100 = summaryByHorizon['100y'] || summaryByHorizon[`${YEARS}y`];
if (h100) {
  if (h100.avgPopRatio < 0.3 || h100.avgPopRatio > 10.0) failures.push(`Implausible 100y population ratio: ${h100.avgPopRatio}`);
  if (h100.maxInflation > 0.95) failures.push(`Runaway inflation: ${h100.maxInflation}`);
}

fs.mkdirSync('verification', {recursive:true});
fs.writeFileSync('verification/endurance.json',JSON.stringify({...report,failures},null,2)+'\n');
if (failures.length) {
  console.error('ENDURANCE GATES FAILED:', failures);
  process.exit(1);
}
console.log('ALL ENDURANCE GATES PASSED.');
