import {tickCampaignWar} from '../src/campaign-war.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createGame, advanceMonth, snapshot, restoreGame } from '../src/simulation.js';
import {
  AI_DIFFICULTY_PROFILES,
  playerHegemonProfile,
  tickHegemonRivalAI,
  setRivalAiDifficulty,
  counterIntelligencePurge,
  divideCoalitionRival,
  mobilizeFrontierGarrisons,
  realmsWithinHops
} from '../src/hegemon-rival-ai.js';
import { addDiplomaticThreat, coalitionAgainst, joinCoalition, tickDiplomacy } from '../src/diplomacy-systems.js';
import { planEnemyInvasion } from '../src/invasions.js';
import { initConflict } from '../src/political-conflict.js';
import { assignAiReserves } from '../src/simple-card-battle.js';
import { buildMonthlyDispatch } from '../src/dispatch-ui.js';

const world = JSON.parse(readFileSync(new URL('../data/world.json', import.meta.url)));

function expandPlayerEmpire(g, targetCount) {
  const player = g.player;
  const byId = new Map(world.provinces.map(p => [p.id, p]));
  const owned = new Set(Object.values(g.provinces).filter(p => p.owner === player).map(p => p.id));
  const queue = [...owned];
  while (owned.size < targetCount && queue.length) {
    const cur = queue.shift();
    for (const nid of byId.get(cur)?.neighbors || []) {
      if (owned.size >= targetCount) break;
      if (owned.has(nid) || !g.provinces[nid]) continue;
      // Keep neighbors alive with at least 2 provinces so rivals still surround the player
      const prevOwner = g.provinces[nid].owner;
      const prevOwned = Object.values(g.provinces).filter(p => p.owner === prevOwner).length;
      if (prevOwner !== 'independent' && prevOwned <= 2) continue;
      g.provinces[nid].owner = player;
      owned.add(nid);
      queue.push(nid);
    }
  }
  return owned.size;
}

test('5-Tier Hegemon escalation scales threat, multi-front caps, and Ruthless perception', () => {
  const g = createGame(world, 'vijayanagara', 701);
  setRivalAiDifficulty(g, 'normal');
  const base = playerHegemonProfile(g, world, 'vijayanagara');
  assert.equal(base.difficulty, 'normal');
  assert.ok(base.tier <= 2, 'Starting realm should not begin at Existential Hegemon');
  assert.equal(base.maxSimultaneousThreats, 1);

  expandPlayerEmpire(g, 25);
  addDiplomaticThreat(g, 'vijayanagara', 60);
  const superNorm = playerHegemonProfile(g, world, 'vijayanagara');
  assert.equal(superNorm.tier, 4, '25+ province empire with high infamy must reach Tier 4 Existential Hegemon');
  assert.equal(superNorm.maxSimultaneousThreats, 2, 'Normal Tier 4 superpower unlocks 2 simultaneous fronts');

  setRivalAiDifficulty(g, 'ruthless');
  const superRuthless = playerHegemonProfile(g, world, 'vijayanagara');
  assert.equal(superRuthless.difficulty, 'ruthless');
  assert.equal(superRuthless.maxSimultaneousThreats, 3, 'Ruthless Tier 4 superpower unlocks 3 simultaneous fronts');
  assert.ok(superRuthless.score >= superNorm.score, 'Ruthless increases perceived hegemon threat');
});

test('Coalition blindspot fixed: bordering & 2-hop rivals form Anti-Hegemon Coalition against human player and execute Realpolitik betrayal', () => {
  const g = createGame(world, 'france', 702);
  setRivalAiDifficulty(g, 'ruthless');
  expandPlayerEmpire(g, 18);
  addDiplomaticThreat(g, 'france', 50);

  const hops = realmsWithinHops(g, world, 'france', 2);
  const hop1 = [...hops.entries()].filter(([, d]) => d === 1).map(([id]) => id).filter(id => g.factions[id] && !g.factions[id].rebel);
  assert.ok(hop1.length >= 2, 'Expanded France should have at least 2 bordering rivals');

  // Set one bordering rival as an uneasy ally to test Realpolitik betrayal
  const traitor = hop1[0];
  g.factions[traitor].treaties ??= {};
  g.factions.france.treaties ??= {};
  g.factions[traitor].treaties.france = 'alliance';
  g.factions.france.treaties[traitor] = 'alliance';
  g.factions[traitor].relations.france = 10;

  // Ensure another neighbor is hostile so coalition forms
  for (const rid of hop1.slice(1)) {
    g.factions[rid].relations.france = -45;
    delete g.factions[rid].treaties?.france;
    delete g.factions.france.treaties?.[rid];
  }

  g.turn = 6;
  tickDiplomacy(g, world);
  tickHegemonRivalAI(g, world);

  const coal = coalitionAgainst(g, 'france');
  assert.ok(coal && coal.members.length >= 2, 'Multiple bordering/2-hop rivals must join Anti-Hegemon Coalition against player');
  assert.equal(g.factions[traitor].treaties.france, undefined, 'Uneasy ally must betray treaty via Realpolitik against a Ruthless Superpower');
  assert.ok(coal.members.includes(traitor), 'Betraying former ally must immediately join the containment coalition');
  assert.ok(g.hegemonAI.betrayalCount >= 1, 'Betrayal count must increment');
});

test('Coordinated Coalition Punitive War launches simultaneous multi-front invasions from distinct rivals', () => {
  const g = createGame(world, 'france', 703);
  setRivalAiDifficulty(g, 'ruthless');
  expandPlayerEmpire(g, 16);
  addDiplomaticThreat(g, 'france', 55);
  const hops = realmsWithinHops(g, world, 'france', 1);
  const borderRivals = [...hops.entries()]
    .filter(([id, d]) => d === 1 && g.factions[id] && !g.factions[id].rebel)
    .map(([id]) => id)
    .slice(0, 3);
  assert.ok(borderRivals.length >= 2, 'Need at least 2 bordering rivals');

  for (const rid of borderRivals) {
    delete g.factions[rid].treaties?.france;
    delete g.factions.france.treaties?.[rid];
    g.factions[rid].relations.france = -70;
    g.factions[rid].treasury = 900;
    g.factions[rid].prestige = 0;
    joinCoalition(g, rid, 'france');
    const a = Object.values(g.armies).find(x => x.owner === rid);
    if (a) {
      // Move rival army right onto a bordering province
      const borderProv = world.provinces.find(wp =>
        g.provinces[wp.id]?.owner === rid && (wp.neighbors || []).some(nid => g.provinces[nid]?.owner === 'france')
      );
      if (borderProv) a.province = borderProv.id;
      a.infantry = 700; a.archers = 260; a.cavalry = 220; a.morale = 92;
    }
  }

  // Keep player armies modest so coalition feels confident striking together
  for (const a of Object.values(g.armies)) {
    if (a.owner === 'france') { a.infantry = 220; a.archers = 80; a.cavalry = 60; }
  }

  g.turn = 12;
  const res = tickHegemonRivalAI(g, world);
  assert.ok(Array.isArray(res?.punitive) && res.punitive.length >= 2, 'Coordinated Coalition Punitive War must launch with 2+ synchronized attackers');

  const wars=Object.values(g.conflict.wars).filter(w=>w.cb==='coalition_containment');
  assert.ok(wars.length>=2);
  tickCampaignWar(g,world);
  assert.ok(wars.every(w=>w.status==='active'),'Containment must survive campaign validation');
  // Now verify planEnemyInvasion mobilizes multi-front threats from distinct rivals
  const t1 = planEnemyInvasion(g, world);
  const t2 = planEnemyInvasion(g, world);
  assert.ok(t1, 'First invasion front must mobilize');
  assert.ok(t2, 'Second simultaneous invasion front must mobilize on Ruthless');
  assert.notEqual(t1.by, t2.by, 'Simultaneous invasion fronts must come from distinct rival kingdoms');
  assert.ok(g.kingdom.threats.length >= 2, 'At least 2 simultaneous threats should be active');

  // Verify Crown Dispatch flags multi-front invasion
  const dispatch = buildMonthlyDispatch(g, world);
  const invCard = dispatch.find(c => c.id === 'dispatch-invasion');
  assert.ok(invCard && invCard.category === 'MULTI-FRONT INVASION', 'Crown Dispatch must flag multi-front invasion');
});

test('Fifth-Column Covert Subversion funds player vassals & war enemies, and all 3 Counter-Play operations counter it', () => {
  const g = createGame(world, 'vijayanagara', 704);
  setRivalAiDifficulty(g, 'ruthless');
  expandPlayerEmpire(g, 14);
  addDiplomaticThreat(g, 'vijayanagara', 45);

  const hops = realmsWithinHops(g, world, 'vijayanagara', 2);
  const rival = [...hops.keys()].find(id => g.factions[id] && !g.factions[id].rebel);
  assert.ok(rival, 'Need a regional rival');
  g.factions[rival].relations.vijayanagara = -60;
  g.factions[rival].treasury = 900;
  joinCoalition(g, rival, 'vijayanagara');

  // Seed an organizing player vassal faction for fifth-column funding (and ensure no active wars yet)
  const c = initConflict(g);
  for (const w of Object.values(c.wars || {})) w.status = 'ended';
  c.factions['test-rebel'] = {
    id: 'test-rebel',
    realm: 'vijayanagara',
    kind: 'liberty',
    name: 'Deccan Liberty League',
    status: 'organizing',
    pressure: 55,
    discontent: 55,
    members: []
  };

  g.turn = 12;
  g.hegemonAI = { version: 1, lastTick: -1, lastCovertTurn: -12, lastPunitiveWarTurn: 10, lastSubsidyTurn: -12, lastBetrayalTurn: -24, counterIntelUntil: -1, garrisonMobilizedUntil: -1, divideCooldown: {}, operationsLog: [], punitiveWarsCount: 0, subversionCount: 0, subsidyCount: 0, betrayalCount: 0 };
  const tickRes = tickHegemonRivalAI(g, world);
  assert.ok(tickRes?.covert && tickRes.covert.kind === 'fund_faction', 'Ruthless rival must fund player vassal faction when player is at peace');
  assert.ok(c.factions['test-rebel'].pressure > 55, 'Foreign funding must spike player vassal faction pressure');
  assert.ok(g.factions[tickRes.covert.sponsor].treasury < 900 || g.hegemonAI.subversionCount >= 1, 'Rival must spend real treasury gold to fund covert subversion');

  // 1. Counter-Intelligence Purge
  g.factions.vijayanagara.treasury = 600;
  const beforePressure = c.factions['test-rebel'].pressure;
  const ci = counterIntelligencePurge(g, 'vijayanagara');
  assert.equal(ci.ok, true);
  assert.equal(g.factions.vijayanagara.treasury, 490);
  assert.ok(c.factions['test-rebel'].pressure < beforePressure, 'Counter-Intelligence Purge must slash foreign-funded faction pressure');
  assert.equal(playerHegemonProfile(g, world, 'vijayanagara').counterIntelActive, true);

  // Verify shield blocks next covert strike
  g.turn = 18;
  const blockedRes = tickHegemonRivalAI(g, world);
  assert.equal(blockedRes.covert, null, 'Active Counter-Intelligence shield must block hostile covert operations');

  // 2. Divide & Bribe Coalition Rival
  const div = divideCoalitionRival(g, rival, 'vijayanagara');
  assert.equal(div.ok, true);
  assert.ok(!coalitionAgainst(g, 'vijayanagara')?.members?.includes(rival), 'Bribed rival must exit the Anti-Hegemon Coalition');

  // 3. Mobilize Frontier Garrisons
  const mob = mobilizeFrontierGarrisons(g, 'vijayanagara');
  assert.equal(mob.ok, true);
  assert.equal(playerHegemonProfile(g, world, 'vijayanagara').garrisonMobilized, true);
});

test('Peaceful difficulty guarantees zero invasions, zero covert ops, and Ruthless tactical AI assigns 2 reserves', () => {
  const g = createGame(world, 'england', 705);
  setRivalAiDifficulty(g, 'peaceful');
  expandPlayerEmpire(g, 20);
  addDiplomaticThreat(g, 'england', 70);
  g.turn = 10;
  const tick = tickHegemonRivalAI(g, world);
  assert.equal(tick, null, 'Peaceful mode must skip all Hegemon hostile ticks');
  assert.equal(planEnemyInvasion(g, world), null, 'Peaceful mode must never plan invasions');

  // Verify tactical battle AI reserves on Ruthless
  const groups = Array.from({ length: 7 }, (_, i) => ({
    id: `g${i}`,
    side: 'defender',
    role: i < 4 ? 'infantry' : 'cavalry',
    troopCount: 120 - i * 5,
    routed: false,
    isCommander: i === 0
  }));
  const reserves = assignAiReserves(groups, 'defender', { difficulty: 'ruthless' });
  assert.equal(reserves.length, 2, 'Ruthless tactical AI must hold 2 reserve regiments when fielding 6+ non-commander groups');
});

test('Determinism and JSON save/restore parity hold across Ruthless multi-month simulation', () => {
  const g1 = createGame(world, 'vijayanagara', 706);
  const g2 = createGame(world, 'vijayanagara', 706);
  setRivalAiDifficulty(g1, 'ruthless');
  setRivalAiDifficulty(g2, 'ruthless');
  for (let i = 0; i < 6; i++) {
    advanceMonth(g1, world);
    advanceMonth(g2, world);
  }
  assert.deepEqual(g1.hegemonAI, g2.hegemonAI, 'Identical seeds on Ruthless must produce identical hegemonAI state');

  const restored = restoreGame(snapshot(g1), world);
  assert.equal(restored.kingdom.difficulty, 'ruthless', 'Difficulty must persist through save/restore');
  assert.deepEqual(restored.hegemonAI, g1.hegemonAI, 'Hegemon AI telemetry & cooldowns must persist cleanly through JSON snapshot');
  assert.ok(AI_DIFFICULTY_PROFILES.ruthless.aggressionMult > AI_DIFFICULTY_PROFILES.hard.aggressionMult);
});
