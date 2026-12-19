import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { createGame, advanceMonth, empireStats } from '../src/simulation.js';
import { loadProductionWorld } from './production-world-loader.mjs';
import { PLAYTEST_ARCHIVE_PATH, COMMERCIAL_ARCHIVE_PATH } from './release-config.mjs';
import { hashCanonicalGameState } from '../src/contracts/simulation-contract.js';
import { runEventAudit } from './audit_events.mjs';
import { runAudioRightsAudit } from './audit_audio_rights.mjs';
import { run0adObligationsAudit } from './audit_0ad_obligations.mjs';
import { runBattleAssetAudit } from './audit_battle_assets.mjs';
import { buildRuntimeManifest } from './build_runtime_manifest.mjs';
import { generateCapabilityReport } from './generate_capability_report.mjs';

const args = new Set(process.argv.slice(2));
const skipTests = args.has('--skip-tests');

function runCmd(cmd, cmdArgs, label) {
 const t0 = performance.now();
 const res = spawnSync(cmd, cmdArgs, { stdio: 'inherit', env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0' } });
 const ms = Math.round(performance.now() - t0);
 if (res.status !== 0) {
  return { step: label, ok: false, status: res.status ?? 1, durationMs: ms };
 }
 return { step: label, ok: true, status: 0, durationMs: ms };
}

function sha256File(filePath) {
 return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

const report = {
 product: 'Reign 1450',
 generatedAt: new Date().toISOString(),
 steps: [],
 determinism: null,
 economyObserver: [],
 eventAudit: null,
 audioAudit: null,
 zeroAdAudit: null,
 battleAssetAudit: null,
 runtimeManifest: null,
 ok: true
};

// 1. Build metadata & source/asset/legal guards
report.steps.push(runCmd(process.execPath, ['scripts/generate_build_metadata.mjs'], 'build:metadata'));
report.steps.push(runCmd(process.execPath, ['scripts/check-sources.mjs'], 'check'));
report.steps.push(runCmd(process.execPath, ['scripts/verify_guard.mjs'], 'verify:guard'));

const audioRep = runAudioRightsAudit();
report.audioAudit = {
 totalFiles: audioRep.totalFiles,
 clearedCommercialRuntimeCount: audioRep.clearedCommercialRuntimeCount,
 holdUnverifiedCount: audioRep.holdUnverifiedCount,
 commercialCleanGuarantee: audioRep.commercialCleanGuarantee
};
report.steps.push({ step: 'audit:audio-rights', ok: audioRep.commercialCleanGuarantee, status: 0, durationMs: 0 });

const zeroAdRep = run0adObligationsAudit();
report.zeroAdAudit = { total0adGlbs: zeroAdRep.total0adGlbs, ok: zeroAdRep.ok };
report.steps.push({ step: 'audit:0ad-obligations', ok: zeroAdRep.ok, status: zeroAdRep.ok ? 0 : 1, durationMs: 0 });

const battleAssetRep = runBattleAssetAudit();
report.battleAssetAudit = {
 totalFamiliesAudited: battleAssetRep.totalFamiliesAudited,
 spriteCulturesCount: battleAssetRep.spriteCulturesCount,
 ok: battleAssetRep.ok
};
report.steps.push({ step: 'audit:battle-assets', ok: battleAssetRep.ok, status: battleAssetRep.ok ? 0 : 1, durationMs: 0 });

const rtManifest = buildRuntimeManifest();
report.runtimeManifest = {
 runtimeFileCount: rtManifest.runtimeFileCount,
 runtimeTotalMB: rtManifest.runtimeTotalMB,
 excludedAuthoringTotalMB: rtManifest.excludedAuthoringTotalMB
};
report.steps.push({ step: 'manifest:runtime', ok: rtManifest.runtimeFileCount > 0, status: 0, durationMs: 0 });

// 2. Event & Decision Quality Audit
const tEv = performance.now();
const evAudit = runEventAudit({ simulateHorizons: true });
report.eventAudit = {
 events: evAudit.events,
 decisions: evAudit.decisions,
 qualityTiers: evAudit.qualityTiers,
 simulatedEncounters: evAudit.simulatedEncounters
};
report.steps.push({
 step: 'audit:events',
 ok: evAudit.events.duplicateIds.length === 0 && evAudit.decisions.duplicateIds.length === 0 && evAudit.orphanFollowUps.length === 0,
 status: 0,
 durationMs: Math.round(performance.now() - tEv)
});

// 3. Deterministic Dual-Run Year-10 Canonical Snapshot Check (120 months) on authoritative V5 world
const world = loadProductionWorld();
report.world = {
 mapVersion: world.meta?.mapVersion || 'unknown',
 districts: world.provinces.length,
 realms: world.factions.length
};
report.environment = {
 node: process.version,
 platform: process.platform,
 arch: process.arch
};

const tDet = performance.now();
const runYears = (realm, months, seed = 1450) => {
 const g = createGame(world, realm, { seed, difficulty: 'peaceful' });
 for (let m = 0; m < months; m++) advanceMonth(g, world);
 return g;
};
const runA = runYears('vijayanagara', 120, 1450);
const runB = runYears('vijayanagara', 120, 1450);
const hashA = hashCanonicalGameState(runA);
const hashB = hashCanonicalGameState(runB);
const emptyLandStats = empireStats(runA, '__landless_probe__');
report.determinism = {
 realm: 'vijayanagara',
 months: 120,
 hashA,
 hashB,
 identical: hashA === hashB,
 zeroTerritoryZeroIncome: emptyLandStats.income === 0 && emptyLandStats.taxIncome === 0 && emptyLandStats.trade === 0
};
report.steps.push({
 step: 'determinism:year10',
 ok: report.determinism.identical && report.determinism.zeroTerritoryZeroIncome,
 status: report.determinism.identical ? 0 : 1,
 durationMs: Math.round(performance.now() - tDet)
});

// 4. Multi-Seed 10/25/50/100-Year Economic & Military Health Observer Gate
const tEco = performance.now();
for (const seedOffset of [0, 101, 202]) {
 const campaignSeed = 1450 + seedOffset;
 const g = createGame(world, 'england', { seed: campaignSeed, difficulty: 'peaceful' });
 let negFoodStreak = 0, worstFoodStreak = 0, foodStreakMonths = 0;
 const checkpoints = {};
 for (let m = 1; m <= 1200; m++) {
  advanceMonth(g, world);
  if ((g.factions.england.food || 0) < 0) {
   negFoodStreak++;
   if (negFoodStreak > worstFoodStreak) worstFoodStreak = negFoodStreak;
   if (negFoodStreak > 24) foodStreakMonths++;
  } else {
   negFoodStreak = 0;
  }
  if ([120, 300, 600, 1200].includes(m)) {
   const stM = empireStats(g, 'england');
   const annM = Math.max(1, stM.income * 12);
   checkpoints[`${m / 12}y`] = {
    provinces: stM.provinces,
    troops: stM.troops,
    treasury: Math.round(g.factions.england.treasury),
    ratio: Number((g.factions.england.treasury / annM).toFixed(2))
   };
  }
 }
 const st = empireStats(g, 'england');
 const annualIncome = Math.max(1, st.income * 12);
 const ratioToAnnual = Number((g.factions.england.treasury / annualIncome).toFixed(2));
 const provOwners = new Map();
 for (const pr of Object.values(g.provinces)) provOwners.set(pr.owner, (provOwners.get(pr.owner) || 0) + 1);
 const armyTroops = new Map();
 for (const ar of Object.values(g.armies)) {
  if (!ar.contingent) armyTroops.set(ar.owner, (armyTroops.get(ar.owner) || 0) + (ar.infantry || 0) + (ar.archers || 0) + (ar.cavalry || 0));
 }
 let aiLandedCount = 0, aiZeroTroopCount = 0;
 for (const fId of Object.keys(g.factions)) {
  if (fId === 'independent' || fId === g.player || (provOwners.get(fId) || 0) <= 0) continue;
  aiLandedCount++;
  if ((armyTroops.get(fId) || 0) <= 0) aiZeroTroopCount++;
 }
 report.economyObserver.push({
  seed: g.campaignSeed ?? g.seed,
  worldSeed: g.seed,
  difficulty: g.kingdom?.difficulty || 'peaceful',
  realm: 'england',
  months: 1200,
  endProvinces: st.provinces,
  endTreasury: Math.round(g.factions.england.treasury),
  endTroops: st.troops,
  aiLandedCount,
  aiZeroTroopCount,
  annualIncome,
  treasuryToAnnualRatio: ratioToAnnual,
  worstNegFoodStreak: worstFoodStreak,
  negFoodMonthsOver24: foodStreakMonths,
  checkpoints
 });
}
const ecoOk = report.economyObserver.every(
 r => r.treasuryToAnnualRatio <= 8.0 && r.negFoodMonthsOver24 / 1200 < 0.02 && r.aiZeroTroopCount === 0
);
report.steps.push({
 step: 'economy:100y-observer',
 ok: ecoOk,
 status: ecoOk ? 0 : 1,
 durationMs: Math.round(performance.now() - tEco)
});

// 5. Full Unit Test Suite + Release Package Check
if (!skipTests) {
 report.steps.push(runCmd(process.execPath, ['--test', 'tests/*.test.mjs'], 'npm:test'));
}
// Required playtest archive must exist and pass structural validation.
if (existsSync(PLAYTEST_ARCHIVE_PATH)) {
 report.steps.push(runCmd('python3', ['scripts/check_release_package.py', PLAYTEST_ARCHIVE_PATH], 'package:check'));
} else {
 console.error(`Missing required release archive: ${PLAYTEST_ARCHIVE_PATH}`);
 report.steps.push({ step: 'package:check', ok: false, status: 1, durationMs: 0, error: `Missing ${PLAYTEST_ARCHIVE_PATH}` });
}

report.buildMetadata = JSON.parse(readFileSync('data/build-metadata.json', 'utf8'));
report.ok = report.steps.every(s => s.ok);

generateCapabilityReport();

mkdirSync('verification', { recursive: true });
writeFileSync('verification/report.json', JSON.stringify(report, null, 2) + '\n', 'utf8');

// 6. Emit Immutable SHA-256 Checksums + Release Evidence Markdown
const checksumTargets = [
 'package.json',
 'THIRD_PARTY_LICENSES.txt',
 'data/build-metadata.json',
 'data/runtime-asset-manifest.json',
 'docs/CAPABILITY_REPORT.md',
 'verification/report.json',
 'verification/event-audit.json',
 'verification/audio-rights-ledger.json',
 'verification/0ad-obligations-audit.json',
 'verification/battle-asset-audit.json',
 'verification/hardware-benchmark.json',
 PLAYTEST_ARCHIVE_PATH,
 COMMERCIAL_ARCHIVE_PATH
].filter(p => existsSync(p));

const checksumLines = checksumTargets.map(p => `${sha256File(p)}  ${p}`);
writeFileSync('verification/checksums.sha256', checksumLines.join('\n') + '\n', 'utf8');

const meta = report.buildMetadata;
const evidenceMd = [
 '# Release Verification & Evidence Bundle — Reign 1450',
 '',
 `- **Generated (UTC):** \`${report.generatedAt}\``,
 `- **Branch / Commit:** \`${meta.branch}@${meta.fullCommit}\` (dirty: \`${meta.dirty}\`)`,
 `- **Canonical Counts:** \`${meta.counts.districts}\` districts · \`${meta.counts.realms}\` realms · \`${meta.counts.events}\` events (+\`${evAudit.events.supplementalReactiveAndDlc}\` reactive/DLC) · \`${meta.counts.decisions}\` decisions/mandates · \`${meta.counts.testSuites}\` test suites`,
 `- **Year-10 Determinism Hash:** \`${report.determinism.hashA}\` (identical=\`${report.determinism.identical}\`)`,
 `- **100-Year Macro Economy Ratios:** ${report.economyObserver.map(r => `seed ${r.seed}: ${r.treasuryToAnnualRatio}x (${r.aiZeroTroopCount}/${r.aiLandedCount} zero-troop AI)`).join(', ')}`,
 `- **Commercial Audio Guarantee:** \`${report.audioAudit.clearedCommercialRuntimeCount}\` cleared CC0 files (\`${report.audioAudit.holdUnverifiedCount}\` unverified files held out of commercial dist)`,
 `- **0 A.D. CC BY-SA 3.0 Audit:** \`${report.zeroAdAudit.total0adGlbs}\` GLBs verified (\`ok=${report.zeroAdAudit.ok}\`)`,
 `- **Overall Gate Status:** **${report.ok ? 'PASS' : 'FAIL'}**`,
 '',
 '## Verification Step Results',
 '',
 '| Step | Status | Duration |',
 '|---|---|---:|',
 ...report.steps.map(s => `| \`${s.step}\` | ${s.ok ? 'PASS' : 'FAIL'} | ${s.durationMs} ms |`),
 '',
 '## Artifact SHA-256 Checksums (`verification/checksums.sha256`)',
 '',
 '```',
 ...checksumLines,
 '```'
].join('\n') + '\n';
writeFileSync('docs/RELEASE_EVIDENCE.md', evidenceMd, 'utf8');

console.log(`Release Verification: ${report.ok ? 'PASS' : 'FAIL'} -> verification/report.json & verification/checksums.sha256`);
console.log(`Determinism (Year 10 hash): ${report.determinism.hashA.slice(0, 16)}... identical=${report.determinism.identical}`);
console.log('100y Observer Ratios:', report.economyObserver.map(r => `${r.treasuryToAnnualRatio}x (${r.aiZeroTroopCount}/${r.aiLandedCount} zero-troop AI)`).join(', '));

if (!report.ok) process.exit(1);
