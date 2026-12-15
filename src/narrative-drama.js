import {launchRoyalProgress,performFeudDiplomacy,composeEmergentDrama,advanceRoyalProgressOnResolve,checkGenerationalAndEraTransitions,recordHouseFeud,imperialTensionView,campaignEraFor,romanNumeral,ROYAL_PROGRESS_MODES} from './campaign-story-engine.js';
export function startRoyalProgressAction(g,world,mode){
 const realm=g.player,rs=realmDramaState(g,realm);
 if(!rs||rs.active||!humanControlsRealm(g,realm))return no('Finish the pending audience before departure.');
 const result=launchRoyalProgress(g,world,rs,realm,mode);
 if(result.ok){
  rs.active=buildActiveRecord(g,world,realm,pickNextDramaScene(g,world,realm));
  rs.lastTriggerTurn=g.turn;
 }
 return result;
}
export function feudAction(g,id,action){
 const realm=g.player,rs=realmDramaState(g,realm);
 if(!rs||!humanControlsRealm(g,realm))return no('Requires a sovereign.');
 return performFeudDiplomacy(g,rs,realm,id,action);
}
// Reign 1450 — Bespoke Narrative Drama, CK3+ Personality Stress & Old World Court Chain Engine
// 100% deterministic (zero Math.random), zero DOM dependencies, fully serializable.

import {
  ALL_NARRATIVE_SCENES,
  MULTI_ACT_SCENES,
  REACTIVE_DILEMMA_SCENES,
  NARRATIVE_SCENE_BY_ID,
  ROOT_MULTI_ACT_SCENES
} from './narrative-drama-catalog.js';
import {
  addStress,
  traitDefinition,
  traitModifiers,
  recordGrievance,
  evolveCharacterTraits,
  recordChoiceMemory
} from './character-agency.js';
import { changeOpinion, personalOpinion } from './chronicle-systems.js';
import { recordStoryBond, characterBonds } from './emergent-content.js';
import { personalCreditorView } from './causal-economy.js';
import { capitalDistrictStewards } from './hometown.js';
import { commanderDevotionView } from './military-systems.js';
import { diplomaticThreatView } from './diplomacy-systems.js';
import { successionPreview } from './dynastic-politics.js';
import { humanControlsRealm } from './player-career.js';

const cap = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);
const ok = (msg, extra = {}) => ({ ok: true, msg, ...extra });
const no = msg => ({ ok: false, msg });
const hash = s => {
  let h = 2166136261;
  for (const c of String(s || '')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
};

// ============================================================================
// CK3+ PERSONALITY RESONANCE & STRESS MATRIX
// ============================================================================
export const AXIS_TRAIT_RULES = Object.freeze({
  just: { aligns: ['just', 'honest', 'diligent'], clashes: ['arbitrary', 'deceitful', 'cruel'] },
  arbitrary: { aligns: ['arbitrary', 'cruel', 'wrathful'], clashes: ['just', 'honest'] },
  kind: { aligns: ['kind', 'generous', 'humble'], clashes: ['cruel', 'wrathful', 'greedy'] },
  cruel: { aligns: ['cruel', 'wrathful', 'paranoid'], clashes: ['kind', 'generous', 'just', 'humble'] },
  honest: { aligns: ['honest', 'just', 'brave'], clashes: ['deceitful', 'paranoid'] },
  deceitful: { aligns: ['deceitful', 'master-schemer', 'ambitious'], clashes: ['honest', 'just', 'trusting'] },
  brave: { aligns: ['brave', 'duelist', 'battle-hardened', 'strong'], clashes: ['cautious', 'coward'] },
  cautious: { aligns: ['cautious', 'patient', 'temperate'], clashes: ['brave', 'wrathful', 'ambitious'] },
  coward: { aligns: ['coward', 'cautious'], clashes: ['brave', 'proud'] },
  greedy: { aligns: ['greedy', 'ambitious'], clashes: ['generous', 'kind', 'humble'] },
  generous: { aligns: ['generous', 'kind', 'gregarious'], clashes: ['greedy', 'cruel'] },
  zealous: { aligns: ['zealous', 'devoted', 'pillar-of-faith'], clashes: ['cynical', 'heretical'] },
  cynical: { aligns: ['cynical', 'scholar-king'], clashes: ['zealous', 'devoted'] },
  piety: { aligns: ['zealous', 'devoted', 'humble'], clashes: ['cynical'] },
  proud: { aligns: ['proud', 'ambitious', 'brave'], clashes: ['humble', 'content'] },
  humble: { aligns: ['humble', 'content', 'kind'], clashes: ['proud', 'ambitious'] },
  patient: { aligns: ['patient', 'cautious', 'temperate'], clashes: ['wrathful', 'ambitious'] },
  wrathful: { aligns: ['wrathful', 'cruel', 'brave'], clashes: ['patient', 'kind', 'humble'] },
  impatient: { aligns: ['wrathful', 'brave'], clashes: ['patient', 'cautious'] },
  diligent: { aligns: ['diligent', 'scholar-king', 'architect'], clashes: ['indolent'] },
  gregarious: { aligns: ['gregarious', 'generous', 'cultured'], clashes: ['reserved', 'reclusive', 'paranoid'] },
  reserved: { aligns: ['reserved', 'reclusive', 'cautious'], clashes: ['gregarious'] },
  paranoid: { aligns: ['paranoid', 'deceitful'], clashes: ['trusting', 'gregarious', 'honest'] },
  trusting: { aligns: ['trusting', 'kind', 'honest'], clashes: ['paranoid', 'deceitful'] },
  ambitious: { aligns: ['ambitious', 'proud', 'greedy'], clashes: ['content', 'humble'] },
  cultured: { aligns: ['cultured', 'poet', 'scholar-king', 'polyglot'], clashes: ['wrathful'] },
  temperate: { aligns: ['temperate', 'patient', 'diligent'], clashes: ['gluttonous', 'drunkard'] },
  traditionalist: { aligns: ['traditionalist', 'zealous'], clashes: ['cosmopolitan', 'cynical'] },
  architect: { aligns: ['architect', 'diligent'], clashes: ['indolent'] },
  iron: { aligns: ['cruel', 'wrathful', 'proud', 'ambitious'], clashes: ['kind', 'humble'] },
  bold: { aligns: ['brave', 'ambitious', 'wrathful'], clashes: ['cautious', 'coward'] }
});

export const EPITHET_TABLE = Object.freeze({
  lawgiver: { title: 'the Lawgiver', desc: 'Remembered for charters, tribunals, and unbending royal law.' },
  iron: { title: 'the Iron-Hearted', desc: 'Remembered for breaking proud houses and ruling through dread.' },
  mercy: { title: 'the Merciful', desc: 'Remembered for sparing fallen foes and comforting grieving subjects.' },
  cunning: { title: 'the Spider', desc: 'Remembered for secret ciphers, bought leverage, and shadow gambits.' },
  valor: { title: 'the Lion of the Lists', desc: 'Remembered for personal courage, duels, and steel at the front.' },
  patron: { title: 'the Magnificent', desc: 'Remembered for royal mints, monuments, guilds, and lavish patronage.' },
  betrayal: { title: 'the Oathbreaker', desc: 'Remembered for seized ledgers, scapegoats, and shattered trust.' },
  haunted: { title: 'the Sleepless', desc: 'Remembered for midnight vigils, paranoia, and the crushing weight of rule.' }
});

// ============================================================================
// 7-REGION CULTURAL ROUTER + 12 SEEDED CAMPAIGN DESTINIES (UNIQUE EVERY RUN!)
// ============================================================================
const REGION_REALM_SETS = Object.freeze({
  india: new Set('delhi vijayanagara bahmani gujarat malwa bengal mewar jaipur kashmir sindh orissa nepal ahom malabar ceylon gondwana jaunpur khandesh mysore travancore'.split(' ')),
  eastAsia: new Set('ming joseon ashikaga ayutthaya dai-viet majapahit malacca lanxang sunda tibet khmer ava pegu brunei ryukyu champa palembang'.split(' ')),
  steppe: new Set('oirats mongols chagatai kazakh nogai uzbek crimea kazan golden-horde great-horde sibir jurchen manchu korchin'.split(' ')),
  islamic: new Set('ottomans mamluks timurids qara-qoyunlu aq-qoyunlu morocco tunis tlemcen granada yemen hejaz oman hormuz shirvan karaman candar dulkadir ramazan adal ajuran kilwa'.split(' ')),
  africa: new Set('mali songhai kanem-bornu ethiopia benin kongo mutapa jolof mossi hausa oyo ashanti nupe kaffa buganda rwanda'.split(' ')),
  americas: new Set('aztec inca tarascan maya muisca iroquois cherokee creek huron pueblo navajo apache sioux mapuche'.split(' ')),
  europe: new Set('england france scotland brittany castile aragon portugal burgundy imperial austria bohemia hungary poland lithuania muscovy novgorod kalmar denmark sweden norway genoa venice milan florence naples papal-states savoy switzerland bavaria brandenburg saxony teutonic-order livonian-order cyprus byzantium serbia bosnia wallachia moldavia georgia trebizond knights'.split(' '))
});

export function realmRegionKey(realm) {
  const id = String(realm || '').toLowerCase();
  for (const [region, set] of Object.entries(REGION_REALM_SETS)) {
    if (set.has(id)) return region;
  }
  if (/india|raj|bengal|deccan|chola|maratha|sikh|sind|gujarat|malwa/.test(id)) return 'india';
  if (/china|ming|qing|korea|japan|viet|siam|java|thai|burma|tibet/.test(id)) return 'eastAsia';
  if (/khan|horde|mongol|tatar|steppe|kazakh|uzbek|oirat|manchu/.test(id)) return 'steppe';
  if (/ottoman|mamluk|persia|timur|arab|sultan|caliph|morocco|tunis|yemen|oman|baghdad|syria/.test(id)) return 'islamic';
  if (/mali|songhai|ethiopia|kongo|benin|zulu|ghana|kilwa|nubia|sahara|hausa|yoruba/.test(id)) return 'africa';
  if (/aztec|inca|maya|iroquois|cherokee|navajo|cuzco|mexica|tarascan|muisca/.test(id)) return 'americas';
  return 'europe';
}

export const CAMPAIGN_DESTINIES = Object.freeze([
  {
    id: 'iron_creditors',
    title: 'Age of Iron Creditors',
    tagline: 'Bankers, burned markets, and claimant ledgers hold the realm\'s fate in golden chains.',
    openingSaga: 'nd_ruined_patron_1',
    favoredTriggers: ['ruined_patron_claimant', 'creditor_showdown', 'trade_voyage'],
    favoredCategories: ['Credit & Betrayal', 'Gold & Sovereignty', 'Wealth & Trade']
  },
  {
    id: 'steel_lists',
    title: 'Age of Champions & Duels',
    tagline: 'Single combat, warlord devotion, and iron courage decide which house rules.',
    openingSaga: 'nd_red_ford_1',
    favoredTriggers: ['commander_duel', 'war', 'bloodline_forge'],
    favoredCategories: ['Honor & Steel', 'War & Intrigue', 'Chivalry & Honor']
  },
  {
    id: 'anointed_crowns',
    title: 'Age of Sacred Crowns',
    tagline: 'Coronation oaths, cathedral pulpits, and barefoot prophets test sovereign mandate.',
    openingSaga: 'nd_coronation_extort_1',
    favoredTriggers: ['coronation_extortion', 'religious_schism', 'opening_reign'],
    favoredCategories: ['Faith & Coronation', 'Faith & Crowd', 'Crown & Legacy']
  },
  {
    id: 'first_seal',
    title: 'Age of the Great Charter',
    tagline: 'Magnate liberties, royal law-books, and oathbound justice forge the realm\'s spine.',
    openingSaga: 'nd_coronation_1',
    favoredTriggers: ['opening_reign', 'bloodline_forge', 'creditor_showdown'],
    favoredCategories: ['Crown & Legacy', 'Justice & Coin', 'Dynastic Legend']
  },
  {
    id: 'iron_cradle',
    title: 'Age of Fragile Cradles',
    tagline: 'Regency seals, nursery shadows, and whispered birthrights shake the royal line.',
    openingSaga: 'nd_iron_cradle_1',
    favoredTriggers: ['succession_regency', 'has_heir', 'blood_nemesis_ambush'],
    favoredCategories: ['Succession & Blood', 'Blood & Secrets']
  },
  {
    id: 'spice_horizons',
    title: 'Age of Distant Sails',
    tagline: 'Spice armadas, corsair straits, and transcontinental convoys remake the crown\'s wealth.',
    openingSaga: 'nd_spice_armada_1',
    favoredTriggers: ['trade_voyage', 'creditor_showdown', 'ruined_patron_claimant'],
    favoredCategories: ['Voyage & Fortune', 'Maritime Trade', 'Silk & Road']
  },
  {
    id: 'forged_bloodlines',
    title: 'Age of Immortal Bloodlines',
    tagline: 'Every decree, monument, and victory seeks to carve a legend that outlives empires.',
    openingSaga: 'nd_bloodline_1',
    favoredTriggers: ['bloodline_forge', 'commander_duel', 'coronation_extortion'],
    favoredCategories: ['Dynastic Legend', 'Crown & Legacy', 'Wonder & Obsession']
  },
  {
    id: 'shadow_courts',
    title: 'Age of Whispered Daggers',
    tagline: 'Blood nemeses, birchwood ambushes, and secret ciphers stalk every throne room.',
    openingSaga: 'nd_nemesis_ambush_1',
    favoredTriggers: ['blood_nemesis_ambush', 'succession_regency', 'ruined_patron_claimant'],
    favoredCategories: ['Vengeance & Blood', 'Blood & Secrets', 'Poison & Paranoia']
  },
  {
    id: 'black_winters',
    title: 'Age of Pale Carts & Frost',
    tagline: 'Sealed plague gates, hard winters, and heroic mercy separate legends from tyrants.',
    openingSaga: 'nd_plague_gates_1',
    favoredTriggers: ['plague_seclusion', 'famine_winter', 'religious_schism'],
    favoredCategories: ['Pestilence & Survival', 'Famine & Mercy']
  },
  {
    id: 'thunder_bronze',
    title: 'Age of Powder & Codex',
    tagline: 'Forbidden metallurgy, bronze bombards, and fearless scholars shatter medieval walls.',
    openingSaga: 'nd_forbidden_codex_1',
    favoredTriggers: ['scholar_codex', 'war', 'coalition_encirclement'],
    favoredCategories: ['Knowledge & Heresy', 'War & Intrigue', 'Blackpowder & Thunder']
  },
  {
    id: 'blood_oaths',
    title: 'Age of Sworn Brotherhood',
    tagline: 'Unbreakable friendships, border oaths, and loyal companions anchor the sovereign\'s reign.',
    openingSaga: 'nd_blood_brother_1',
    favoredTriggers: ['commander_duel', 'war', 'bloodline_forge'],
    favoredCategories: ['Oaths & Friendship', 'Honor & Steel', 'Love & Diplomacy']
  },
  {
    id: 'shattered_vigils',
    title: 'Age of Sleepless Kings',
    tagline: 'Crushing pressure, midnight epiphanies, and outrageous court theater define the dynasty.',
    openingSaga: 'nd_warhorse_chancellor_1',
    favoredTriggers: ['shattered_throne', 'mystic_elixir', 'blood_nemesis_ambush'],
    favoredCategories: ['Madness & Satire', 'Wonder & Obsession', 'Strain & Solitude']
  }
]);

export function campaignDestinyFor(g, realm = g?.player) {
  const rs = g?.narrativeDrama?.realms?.[realm];
  if (rs?.destinyId) {
    const found = CAMPAIGN_DESTINIES.find(d => d.id === rs.destinyId);
    if (found) return found;
  }
  const seedBase = num(g?.campaignSeed ?? g?.seed ?? 1450);
  const idx = hash(`destiny:${seedBase}:${realm || 'realm'}`) % CAMPAIGN_DESTINIES.length;
  return CAMPAIGN_DESTINIES[idx];
}

export function dramaAudioCue(drama, choice = null) {
  const cat = String(drama?.category || '').toLowerCase();
  const trig = String(drama?.trigger || '').toLowerCase();
  const explicitOpen = drama?.audioCue || null;
  let openSfx = explicitOpen || 'parchment';
  let musicMood = 'peace';

  if (!explicitOpen) {
    if (/duel|steel|honor|trial|joust/.test(cat) || trig === 'commander_duel') openSfx = 'duel_clash';
    else if (/siege|war|coalition|mutiny|powder/.test(cat) || trig === 'war' || trig === 'coalition_encirclement') openSfx = 'siege_drums';
    else if (/credit|gold|trade|coin|mint|silk|fortune/.test(cat) || trig === 'creditor_showdown' || trig === 'ruined_patron_claimant') openSfx = 'coin_clink';
    else if (/coronation|bloodline|splendor|wonder|celebration|oaths/.test(cat) || trig === 'coronation_extortion' || trig === 'bloodline_forge') openSfx = 'coronation_fanfare';
    else if (/vengeance|secret|poison|intrigue|shadow|pestilence|madness|strain/.test(cat) || trig === 'blood_nemesis_ambush' || trig === 'shattered_throne') openSfx = 'court_whisper';
    else if (/battle|steppe|riders/.test(cat)) openSfx = 'war_horn';
  }

  if (/war|siege|steel|coalition/.test(cat) || trig === 'war') musicMood = 'war';
  else if (/secret|vengeance|poison|credit|pestilence|madness|betrayal/.test(cat)) musicMood = 'crisis';
  else if (/succession|bloodline|coronation/.test(cat)) musicMood = 'succession';

  let resolveSfx = choice?.audioCue || 'wax_seal';
  if (choice && !choice.audioCue) {
    if ((choice.stressDelta || 0) >= 18) resolveSfx = 'stress_crack';
    else if (choice.cost > 0 || (choice.effects?.gold || 0) >= 80) resolveSfx = 'coin_clink';
    else if ((choice.effects?.morale || 0) >= 10) resolveSfx = 'war_horn';
    else if (choice.bond === 'blood_nemesis' || (choice.tyranny || 0) >= 5) resolveSfx = 'siege_drums';
    else if ((choice.effects?.legitimacy || 0) >= 14 || (choice.effects?.prestige || 0) >= 20) resolveSfx = 'coronation_fanfare';
    else resolveSfx = 'wax_seal';
  }
  return { openSfx, resolveSfx, musicMood };
}

export function rulerOf(g, realm = g?.player) {
  const rid = g?.politics?.realms?.[realm]?.ruler;
  return rid ? g.politics?.people?.[rid] || null : null;
}

export function stressTierInfo(stressVal = 0) {
  const s = cap(Math.round(num(stressVal)), 0, 300);
  if (s >= 200) return { tier: 3, label: 'Shattered', tone: 'danger', pct: Math.round((s / 300) * 100), value: s };
  if (s >= 150) return { tier: 2, label: 'Crisis Threshold', tone: 'danger', pct: Math.round((s / 300) * 100), value: s };
  if (s >= 100) return { tier: 1, label: 'Strained', tone: 'warn', pct: Math.round((s / 300) * 100), value: s };
  if (s >= 50) return { tier: 0, label: 'Tense', tone: 'neutral', pct: Math.round((s / 300) * 100), value: s };
  return { tier: 0, label: 'Composed', tone: 'pos', pct: Math.round((s / 300) * 100), value: s };
}

export function evaluateChoicePersonality(ruler, choice) {
  const traits = new Set(ruler?.traits || []);
  const skills = ruler?.skills || {};
  const isSignature = Boolean(choice?.requiresTrait || choice?.requiresSkill);
  let unlocked = true;
  let unlockedBy = null;
  let lockedReason = null;

  if (choice?.requiresTrait) {
    const reqList = Array.isArray(choice.requiresTrait) ? choice.requiresTrait : [choice.requiresTrait];
    const hit = reqList.find(t => traits.has(t));
    if (hit) {
      unlockedBy = traitDefinition(hit).name;
    } else {
      unlocked = false;
      lockedReason = `Requires ${reqList.map(t => traitDefinition(t).name).join(' or ')}`;
    }
  }
  if (unlocked && choice?.requiresSkill) {
    const { skill, min } = choice.requiresSkill;
    const val = num(skills[skill]);
    if (val >= min) {
      unlockedBy = unlockedBy || `${skill.charAt(0).toUpperCase() + skill.slice(1)} ${val}`;
    } else {
      unlocked = false;
      lockedReason = `Requires ${skill.charAt(0).toUpperCase() + skill.slice(1)} ${min}+`;
    }
  }

  const alignedSet = new Set();
  const clashingSet = new Set();
  for (const ax of choice?.axes || []) {
    const rule = AXIS_TRAIT_RULES[ax];
    if (!rule) continue;
    for (const t of rule.aligns) if (traits.has(t)) alignedSet.add(t);
    for (const t of rule.clashes) if (traits.has(t)) clashingSet.add(t);
  }
  // If a trait appears in both, clash cancels alignment cleanly
  for (const t of [...alignedSet]) {
    if (clashingSet.has(t)) {
      alignedSet.delete(t);
      clashingSet.delete(t);
    }
  }

  const alignedTraits = [...alignedSet].map(t => traitDefinition(t).name);
  const clashingTraits = [...clashingSet].map(t => traitDefinition(t).name);

  let rawDelta = num(choice?.effects?.stress);
  rawDelta -= alignedTraits.length * 14;
  rawDelta += clashingTraits.length * 22;

  const mult = ruler ? traitModifiers(ruler).stressMult : 1;
  const stressDelta = rawDelta > 0 ? Math.round(rawDelta * mult) : Math.round(rawDelta);

  let resonanceTone = 'neutral';
  let resonanceSummary = 'Measured royal decree';
  if (stressDelta >= 12 && clashingTraits.length) {
    resonanceTone = 'clashing';
    resonanceSummary = `Against your nature (${clashingTraits.slice(0, 2).join(', ')}): +${stressDelta} Stress`;
  } else if (stressDelta <= -8 && alignedTraits.length) {
    resonanceTone = 'aligned';
    resonanceSummary = `True to your nature (${alignedTraits.slice(0, 2).join(', ')}): ${stressDelta} Stress`;
  } else if (stressDelta > 0) {
    resonanceTone = 'clashing';
    resonanceSummary = `Weighs on the crown: +${stressDelta} Stress`;
  } else if (stressDelta < 0) {
    resonanceTone = 'aligned';
    resonanceSummary = `Relieves sovereign strain: ${stressDelta} Stress`;
  }

  return {
    unlocked,
    lockedReason,
    isSignature,
    unlockedBy,
    alignedTraits,
    clashingTraits,
    stressDelta,
    resonanceTone,
    resonanceSummary
  };
}

export function initNarrativeDrama(g) {
  if (!g) return null;
  const s = (g.narrativeDrama ??= {
    version: 1,
    seed: ((g.seed || 1450) ^ 0x5f3759df) >>> 0,
    realms: {},
    lastTick: -1
  });
  s.realms ??= {};
  for (const r of Object.keys(g.politics?.realms || g.factions || {})) {
    if (r === 'independent') continue;
    const defaultDestiny = CAMPAIGN_DESTINIES[hash(`destiny:${num(g.campaignSeed ?? g.seed ?? 1450)}:${r}`) % CAMPAIGN_DESTINIES.length];
    const rs = (s.realms[r] ??= {
      destinyId: defaultDestiny.id,
      active: null,
      queued: null,
      echoes: [],
      chronicle: [],
      scars: [],
      playedArcs: {},
      memoryTags: {},
      epithets: {},
      lastTriggerTurn: -12,
      lastAudienceTurn: -12,
      resolvedCount: 0
    });
    rs.destinyId ??= defaultDestiny.id;
    rs.echoes ??= [];
    rs.chronicle ??= [];
    rs.scars ??= [];
    rs.playedArcs ??= {};
    rs.memoryTags ??= {};
    rs.epithets ??= {};
  }
  return s;
}

function realmDramaState(g, realm = g?.player) {
  const root = initNarrativeDrama(g);
  if (!root || !realm) return null;
  const defaultDestiny = CAMPAIGN_DESTINIES[hash(`destiny:${num(g.campaignSeed ?? g.seed ?? 1450)}:${realm}`) % CAMPAIGN_DESTINIES.length];
  const rs = (root.realms[realm] ??= {
    destinyId: defaultDestiny.id,
    active: null,
    queued: null,
    echoes: [],
    chronicle: [],
    scars: [],
    playedArcs: {},
    memoryTags: {},
    epithets: {},
    lastTriggerTurn: -12,
    lastAudienceTurn: -12,
    resolvedCount: 0
  });
  rs.destinyId ??= defaultDestiny.id;
  rs.scars ??= [];
  return rs;
}

export function sovereignEpithet(g, personId, realm = g?.player) {
  const rs = g?.narrativeDrama?.realms?.[realm];
  if (!rs || !personId) return null;
  if (rs.epithets?.[personId]) return rs.epithets[personId];
  const tags = rs.memoryTags?.[personId];
  if (!tags) return null;
  const sorted = Object.entries(tags).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!sorted.length || sorted[0][1] < 2) return null;
  const def = EPITHET_TABLE[sorted[0][0]];
  if (!def) return null;
  return { tag: sorted[0][0], title: def.title, desc: def.desc, count: sorted[0][1] };
}

function updateEpithet(rs, rulerId, tag) {
  if (!rs || !rulerId || !tag || !EPITHET_TABLE[tag]) return null;
  rs.memoryTags[rulerId] ??= {};
  rs.memoryTags[rulerId][tag] = (rs.memoryTags[rulerId][tag] || 0) + 1;
  const sorted = Object.entries(rs.memoryTags[rulerId]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (sorted.length && sorted[0][1] >= 2) {
    const def = EPITHET_TABLE[sorted[0][0]];
    if (def) {
      rs.epithets[rulerId] = { tag: sorted[0][0], title: def.title, desc: def.desc, count: sorted[0][1] };
    }
  }
  return rs.epithets[rulerId] || null;
}

// ============================================================================
// LIVE CROSS-SYSTEM CASTING (P0 + P1 + P2 LIVING CHARACTERS)
// ============================================================================
export function bindDramaCast(g, world, realm, sceneDef, priorCast = null) {
  const pol = g.politics?.realms?.[realm];
  const head = rulerOf(g, realm);
  const people = Object.values(g.politics?.people || {})
    .filter(p => p?.alive && p.realm === realm && p.id !== head?.id)
    .sort((a, b) => a.id.localeCompare(b.id));
  const adults = people.filter(p => (p.age || 0) >= 18);
  const pool = adults.length ? adults : people;

  const holdings = Object.entries(g.politics?.holdings || {})
    .filter(([pid, h]) => h.realm === realm && g.provinces?.[pid]?.owner === realm);
  const lordIds = new Set(holdings.filter(([, h]) => h.lord && h.lord !== head?.id).map(([, h]) => h.lord));
  const lords = pool.filter(p => lordIds.has(p.id));

  // Live P2 actors
  const cred = personalCreditorView(g, realm);
  const creditorChar = cred?.creditorId ? g.politics?.people?.[cred.creditorId] : null;
  const capStew = g.hometown?.realms?.[realm] ? capitalDistrictStewards(g, world, realm) : null;
  const siegeLoss = capStew?.uncompensatedLosses?.[0] || null;
  const siegeChar = siegeLoss?.patronId ? g.politics?.people?.[siegeLoss.patronId] : (capStew?.districts?.[0]?.patronId ? g.politics?.people?.[capStew.districts[0].patronId] : null);

  const armyViews = Object.values(g.armies || {})
    .filter(a => a && a.owner === realm)
    .map(a => commanderDevotionView(g, a.id))
    .sort((a, b) => (b.devotion || 0) - (a.devotion || 0) || a.armyId.localeCompare(b.armyId));
  const topArmy = armyViews[0] || null;
  const warlordChar = topArmy?.commanderId ? g.politics?.people?.[topArmy.commanderId] : null;

  const heirChar = (pol?.heir && g.politics?.people?.[pol.heir]?.alive) ? g.politics.people[pol.heir] : successionPreview(g, realm);
  const spouseChar = head?.spouse && g.politics?.people?.[head.spouse]?.alive ? g.politics.people[head.spouse] : null;

  const councilIds = Object.values(pol?.council || {}).filter(id => id && id !== head?.id && g.politics?.people?.[id]?.alive);
  const councillorChar = councilIds.length ? g.politics.people[councilIds[0]] : (lords[0] || pool[0] || null);
  const bishopId = g.living?.realms?.[realm]?.faithAdvisor || pol?.council?.scholar;
  const bishopChar = (bishopId && bishopId !== head?.id && g.politics?.people?.[bishopId]?.alive) ? g.politics.people[bishopId] : councillorChar;

  const bonds = head ? characterBonds(g, head.id) : [];
  const allyBond = bonds.find(b => b.kind === 'sworn_ally');
  const nemesisBond = bonds.find(b => b.kind === 'blood_nemesis');
  const allyChar = (allyBond && g.politics?.people?.[allyBond.otherId]) ||
    pool.slice().sort((a, b) => personalOpinion(g, b.id, head?.id) - personalOpinion(g, a.id, head?.id) || a.id.localeCompare(b.id))[0] || null;
  const rivalChar = (nemesisBond && g.politics?.people?.[nemesisBond.otherId]) ||
    pool.slice().sort((a, b) => personalOpinion(g, a.id, head?.id) - personalOpinion(g, b.id, head?.id) || a.id.localeCompare(b.id))[0] || null;

  // Pick primary confronting actor based on sceneDef.castMode
  let actor = priorCast?.actorId && g.politics?.people?.[priorCast.actorId]?.alive ? g.politics.people[priorCast.actorId] : null;
  let actorRole = priorCast?.actorRole || 'Court Magnate';
  const mode = sceneDef?.castMode || 'magnate';

  if (!actor) {
    if (mode === 'creditor' && creditorChar?.alive) { actor = creditorChar; actorRole = 'Lead Financier'; }
    else if (mode === 'siege_loser' && siegeChar?.alive) { actor = siegeChar; actorRole = siegeLoss ? `${siegeLoss.label} Patron` : 'Capital Patron'; }
    else if (mode === 'warlord' && warlordChar?.alive) { actor = warlordChar; actorRole = `Field Commander · ${topArmy.devotion} Devotion`; }
    else if (mode === 'heir' && heirChar?.alive) { actor = heirChar; actorRole = 'Royal Heir'; }
    else if (mode === 'spouse' && spouseChar?.alive) { actor = spouseChar; actorRole = 'Royal Consort'; }
    else if (mode === 'councillor' && councillorChar?.alive) { actor = councillorChar; actorRole = 'Privy Councillor'; }
    else if (mode === 'bishop' && bishopChar?.alive) { actor = bishopChar; actorRole = 'Faith Prelate'; }
    else if (mode === 'ally' && allyChar?.alive) { actor = allyChar; actorRole = allyBond ? 'Sworn Ally' : 'Trusted Companion'; }
    else if (mode === 'rival' && rivalChar?.alive) { actor = rivalChar; actorRole = nemesisBond ? 'Blood Nemesis' : 'Rival Magnate'; }
    else { actor = lords[0] || pool[0] || null; actorRole = lords[0] ? 'Powerful Magnate' : 'Court Notable'; }
  }

  // Pick secondary rival (distinct from actor)
  let rival = priorCast?.rivalId && g.politics?.people?.[priorCast.rivalId]?.alive && priorCast.rivalId !== actor?.id
    ? g.politics.people[priorCast.rivalId]
    : (rivalChar && rivalChar.id !== actor?.id ? rivalChar : pool.find(p => p.id !== actor?.id) || null);

  // Pick live foreign rival realm
  const threatView = diplomaticThreatView(g, realm);
  let foreignId = priorCast?.foreignRealmId && g.factions?.[priorCast.foreignRealmId] ? priorCast.foreignRealmId : null;
  if (!foreignId) {
    foreignId = threatView.members[0]?.id ||
      Object.keys(g.factions || {})
        .filter(id => id !== realm && id !== 'independent')
        .sort((a, b) => (g.factions[realm]?.relations?.[a] ?? 0) - (g.factions[realm]?.relations?.[b] ?? 0) || a.localeCompare(b))[0] || null;
  }
  const foreignName = foreignId ? (g.factions?.[foreignId]?.name || foreignId) : 'a rival court';

  // Pick province
  let provinceId = priorCast?.provinceId && g.provinces?.[priorCast.provinceId]?.owner === realm ? priorCast.provinceId : null;
  if (!provinceId && actor) {
    const hEntry = holdings.find(([, h]) => h.lord === actor.id);
    if (hEntry) provinceId = hEntry[0];
  }
  if (!provinceId) {
    provinceId = Object.keys(g.provinces || {}).filter(pid => g.provinces[pid].owner === realm).sort()[0] || null;
  }
  const provinceName = world?.provinces?.find(p => p.id === provinceId)?.name || provinceId || (g.factions?.[realm]?.name + ' Heartland');

  return {
    actorId: actor?.id || null,
    actorName: actor?.name || 'a senior courtier',
    actorHouse: actor?.house || 'the Court',
    actorRole,
    rivalId: rival?.id || null,
    rivalName: rival?.name || 'a rival magnate',
    rivalHouse: rival?.house || 'a rival house',
    heirId: heirChar?.id || null,
    heirName: heirChar?.name || 'your heir',
    spouseId: spouseChar?.id || null,
    spouseName: spouseChar?.name || 'your consort',
    creditorId: creditorChar?.id || actor?.id || null,
    creditorName: creditorChar?.name || actor?.name || 'the crown financier',
    debt: Math.round(cred?.owedDebt || 0),
    warlordId: warlordChar?.id || actor?.id || null,
    warlordName: warlordChar?.name || actor?.name || 'your lead marshal',
    warlordArmyId: topArmy?.armyId || null,
    devotion: Math.round(topArmy?.devotion ?? 45),
    provinceId,
    provinceName,
    foreignRealmId: foreignId,
    foreignRealmName: foreignName
  };
}

export function interpolateDramaText(template, g, realm, cast, priorChoiceLabel = '') {
  const head = rulerOf(g, realm);
  const f = g.factions?.[realm];
  const rs = g?.narrativeDrama?.realms?.[realm];
  const topScar = rs?.scars?.[0] || null;
  const scarMemory = topScar
    ? `${topScar.title} (${topScar.year})`
    : `the first coronation oaths of ${f?.name || realm}`;
  const tokens = {
    ruler: head?.name || 'Your Majesty',
    realm: f?.name || realm,
    year: String(g.year || 1450),
    actor: cast?.actorName || 'a senior lord',
    actorHouse: cast?.actorHouse || 'the Court',
    actorRole: cast?.actorRole || 'Court Figure',
    rival: cast?.rivalName || 'a rival lord',
    rivalHouse: cast?.rivalHouse || 'a rival house',
    heir: cast?.heirName || 'your heir',
    spouse: cast?.spouseName || 'your consort',
    creditor: cast?.creditorName || cast?.actorName || 'the lead financier',
    debt: String(cast?.debt || 0),
    warlord: cast?.warlordName || cast?.actorName || 'your marshal',
    devotion: String(cast?.devotion ?? 50),
    province: cast?.provinceName || 'the borderlands',
    foreignRealm: cast?.foreignRealmName || 'a neighboring power',
    priorChoice: priorChoiceLabel || 'your earlier decree',
    scarMemory
  };
  return String(template || '').replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) => tokens[k] ?? '');
}

// ============================================================================
// SCENE SELECTION (CAMPAIGN DESTINY + LIVE SYSTEMIC + REGIONAL SOUL + ZERO REPETITION)
// ============================================================================
export function pickNextDramaScene(g, world, realm = g?.player) {
  const rs = realmDramaState(g, realm);
  if (!rs) return null;
  const f = g.factions?.[realm];
  const head = rulerOf(g, realm);
  if (!f || !head?.alive) return null;

  const destiny = campaignDestinyFor(g, realm);
  const region = realmRegionKey(realm);
  if(rs.progress?.active){
    const stop=rs.progress.stops[rs.progress.currentStop];
    return composeEmergentDrama(g,world,realm,rs,{region,preferredArchetype:'royal_progress_waystation',provinceOverride:stop?.provinceId});
  }
  if(rs.pendingSuccessionSaga){
    rs.pendingSuccessionSaga=false;
    return composeEmergentDrama(g,world,realm,rs,{region,preferredArchetype:'dynastic_memory_echo'});
  }
  if(rs.resolvedCount>0&&rs.resolvedCount%4===0)return composeEmergentDrama(g,world,realm,rs,{region});
  const regionTrigger = `region_${region === 'eastAsia' ? 'east_asia' : region}`;

  const notRecent = arcId => (g.turn - (rs.playedArcs[arcId] ?? -999)) >= 30;
  const candidates = [];
  const pushIf = (id, weight) => {
    const def = NARRATIVE_SCENE_BY_ID[id];
    if (def && notRecent(def.arcId)) {
      const existing = candidates.find(c => c.def.id === id);
      if (existing) existing.weight = Math.max(existing.weight, weight);
      else candidates.push({ def, weight });
    }
  };

  // 1. Seeded Campaign-Unique Opening 3-Act Saga (NO two seeds open identically!)
  if (g.turn <= 6 && rs.resolvedCount === 0) {
    const openingPool = [
      destiny.openingSaga,
      'nd_coronation_1',
      'nd_coronation_extort_1',
      'nd_red_ford_1',
      'nd_ruined_patron_1',
      'nd_spice_armada_1',
      'nd_bloodline_1',
      'nd_iron_cradle_1',
      'nd_blood_brother_1'
    ].filter(id => NARRATIVE_SCENE_BY_ID[id] && !rs.playedArcs[NARRATIVE_SCENE_BY_ID[id].arcId]);
    if (openingPool.length) {
      const primary = NARRATIVE_SCENE_BY_ID[openingPool[0]];
      if (primary) return primary;
    }
  }

  // 2. Exact Live Systemic State Triggers (Ruined Patron + Credit + Claimant, Duels, Nemesis, Stress, Plague, Regency)
  const cred = personalCreditorView(g, realm);
  const capStew = g.hometown?.realms?.[realm] ? capitalDistrictStewards(g, world, realm) : null;
  const hasSiegeLoss = Boolean(capStew?.uncompensatedLosses?.length);
  const hasCreditCrisis = Boolean(cred?.creditFrozen || g.economy?.realms?.[realm]?.creditFrozen || (cred?.owedDebt || 0) >= 120);

  if (hasSiegeLoss && hasCreditCrisis) {
    pushIf('nd_ruined_patron_1', 136);
    pushIf('nd_sys_ruined_patron_quick', 114);
  }
  if (hasSiegeLoss) {
    pushIf('nd_ruined_patron_1', 116);
    pushIf('nd_siege_loser_1', 100);
  }
  if (hasCreditCrisis) {
    pushIf('nd_creditor_showdown_1', 112);
    pushIf('nd_creditor_1', 104);
    pushIf('nd_sys_creditor_dinner', 92);
  }

  const highDevArmy = Object.values(g.armies || {})
    .filter(a => a && a.owner === realm)
    .map(a => commanderDevotionView(g, a.id))
    .find(d => d.devotion >= 50 || d.loyaltyRisk !== 'Steady');
  if (highDevArmy) {
    pushIf('nd_red_ford_1', 102);
    pushIf('nd_warlord_1', 96);
    pushIf('nd_sys_duel_challenge', 86);
  }

  const stressVal = num(head.stress ?? head.civic?.stress * 3);
  if (stressVal >= 90) {
    pushIf('nd_warhorse_chancellor_1', 108);
    pushIf('nd_sleepless_1', 100);
    pushIf('nd_sys_mad_sleepless', 90);
  }

  const bonds = characterBonds(g, head.id);
  if (bonds.some(b => b.kind === 'blood_nemesis')) {
    pushIf('nd_nemesis_ambush_1', 110);
    pushIf('nd_sys_nemesis_poison', 94);
  }

  const hasEpidemic = Object.values(g.living?.epidemics || {}).some(e => e && e.active !== false);
  if (hasEpidemic) {
    pushIf('nd_plague_gates_1', 114);
  }

  if ((f.food ?? 200) < 90 || [10, 11, 0, 1].includes(g.month)) {
    pushIf('nd_sys_winter_famine', (f.food ?? 200) < 90 ? 104 : 62);
  }

  const threat = diplomaticThreatView(g, realm);
  if (threat.members.length || threat.threat >= 20) {
    pushIf('nd_coalition_1', 94);
    pushIf('nd_sys_coalition_encircle', 92);
    pushIf('nd_envoy_1', 86);
  }

  if ((f.stability ?? 75) < 58) pushIf('nd_midnight_council_1', 90);
  if ((g.feudal?.tyranny?.[realm] || 0) >= 6 || (rs.memoryTags?.[head.id]?.betrayal || 0) > 0) {
    pushIf('nd_ghost_oath_1', 88);
    pushIf('nd_sys_rebel_pardon', 84);
  }

  const pol = g.politics?.realms?.[realm];
  const heir = (pol?.heir && g.politics?.people?.[pol.heir]?.alive) ? g.politics.people[pol.heir] : successionPreview(g, realm);
  if (heir?.alive) {
    if ((heir.age || 20) < 16 || (f.legitimacy ?? 70) < 65) pushIf('nd_iron_cradle_1', 98);
    pushIf('nd_twin_midwife_1', 84);
    pushIf('nd_heir_shadow_1', 80);
    pushIf('nd_sys_regency_tutor', 64);
    pushIf('nd_os_heir_lesson', 55);
    pushIf('nd_os_heir_tournament', 52);
  }
  if (head.spouse && g.politics?.people?.[head.spouse]?.alive) {
    pushIf('nd_os_spouse_counsel', 60);
  }

  const inWar = Object.values(g.conflict?.wars || {}).some(w => w.status === 'active' && [w.attacker, w.defender].includes(realm));
  if (inWar) {
    pushIf('nd_siege_ransom_1', 96);
    pushIf('nd_mutiny_1', 88);
    pushIf('nd_sys_war_deserters', 78);
    pushIf('nd_sys_captured_standard', 76);
  }

  // 3. Full Catalog Pool + Campaign Destiny Boost + Regional Cultural Soul Boost
  const destinyTriggers = new Set(destiny.favoredTriggers || []);
  const destinyCats = new Set(destiny.favoredCategories || []);
  const applyDestinyAndRegionBonus = (def, baseWeight) => {
    let w = baseWeight;
    if (def.trigger === regionTrigger) w += 42;
    if (destinyTriggers.has(def.trigger)) w += 32;
    if (destinyCats.has(def.category)) w += 22;
    return w;
  };

  for (const s of ROOT_MULTI_ACT_SCENES) {
    if (s.trigger?.startsWith('region_') && s.trigger !== regionTrigger) continue;
    if (notRecent(s.arcId) && !candidates.some(c => c.def.id === s.id)) {
      candidates.push({ def: s, weight: applyDestinyAndRegionBonus(s, 52) });
    }
  }
  for (const s of REACTIVE_DILEMMA_SCENES) {
    if (s.trigger === 'has_heir' && !heir?.alive) continue;
    if (s.trigger === 'has_spouse' && !(head.spouse && g.politics?.people?.[head.spouse]?.alive)) continue;
    if (s.trigger?.startsWith('region_') && s.trigger !== regionTrigger) continue;
    if (notRecent(s.arcId) && !candidates.some(c => c.def.id === s.id)) {
      candidates.push({ def: s, weight: applyDestinyAndRegionBonus(s, 36) });
    }
  }

  if (!candidates.length) {
    const pool = [...ROOT_MULTI_ACT_SCENES, ...REACTIVE_DILEMMA_SCENES].filter(
      s => !s.trigger?.startsWith('region_') || s.trigger === regionTrigger
    );
    return pool[hash(`${g.campaignSeed ?? g.seed}:${realm}:${g.turn}:fallback`) % pool.length];
  }

  candidates.sort((a, b) => b.weight - a.weight || a.def.id.localeCompare(b.def.id));
  const topWeight = candidates[0].weight;
  const tier = candidates.filter(c => c.weight >= topWeight - 14);
  return tier[hash(`${g.campaignSeed ?? g.seed}:${realm}:${g.turn}:${rs.resolvedCount}`) % tier.length].def;
}

function buildActiveRecord(g, world, realm, def, opts = {}) {
  const cast = bindDramaCast(g, world, realm, def, opts.priorCast || null);
  if(def.provinceOverride && g.provinces?.[def.provinceOverride]?.owner===realm){
    cast.provinceId=def.provinceOverride;
    cast.provinceName=world?.provinces?.find(p=>p.id===cast.provinceId)?.name||cast.provinceId;
  }
  return {
    id: def.id,
    arcId: def.arcId,
    act: def.act,
    totalActs: def.totalActs,
    started: g.turn,
    availableAt: opts.availableAt ?? g.turn,
    expires: (opts.availableAt ?? g.turn) + 14,
    priorTitle: opts.priorTitle || null,
    priorChoiceLabel: opts.priorChoiceLabel || null,
    cast
  };
}

// ============================================================================
// PUBLIC READ MODEL & ACTIONS
// ============================================================================
export function currentNarrativeDrama(g, world = null, realm = g?.player) {
  const rs = realmDramaState(g, realm);
  if (!rs) return null;
  const active = rs.active;
  if (!active) return null;
  if (g.turn < (active.availableAt ?? active.started)) return null;
  if (g.turn >= active.expires) return null;

  const def = NARRATIVE_SCENE_BY_ID[active.id]||rs.emergentCache?.[active.id];
  if (!def) return null;
  const head = rulerOf(g, realm);
  const f = g.factions?.[realm];
  const cast = active.cast || bindDramaCast(g, world, realm, def);

  const evaluatedChoices = [];
  for (let i = 0; i < def.choices.length; i++) {
    const raw = def.choices[i];
    const evalRes = evaluateChoicePersonality(head, raw);
    // Signature choices only appear when unlocked by the ruler's actual traits/skills (CK3 style!)
    if (evalRes.isSignature && !evalRes.unlocked) continue;
    const cost = raw.cost || 0;
    const affordable = (f?.treasury ?? 0) >= cost;
    evaluatedChoices.push({
      index: i,
      id: raw.id,
      label: interpolateDramaText(raw.label, g, realm, cast, active.priorChoiceLabel),
      flavor: interpolateDramaText(raw.flavor, g, realm, cast, active.priorChoiceLabel),
      cost,
      affordable,
      ready: affordable,
      reason: affordable ? null : `Requires ${cost}g treasury`,
      effects: raw.effects || {},
      opinion: raw.opinion || 0,
      rivalOpinion: raw.rivalOpinion || 0,
      bond: raw.bond || null,
      grievance: raw.grievance || null,
      traitGain: raw.traitGain || null,
      hook: Boolean(raw.hook),
      tyranny: raw.tyranny || 0,
      devotion: raw.devotion || 0,
      hasEcho: Boolean(raw.echo),
      continuesArc: Boolean(raw.next),
      carvesScar: Boolean(raw.scar),
      audioCue: raw.audioCue || null,
      ...evalRes
    });
  }

  const actorObj = cast.actorId ? g.politics?.people?.[cast.actorId] : null;
  const actorOpinion = actorObj && head ? personalOpinion(g, actorObj.id, head.id) : 0;
  const audio = dramaAudioCue({ category: def.category, trigger: def.trigger, audioCue: def.audioCue });

  return {
    id: def.id,
    arcId: def.arcId,
    act: def.act,
    totalActs: def.totalActs,
    category: def.category,
    trigger: def.trigger,
    imgKey: def.imgKey || 'royal',
    audioCue: audio.openSfx,
    musicMood: audio.musicMood,
    started: active.started,
    expires: active.expires,
    monthsLeft: Math.max(0, active.expires - g.turn),
    title: interpolateDramaText(def.title, g, realm, cast, active.priorChoiceLabel),
    body: interpolateDramaText(def.body, g, realm, cast, active.priorChoiceLabel),
    priorTitle: active.priorTitle || null,
    priorChoiceLabel: active.priorChoiceLabel || null,
    cast,
    actorOpinion,
    rulerId: head?.id || null,
    rulerName: head?.name || 'Sovereign',
    rulerTraits: (head?.traits || []).map(t => traitDefinition(t).name),
    rulerStress: stressTierInfo(head?.stress ?? (head?.civic?.stress || 0) * 3),
    rulerEpithet: sovereignEpithet(g, head?.id, realm),
    destiny: campaignDestinyFor(g, realm),
    choices: evaluatedChoices
  };
}

export function conveneRoyalAudience(g, world = null, realm = g?.player) {
  const rs = realmDramaState(g, realm);
  if (!rs) return no('Court audience unavailable.');
  const head = rulerOf(g, realm);
  if (!head?.alive) return no('A living sovereign is required to convene court.');

  // If a drama is already active and ready, surface it immediately
  const existing = currentNarrativeDrama(g, world, realm);
  if (existing) {
    return ok(`Audience opened: ${existing.title}`, { drama: existing, opened: true });
  }

  // If Act II / III is queued and waiting, allow convening court immediately to bring the next Act forward!
  if (rs.active && g.turn < (rs.active.availableAt ?? rs.active.started)) {
    rs.active.availableAt = g.turn;
    rs.active.expires = g.turn + 14;
    const ready = currentNarrativeDrama(g, world, realm);
    return ok(`Continuing saga: ${ready?.title || 'Next Act'}`, { drama: ready, opened: true });
  }

  const cd = Math.max(0, (rs.lastAudienceTurn + 3) - g.turn);
  if (cd > 0 && rs.resolvedCount > 0) {
    return no(`The chancery needs ${cd} more month(s) to assemble new petitions.`);
  }

  const def = pickNextDramaScene(g, world, realm);
  if (!def) return no('No court matter currently requires your seal.');
  rs.active = buildActiveRecord(g, world, realm, def);
  rs.playedArcs[def.arcId] = g.turn;
  rs.lastAudienceTurn = g.turn;
  rs.lastTriggerTurn = g.turn;

  const drama = currentNarrativeDrama(g, world, realm);
  if (realm === g.player && g.log && drama) {
    g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: `ROYAL AUDIENCE: ${drama.title} (${drama.cast.actorName})` });
    g.log = g.log.slice(0, 45);
  }
  return ok(`Court convened: ${drama?.title || def.title}`, { drama, opened: true });
}

export function resolveNarrativeDrama(g, world, choiceIdOrIndex, realm = g?.player) {
  const rs = realmDramaState(g, realm);
  if (!rs?.active) return no('No active court drama to resolve.');
  const view = currentNarrativeDrama(g, world, realm);
  if (!view) return no('Court drama is not currently ready.');

  const choice = view.choices.find(c => c.id === choiceIdOrIndex || String(c.index) === String(choiceIdOrIndex));
  if (!choice) return no('Invalid drama choice.');
  const rawDef = NARRATIVE_SCENE_BY_ID[view.id]||rs.emergentCache?.[view.id];
  const rawChoice = rawDef?.choices?.[choice.index];
  if (!rawChoice) return no('Choice definition missing.');

  const f = g.factions?.[realm];
  const head = rulerOf(g, realm);
  if (!f || !head?.alive) return no('Realm or sovereign unavailable.');
  if (choice.cost > 0 && (f.treasury || 0) < choice.cost) {
    return no(`Requires ${choice.cost} gold in the treasury.`);
  }

  // 1. Spend gold cost
  if (choice.cost > 0) f.treasury -= choice.cost;

  // 2. Apply mechanical effects
  const ef = rawChoice.effects || {};
  if (ef.gold) f.treasury += ef.gold;
  if (ef.food) f.food = Math.max(0, (f.food || 0) + ef.food);
  if (ef.prestige) f.prestige = Math.max(0, (f.prestige || 0) + ef.prestige);
  if (ef.piety) f.piety = Math.max(0, (f.piety || 0) + ef.piety);
  if (ef.legitimacy) f.legitimacy = cap((f.legitimacy || 50) + ef.legitimacy, 0, 100);
  if (ef.stability) f.stability = cap((f.stability || 50) + ef.stability, 0, 100);
  if (ef.unrest) {
    for (const p of Object.values(g.provinces || {})) if (p.owner === realm) p.unrest = cap((p.unrest || 0) + ef.unrest, 0, 100);
  }
  if (ef.morale) {
    for (const a of Object.values(g.armies || {})) if (a.owner === realm) a.morale = cap((a.morale || 75) + ef.morale, 0, 100);
  }
  if (ef.research && g.identity?.realms?.[realm]?.research) {
    g.identity.realms[realm].research.progress += ef.research;
  }
  if (ef.trade && g.economy?.realms?.[realm]) {
    g.economy.realms[realm].tradeInfluence = (g.economy.realms[realm].tradeInfluence || 0) + ef.trade;
  }
  if (ef.securityMonths && g.intrigue?.security) {
    g.intrigue.security[realm] = { level: 2, until: Math.max(g.intrigue.security[realm]?.until || 0, g.turn + ef.securityMonths) };
  }
  if (ef.health && g.living?.health?.[head.id]) {
    g.living.health[head.id].severity = cap((g.living.health[head.id].severity || 0) + ef.health, 0, 100);
  }

  // 3. Apply CK3+ Personality Stress (triggers real Mental Breaks when crossing 100 / 150 / 200!)
  let stressRes = { stress: head.stress || 0, breakTriggered: null };
  if (choice.stressDelta !== 0) {
    stressRes = addStress(g, head.id, choice.stressDelta, `${view.title}: ${choice.label}`);
  }

  // 4. Cast consequences (opinion, bonds, grievances, hooks, tyranny, warlord devotion, trait evolution)
  const cast = view.cast;
  if (choice.opinion && cast.actorId && head.id !== cast.actorId && g.politics?.people?.[cast.actorId]?.alive) {
    changeOpinion(g, cast.actorId, head.id, choice.opinion);
  }
  if (choice.rivalOpinion && cast.rivalId && head.id !== cast.rivalId && g.politics?.people?.[cast.rivalId]?.alive) {
    changeOpinion(g, cast.rivalId, head.id, choice.rivalOpinion);
  }
  if (choice.bond && cast.actorId && head.id !== cast.actorId) {
    const targetForBond = (rawDef.castMode === 'rival' && choice.bond === 'blood_nemesis' && cast.rivalId) ? cast.rivalId : cast.actorId;
    if (targetForBond && targetForBond !== head.id) {
      recordStoryBond(g, head.id, targetForBond, choice.bond, `${view.title} (${g.year})`);
    }
  }
  if (rawChoice.grievance) {
    const gTarget = rawChoice.grievance.target === 'rival' ? cast.rivalId : cast.actorId;
    if (gTarget && gTarget !== head.id) {
      const rival=g.politics.people[gTarget];
      if(rival?.house&&rival.house!==head.house&&(rawChoice.grievance.severity||30)>=35)
        recordHouseFeud(g,rs,realm,{houseName:rival.house,rivalId:gTarget,rivalName:rival.name,reason:rawChoice.grievance.reason});
      recordGrievance(g, gTarget, head.id, rawChoice.grievance.reason, rawChoice.grievance.severity || 30);
    }
  }
  if (choice.hook && cast.actorId && g.politics?.people?.[cast.actorId]?.alive) {
    g.intrigue ??= { version: 1, next: 1, seed: 145063, plots: {}, secrets: {}, hooks: {}, security: {}, history: [], lastTick: -1 };
    g.intrigue.hooks ??= {};
    g.intrigue.hooks[`${realm}:${cast.actorId}`] = {
      realm, person: cast.actorId, kind: 'court_drama', strength: 2, tier: 'weak', expires: g.turn + 48
    };
  }
  if (choice.tyranny) {
    g.feudal ??= {};
    g.feudal.tyranny ??= {};
    g.feudal.tyranny[realm] = cap((g.feudal.tyranny[realm] || 0) + choice.tyranny, 0, 100);
  }
  if (choice.devotion && cast.warlordArmyId && g.military?.armies?.[cast.warlordArmyId]) {
    const am = g.military.armies[cast.warlordArmyId];
    am.devotion = cap((am.devotion ?? 30) + choice.devotion, 0, 100);
  }
  if (choice.traitGain) {
    head.traits ??= [];
    if (!head.traits.includes(choice.traitGain)) {
      evolveCharacterTraits(g, head, null);
      if (head.traits.length < 7 && !head.traits.includes(choice.traitGain)) {
        head.traits.push(choice.traitGain);
      }
    }
  }

  // 5. Chronicle Memory + Dynamic Epithet Forging
  const memSummary = interpolateDramaText(
    rawChoice.memoryText || `${view.title}: ${choice.label}`,
    g, realm, cast, view.priorChoiceLabel
  );
  recordChoiceMemory(g, realm, rawChoice.memoryTag || 'court_drama', cast.actorId, memSummary);
  let forgedEpithet = null;
  if (rawChoice.memoryTag) {
    forgedEpithet = updateEpithet(rs, head.id, rawChoice.memoryTag);
  }

  rs.chronicle.unshift({
    turn: g.turn,
    year: g.year || 1450,
    rulerId: head.id,
    rulerName: head.name,
    arcId: view.arcId,
    act: view.act,
    totalActs: view.totalActs,
    title: view.title,
    choiceLabel: choice.label,
    summary: memSummary,
    actorId: cast.actorId,
    actorName: cast.actorName,
    stressDelta: choice.stressDelta,
    resonanceTone: choice.resonanceTone,
    memoryTag: rawChoice.memoryTag || 'court',
    isSignature: choice.isSignature
  });
  rs.chronicle = rs.chronicle.slice(0, 40);
  rs.resolvedCount = (rs.resolvedCount || 0) + 1;

  // 5b. Carve Permanent Dynasty Scar / Legend (Inherited Across Generations!)
  let carvedScar = null;
  if (rawChoice.scar || (view.totalActs >= 3 && view.act === view.totalActs && !rawChoice.next)) {
    const rawScar = rawChoice.scar || {
      id: `scar_${view.arcId}_${choice.id}`,
      title: view.title,
      summary: memSummary,
      tone: (rawChoice.memoryTag === 'betrayal' || rawChoice.memoryTag === 'iron' || rawChoice.memoryTag === 'haunted') ? 'scar' : 'legend',
      inheritedNote: `Chroniclers of ${f.name} still remember ${head.name}'s ruling in ${g.year || 1450}.`
    };
    const scarObj = {
      id: rawScar.id,
      title: interpolateDramaText(rawScar.title, g, realm, cast, choice.label),
      summary: interpolateDramaText(rawScar.summary, g, realm, cast, choice.label),
      tone: rawScar.tone || 'legend',
      inheritedNote: interpolateDramaText(rawScar.inheritedNote || '', g, realm, cast, choice.label),
      year: g.year || 1450,
      turn: g.turn,
      rulerId: head.id,
      rulerName: head.name,
      actorName: cast.actorName,
      arcId: view.arcId
    };
    rs.scars ??= [];
    rs.scars = [scarObj, ...rs.scars.filter(s => s.id !== scarObj.id)].slice(0, 16);
    carvedScar = scarObj;
  }

  // 6. Schedule Old World-style Delayed Story Echo (if any)
  if (rawChoice.echo) {
    const ec = rawChoice.echo;
    rs.echoes.push({
      id: `echo_${view.id}_${g.turn}_${rs.echoes.length}`,
      dueTurn: g.turn + (ec.delay || 8),
      originYear: g.year || 1450,
      originTitle: view.title,
      title: interpolateDramaText(ec.title, g, realm, cast, choice.label),
      text: interpolateDramaText(ec.text, g, realm, cast, choice.label),
      kind: ec.kind || 'echo',
      effects: ec.effects || {},
      actorId: cast.actorId
    });
    rs.echoes = rs.echoes.slice(-12);
  }

  // 7. Advance Multi-Act Chain (Act I -> Act II -> Act III) with prior-choice memory
  let followDef = null;
  if(rawDef.isEmergent&&rs.progress?.active)advanceRoyalProgressOnResolve(g,rs,realm);
  if (rawChoice.next && NARRATIVE_SCENE_BY_ID[rawChoice.next]) {
    followDef = NARRATIVE_SCENE_BY_ID[rawChoice.next];
    rs.active = buildActiveRecord(g, world, realm, followDef, {
      availableAt: g.turn + 2,
      priorCast: cast,
      priorTitle: view.title,
      priorChoiceLabel: choice.label
    });
  } else {
    rs.active = null;
    rs.lastTriggerTurn = g.turn;
  }

  const audio = dramaAudioCue(view, choice);
  const stressNote = choice.stressDelta !== 0 ? ` (${choice.stressDelta > 0 ? '+' : ''}${choice.stressDelta} Stress)` : '';
  const msg = `${view.title}: ${choice.label}${stressNote}${followDef ? ` · Act ${followDef.act}/${followDef.totalActs} develops soon.` : ''}`;
  if (realm === g.player && g.log) {
    g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: msg });
    g.log = g.log.slice(0, 45);
  }

  return ok(msg, {
    stressDelta: choice.stressDelta,
    stress: stressRes.stress,
    breakTriggered: stressRes.breakTriggered,
    nextAct: followDef ? { id: followDef.id, act: followDef.act, totalActs: followDef.totalActs, dueTurn: g.turn + 2 } : null,
    epithet: forgedEpithet,
    scar: carvedScar,
    audioCue: audio.resolveSfx
  });
}

// ============================================================================
// MONTHLY TICK (DELAYED ECHOES + MULTI-ACT PROGRESSION + ORGANIC DRAMA)
// ============================================================================
export function tickNarrativeDrama(g, world = null) {
  const root = initNarrativeDrama(g);
  if (!root || root.lastTick === g.turn) return;
  root.lastTick = g.turn;

  const realm = g.player;
  if (!realm || !humanControlsRealm(g, realm)) return;
  const rs = realmDramaState(g, realm);
  const f = g.factions?.[realm];
  const head = rulerOf(g, realm);
  if (!rs || !f || !head?.alive) return;

  checkGenerationalAndEraTransitions(g,rs,realm,sovereignEpithet);
  // 1. Mature Delayed Story Echoes
  const remaining = [];
  for (const echo of rs.echoes || []) {
    if (g.turn >= echo.dueTurn) {
      const ef = echo.effects || {};
      if (ef.gold) f.treasury += ef.gold;
      if (ef.prestige) f.prestige = Math.max(0, (f.prestige || 0) + ef.prestige);
      if (ef.legitimacy) f.legitimacy = cap((f.legitimacy || 50) + ef.legitimacy, 0, 100);
      if (ef.stability) f.stability = cap((f.stability || 50) + ef.stability, 0, 100);
      if (ef.morale) {
        for (const a of Object.values(g.armies || {})) if (a.owner === realm) a.morale = cap((a.morale || 75) + ef.morale, 0, 100);
      }
      if (ef.trade && g.economy?.realms?.[realm]) {
        g.economy.realms[realm].tradeInfluence = (g.economy.realms[realm].tradeInfluence || 0) + ef.trade;
      }
      rs.chronicle.unshift({
        turn: g.turn,
        year: g.year || 1450,
        rulerId: head.id,
        rulerName: head.name,
        arcId: 'delayed_echo',
        act: 1,
        totalActs: 1,
        title: echo.title,
        choiceLabel: `Echo of ${echo.originYear}`,
        summary: echo.text,
        actorId: echo.actorId || null,
        actorName: echo.actorId ? (g.politics?.people?.[echo.actorId]?.name || '') : '',
        stressDelta: 0,
        resonanceTone: echo.kind === 'betrayal' ? 'clashing' : 'aligned',
        memoryTag: echo.kind || 'echo',
        isEcho: true
      });
      rs.chronicle = rs.chronicle.slice(0, 40);
      if (g.log) {
        g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: `STORY ECHO: ${echo.title} — ${echo.text}` });
        g.log = g.log.slice(0, 45);
      }
    } else {
      remaining.push(echo);
    }
  }
  rs.echoes = remaining;

  // 2. Expire stale unanswered scenes cleanly
  if (rs.active && g.turn >= rs.active.expires) {
    rs.active = null;
    rs.lastTriggerTurn = g.turn;
  }

  // 3. Organically fire a new reactive drama arc every 5 months when idle
  if (!rs.active && g.turn >= 2 && (g.turn - (rs.lastTriggerTurn ?? -12)) >= 5) {
    const def = pickNextDramaScene(g, world, realm);
    if (def) {
      rs.active = buildActiveRecord(g, world, realm, def);
      rs.playedArcs[def.arcId] = g.turn;
      rs.lastTriggerTurn = g.turn;
      const drama = currentNarrativeDrama(g, world, realm);
      if (drama && g.log) {
        g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: `COURT DRAMA: ${drama.title} (${drama.cast.actorName})` });
        g.log = g.log.slice(0, 45);
      }
    }
  }
}

export function narrativeDramaView(g, world = null, realm = g?.player) {
  const rs = realmDramaState(g, realm);
  const head = rulerOf(g, realm);
  const active = currentNarrativeDrama(g, world, realm);
  const queued = rs?.active && !active && g.turn < (rs.active.availableAt ?? rs.active.started)
    ? {
        id: rs.active.id,
        title: interpolateDramaText(NARRATIVE_SCENE_BY_ID[rs.active.id]?.title || 'Developing Chapter', g, realm, rs.active.cast, rs.active.priorChoiceLabel),
        act: rs.active.act,
        totalActs: rs.active.totalActs,
        monthsUntil: Math.max(1, (rs.active.availableAt ?? g.turn) - g.turn),
        priorChoiceLabel: rs.active.priorChoiceLabel
      }
    : null;
  const cd = rs ? Math.max(0, (rs.lastAudienceTurn + 3) - g.turn) : 0;
  const canConvene = Boolean(head?.alive && (active || queued || rs.resolvedCount === 0 || cd === 0));

  return {
    era:campaignEraFor(g,realm),tension:imperialTensionView(g,realm),
    generationRoman:romanNumeral(rs?.generation||1),uniqueExperiencedCount:Object.keys(rs?.playedArcs||{}).length,
    feuds:rs?.feuds||[],progress:rs?.progress,progressCooldown:Math.max(0,(rs?.lastProgressTurn??-24)+12-g.turn),
    progressModes:Object.values(ROYAL_PROGRESS_MODES).map(m=>({...m,ready:!rs?.active&&(rs?.lastProgressTurn??-24)+12<=g.turn&&g.factions[realm].treasury>=m.cost})),
    rulerId: head?.id || null,
    rulerName: head?.name || 'Sovereign',
    rulerTraits: (head?.traits || []).map(t => traitDefinition(t).name),
    stress: stressTierInfo(head?.stress ?? (head?.civic?.stress || 0) * 3),
    epithet: sovereignEpithet(g, head?.id, realm),
    destiny: campaignDestinyFor(g, realm),
    region: realmRegionKey(realm),
    scars: (rs?.scars || []).slice(0, 12),
    active,
    queued,
    echoes: (rs?.echoes || []).map(e => ({ ...e, monthsLeft: Math.max(0, e.dueTurn - g.turn) })),
    chronicle: (rs?.chronicle || []).slice(0, 16),
    resolvedCount: rs?.resolvedCount || 0,
    canConvene,
    audienceCooldown: active || queued || rs?.resolvedCount === 0 ? 0 : cd,
    catalogStats: {
      totalScenes: ALL_NARRATIVE_SCENES.length,
      multiActSagas: new Set(MULTI_ACT_SCENES.map(s => s.arcId)).size,
      multiActScenes: MULTI_ACT_SCENES.length,
      singleShotDilemmas: REACTIVE_DILEMMA_SCENES.length,
      totalChoices: ALL_NARRATIVE_SCENES.reduce((acc, s) => acc + s.choices.length, 0)
    }
  };
}
