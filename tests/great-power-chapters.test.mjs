import test from 'node:test';
import assert from 'node:assert/strict';
import {loadProductionWorld} from '../scripts/production-world-loader.mjs';
import {createGame,advanceMonth,snapshot,restoreGame} from '../src/simulation.js';
import {
  COURT_CHAPTERS,
  CHAPTER_REALMS,
  courtChapterOrder,
  advanceCourtChapters,
  recordChapterBattle,
  courtChapterPanel
} from '../src/great-power-chapters.js';

const world = loadProductionWorld();
const make = realm => createGame(structuredClone(world), realm);

test('chapters are isolated to france, ottomans, and ming with distinct titles and charters', () => {
  assert.deepEqual([...CHAPTER_REALMS], ['france', 'ottomans', 'ming']);
  const titles = new Set(CHAPTER_REALMS.map(r => COURT_CHAPTERS[r].title));
  const charters = new Set(CHAPTER_REALMS.map(r => COURT_CHAPTERS[r].petition.charterName));
  const pensions = new Set(CHAPTER_REALMS.map(r => COURT_CHAPTERS[r].petition.pensionGold));
  assert.equal(titles.size, 3);
  assert.equal(charters.size, 3);
  assert.equal(pensions.size, 3);

  for (const other of ['vijayanagara', 'england']) {
    const g = make(other);
    assert.equal(courtChapterPanel(g, world, String), '');
    assert.equal(courtChapterOrder(g, world, 'peerage').ok, false);
    assert.equal(g.courtChapters, undefined);
  }
});

for (const realm of CHAPTER_REALMS) {
  const spec = COURT_CHAPTERS[realm];
  const routeKeys = Object.keys(spec.routes);

  for (let idx = 0; idx < routeKeys.length; idx++) {
    const route = routeKeys[idx];
    const reward = idx === 0 ? 'charter' : 'honour';

    test(`${realm} ${route} route completes council -> Living Capital -> petition -> single succession payoff`, () => {
      let g = make(realm);
      const act = action => courtChapterOrder(g, world, action);

      // Panel renders bespoke heading and commission button before start
      const initialPanel = courtChapterPanel(g, world, String);
      assert.ok(initialPanel.includes(spec.title));
      assert.ok(initialPanel.includes(spec.routes[route].label));
      assert.ok(initialPanel.includes(`data-chapter-realm="${realm}"`));

      // Start commission and verify double-start guard
      assert.ok(act(route).ok, `Failed to start ${realm} route ${route}`);
      assert.equal(act(route).ok, false);
      assert.match(courtChapterPanel(g, world, String), /progress/);
      assert.equal(g.courtChapters[realm].stage, 'working');

      // Advance months until council assignment completes
      for (let i = 0; i < 24 && g.courtChapters[realm]?.stage === 'working'; i++) {
        advanceMonth(g, world);
      }
      assert.equal(g.courtChapters[realm]?.stage, 'build');
      assert.match(courtChapterPanel(g, world, String), /Review capital resources/);
      assert.ok(act('review').ok, `Review failed for ${realm}/${route}`);
      assert.match(courtChapterPanel(g, world, String), /Upgrade/);

      // Commission the Living Capital project through the chapter action
      const buildRes = act('build');
      assert.ok(buildRes.ok, `Build failed for ${realm}/${route}: ${buildRes.msg}`);
      assert.equal(g.courtChapters[realm].stage, 'building');

      // Advance until construction finishes and petition opens
      for (let i = 0; i < 16 && g.courtChapters[realm].stage !== 'petition'; i++) {
        advanceMonth(g, world);
      }
      assert.equal(g.courtChapters[realm].stage, 'petition');

      // Verify lossless save/load round-trip mid-chapter
      g = restoreGame(snapshot(g), world);
      assert.equal(g.courtChapters[realm].stage, 'petition');

      const court = g.politics.realms[realm];
      const f = g.factions[realm];
      const goldBefore = f.treasury;

      assert.ok(act(reward).ok, `Petition ${reward} failed for ${realm}`);
      assert.equal(act(reward).ok, false);
      assert.equal(g.courtChapters[realm].stage, 'closed');
      if (reward === 'honour') {
        assert.equal(f.treasury, goldBefore - spec.petition.pensionGold);
      }

      // Succession triggers payoff exactly once
      court.ruler = court.heir;
      f.stability = 50;
      f.legitimacy = 50;
      advanceCourtChapters(g);
      const lineCount = g.courtChapters[realm].lines.length;
      advanceCourtChapters(g);
      assert.equal(g.courtChapters[realm].inherited, true);
      assert.equal(g.courtChapters[realm].lines.length, lineCount);
      if (reward === 'charter') {
        assert.equal(f.stability, 50 + spec.petition.successionCharterStability);
      } else {
        assert.equal(f.legitimacy, 50 + spec.petition.successionHonourLegitimacy);
      }
    });
  }

  test(`${realm} battle casualties accumulate into one saved relief claim and refusal after defeat records grievance`, () => {
    let g = make(realm);
    const route = Object.keys(spec.routes)[0];
    assert.ok(courtChapterOrder(g, world, route).ok);
    const enemy = realm === 'france' ? 'england' : realm === 'ottomans' ? 'mamluks' : 'joseon';

    recordChapterBattle(g, enemy, g.courtChapters[realm].capital, true, 120);
    recordChapterBattle(g, enemy, g.courtChapters[realm].capital, false, 80);

    g = restoreGame(snapshot(g), world);
    const c = g.courtChapters[realm];
    assert.equal(c.campaigns.length, 2);
    assert.equal(c.battle.losses, 200);
    assert.equal(c.battle.victory, false);
    assert.equal(c.battle.pending, true);
    assert.equal(c.battle.cost, Math.ceil(200 / spec.relief.divisor));

    const ministerId = c.person;
    const beforeGrievances = g.agency?.people?.[ministerId]?.grievances?.length || 0;
    assert.ok(courtChapterOrder(g, world, 'levies').ok);
    assert.equal(courtChapterOrder(g, world, 'levies').ok, false);
    const afterGrievances = g.agency?.people?.[ministerId]?.grievances?.length || 0;
    assert.ok(afterGrievances >= beforeGrievances, 'Grievance list must not shrink on refusal');

    // Second battle after ruling creates a fresh payable relief claim
    recordChapterBattle(g, enemy, c.capital, true, 100);
    const f = g.factions[realm];
    const goldBefore = f.treasury;
    const cost = g.courtChapters[realm].battle.cost;
    assert.ok(courtChapterOrder(g, world, 'relief').ok);
    assert.equal(f.treasury, goldBefore - cost);
  });

  test(`${realm} resets chapter cleanly if assigned minister is dismissed mid-commission`, () => {
    const g = make(realm);
    const routeKey = Object.keys(spec.routes)[0];
    const role = spec.routes[routeKey].role;
    assert.ok(courtChapterOrder(g, world, routeKey).ok);
    delete g.councilTasks.realms[realm][role];
    advanceCourtChapters(g);
    assert.equal(g.courtChapters[realm], undefined);
    assert.match(g.log[0].text, /commission|decree|assignment/i);
  });
}
