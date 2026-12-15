import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createGame, advanceMonth, snapshot, restoreGame } from '../src/simulation.js';
import { validatePortableSave } from '../src/portable-save.js';
import { applyModPack, safeHexColor } from '../src/mod-loader.js';

const world = JSON.parse(fs.readFileSync('data/world.json', 'utf8'));

function findDiffs(a, b, p = '', out = []) {
  if (out.length >= 10) return out;
  if (a === b) return out;
  if (Number.isNaN(a) && Number.isNaN(b)) return out;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') {
    out.push({ p, a, b });
    return out;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if (out.length >= 10) break;
    findDiffs(a[k], b[k], p ? `${p}.${k}` : k, out);
  }
  return out;
}

function listJsFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listJsFiles(full, out);
    else if (entry.name.endsWith('.js') && !entry.name.endsWith('.bundle.js')) out.push(full);
  }
  return out;
}

test('replayVersion=1 snapshot is compact, valid, lossless, and bit-for-bit identical on 6-turn replay', () => {
  const g = createGame(world, 'france', { seed: 1450 });
  for (let i = 0; i < 6; i++) advanceMonth(g, world);

  const snap = snapshot(g);
  assert.ok(snap.length < 2_750_000, `Expected compacted Turn 6 save < 2.75 MB, got ${snap.length} bytes`);

  const parsed = validatePortableSave(snap);
  assert.equal(parsed.player, 'france');
  assert.equal(parsed.turn, g.turn);

  const restored = restoreGame(snap, world);
  const immediateDiffs = findDiffs(g, restored);
  assert.equal(
    immediateDiffs.length,
    0,
    `Expected zero diffs immediately after restore, found: ${JSON.stringify(immediateDiffs.slice(0, 3))}`
  );

  for (let i = 0; i < 6; i++) {
    advanceMonth(g, world);
    advanceMonth(restored, world);
  }
  const replayDiffs = findDiffs(g, restored);
  assert.equal(
    replayDiffs.length,
    0,
    `Expected zero diffs after 6-turn replay, found: ${JSON.stringify(replayDiffs.slice(0, 3))}`
  );
});

test('mod-loader rejects malicious CSS injection strings in custom kingdom and faction colors', () => {
  assert.equal(safeHexColor('#a1b2c3'), '#a1b2c3');
  assert.equal(safeHexColor('#abc'), '#abc');
  assert.equal(safeHexColor('red; background-image: url(https://evil.example/x)'), '#b8860b');
  assert.equal(safeHexColor('#fff;position:fixed'), '#b8860b');
  assert.equal(safeHexColor('expression(alert(1))'), '#b8860b');

  const g = createGame(world, 'france', { seed: 1450 });
  const originalEnglandColor = g.factions.england.color;
  const res = applyModPack(g, world, {
    id: 'css_guard_test',
    name: 'CSS Guard Test',
    kingdoms: [
      { id: 'bad_realm', name: 'Bad Realm', color: '#111; background:url(x)' },
      { id: 'good_realm', name: 'Good Realm', color: '#3b6ea5' }
    ],
    factions: {
      england: { color: 'red; content:"injected"' },
      france: { color: '#2255aa' }
    }
  });
  assert.equal(res.ok, true);
  assert.equal(g.factions.bad_realm.color, '#b8860b');
  assert.equal(g.factions.good_realm.color, '#3b6ea5');
  assert.equal(g.factions.england.color, originalEnglandColor);
  assert.equal(g.factions.france.color, '#2255aa');
});

test('src/ contains zero Math.random() calls outside third-party bundles', () => {
  const files = listJsFiles('src');
  const offenders = [];
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    if (/\bMath\.random\s*\(/.test(src)) offenders.push(f);
  }
  assert.deepEqual(offenders, [], `Found non-deterministic Math.random() in: ${offenders.join(', ')}`);
});

test('index.html realm counts and sw.js core runtime cache stay synchronized with world and engine modules', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(
    html.includes('122 REALMS · 929 DISTRICTS'),
    'Expected index.html fallback to reflect 122 REALMS · 929 DISTRICTS'
  );

  const sw = fs.readFileSync('sw.js', 'utf8');
  assert.ok(sw.includes('./src/hegemon-rival-ai.js'), 'sw.js should cache hegemon-rival-ai.js');
  assert.ok(sw.includes('./src/narrative-drama.js'), 'sw.js should cache narrative-drama.js');
  assert.ok(sw.includes('./src/narrative-long-campaign.js'), 'sw.js should cache narrative-long-campaign.js');
});
