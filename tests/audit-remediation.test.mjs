import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, advanceMonth, negotiate } from '../src/simulation.js';
import { buildHistoricalWorld, expandHistoricalWorld } from '../src/historical-world.js';
import { choosePlan, strategicTargetScore } from '../src/strategic-ai.js';
import { crossroadsAction, crossroadsView, tickCrossroads } from '../src/crossroads-eras.js';
import { regionalRulePackage } from '../src/government-institutions.js';
import { recordChoiceMemory, rulerMemoryDilemma } from '../src/character-agency.js';
import { tickReignChapters, reignChaptersView } from '../src/reign-chapters.js';
import { initLandless, tickLandless, landlessView } from '../src/landless-systems.js';
import { initializeFieldGroup } from '../src/field-tactics.js';
import { arrangeCardArmy, stepCardBattle, cardBattleOutcome } from '../src/simple-card-battle.js';

const baseWorld = JSON.parse(readFileSync(new URL('../data/world.json', import.meta.url), 'utf8'));
const hist = JSON.parse(readFileSync(new URL('../data/historical-polities-1450.json', import.meta.url), 'utf8'));
const world = expandHistoricalWorld(buildHistoricalWorld(baseWorld, hist));

test('Strategic AI exhibits bounded stochasticity across different campaign seeds while staying deterministic per seed', () => {
 const g1 = createGame(world, 'vijayanagara');
 const g2 = createGame(world, 'vijayanagara');
 g2.seed = 999991;
 const targets1 = new Set();
 const targets2 = new Set();
 for (const realm of ['england', 'france', 'ottomans', 'castile', 'poland', 'ming']) {
  const p1 = choosePlan(g1, world, realm);
  const p2 = choosePlan(g2, world, realm);
  const p1b = choosePlan(g1, world, realm);
  assert.equal(p1.goal, p1b.goal);
  assert.equal(p1.target, p1b.target);
  if (p1.target) targets1.add(`${realm}:${p1.goal}:${p1.target}`);
  if (p2.target) targets2.add(`${realm}:${p2.goal}:${p2.target}`);
 }
 // At least one realm shifts target or posture under a different campaign seed
 const diffs = [...targets1].filter(x => !targets2.has(x));
 assert.ok(diffs.length >= 1, 'Expected seed variation to produce distinct AI strategic choices');
});

test('Crossroads specializations enforce mutually exclusive branches and neighbor/trade diffusion', () => {
 const g = createGame(world, 'ottomans');
 g.factions.ottomans.treasury = 1200;
 const specRes = crossroadsAction(g, world, 'specialize', 'tercio_pike_shot');
 assert.equal(specRes.ok, true);
 const conflictRes = crossroadsAction(g, world, 'specialize', 'siege_ordnance_corps');
 assert.equal(conflictRes.ok, false);

 const peer = 'mamluks';
 g.kingdom.tradePacts['mamluks|ottomans'] = { partners: ['mamluks', 'ottomans'], founded: 0 };
 g.factions[peer].treasury = 1200;
 g.year = 1465;
 g.turn = 180;
 const beforeProg = g.crossroads.realms[peer].progress.oceanic_navigation || 0;
 tickCrossroads(g, world);
 const afterProg = g.crossroads.realms[peer].progress.oceanic_navigation || 0;
 assert.ok(afterProg > beforeProg, 'Expected Crossroads diffusion to advance unlocked era progress');
 assert.ok(crossroadsView(g, 'ottomans').specializations.length >= 6);
});

test('Regional rule packages alter three core strategic loops across 6 distinct institutional models', () => {
 const g = createGame(world, 'england');
 const realms = ['england', 'ottomans', 'horde', 'vijayanagara', 'ming', 'venice'];
 const pkgIds = new Set();
 for (const r of realms) {
  const pkg = regionalRulePackage(g, r);
  assert.equal(pkg.loops.length, 3);
  assert.ok(pkg.loops.every(Boolean));
  pkgIds.add(pkg.packageId);
 }
 assert.equal(pkgIds.size, 6);
});

test('Character memories and relationship callbacks reflect prior player choices', () => {
 const g = createGame(world, 'england');
 const target = Object.keys(g.factions).find(id => id !== 'england' && id !== 'independent');
 g.factions.england.treasury = 500;
 negotiate(g, target, 'insult', world);
 const d = rulerMemoryDilemma(g, 'england');
 assert.ok(d && d.memoryRef && d.prompt.includes('insulted'));
 const mem = recordChoiceMemory(g, 'england', 'decree', target, 'Spared the rebel barons', 'Mercy of 1450');
 assert.ok(mem.includes('Spared'));
 assert.ok(g.storyFlags.some(f => f.callbackTitle.includes('Mercy of 1450')));
});

test('Reign chapters record structured retrospective feedback on succession', () => {
 const g = createGame(world, 'vijayanagara');
 const rId = g.politics.realms.vijayanagara.ruler;
 const successor = Object.values(g.politics.people).find(p => p.realm === 'vijayanagara' && p.id !== rId && p.alive);
 assert.ok(successor);
 g.politics.people[rId].alive = false;
 g.politics.realms.vijayanagara.ruler = successor.id;
 g.year = 1462;
 g.turn = 144;
 tickReignChapters(g);
 const view = reignChaptersView(g, 'vijayanagara');
 assert.ok(view.legacyLog.length >= 1);
 assert.ok(view.legacyLog[0].retrospective.includes('objectives fulfilled'));
 assert.ok(Array.isArray(view.legacyLog[0].completedObjectives));
 assert.ok(Array.isArray(view.legacyLog[0].missedObjectives));
});

test('Landless lifecycle transitions unsupported zombie polities to dissolved after 5 years', () => {
 const g = createGame(world, 'england');
 const target = 'cyprus';
 for (const p of Object.values(g.provinces)) {
  if (p.owner === target) p.owner = 'ottomans';
 }
 initLandless(g, world);
 g.turn = 0;
 tickLandless(g, world);
 const rec = g.landless.realms[target];
 assert.ok(['exile', 'claimant', 'merchant', 'nomad'].includes(rec.status));
 rec.exiledAt = 0;
 rec.host = null;
 rec.support = 0;
 g.turn = 65;
 tickLandless(g, world);
 assert.equal(g.landless.realms[target].status, 'dissolved');
});

test('Seeded battle simulations avoid 0/100 extremes in ordinary mirror/flanking matchups', () => {
 let atkWins = 0;
 const runs = 40;
 for (let i = 0; i < runs; i++) {
  const mk = (side, idx, kind, troops, morale, cmd) => initializeFieldGroup({
   id: `${side}-${idx}`, side, type: kind === 'pikemen' ? 'infantry' : kind, kind,
   troopCount: troops, troops, life: 100, morale, commanderMartial: cmd,
   x: 0, z: side === 'attacker' ? 22 : -22, homeDirection: side === 'attacker' ? 1 : -1,
   formationId: 'line', fieldOrder: 'advance'
  });
  const mA = 70 + (i % 5) * 5;
  const mD = 70 + ((i * 2) % 5) * 5;
  const cA = 6 + (i % 7);
  const cD = 6 + ((i * 3) % 7);
  const groups = [
   mk('attacker', 0, 'infantry', 100, mA, cA),
   mk('attacker', 1, 'archers', 100, mA, cA),
   mk('attacker', 2, 'cavalry', 100, mA, cA),
   mk('defender', 0, 'infantry', 100, mD, cD),
   mk('defender', 1, 'archers', 100, mD, cD),
   mk('defender', 2, 'cavalry', 100, mD, cD)
  ];
  arrangeCardArmy(groups, 'attacker', 1, 'flanks');
  arrangeCardArmy(groups, 'defender', -1, 'balanced');
  const state = { groups, effects: [], projectiles: [], fieldTime: 0, terrainType: 'plains', battleSeed: 500 + i * 19 };
  let t = 0, out = null;
  while (!out && t < 100) { stepCardBattle(state, 0.25); t += 0.25; out = cardBattleOutcome(groups, t, false, null); }
  if (out?.victory) atkWins++;
 }
 assert.ok(atkWins > 0 && atkWins < runs, `Expected non-extreme win distribution, got ${atkWins}/${runs}`);
});
