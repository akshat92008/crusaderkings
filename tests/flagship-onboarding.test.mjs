import test from 'node:test';
import assert from 'node:assert/strict';
import {loadProductionWorld} from '../scripts/production-world-loader.mjs';
import {createGame} from '../src/simulation.js';
import {campaignGuide, FLAGSHIP_OPENERS} from '../src/interface-experience.js';
import {featuredStartsCatalog} from '../src/expanded-content.js';
import {deccanOrder} from '../src/deccan.js';
import {courtChapterOrder, COURT_CHAPTERS} from '../src/great-power-chapters.js';
import {createOnboardingController} from '../src/ui/chronicle-endscreen.js';

const world = loadProductionWorld();
const stats = {balance: 15, foodDelta: 4, upkeep: 40, provinces: 5};
const FLAGSHIPS = ['vijayanagara', 'france', 'ottomans', 'ming'];

test('featuredStartsCatalog opens with all four flagship kingdoms and distinct firstDecision copy', () => {
  const top4 = featuredStartsCatalog().slice(0, 4);
  assert.deepEqual(new Set(top4.map(x => x.id)), new Set(FLAGSHIPS));
  const decisions = new Set(top4.map(x => x.firstDecision));
  assert.equal(decisions.size, 4);
  for (const row of top4) {
    assert.ok(typeof row.firstDecision === 'string' && row.firstDecision.length > 20);
  }
});

test('FLAGSHIP_OPENERS maps every flagship kingdom to live V5 showcase rivals and distinct badges', () => {
  const badges = new Set();
  const sample = createGame(structuredClone(world), 'vijayanagara');
  for (const realm of FLAGSHIPS) {
    const opener = FLAGSHIP_OPENERS[realm];
    assert.ok(opener, `Missing opener for ${realm}`);
    badges.add(opener.badge);
    assert.ok(opener.showcaseRivals.some(r => sample.factions[r]), `No live V5 rival for ${realm}`);
  }
  assert.equal(badges.size, 4);
});

test('campaignGuide gives bespoke flagship step that completes when the real court chapter starts', () => {
  const expected = {
    vijayanagara: ['Karnata Flagship', g => deccanOrder(g, world, 'treaty')],
    france: ['Valois Flagship', g => courtChapterOrder(g, world, Object.keys(COURT_CHAPTERS.france.routes)[0])],
    ottomans: ['Sublime Porte Flagship', g => courtChapterOrder(g, world, Object.keys(COURT_CHAPTERS.ottomans.routes)[0])],
    ming: ['Grand Ming Flagship', g => courtChapterOrder(g, world, Object.keys(COURT_CHAPTERS.ming.routes)[0])]
  };
  for (const [realm, [needle, startChapter]] of Object.entries(expected)) {
    const g = createGame(structuredClone(world), realm);
    const before = campaignGuide(g, stats).find(s => s.label.includes(needle));
    assert.ok(before, `Missing ${needle} for ${realm}`);
    assert.equal(before.done, false);
    assert.ok(startChapter(g).ok, `Starting chapter failed for ${realm}`);
    const after = campaignGuide(g, stats).find(s => s.label.includes(needle));
    assert.equal(after.done, true, `${needle} should mark done after starting chapter`);
  }
  const nonFlagship = createGame(structuredClone(world), 'england');
  assert.equal(campaignGuide(nonFlagship, stats).length, 6);
});

test('createOnboardingController adapts strip badge and crown label per flagship realm', () => {
  const stripEl = {hidden: true, innerHTML: '', addEventListener() {}};
  const ctl = createOnboardingController(stripEl);
  for (const realm of FLAGSHIPS) {
    ctl.setRealm(realm);
    assert.equal(stripEl.hidden, false);
    assert.ok(stripEl.innerHTML.includes(FLAGSHIP_OPENERS[realm].badge));
    assert.ok(stripEl.innerHTML.includes(FLAGSHIP_OPENERS[realm].crownLabel));
  }
  ctl.setRealm('england');
  assert.ok(stripEl.innerHTML.includes('Royal duties'));
  assert.ok(stripEl.innerHTML.includes('Inspect Crown'));
});
