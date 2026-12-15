import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, advanceMonth, snapshot, restoreGame } from '../src/simulation.js';
import { buildHistoricalWorld, expandHistoricalWorld, densifyHistoricalWorld } from '../src/historical-world.js';
import { populateGlobalKingdoms } from '../src/world-kingdoms-1450.js';
import {
  ALL_NARRATIVE_SCENES,
  MULTI_ACT_SCENES,
  REACTIVE_DILEMMA_SCENES,
  NARRATIVE_SCENE_BY_ID
} from '../src/narrative-drama-catalog.js';
import {
  evaluateChoicePersonality,
  bindDramaCast,
  interpolateDramaText,
  currentNarrativeDrama,
  conveneRoyalAudience,
  resolveNarrativeDrama,
  narrativeDramaView,
  sovereignEpithet,
  campaignDestinyFor,
  pickNextDramaScene,
  dramaAudioCue,
  rulerOf
} from '../src/narrative-drama.js';
import {
  CampaignAudio,
  REGIONAL_SOUNDSCAPES,
  regionalSoundscapeKey,
  regionalSoundscapeProfile
} from '../src/field-audio.js';
import { currentStressBreak } from '../src/character-agency.js';
import { openHometown, homeCapital, applyCapitalSiegeDamage, capitalDistrictStewards } from '../src/hometown.js';
import { personalCreditorView, fiscalCrisisAction } from '../src/causal-economy.js';
import { commanderDevotionView, commanderCandidates, militaryAction } from '../src/military-systems.js';
import { buildMonthlyDispatch } from '../src/dispatch-ui.js';
import { explainCharacter } from '../src/character-explain.js';
import { renderStories, renderCharacter } from '../src/kingdom-ui.js';

const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const baseWorld = JSON.parse(readFileSync(new URL('../data/world.json', import.meta.url)));
const histData = JSON.parse(readFileSync(new URL('../data/historical-polities-1450.json', import.meta.url)));
let cachedAtlas = null;
function fullAtlas() {
  if (!cachedAtlas) {
    cachedAtlas = populateGlobalKingdoms(densifyHistoricalWorld(expandHistoricalWorld(buildHistoricalWorld(baseWorld, histData))));
  }
  return cachedAtlas;
}

test('Catalog Integrity: >=40 multi-act sagas, >=215 bespoke scenes, valid chains, zero interpolation leaks', () => {
  const atlas = fullAtlas();
  const g = createGame(atlas, 'vijayanagara', 951);

  const multiArcs = new Set(MULTI_ACT_SCENES.map(s => s.arcId));
  const totalChoices = ALL_NARRATIVE_SCENES.reduce((n, s) => n + s.choices.length, 0);

  assert.ok(multiArcs.size >= 40, `Expected >=40 multi-act sagas, got ${multiArcs.size}`);
  assert.ok(ALL_NARRATIVE_SCENES.length >= 220, `Expected >=220 scenes, got ${ALL_NARRATIVE_SCENES.length}`);
  assert.ok(REACTIVE_DILEMMA_SCENES.length >= 90, `Expected >=90 reactive dilemmas, got ${REACTIVE_DILEMMA_SCENES.length}`);
  assert.ok(totalChoices >= 540, `Expected >=540 choices, got ${totalChoices}`);

  const seenIds = new Set();
  for (const scene of ALL_NARRATIVE_SCENES) {
    assert.ok(!seenIds.has(scene.id), `Duplicate scene id: ${scene.id}`);
    seenIds.add(scene.id);
    assert.ok(Array.isArray(scene.choices) && scene.choices.length >= 2, `Scene ${scene.id} needs >=2 choices`);

    const cast = bindDramaCast(g, atlas, 'vijayanagara', scene);
    const title = interpolateDramaText(scene.title, g, 'vijayanagara', cast, 'Earlier royal decree');
    const body = interpolateDramaText(scene.body, g, 'vijayanagara', cast, 'Earlier royal decree');
    assert.ok(!/\{[a-zA-Z0-9_]+\}/.test(title), `Unresolved token in title of ${scene.id}: ${title}`);
    assert.ok(!/\{[a-zA-Z0-9_]+\}/.test(body), `Unresolved token in body of ${scene.id}: ${body}`);

    const choiceIds = new Set();
    for (const ch of scene.choices) {
      assert.ok(!choiceIds.has(ch.id), `Duplicate choice id ${ch.id} in ${scene.id}`);
      choiceIds.add(ch.id);
      if (ch.next) {
        assert.ok(NARRATIVE_SCENE_BY_ID[ch.next], `Broken chain link ${scene.id}.${ch.id} -> ${ch.next}`);
      }
      const lbl = interpolateDramaText(ch.label, g, 'vijayanagara', cast, 'Earlier royal decree');
      const flv = interpolateDramaText(ch.flavor || '', g, 'vijayanagara', cast, 'Earlier royal decree');
      assert.ok(!/\{[a-zA-Z0-9_]+\}/.test(lbl), `Unresolved token in choice label ${scene.id}.${ch.id}: ${lbl}`);
      assert.ok(!/\{[a-zA-Z0-9_]+\}/.test(flv), `Unresolved token in choice flavor ${scene.id}.${ch.id}: ${flv}`);
    }
  }
});

test('CK3+ Personality Stress Resonance & Real Mental Break Escalation', () => {
  const atlas = fullAtlas();
  const g = createGame(atlas, 'vijayanagara', 951);
  const head = rulerOf(g, 'vijayanagara');
  assert.ok(head, 'Expected living Vijayanagara ruler');

  const cruelChoice = { id: 'crush', label: 'Crush them', axes: ['cruel'] };
  const justChoice = { id: 'charter', label: 'Uphold law', axes: ['just'] };

  // Kind + Just ruler: cruel spikes stress, just relieves stress
  head.traits = ['kind', 'just'];
  const cruelForKind = evaluateChoicePersonality(head, cruelChoice);
  const justForKind = evaluateChoicePersonality(head, justChoice);
  assert.ok(cruelForKind.stressDelta > 0, `Expected positive stress for kind/just ruler taking cruel choice, got ${cruelForKind.stressDelta}`);
  assert.equal(cruelForKind.resonanceTone, 'clashing');
  assert.ok(justForKind.stressDelta < 0, `Expected negative stress relief for just ruler taking just choice, got ${justForKind.stressDelta}`);
  assert.equal(justForKind.resonanceTone, 'aligned');

  // Cruel + Arbitrary ruler: exact inverse
  head.traits = ['cruel', 'arbitrary'];
  const cruelForTyrant = evaluateChoicePersonality(head, cruelChoice);
  const justForTyrant = evaluateChoicePersonality(head, justChoice);
  assert.ok(cruelForTyrant.stressDelta < 0, `Expected stress relief for cruel ruler taking cruel choice, got ${cruelForTyrant.stressDelta}`);
  assert.equal(cruelForTyrant.resonanceTone, 'aligned');
  assert.ok(justForTyrant.stressDelta > 0, `Expected positive stress for arbitrary ruler taking just choice, got ${justForTyrant.stressDelta}`);
  assert.equal(justForTyrant.resonanceTone, 'clashing');

  // Stress Mental Break trigger through narrative drama resolution
  head.traits = ['kind', 'just', 'honest'];
  head.stress = 92;
  if (head.civic) head.civic.stress = 31;
  const conv = conveneRoyalAudience(g, atlas, 'vijayanagara');
  assert.equal(conv.ok, true);
  const drama = currentNarrativeDrama(g, atlas, 'vijayanagara');
  assert.ok(drama, 'Expected active drama after convening audience');

  // Pick the most stressful (clashing) choice to push over 100
  const clashingChoice = drama.choices.slice().sort((a, b) => b.stressDelta - a.stressDelta)[0];
  assert.ok(clashingChoice.stressDelta > 0, 'Expected at least one clashing choice in Act I for kind/just/honest ruler');
  const res = resolveNarrativeDrama(g, atlas, clashingChoice.id, 'vijayanagara');
  assert.equal(res.ok, true);
  assert.ok(res.stress >= 100, `Expected stress >= 100 after clashing decree, got ${res.stress}`);
  assert.ok(res.breakTriggered, 'Expected crossing 100 stress to trigger a real Mental Break');
  assert.ok(currentStressBreak(g), 'Expected pendingStressBreak to be active');
});

test('Trait-Unlocked Signature Rulings only appear for rulers with matching personality or mastery', () => {
  const atlas = fullAtlas();
  const g = createGame(atlas, 'france', 777);
  const head = rulerOf(g, 'france');
  const sceneWithSig = ALL_NARRATIVE_SCENES.find(s => s.choices.some(c => c.requiresTrait));
  assert.ok(sceneWithSig, 'Expected scenes with requiresTrait signature choices');
  const sigChoice = sceneWithSig.choices.find(c => c.requiresTrait);

  // Force this scene active
  g.narrativeDrama.realms.france.active = {
    id: sceneWithSig.id,
    arcId: sceneWithSig.arcId,
    act: sceneWithSig.act,
    totalActs: sceneWithSig.totalActs,
    started: g.turn,
    availableAt: g.turn,
    expires: g.turn + 12,
    cast: bindDramaCast(g, atlas, 'france', sceneWithSig)
  };

  // Without required trait: signature choice must be hidden
  head.traits = ['temperate'];
  head.skills = { diplomacy: 1, martial: 1, stewardship: 1, intrigue: 1, learning: 1 };
  const withoutTrait = currentNarrativeDrama(g, atlas, 'france');
  assert.ok(!withoutTrait.choices.some(c => c.id === sigChoice.id), 'Signature choice should be hidden without matching trait');

  // With required trait: signature choice unlocks and is flagged isSignature
  const reqTrait = Array.isArray(sigChoice.requiresTrait) ? sigChoice.requiresTrait[0] : sigChoice.requiresTrait;
  head.traits = ['temperate', reqTrait];
  const withTrait = currentNarrativeDrama(g, atlas, 'france');
  const unlocked = withTrait.choices.find(c => c.id === sigChoice.id);
  assert.ok(unlocked, 'Signature choice should unlock when ruler holds required trait');
  assert.equal(unlocked.isSignature, true);
  assert.equal(unlocked.unlocked, true);
  assert.ok(unlocked.unlockedBy, 'Unlocked signature choice must expose unlockedBy label');
});

test('Live P2 Cross-System Casting: Creditor, Capital Siege Loser, and Devoted Warlord', () => {
  const atlas = fullAtlas();
  const g = createGame(atlas, 'france', 5101);
  assert.equal(openHometown(g, atlas).ok, true);

  // 1. Live Lead Financier cast
  fiscalCrisisAction(g, atlas, 'france', 'debase');
  const cred = personalCreditorView(g, 'france');
  assert.ok(cred?.creditorId, 'Expected live Lead Financier');
  const credCast = bindDramaCast(g, atlas, 'france', { castMode: 'creditor' });
  assert.equal(credCast.actorId, cred.creditorId, 'Creditor scene must cast live Lead Financier');
  assert.match(credCast.actorRole, /Lead Financier/i);

  // 2. Live Capital Siege Loser cast
  const cap = homeCapital(g, atlas, 'france');
  g.provinces[cap].buildings.market = Math.max(1, g.provinces[cap].buildings.market || 0);
  g.provinces[cap].buildings.barracks = Math.max(1, g.provinces[cap].buildings.barracks || 0);
  const siegeRes = applyCapitalSiegeDamage(g, atlas, cap, { victory: true, fortDamage: 45 });
  assert.equal(siegeRes.ok, true);
  const st = capitalDistrictStewards(g, atlas, 'france');
  assert.ok(st.uncompensatedLosses.length > 0, 'Expected uncompensated siege loser');
  const siegeCast = bindDramaCast(g, atlas, 'france', { castMode: 'siege_loser' });
  assert.equal(siegeCast.actorId, st.uncompensatedLosses[0].patronId, 'Siege scene must cast exact live Siege Loser patron');

  // 3. Live Devoted Warlord cast
  const army = Object.values(g.armies).find(a => a.owner === 'france');
  assert.ok(army, 'Expected French field army');
  const cand = commanderCandidates(g, army.id)[0];
  assert.ok(cand, 'Expected eligible French commander candidate');
  assert.equal(militaryAction(g, atlas, 'commander', army.id, cand.id).ok, true);
  g.military.armies[army.id].devotion = 82;
  const devView = commanderDevotionView(g, army.id);
  assert.equal(devView.commanderId, cand.id);
  const warlordCast = bindDramaCast(g, atlas, 'france', { castMode: 'warlord' });
  assert.equal(warlordCast.actorId, devView.commanderId, 'Warlord scene must cast live Field Commander');
  assert.match(warlordCast.actorRole, /Devotion/i);
});

test('Full 3-Act Branching Chain, Prior-Choice Quote, Delayed Echo Maturation, Epithet Forging, and Save/Restore Parity', () => {
  const atlas = fullAtlas();
  const g = createGame(atlas, 'vijayanagara', 951);
  g.factions.vijayanagara.treasury = 1200;

  // Act I via Convene Royal Audience (Coronation Reckoning on fresh reign)
  const a1 = conveneRoyalAudience(g, atlas, 'vijayanagara');
  assert.equal(a1.ok, true);
  const d1 = currentNarrativeDrama(g, atlas, 'vijayanagara');
  assert.equal(d1.act, 1);
  assert.equal(d1.totalActs, 3);

  // Check Crown Dispatch & Stories Hall UI rendering
  const dispatch = buildMonthlyDispatch(g, atlas, { pendingEvents: 1 });
  assert.ok(dispatch.some(c => c.id.startsWith('dispatch-narrative-drama-')), 'Dispatch should surface active Court Saga');
  const storiesHtml = renderStories(g, atlas, esc);
  assert.match(storiesHtml, /data-testid="narrative-drama-hall"/);
  assert.match(storiesHtml, /data-testid="convene-audience-btn"/);

  // Resolve Act I with a choice that continues to Act II
  const c1 = d1.choices.find(c => c.continuesArc && c.ready) || d1.choices[0];
  const r1 = resolveNarrativeDrama(g, atlas, c1.id, 'vijayanagara');
  assert.equal(r1.ok, true);
  assert.ok(r1.nextAct && r1.nextAct.act === 2, 'Expected Act II queued after resolving Act I');

  // Save & restore mid-chain and verify full state parity
  const saved = snapshot(g);
  const restored = restoreGame(saved, atlas);
  assert.deepEqual(restored.narrativeDrama.realms.vijayanagara.active, g.narrativeDrama.realms.vijayanagara.active);
  assert.equal(restored.narrativeDrama.realms.vijayanagara.chronicle.length, 1);

  // Pull Act II forward via Convene Royal Audience and verify prior-choice memory quote
  const a2 = conveneRoyalAudience(restored, atlas, 'vijayanagara');
  assert.equal(a2.ok, true);
  const d2 = currentNarrativeDrama(restored, atlas, 'vijayanagara');
  assert.equal(d2.act, 2);
  assert.equal(d2.priorChoiceLabel, c1.label, 'Act II must remember and quote Act I choice');

  // Resolve Act II -> pull Act III -> resolve Act III (planting delayed echo + forging epithet)
  const c2 = d2.choices.find(c => c.continuesArc && c.ready) || d2.choices[0];
  const r2 = resolveNarrativeDrama(restored, atlas, c2.id, 'vijayanagara');
  assert.equal(r2.ok, true);
  assert.ok(r2.nextAct && r2.nextAct.act === 3, 'Expected Act III queued after Act II');

  const a3 = conveneRoyalAudience(restored, atlas, 'vijayanagara');
  assert.equal(a3.ok, true);
  const d3 = currentNarrativeDrama(restored, atlas, 'vijayanagara');
  assert.equal(d3.act, 3);
  assert.equal(d3.priorChoiceLabel, c2.label, 'Act III must quote Act II choice');

  const c3 = d3.choices.find(c => c.hasEcho && c.ready) || d3.choices[0];
  const r3 = resolveNarrativeDrama(restored, atlas, c3.id, 'vijayanagara');
  assert.equal(r3.ok, true);

  const viewAfter = narrativeDramaView(restored, atlas, 'vijayanagara');
  assert.ok(viewAfter.chronicle.length >= 3, 'Chronicle should record all 3 resolved acts');

  // Verify Sovereign Epithet forging from accumulated memoryTags & Character Dossier integration
  const head = rulerOf(restored, 'vijayanagara');
  const rs = restored.narrativeDrama.realms.vijayanagara;
  delete rs.epithets[head.id];
  rs.memoryTags[head.id] = { lawgiver: 3 };
  const ep = sovereignEpithet(restored, head.id, 'vijayanagara');
  assert.equal(ep?.title, 'the Lawgiver');
  const explained = explainCharacter(restored, head.id, atlas);
  assert.equal(explained.identity.epithet, 'the Lawgiver');
  assert.ok(explained.narrativeChronicle.length >= 3);
  const charHtml = renderCharacter(restored, atlas, head.id, esc);
  assert.match(charHtml, /the Lawgiver/);

  // Advance months to mature any planted delayed echo cleanly
  const initialEchoes = restored.narrativeDrama.realms.vijayanagara.echoes.length;
  for (let m = 0; m < 12; m++) advanceMonth(restored, atlas);
  if (initialEchoes > 0) {
    assert.ok(
      restored.narrativeDrama.realms.vijayanagara.chronicle.some(e => e.isEcho),
      'Delayed story echo should mature into the reign biography after its delay'
    );
  }
});

test('Determinism: Identical seeds yield identical narrative drama selection and outcomes', () => {
  const atlas = fullAtlas();
  const g1 = createGame(atlas, 'ottomans', 4242);
  const g2 = createGame(atlas, 'ottomans', 4242);

  conveneRoyalAudience(g1, atlas, 'ottomans');
  conveneRoyalAudience(g2, atlas, 'ottomans');
  const d1 = currentNarrativeDrama(g1, atlas, 'ottomans');
  const d2 = currentNarrativeDrama(g2, atlas, 'ottomans');

  assert.equal(d1.id, d2.id);
  assert.equal(d1.title, d2.title);
  assert.equal(d1.cast.actorId, d2.cast.actorId);
  assert.deepEqual(
    d1.choices.map(c => ({ id: c.id, stressDelta: c.stressDelta })),
    d2.choices.map(c => ({ id: c.id, stressDelta: c.stressDelta }))
  );
});

test('Campaign Uniqueness: Different seeds roll distinct Campaign Destinies and distinct opening 3-act sagas', () => {
  const atlas = fullAtlas();
  const seeds = [101, 202, 303, 404, 505, 606, 707, 808, 951, 2026];
  const destinies = new Set();
  const openingArcs = new Set();

  for (const seed of seeds) {
    const g = createGame(atlas, 'vijayanagara', seed);
    const dest = campaignDestinyFor(g, 'vijayanagara');
    destinies.add(dest.id);
    conveneRoyalAudience(g, atlas, 'vijayanagara');
    const drama = currentNarrativeDrama(g, atlas, 'vijayanagara');
    assert.ok(drama && drama.act === 1 && drama.totalActs === 3, `Expected 3-act opening saga for seed ${seed}`);
    openingArcs.add(drama.arcId);
  }
  assert.ok(destinies.size >= 5, `Expected >=5 distinct Campaign Destinies across 10 seeds, got ${destinies.size}`);
  assert.ok(openingArcs.size >= 5, `Expected >=5 distinct opening sagas across 10 seeds, got ${openingArcs.size}`);
});

test('Lasting Dynasty Scars & Exact Systemic Trigger: Ruined Market Patron + Frozen Credit -> Vendetta Chain + Scar Persistence', () => {
  const atlas = fullAtlas();
  const g = createGame(atlas, 'france', 3141);
  g.factions.france.treasury = 1200;
  g.turn = 10;
  g.narrativeDrama.realms.france.resolvedCount = 1;
  assert.equal(openHometown(g, atlas).ok, true);

  // Create the exact dramatic systemic state: Market patron ruined by siege + frozen crown credit
  const cap = homeCapital(g, atlas, 'france');
  g.provinces[cap].buildings.market = 2;
  assert.equal(applyCapitalSiegeDamage(g, atlas, cap, { victory: true, fortDamage: 48 }).ok, true);
  fiscalCrisisAction(g, atlas, 'france', 'debase');
  if (g.economy?.realms?.france) g.economy.realms.france.creditFrozen = true;

  const picked = pickNextDramaScene(g, atlas, 'france');
  assert.equal(picked?.id, 'nd_ruined_patron_1', `Expected ruined patron vendetta saga, got ${picked?.id}`);

  // Play all 3 acts of the Ruined Patron saga and verify permanent Dynasty Scar carving & {scarMemory} interpolation
  conveneRoyalAudience(g, atlas, 'france');
  let d = currentNarrativeDrama(g, atlas, 'france');
  assert.equal(d.id, 'nd_ruined_patron_1');
  resolveNarrativeDrama(g, atlas, d.choices[0].id, 'france');

  conveneRoyalAudience(g, atlas, 'france');
  d = currentNarrativeDrama(g, atlas, 'france');
  assert.equal(d.act, 2);
  resolveNarrativeDrama(g, atlas, d.choices[0].id, 'france');

  conveneRoyalAudience(g, atlas, 'france');
  d = currentNarrativeDrama(g, atlas, 'france');
  assert.equal(d.act, 3);
  const res3 = resolveNarrativeDrama(g, atlas, d.choices[0].id, 'france');
  assert.equal(res3.ok, true);
  assert.ok(res3.scar, 'Expected Act III resolution to carve a permanent Dynasty Scar');

  // Verify persistence across snapshot/restore, UI rendering, and {scarMemory} interpolation
  const restored = restoreGame(snapshot(g), atlas);
  const view = narrativeDramaView(restored, atlas, 'france');
  assert.ok(view.scars.length >= 1, 'Expected persisted Dynasty Scar in narrativeDramaView');
  const quoted = interpolateDramaText('Chroniclers recall {scarMemory}.', restored, 'france', d.cast);
  assert.ok(quoted.includes(res3.scar.title), `Expected {scarMemory} to include scar title "${res3.scar.title}", got: ${quoted}`);

  const storiesHtml = renderStories(restored, atlas, esc);
  assert.match(storiesHtml, /data-testid="campaign-destiny"/);
  assert.match(storiesHtml, /data-testid="dynasty-scars-list"/);
  assert.match(storiesHtml, /data-testid="audio-atmosphere-panel"/);
});

test('Audio Atmosphere: 7 Regional Soundscapes, Live Ambience Bus, Drama Audio Cue Router & All 9 Studio SFX', () => {
  // 1. Verify all 7 regional soundscapes route properly
  const regionPairs = [
    ['france', 'europe'],
    ['vijayanagara', 'india'],
    ['ottomans', 'islamic'],
    ['ming', 'eastAsia'],
    ['oirats', 'steppe'],
    ['mali', 'africa'],
    ['aztec', 'americas']
  ];
  assert.equal(Object.keys(REGIONAL_SOUNDSCAPES).length, 7);
  for (const [realm, expected] of regionPairs) {
    assert.equal(regionalSoundscapeKey(realm), expected, `Expected ${realm} -> ${expected}`);
    const prof = regionalSoundscapeProfile(realm, 'peace');
    assert.ok(prof.label && prof.instrument && prof.notes.length >= 8);
  }

  // 2. Verify dramaAudioCue routes duels, creditors, sieges, coronations, and stress breaks accurately
  assert.equal(dramaAudioCue({ category: 'Honor & Steel', trigger: 'commander_duel' }).openSfx, 'duel_clash');
  assert.equal(dramaAudioCue({ category: 'Credit & Betrayal', trigger: 'ruined_patron_claimant' }).openSfx, 'coin_clink');
  assert.equal(dramaAudioCue({ category: 'Faith & Coronation', trigger: 'coronation_extortion' }).openSfx, 'coronation_fanfare');
  assert.equal(dramaAudioCue({ category: 'Crown & Legacy' }, { stressDelta: 24 }).resolveSfx, 'stress_crack');

  // 3. Verify CampaignAudio synthesizes all 9 new SFX + regional ambience cleanly on mock Web Audio
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param() });
  let clock = 1;
  const mockCtx = {
    state: 'running',
    get currentTime() { return clock; },
    sampleRate: 44100,
    destination: {},
    createGain: node,
    createOscillator: node,
    createBiquadFilter: node,
    createBufferSource: node,
    createBuffer: (_, len) => ({ getChannelData: () => new Float32Array(len) }),
    resume: () => Promise.resolve(),
    close: () => Promise.resolve()
  };

  const audio = new CampaignAudio(() => mockCtx, { mode: 'peace' });
  audio.setRealm('vijayanagara');
  assert.equal(audio.unlock(), true);
  assert.equal(audio.getSoundscapeStatus().region, 'india');
  assert.ok(audio.ambienceNodes.length > 0, 'Expected continuous ambience layer on ambienceGain bus');

  const newSfx = [
    'parchment', 'wax_seal', 'war_horn', 'duel_clash', 'siege_drums',
    'coin_clink', 'court_whisper', 'coronation_fanfare', 'stress_crack'
  ];
  for (const kind of newSfx) {
    clock += 1.0;
    audio.voices.clear();
    assert.equal(audio.playSfx(kind), true, `Expected CampaignAudio.playSfx('${kind}') to succeed`);
  }
  audio.close();
  assert.equal(audio.ambienceNodes.length, 0, 'Expected close() to dispose ambience nodes cleanly');
});
