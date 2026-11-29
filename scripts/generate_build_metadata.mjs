import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { allContentStats } from '../src/expanded-content.js';
import { EXPANDED_MAP_VERSION, buildHistoricalWorld, densifyHistoricalWorld, expandHistoricalWorld } from '../src/historical-world.js';
import { populateGlobalKingdoms } from '../src/world-kingdoms-1450.js';

function gitSafe(args) {
 try {
  return execFileSync('git', args, {
   env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0' },
   encoding: 'utf8'
  }).trim();
 } catch {
  return 'unknown';
 }
}

function shaFile(path) {
 return createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 16);
}

function treeDigest(dir) {
 const h = createHash('sha256');
 const entries = readdirSync(dir, { recursive: true })
  .filter(f => f.endsWith('.js') || f.endsWith('.json'))
  .sort();
 for (const rel of entries) {
  if (rel === 'build-metadata.json') continue;
  h.update(rel + '\n');
  h.update(readFileSync(`${dir}/${rel}`));
 }
 return h.digest('hex').slice(0, 24);
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const baseWorld = JSON.parse(readFileSync('data/world.json', 'utf8'));
const history = JSON.parse(readFileSync('data/historical-polities-1450.json', 'utf8'));
const v3World = expandHistoricalWorld(buildHistoricalWorld(baseWorld, history));
const runtimeWorld = populateGlobalKingdoms(densifyHistoricalWorld(v3World));
const content = allContentStats();
const testFiles = readdirSync('tests').filter(f => f.endsWith('.test.mjs')).sort();
const porcelain = gitSafe(['status', '--porcelain']);
const dirty = porcelain !== '' && porcelain !== 'unknown';

const metadata = {
 product: 'Reign 1450',
 version: pkg.version,
 branch: gitSafe(['rev-parse', '--abbrev-ref', 'HEAD']),
 commit: gitSafe(['rev-parse', '--short', 'HEAD']),
 fullCommit: gitSafe(['rev-parse', 'HEAD']),
 tag: gitSafe(['describe', '--tags', '--exact-match']),
 dirty,
 generatedAt: new Date().toISOString(),
 mapVersion: runtimeWorld.meta?.mapVersion || EXPANDED_MAP_VERSION,
 schemaVersion: 2,
 counts: {
  districts: runtimeWorld.provinces.length,
  realms: runtimeWorld.factions.filter(f => f.id !== 'independent').length,
  totalFactionsIncludingIndependent: runtimeWorld.factions.length,
  events: content.totalEvents,
  decisions: content.totalDecisions,
  testSuites: testFiles.length,
  v3BaseDistricts: v3World.provinces.length,
  v3BaseRealms: v3World.factions.filter(f => f.id !== 'independent').length
 },
 contentBreakdown: content,
 digests: {
  srcTree: treeDigest('src'),
  dataTree: treeDigest('data')
 },
 hashes: {
  worldJson: shaFile('data/world.json'),
  historicalPolitiesJson: shaFile('data/historical-polities-1450.json'),
  simulationJs: shaFile('src/simulation.js'),
  economyLedgerJs: shaFile('src/economy-ledger.js'),
  borderBattleJs: shaFile('src/border-battle.js')
 }
};

writeFileSync('data/build-metadata.json', JSON.stringify(metadata, null, 2) + '\n', 'utf8');
console.log(
 `Generated data/build-metadata.json (${metadata.branch}@${metadata.commit}${metadata.dirty ? '-dirty' : ''}, ` +
 `${metadata.counts.districts} districts, ${metadata.counts.realms} realms, ` +
 `${metadata.counts.events} events, ${metadata.counts.decisions} decisions, ${metadata.counts.testSuites} test suites).`
);
