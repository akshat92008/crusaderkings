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
import { loadProductionWorld } from './production-world-loader.mjs';

const fullWorld = loadProductionWorld();
const USE_SLICE = process.argv.includes('--slice') || process.env.ENDURANCE_SLICE === '1';

function buildRegionalSlice(baseWorld, maxRealms = 8) {
  const preferred = [
    'ottomans', 'venice', 'hungary', 'poland', 'austria', 'france', 'castile', 'mamluks',
    'england', 'muscovy', 'aragon', 'portugal'
  ];
  const factionIds = new Set(preferred.filter(id => baseWorld.factions.some(f => f.id === id)).slice(0, maxRealms));
  for (const f of baseWorld.factions) {
    if (factionIds.size >= maxRealms) break;
    factionIds.add(f.id);
  }
  const provs = baseWorld.provinces.filter(p => factionIds.has(p.owner));
  const provIds = new Set(provs.map(p => p.id));
  const cleanProvs = provs.map(p => ({
    ...p,
    neighbors: (p.neighbors || []).filter(n => provIds.has(n))
  }));
  const factions = baseWorld.factions.filter(f => factionIds.has(f.id));
  return {
    ...baseWorld,
    meta: { ...(baseWorld.meta || {}), mapVersion: 'endurance-slice-1450' },
    factions,
    provinces: cleanProvs
  };
}

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function runSeed(targetWorld, seed, years = 100) {
  const player = targetWorld.factions[seed % targetWorld.factions.length].id;
  const campaignSeed = 1450 + seed * 97;
  const g = createGame(targetWorld, player, { seed: campaignSeed });

  for (const [idx, f] of Object.values(g.factions).entries()) {
    if (f.id === 'independent') continue;
    const jitter = (((seed * 37 + idx * 19) % 11) - 5) * 18;
    f.treasury = Math.max(120, Math.round(f.treasury + jitter));
  }

  const initialPop = Object.values(g.provinces).reduce((s, p) => s + p.population, 0);
  const initialRealms = targetWorld.factions.length;
  const checkpoints = {};
  let nanCount = 0;
  let landlessSovereigns = 0;
  let insolventEvents = 0;
  let insolventRecoveries = 0;
  const wasInsolvent = new Set();

  const t0 = performance.now();
  const totalMonths = years * 12;

  for (let m = 1; m <= totalMonths; m++) {
    advanceMonth(g, targetWorld);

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
      if ([10, 25, 50, 100].includes(yr)) {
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

        for (const f of targetWorld.factions) {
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

        checkpoints[yr] = {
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
  const restored = restoreGame(saved, targetWorld);
  const roundtripOk =
    restored.year === g.year &&
    restored.turn === g.turn &&
    Object.keys(restored.provinces).length === Object.keys(g.provinces).length &&
    (restored.causalChronicle?.events?.length || 0) === (g.causalChronicle?.events?.length || 0);

  return {
    seed,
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
  const { seeds, years, maxRealms, useSlice } = workerData;
  const targetWorld = useSlice ? buildRegionalSlice(fullWorld, maxRealms) : fullWorld;
  const out = seeds.map(s => runSeed(targetWorld, s, years));
  parentPort.postMessage(out);
  process.exit(0);
}

function runBattleDistributionCheck(sliceWorld) {
  const g = createGame(sliceWorld, 'ottomans');
  const realms = sliceWorld.factions.slice(0, 4).map(f => f.id);
  const terrains = ['plains', 'hills', 'forest', 'mountains'];
  const weathers = ['clear', 'rain', 'mud', 'snow'];
  let attackerWins = 0;
  const total = 40;
  for (let i = 0; i < total; i++) {
    const aRealm = realms[i % realms.length];
    const dRealm = realms[(i + 1) % realms.length];
    const prov = sliceWorld.provinces[i % sliceWorld.provinces.length];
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
  const g = createGame(fullWorld, 'ottomans');
  for (let m = 0; m < 24; m++) advanceMonth(g, fullWorld);
  const elapsedMs = performance.now() - t0;
  const badNumbers = Object.values(g.factions).filter(
    f => f.id !== 'independent' && (!Number.isFinite(f.treasury) || !Number.isFinite(f.legitimacy) || !Number.isFinite(f.stability))
  ).length;
  const saved = snapshot(g);
  const restored = restoreGame(saved, fullWorld);
  return {
    realms: fullWorld.factions.length,
    provinces: fullWorld.provinces.length,
    years: 2,
    elapsedMs: Math.round(elapsedMs),
    badNumbers,
    roundtripOk: restored.year === g.year && restored.turn === g.turn
  };
}

const SEEDS = Number(process.env.ENDURANCE_SEEDS || 20);
const YEARS = Number(process.env.ENDURANCE_YEARS || 100);
const MAX_REALMS = Number(process.env.ENDURANCE_REALMS || 8);
const WORKERS = Math.max(1, Math.min(os.cpus().length, SEEDS));
const sliceWorld = USE_SLICE ? buildRegionalSlice(fullWorld, MAX_REALMS) : fullWorld;

console.log(`=== Reign 1450 Parallel Endurance Harness (${SEEDS} seeds x ${YEARS} years · ${sliceWorld.meta?.mapVersion || 'legacy'} · ${sliceWorld.factions.length} realms / ${sliceWorld.provinces.length} provinces · ${WORKERS} workers) ===`);
const wallStart = performance.now();

const buckets = Array.from({ length: WORKERS }, () => []);
for (let s = 1; s <= SEEDS; s++) buckets[(s - 1) % WORKERS].push(s);

const workerPromises = buckets.map(seeds => new Promise((resolve, reject) => {
  const w = new Worker(fileURLToPath(import.meta.url), {
    workerData: { seeds, years: YEARS, maxRealms: MAX_REALMS, useSlice: USE_SLICE }
  });
  w.on('message', resolve);
  w.on('error', reject);
}));

const nested = await Promise.all(workerPromises);
const results = nested.flat().sort((a, b) => a.seed - b.seed);
const battleDist = runBattleDistributionCheck(sliceWorld);
const fullWorldCheck = runFullWorldSanityCheck();
const wallSec = Number(((performance.now() - wallStart) / 1000).toFixed(1));

const summaryByHorizon = {};
for (const yr of [10, 25, 50, 100]) {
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
  world: {
    mapVersion: sliceWorld.meta?.mapVersion || 'unknown',
    districts: sliceWorld.provinces.length,
    realms: sliceWorld.factions.length,
    sliced: USE_SLICE
  },
  environment: { node: process.version, platform: process.platform, arch: process.arch },
  seeds: SEEDS,
  years: YEARS,
  wallSeconds: wallSec,
  horizons: summaryByHorizon,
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

if (failures.length) {
  console.error('ENDURANCE GATES FAILED:', failures);
  process.exit(1);
}
console.log('ALL ENDURANCE GATES PASSED.');
