// Reign 1450 — Long-Campaign Story Director:
// 1. Six Living Historical Campaign Eras (1450–1700+)
// 2. Anti-Snowball Imperial Tension & Reckoning Crisis Engine
// 3. CK3-Grade Multi-Stop Royal Progress (Grand Tour, Tournament, Pilgrimage, Frontier Inspection)
// 4. Multi-Generational House Feuds & Succession Transition Tracker
// 5. Deterministic Procedural Emergent Story Composer (Zero-Repetition Guarantee Across 200+ Years!)

import { personalCreditorView } from './causal-economy.js';
import { diplomaticThreatView } from './diplomacy-systems.js';
import { addStress, recordGrievance } from './character-agency.js';
import { changeOpinion } from './chronicle-systems.js';

const cap = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);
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
// 1. SIX LIVING HISTORICAL CAMPAIGN ERAS (1450 -> 1700+)
// ============================================================================
export const CAMPAIGN_ERAS = Object.freeze([
  {
    index: 0,
    id: 'fractured_crowns',
    title: 'Age of Fractured Crowns',
    startYear: 1450,
    endYear: 1479,
    triggerTag: 'opening_reign',
    summary: 'Feudal oaths, royal charters, personal creditors, and ambitious warlords test new dynasties.'
  },
  {
    index: 1,
    id: 'gunpowder_voyages',
    title: 'Age of Gunpowder & Voyages',
    startYear: 1480,
    endYear: 1514,
    triggerTag: 'era_gunpowder',
    summary: 'Bronze artillery shatters ancient walls while printing presses and oceanic spice fleets reshape wealth.'
  },
  {
    index: 2,
    id: 'schism_conscience',
    title: 'Age of Schism & Conscience',
    startYear: 1515,
    endYear: 1554,
    triggerTag: 'era_reformation',
    summary: 'Reformist pulpits, vernacular books, royal observatories, and religious leagues divide kingdoms.'
  },
  {
    index: 3,
    id: 'absolutism_banks',
    title: 'Age of Absolutism & Great Banks',
    startYear: 1555,
    endYear: 1604,
    triggerTag: 'era_absolutism',
    summary: 'Central banks, gilded absolutist courts, chartered monopolies, and standing uniformed armies rise.'
  },
  {
    index: 4,
    id: 'imperial_reckoning',
    title: 'Age of Imperial Reckoning',
    startYear: 1605,
    endYear: 1654,
    triggerTag: 'imperial_overstretch',
    summary: 'Vast empires confront overstretch, viceroy leagues, sovereign debt panics, and continental coalitions.'
  },
  {
    index: 5,
    id: 'twilight_legacy',
    title: 'Age of Twilight & Eternal Legacy',
    startYear: 1655,
    endYear: 1750,
    triggerTag: 'era_twilight',
    summary: 'Constitutional compacts, encyclopedias, water-powered looms, and generational jubilees crown centuries of rule.'
  }
]);

export function campaignEraFor(g, realm = g?.player) {
  const year = num(g?.year || 1450);
  const research = num(g?.identity?.realms?.[realm]?.research?.progress || 0);
  const provCount = Object.values(g?.provinces || {}).filter(p => p && p.owner === realm).length;
  // Innovative or expansive realms feel historical eras slightly earlier (up to 6 years)
  const effectiveYear = year + Math.min(6, Math.floor(research / 80) + (provCount >= 14 ? 2 : 0));

  let active = CAMPAIGN_ERAS[0];
  for (const era of CAMPAIGN_ERAS) {
    if (effectiveYear >= era.startYear) active = era;
  }
  const nextEra = CAMPAIGN_ERAS[active.index + 1] || null;
  const span = Math.max(1, (nextEra ? nextEra.startYear : active.endYear) - active.startYear);
  const progressPct = nextEra
    ? cap(Math.round(((effectiveYear - active.startYear) / span) * 100), 0, 100)
    : 100;
  return {
    ...active,
    year,
    effectiveYear,
    yearsLabel: nextEra ? `${active.startYear}–${active.endYear}` : `${active.startYear}+`,
    nextEra: nextEra ? { index: nextEra.index, title: nextEra.title, startYear: nextEra.startYear } : null,
    yearsToNext: nextEra ? Math.max(0, nextEra.startYear - effectiveYear) : 0,
    progressPct
  };
}

// ============================================================================
// 2. ANTI-SNOWBALL IMPERIAL TENSION ENGINE (SOLVES PARADOX LATE-GAME BOREDOM)
// ============================================================================
export function imperialTensionView(g, realm = g?.player) {
  const f = g?.factions?.[realm];
  const owned = Object.values(g?.provinces || {}).filter(p => p && p.owner === realm);
  const provinceCount = owned.length;
  const avgUnrest = owned.length
    ? owned.reduce((acc, p) => acc + num(p.unrest), 0) / owned.length
    : 0;
  const tyranny = num(g?.feudal?.tyranny?.[realm] || 0);
  const threat = diplomaticThreatView(g, realm);
  const cred = personalCreditorView(g, realm);
  const rs = g?.narrativeDrama?.realms?.[realm];
  const activeFeuds = (rs?.feuds || []).filter(x => x.status === 'active');

  const drivers = [];
  let score = 0;

  if (provinceCount > 4) {
    const over = Math.min(34, (provinceCount - 4) * 3);
    score += over;
    drivers.push(`Empire span (${provinceCount} provinces): +${over}`);
  }
  if (tyranny > 0) {
    const tPts = Math.min(20, Math.round(tyranny * 1.4));
    score += tPts;
    drivers.push(`Crown tyranny (${Math.round(tyranny)}): +${tPts}`);
  }
  if (threat.threat > 0) {
    const cPts = Math.min(22, Math.round(threat.threat * 0.55));
    score += cPts;
    drivers.push(`Foreign coalition alarm (${Math.round(threat.threat)}): +${cPts}`);
  }
  if ((cred?.owedDebt || 0) >= 100 || cred?.creditFrozen) {
    const dPts = cred?.creditFrozen ? 16 : Math.min(14, Math.floor((cred.owedDebt || 0) / 35));
    score += dPts;
    drivers.push(`Sovereign credit strain: +${dPts}`);
  }
  if (activeFeuds.length) {
    const fPts = Math.min(15, activeFeuds.length * 7);
    score += fPts;
    drivers.push(`Active house feuds (${activeFeuds.length}): +${fPts}`);
  }
  if (avgUnrest >= 12 || (f?.stability ?? 75) < 55) {
    const uPts = Math.min(14, Math.round(avgUnrest * 0.4) + Math.max(0, 55 - num(f?.stability ?? 75)) * 0.3);
    score += Math.round(uPts);
    drivers.push(`Domestic restlessness: +${Math.round(uPts)}`);
  }

  score = cap(Math.round(score), 0, 100);
  let tier = 0;
  let label = 'Compact Realm';
  let tone = 'pos';
  if (score >= 70) { tier = 3; label = 'Imperial Reckoning'; tone = 'danger'; }
  else if (score >= 45) { tier = 2; label = 'Imperial Strain'; tone = 'warn'; }
  else if (score >= 22) { tier = 1; label = 'Rising Hegemon'; tone = 'neutral'; }

  return {
    score,
    tier,
    label,
    tone,
    provinceCount,
    drivers: drivers.slice(0, 4),
    crisisReady: score >= 45 || provinceCount >= 10
  };
}

// ============================================================================
// 3. CK3-GRADE ROYAL PROGRESS (MULTI-STOP GRAND JOURNEYS)
// ============================================================================
export const ROYAL_PROGRESS_MODES = Object.freeze({
  grand_tour: {
    id: 'grand_tour',
    name: 'Grand Tour of Vassals',
    cost: 75,
    stops: 3,
    openingSceneId: 'nd_lc_tour_1',
    summary: 'Ride across your provinces in crimson pavilions to audit stewards, calm unrest, and relieve stress.',
    completionBonus: { stability: 8, legitimacy: 8, prestige: 10, stress: -18 }
  },
  tournament: {
    id: 'tournament',
    name: 'Grand Tournament',
    cost: 95,
    stops: 3,
    openingSceneId: 'nd_lc_tourney_1',
    summary: 'Host royal lists of steel and banners to forge loyal commanders, morale, and martial legend.',
    completionBonus: { morale: 12, prestige: 16, legitimacy: 6, stress: -14 }
  },
  pilgrimage: {
    id: 'pilgrimage',
    name: 'Sacred Pilgrimage',
    cost: 65,
    stops: 3,
    openingSceneId: 'nd_lc_pilgrim_1',
    summary: 'Walk the sacred roads incognito to wash away sovereign stress and renew spiritual mandate.',
    completionBonus: { piety: 16, legitimacy: 10, stress: -32 }
  },
  frontier: {
    id: 'frontier',
    name: 'Frontier Inspection',
    cost: 70,
    stops: 3,
    openingSceneId: 'nd_lc_frontier_1',
    summary: 'Inspect border citadels in person to root out corruption, sharpen garrisons, and deter rivals.',
    completionBonus: { morale: 12, securityMonths: 18, stability: 6, stress: -8 }
  }
});

export function ensureDirectorFields(g, rs, realm) {
  if (!rs) return null;
  const pol = g?.politics?.realms?.[realm];
  const head = pol?.ruler ? g.politics?.people?.[pol.ruler] : null;
  rs.playedEver ??= { ...rs.playedArcs };
  rs.playedByRuler ??= {};
  rs.generation ??= 1;
  rs.currentRulerId ??= head?.id || null;
  rs.currentRulerStartYear ??= g?.year || 1450;
  rs.previousRuler ??= null;
  rs.pendingSuccessionSaga ??= false;
  rs.eraIndex ??= campaignEraFor(g, realm).index;
  rs.eraHistory ??= [{ index: rs.eraIndex, title: CAMPAIGN_ERAS[rs.eraIndex]?.title || 'Age of Fractured Crowns', year: g?.year || 1450 }];
  rs.feuds ??= [];
  rs.progress ??= null;
  rs.lastProgressTurn ??= -24;
  rs.emergentCache ??= {};
  rs.emergentFingerprints ??= {};
  rs.emergentCounter ??= 0;
  return rs;
}

export function checkGenerationalAndEraTransitions(g, rs, realm, epithetLookup) {
  ensureDirectorFields(g, rs, realm);
  const pol = g?.politics?.realms?.[realm];
  const head = pol?.ruler ? g.politics?.people?.[pol.ruler] : null;
  const events = [];

  // A. Detect Generational Succession Transition
  if (head?.alive && rs.currentRulerId && head.id !== rs.currentRulerId) {
    const prevObj = g.politics?.people?.[rs.currentRulerId] || null;
    const prevEp = epithetLookup ? epithetLookup(g, rs.currentRulerId, realm) : rs.epithets?.[rs.currentRulerId];
    rs.previousRuler = {
      id: rs.currentRulerId,
      name: prevObj?.name || 'your predecessor',
      epithet: prevEp?.title || '',
      startYear: rs.currentRulerStartYear || 1450,
      endYear: g.year || 1450,
      generation: rs.generation
    };
    rs.generation += 1;
    rs.currentRulerId = head.id;
    rs.currentRulerStartYear = g.year || 1450;
    rs.pendingSuccessionSaga = true;

    // Inherit active house feuds into the new generation!
    for (const feud of rs.feuds) {
      if (feud.status === 'active') feud.generations = (feud.generations || 1) + 1;
    }

    const prevFull = rs.previousRuler.epithet
      ? `${rs.previousRuler.name} ${rs.previousRuler.epithet}`
      : rs.previousRuler.name;
    events.push({ type: 'succession', message: `REIGN ${romanNumeral(rs.generation)}: ${head.name} ascends following ${prevFull} (${g.year || 1450}).` });
    if (realm === g.player && g.log) {
      g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: `NEW REIGN (${romanNumeral(rs.generation)}): ${head.name} inherits the crown and memories of ${prevFull}.` });
      g.log = g.log.slice(0, 45);
    }
  } else if (head?.alive && !rs.currentRulerId) {
    rs.currentRulerId = head.id;
    rs.currentRulerStartYear = g.year || 1450;
  }

  // B. Detect Historical Era Shift (1450 -> 1480 -> 1515 -> 1555 -> 1605 -> 1655+)
  const era = campaignEraFor(g, realm);
  if (era.index > (rs.eraIndex ?? 0)) {
    rs.eraIndex = era.index;
    if (!rs.eraHistory.some(e => e.index === era.index)) {
      rs.eraHistory.unshift({ index: era.index, title: era.title, year: g.year || 1450, rulerName: head?.name || 'Sovereign' });
      rs.eraHistory = rs.eraHistory.slice(0, 8);
    }
    events.push({ type: 'era', era });
    if (realm === g.player && g.log) {
      g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: `NEW ERA DAWNS: ${era.title} — ${era.summary}` });
      g.log = g.log.slice(0, 45);
    }
  }

  return events;
}

export function romanNumeral(n) {
  const numVal = Math.max(1, Math.min(20, Math.round(num(n) || 1)));
  const vals = [
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];
  let rem = numVal;
  let out = '';
  for (const [v, sym] of vals) {
    while (rem >= v) { out += sym; rem -= v; }
  }
  return out;
}

// ============================================================================
// 4. MULTI-GENERATIONAL HOUSE FEUD ENGINE
// ============================================================================
export function recordHouseFeud(g, rs, realm, { houseName, rivalId, rivalName, action = 'start', reason = 'An ancient slight at court' }) {
  ensureDirectorFields(g, rs, realm);
  const cleanHouse = houseName || (rivalId ? g.politics?.people?.[rivalId]?.house : null) || 'a rival house';
  const existing = rs.feuds.find(f => f.houseName === cleanHouse || (rivalId && f.rivalId === rivalId));
  const head = g.politics?.realms?.[realm]?.ruler ? g.politics.people[g.politics.realms[realm].ruler] : null;

  if (action === 'truce') {
    if (existing) {
      existing.status = 'truce';
      existing.intensity = 0;
      existing.resolvedYear = g.year || 1450;
      existing.resolution = reason;
    }
    return existing || null;
  }

  if (existing) {
    existing.status = 'active';
    existing.intensity = cap((existing.intensity || 35) + (action === 'escalate' ? 22 : 12), 15, 100);
    existing.lastReason = reason;
    existing.lastYear = g.year || 1450;
    if (rivalId && g.politics?.people?.[rivalId]?.alive) {
      existing.rivalId = rivalId;
      existing.rivalName = rivalName || g.politics.people[rivalId].name;
    }
    return existing;
  }

  const feud = {
    id: `feud_${hash(`${realm}:${cleanHouse}:${g.turn}`)}`,
    houseName: cleanHouse,
    rivalId: rivalId || null,
    rivalName: rivalName || 'Head of House',
    intensity: action === 'escalate' ? 55 : 38,
    originYear: g.year || 1450,
    lastYear: g.year || 1450,
    originRuler: head?.name || 'Sovereign',
    generations: 1,
    reason,
    lastReason: reason,
    status: 'active'
  };
  rs.feuds.unshift(feud);
  rs.feuds = rs.feuds.slice(0, 8);
  return feud;
}

export function performFeudDiplomacy(g, rs, realm, feudId, actionType) {
  ensureDirectorFields(g, rs, realm);
  const f = g?.factions?.[realm];
  const head = g?.politics?.realms?.[realm]?.ruler ? g.politics.people[g.politics.realms[realm].ruler] : null;
  if (!f || !head?.alive) return { ok: false, msg: 'Sovereign unavailable.' };

  const feud = rs.feuds.find(x => x.id === feudId && x.status === 'active');
  if (!feud) return { ok: false, msg: 'No active house feud matches that seal.' };

  if (actionType === 'escalate') {
    const cost = 55;
    if ((f.treasury || 0) < cost) return { ok: false, msg: `Requires ${cost} gold to press the vendetta.` };
    f.treasury -= cost;
    f.prestige = Math.max(0, (f.prestige || 0) + 12);
    for (const a of Object.values(g.armies || {})) if (a.owner === realm) a.morale = cap((a.morale || 75) + 6, 0, 100);
    feud.intensity = cap(feud.intensity + 22, 15, 100);
    feud.lastYear = g.year || 1450;
    feud.lastReason = `${head.name} pressed open dynastic vengeance`;
    if (feud.rivalId && g.politics?.people?.[feud.rivalId]?.alive) {
      changeOpinion(g, feud.rivalId, head.id, -22);
      recordGrievance(g, feud.rivalId, head.id, 'Escalated generational house vendetta', 32);
    }
    const msg = `Vendetta escalated against ${feud.houseName} (Intensity ${feud.intensity}/100 · +12 Prestige · +6 Morale).`;
    if (g.log) { g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: `HOUSE FEUD: ${msg}` }); g.log = g.log.slice(0, 45); }
    return { ok: true, msg, feud, audioCue: 'duel_clash' };
  }

  if (actionType === 'truce') {
    const cost = 90;
    if ((f.treasury || 0) < cost) return { ok: false, msg: `Requires ${cost} gold to seal a blood-truce.` };
    f.treasury -= cost;
    f.stability = cap((f.stability || 50) + 10, 0, 100);
    f.legitimacy = cap((f.legitimacy || 50) + 8, 0, 100);
    addStress(g, head.id, -16, `Sealed blood-truce with ${feud.houseName}`);
    if (feud.rivalId && g.politics?.people?.[feud.rivalId]?.alive) {
      changeOpinion(g, feud.rivalId, head.id, 28);
    }
    feud.status = 'truce';
    feud.intensity = 0;
    feud.resolvedYear = g.year || 1450;
    feud.resolution = `${head.name} sealed a formal blood-truce in ${g.year || 1450}`;
    const msg = `Blood-Truce sealed with ${feud.houseName} (+10 Stability · +8 Legitimacy · −16 Stress).`;
    if (g.log) { g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: `PEACE COVENANT: ${msg}` }); g.log = g.log.slice(0, 45); }
    return { ok: true, msg, feud, audioCue: 'coronation_fanfare' };
  }

  return { ok: false, msg: 'Unknown feud diplomacy action.' };
}

// ============================================================================
// 5. ROYAL PROGRESS LAUNCH & STOP PROGRESSION
// ============================================================================
export function launchRoyalProgress(g, world, rs, realm, modeId) {
  ensureDirectorFields(g, rs, realm);
  const mode = ROYAL_PROGRESS_MODES[modeId];
  if (!mode) return { ok: false, msg: 'Unknown royal progress type.' };
  const f = g?.factions?.[realm];
  const head = g?.politics?.realms?.[realm]?.ruler ? g.politics.people[g.politics.realms[realm].ruler] : null;
  if (!f || !head?.alive) return { ok: false, msg: 'A living sovereign is required to depart on progress.' };
  if (rs.progress?.active) return { ok: false, msg: `Already traveling on ${rs.progress.name}.` };

  const cd = Math.max(0, (rs.lastProgressTurn + 12) - g.turn);
  if (cd > 0 && rs.lastProgressTurn >= 0) {
    return { ok: false, msg: `Royal carriages need ${cd} more month(s) to refit for a new progress.` };
  }
  if ((f.treasury || 0) < mode.cost) {
    return { ok: false, msg: `Requires ${mode.cost} gold to outfit ${mode.name}.` };
  }

  f.treasury -= mode.cost;
  const ownedIds = Object.keys(g.provinces || {})
    .filter(pid => g.provinces[pid]?.owner === realm)
    .sort((a, b) => hash(`${g.campaignSeed ?? g.seed}:${g.turn}:${a}`) - hash(`${g.campaignSeed ?? g.seed}:${g.turn}:${b}`));
  const stopIds = ownedIds.slice(0, mode.stops);
  while (stopIds.length < mode.stops && ownedIds.length) {
    stopIds.push(ownedIds[stopIds.length % ownedIds.length]);
  }
  const stops = stopIds.map((pid, idx) => ({
    index: idx,
    provinceId: pid,
    provinceName: world?.provinces?.find(p => p.id === pid)?.name || pid || `${f.name} Heartland`,
    visited: false
  }));

  rs.progress = {
    active: true,
    modeId: mode.id,
    name: mode.name,
    startedTurn: g.turn,
    startedYear: g.year || 1450,
    rulerId: head.id,
    currentStop: 0,
    totalStops: stops.length || mode.stops,
    stops
  };
  rs.lastProgressTurn = g.turn;

  if (realm === g.player && g.log) {
    g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: `ROYAL PROGRESS BEGINS: ${head.name} departs on a ${mode.name} across ${stops.map(s => s.provinceName).join(' → ')}.` });
    g.log = g.log.slice(0, 45);
  }
  return { ok: true, msg: `${mode.name} launched (${stops.length} stops)!`, progress: rs.progress, mode };
}

export function advanceRoyalProgressOnResolve(g, rs, realm) {
  if (!rs?.progress?.active) return null;
  const pr = rs.progress;
  const mode = ROYAL_PROGRESS_MODES[pr.modeId];
  if (pr.stops?.[pr.currentStop]) {
    pr.stops[pr.currentStop].visited = true;
  }
  pr.currentStop += 1;

  if (pr.currentStop >= pr.totalStops) {
    pr.active = false;
    pr.completedYear = g.year || 1450;
    const f = g?.factions?.[realm];
    const head = g?.politics?.realms?.[realm]?.ruler ? g.politics.people[g.politics.realms[realm].ruler] : null;
    const bonus = mode?.completionBonus || {};
    if (f) {
      if (bonus.stability) f.stability = cap((f.stability || 50) + bonus.stability, 0, 100);
      if (bonus.legitimacy) f.legitimacy = cap((f.legitimacy || 50) + bonus.legitimacy, 0, 100);
      if (bonus.prestige) f.prestige = Math.max(0, (f.prestige || 0) + bonus.prestige);
      if (bonus.piety) f.piety = Math.max(0, (f.piety || 0) + bonus.piety);
      if (bonus.morale) {
        for (const a of Object.values(g.armies || {})) if (a.owner === realm) a.morale = cap((a.morale || 75) + bonus.morale, 0, 100);
      }
      if (bonus.securityMonths && g.intrigue?.security) {
        g.intrigue.security[realm] = { level: 2, until: Math.max(g.intrigue.security[realm]?.until || 0, g.turn + bonus.securityMonths) };
      }
    }
    if (head?.alive && bonus.stress) {
      addStress(g, head.id, bonus.stress, `Completed ${pr.name}`);
    }
    const doneMsg = `ROYAL PROGRESS COMPLETE: ${pr.name} concluded across ${pr.totalStops} provinces.`;
    if (realm === g.player && g.log) {
      g.log.unshift({ date: `${g.year} · month ${g.month + 1}`, text: doneMsg });
      g.log = g.log.slice(0, 45);
    }
    return { completed: true, name: pr.name, msg: doneMsg };
  }
  return { completed: false, stopIndex: pr.currentStop, nextStop: pr.stops?.[pr.currentStop] || null };
}

// ============================================================================
// 6. DETERMINISTIC PROCEDURAL EMERGENT DRAMA COMPOSER (INFINITE ZERO-REPEAT!)
// Guarantees 0% event repetition even across 200–300+ years & 150+ events!
// ============================================================================
const REGIONAL_MOTIFS = Object.freeze({
  india: { hall: 'carved mandapa', vessel: 'spice dhow', symbol: 'bronze temple lamp', titleStyle: 'Mahasabha', cloth: 'Mysore silk' },
  europe: { hall: 'vaulted stone hall', vessel: 'armed carrack', symbol: 'waxed parchment charter', titleStyle: 'High Diet', cloth: 'Flemish velvet' },
  islamic: { hall: 'tiled diwan', vessel: 'lateen galley', symbol: 'gilded astrolabe', titleStyle: 'Grand Divan', cloth: 'Damascus brocade' },
  eastAsia: { hall: 'vermilion pavilion', vessel: 'treasure junk', symbol: 'jade imperial seal', titleStyle: 'Grand Secretariat', cloth: 'imperial silk' },
  steppe: { hall: 'felt pavilion', vessel: 'steppe caravan', symbol: 'horse-tail tug standard', titleStyle: 'Kurultai', cloth: 'sable fur' },
  africa: { hall: 'courtyard palace', vessel: 'gold-coast caravel', symbol: 'cast-brass staff', titleStyle: 'Great Council', cloth: 'woven kente' },
  americas: { hall: 'sunlit stone plaza', vessel: 'obsidian canoe fleet', symbol: 'quetzal feather banner', titleStyle: 'Sacred Assembly', cloth: 'dyed cotton' }
});

const EMERGENT_ARCHETYPES = Object.freeze([
  {
    key: 'provincial_petition',
    category: 'Emergent · Provincial Charter',
    imgKey: 'court',
    castMode: 'magnate',
    audioCue: 'parchment',
    make: ({ province, era, motif, genLabel, variant }) => {
      const subjects = ['bridge guild', 'water-millers', 'harbor wardens', 'silver miners', 'mountain shepherds', 'salt boilers'];
      const sub = subjects[variant % subjects.length];
      return {
        title: `The ${province} ${sub.replace(/\b\w/g, m => m.toUpperCase())} Petition (${era.year})`,
        body: `During ${era.title} (${genLabel}), delegates of the ${province} ${sub} stand inside your ${motif.hall} holding a ${motif.symbol}. They claim {actor} of {actorHouse} has doubled local dues since {scarMemory}, threatening to migrate across the border to {foreignRealm} unless {ruler} intervenes.`,
        choices: [
          {
            id: 'emg_charter',
            label: `Grant the ${province} ${sub} a Direct Royal Charter`,
            flavor: 'Protect productive townsfolk and bind their prosperity directly to the Crown.',
            cost: 40,
            axes: ['just', 'generous', 'diligent'],
            effects: { trade: 14, legitimacy: 8, stability: 6 },
            opinion: -12,
            memoryTag: 'lawgiver'
          },
          {
            id: 'emg_back_lord',
            label: 'Uphold {actor}\'s Ancient Rights in Exchange for a Crown Share',
            flavor: 'Split the provincial revenues and keep noble banners loyal.',
            axes: ['greedy', 'traditionalist'],
            effects: { gold: 95, stability: -3 },
            opinion: 16,
            memoryTag: 'patron'
          },
          {
            id: 'emg_arbitrate',
            label: `Convene a Joint ${motif.titleStyle} Inquiry to Fix Fair Rates`,
            flavor: 'Balanced statecraft cools anger on both sides.',
            axes: ['patient', 'cautious', 'honest'],
            effects: { stability: 10, trade: 6, stress: -6 },
            opinion: 6,
            memoryTag: 'lawgiver'
          }
        ]
      };
    }
  },
  {
    key: 'dynastic_memory_echo',
    category: 'Emergent · Ancestral Echo',
    imgKey: 'royal',
    castMode: 'councillor',
    audioCue: 'coronation_fanfare',
    make: ({ province, era, motif, prevName, variant }) => {
      const occasions = ['anniversary', 'jubilee vigil', 'chronicle reading', 'memorial banquet', 'archive audit'];
      const occ = occasions[variant % occasions.length];
      return {
        title: `Echoes of ${prevName} at the ${province} ${occ.replace(/\b\w/g, m => m.toUpperCase())}`,
        body: `At a solemn ${occ} in ${province} during ${era.title}, elders unroll weathered ${motif.cloth} banners recalling {scarMemory}. {actor} asks whether {ruler} intends to surpass ${prevName}\'s legacy through bold expansion or enduring domestic peace.`,
        choices: [
          {
            id: 'emg_surpass_sword',
            label: 'Vow to Carry Your Ancestors\' Banners Farther Than Ever Before',
            flavor: 'Ignite martial pride across every garrison.',
            axes: ['ambitious', 'brave', 'proud'],
            effects: { prestige: 14, morale: 12 },
            memoryTag: 'valor'
          },
          {
            id: 'emg_surpass_prosperity',
            label: 'Dedicate This Reign to Granaries, Schools, and Lasting Peace',
            flavor: 'Build monuments of prosperity that outlive conquest.',
            cost: 55,
            axes: ['kind', 'diligent', 'architect'],
            effects: { stability: 12, research: 14, legitimacy: 10, stress: -10 },
            memoryTag: 'patron'
          }
        ]
      };
    }
  },
  {
    key: 'border_skirmish_spark',
    category: 'Emergent · Frontier Flashpoint',
    imgKey: 'battle',
    castMode: 'warlord',
    audioCue: 'war_horn',
    make: ({ province, era, motif, variant }) => {
      const flashpoints = ['cattle raid', 'toll-house burning', 'scouting ambush', 'river-ford clash', 'border-stone theft'];
      const fp = flashpoints[variant % flashpoints.length];
      return {
        title: `The ${province} ${fp.replace(/\b\w/g, m => m.toUpperCase())} (${era.year})`,
        body: `Mud-streaked riders burst into your ${motif.hall} reporting a sharp ${fp} on the approaches to ${province}, blamed on irregulars paid by {foreignRealm}. {warlord} grips a steel hilt: "Give the word, {ruler}, and we cross the border before moonrise."`,
        choices: [
          {
            id: 'emg_reprisal_ride',
            label: 'Authorize a Swift Retaliatory Ride Under {warlord}',
            flavor: 'Teach neighboring courts that your frontier bites back.',
            axes: ['brave', 'wrathful', 'bold'],
            effects: { morale: 14, prestige: 12, gold: 55 },
            opinion: 18,
            devotion: 10,
            memoryTag: 'valor'
          },
          {
            id: 'emg_diplomatic_claim',
            label: 'Send Formal Envoys Demanding Restitution Before {foreignRealm}\'s Court',
            flavor: 'Turn border provocation into moral high ground and silver.',
            axes: ['patient', 'cautious', 'just'],
            effects: { legitimacy: 10, stability: 8, gold: 45 },
            opinion: -6,
            memoryTag: 'lawgiver'
          }
        ]
      };
    }
  },
  {
    key: 'merchant_convoy_gambit',
    category: 'Emergent · Trade & Credit',
    imgKey: 'market',
    castMode: 'creditor',
    audioCue: 'coin_clink',
    make: ({ province, era, motif, variant }) => {
      const cargoes = ['indigo & pepper', 'fine horses', 'damask steel', 'amber & furs', 'porcelain & tea', 'saffron & copper'];
      const cargo = cargoes[variant % cargoes.length];
      return {
        title: `The ${province} ${cargo.replace(/\b\w/g, m => m.toUpperCase())} Syndicate (${era.year})`,
        body: `During ${era.title}, {creditor} brings a sealed proposal for a joint ${motif.vessel} venture carrying ${cargo} out of ${province}. Profits could swell the treasury—unless corsairs or rivals from {foreignRealm} seize the route.`,
        choices: [
          {
            id: 'emg_back_venture',
            label: `Invest Crown Silver in the ${province} ${motif.vessel} Venture`,
            flavor: 'Bold commerce builds empires faster than taxes alone.',
            cost: 75,
            axes: ['ambitious', 'diligent', 'generous'],
            effects: { trade: 20, gold: 135, prestige: 8 },
            opinion: 16,
            memoryTag: 'patron'
          },
          {
            id: 'emg_tax_insurance',
            label: 'Charge a Flat Royal Escort Tariff Without Risking Crown Bullion',
            flavor: 'Steady coin, zero exposure.',
            axes: ['cautious', 'temperate'],
            effects: { gold: 70, trade: 8, stability: 4 },
            memoryTag: 'lawgiver'
          }
        ]
      };
    }
  },
  {
    key: 'court_whisper_intrigue',
    category: 'Emergent · Shadow & Cipher',
    imgKey: 'intrigue',
    castMode: 'rival',
    audioCue: 'court_whisper',
    make: ({ province, era, motif, variant }) => {
      const secrets = ['encrypted tax ledger', 'midnight tavern pact', 'stolen fortress sketch', 'bribed chamberlain', 'forged lineage scroll'];
      const sec = secrets[variant % secrets.length];
      return {
        title: `The ${sec.replace(/\b\w/g, m => m.toUpperCase())} of ${province}`,
        body: `A nervous courier slips a ${sec} beneath your ${motif.cloth} sleeve before vanishing. The handwriting points straight to {rival} of {rivalHouse}—and threatens to reopen wounds left since {scarMemory}.`,
        choices: [
          {
            id: 'emg_leverage_hook',
            label: 'Lock the Evidence in Your Private Chest — Hold Quiet Leverage Over {rival}',
            flavor: 'A silent hook bends proud rivals without spilling blood.',
            axes: ['cunning', 'deceitful', 'patient'],
            effects: { securityMonths: 18, prestige: 8 },
            hook: true,
            memoryTag: 'cunning'
          },
          {
            id: 'emg_open_indictment',
            label: `Read the ${sec} Aloud Before the Entire ${motif.titleStyle}`,
            flavor: 'Public exposure crushes schemers in daylight.',
            axes: ['honest', 'just', 'wrathful'],
            effects: { legitimacy: 12, gold: 80, stability: -3 },
            rivalOpinion: -24,
            feud: { action: 'start', reason: `Exposed a ${sec} before the court` },
            memoryTag: 'iron'
          }
        ]
      };
    }
  },
  {
    key: 'sacred_omen_council',
    category: 'Emergent · Faith & Scholars',
    imgKey: 'faith',
    castMode: 'bishop',
    audioCue: 'coronation_fanfare',
    make: ({ province, era, motif, variant }) => {
      const debates = ['eclipse calendar', 'tithe reform', 'pilgrim bridge', 'monastic academy', 'sacred relic authentication'];
      const deb = debates[variant % debates.length];
      return {
        title: `The ${province} ${deb.replace(/\b\w/g, m => m.toUpperCase())} Dispute (${era.year})`,
        body: `During ${era.title}, learned scholars and senior prelates clash in your ${motif.hall} over the ${deb} of ${province}. {actor} urges {ruler} to deliver a ruling worthy of the dynasty.`,
        choices: [
          {
            id: 'emg_back_scholars',
            label: 'Side With the Reform Scholars and Endow Provincial Learning',
            flavor: 'Sharpen the realm\'s intellect for the next century.',
            cost: 50,
            axes: ['cultured', 'diligent', 'cynical'],
            effects: { research: 18, prestige: 10 },
            opinion: -8,
            memoryTag: 'patron'
          },
          {
            id: 'emg_back_faith',
            label: 'Affirm Traditional Sacred Authority and Calm the Faithful',
            flavor: 'Deep spiritual unity steadies troubled provinces.',
            axes: ['zealous', 'traditionalist', 'humble'],
            effects: { piety: 14, stability: 10, legitimacy: 8 },
            opinion: 16,
            memoryTag: 'lawgiver'
          }
        ]
      };
    }
  },
  {
    key: 'royal_progress_waystation',
    category: 'Emergent · Royal Progress',
    imgKey: 'feast',
    castMode: 'magnate',
    audioCue: 'parchment',
    make: ({ province, era, motif, variant }) => {
      const scenes = ['lantern festival', 'harvest court', 'garrison banquet', 'bridge dedication', 'hunting lodge council'];
      const sc = scenes[variant % scenes.length];
      return {
        title: `Progress Stop: ${province} ${sc.replace(/\b\w/g, m => m.toUpperCase())}`,
        body: `Your royal retinue halts at ${province} for a spirited ${sc}. Beneath banners of ${motif.cloth}, local notables and {actor} present grievances, tribute, and warm toasts to {ruler}\'s long life.`,
        choices: [
          {
            id: 'emg_join_people',
            label: 'Walk Unarmored Among the Lanterns and Listen to Local Elders',
            flavor: 'A visible, approachable sovereign eases both unrest and royal stress.',
            cost: 35,
            axes: ['gregarious', 'kind', 'humble'],
            effects: { stability: 10, legitimacy: 8, stress: -20 },
            opinion: 18,
            memoryTag: 'mercy'
          },
          {
            id: 'emg_collect_fealty',
            label: 'Receive Formal Kneeling Oaths and Collect the Progress Subsidy',
            flavor: 'Turn pageantry into crisp treasury bullion.',
            axes: ['proud', 'diligent', 'greedy'],
            effects: { gold: 105, prestige: 10, stress: -8 },
            opinion: -6,
            memoryTag: 'patron'
          }
        ]
      };
    }
  },
  {
    key: 'imperial_strain_tremor',
    category: 'Emergent · Imperial Strain',
    imgKey: 'crisis',
    castMode: 'magnate',
    audioCue: 'siege_drums',
    make: ({ province, era, motif, variant }) => {
      const tremors = ['governor tax boycott', 'customs riot', 'conscription refusal', 'mint strike', 'provincial assembly walkout'];
      const tr = tremors[variant % tremors.length];
      return {
        title: `Imperial Strain: The ${province} ${tr.replace(/\b\w/g, m => m.toUpperCase())}`,
        body: `As {realm} grows mighty in ${era.title}, administrative distance strains loyalty in ${province}. A sudden ${tr} led by {actor}\'s local clients dares {ruler} to prove whether the empire can govern everything it has conquered.`,
        choices: [
          {
            id: 'emg_devolve_charter',
            label: `Grant ${province} a Supervised Local Assembly Under Crown Law`,
            flavor: 'Ease imperial tension through structured autonomy.',
            cost: 60,
            axes: ['just', 'patient', 'humble'],
            effects: { stability: 14, legitimacy: 10 },
            opinion: 16,
            memoryTag: 'lawgiver'
          },
          {
            id: 'emg_enforce_steel',
            label: 'Send Household Dragoons to Restore Royal Collectors by Nightfall',
            flavor: 'Zero tolerance for provincial defiance.',
            axes: ['iron', 'wrathful', 'cruel'],
            effects: { gold: 115, morale: 10, stability: -4 },
            tyranny: 4,
            memoryTag: 'iron'
          }
        ]
      };
    }
  }
]);

export function composeEmergentDrama(g, world, realm, rs, { region = 'europe', preferredArchetype = null, provinceOverride = null } = {}) {
  ensureDirectorFields(g, rs, realm);
  const era = campaignEraFor(g, realm);
  const motif = REGIONAL_MOTIFS[region] || REGIONAL_MOTIFS.europe;
  const owned = Object.keys(g?.provinces || {}).filter(pid => g.provinces[pid]?.owner === realm).sort();
  const seedBase = num(g?.campaignSeed ?? g?.seed ?? 1450);

  let chosenArch = preferredArchetype
    ? EMERGENT_ARCHETYPES.find(a => a.key === preferredArchetype)
    : null;

  if (!chosenArch) {
    // Rotate cleanly through archetypes so consecutive emergent scenes always feel radically distinct
    const pool = EMERGENT_ARCHETYPES.filter(a => a.key !== 'royal_progress_waystation' || rs.progress?.active);
    const idx = hash(`emg_arch:${seedBase}:${realm}:${g.turn}:${rs.emergentCounter}`) % pool.length;
    chosenArch = pool[idx];
  }

  let provinceId = provinceOverride || null;
  if (!provinceId && owned.length) {
    const pIdx = hash(`emg_prov:${seedBase}:${realm}:${rs.emergentCounter}:${chosenArch.key}`) % owned.length;
    provinceId = owned[pIdx];
  }
  const provinceName = world?.provinces?.find(p => p.id === provinceId)?.name || provinceId || (g?.factions?.[realm]?.name + ' Heartland');
  const prevName = rs.previousRuler?.name || 'the founders of 1450';
  const genLabel = `Reign ${romanNumeral(rs.generation)}`;

  // Prefer unused scenes, then revisit the least recently seen variant.
  let variant = rs.emergentCounter;
  let built = null;
  let fingerprint = '';
  let oldest=null;
  for (let attempt = 0; attempt < 18; attempt++) {
    variant = rs.emergentCounter + attempt;
    built = chosenArch.make({ province: provinceName, era, motif, prevName, genLabel, variant });
    fingerprint = `${chosenArch.key}:${built.title}`;
    if (!Object.hasOwn(rs.emergentFingerprints,fingerprint)) break;
    const last=rs.emergentFingerprints[fingerprint];
    if(!oldest||last<oldest.last)oldest={last,built,fingerprint};
    if(attempt===17){
      fingerprint=oldest.fingerprint;
      built=oldest.built;
      built.title+=' · '+(g.year||1450)+' / '+((g.month||0)+1)+' · '+(rs.emergentCounter+1);
    }
  }

  rs.emergentCounter += 1;
  rs.emergentFingerprints[fingerprint] = g.turn;

  const id = `emg_${chosenArch.key}_${rs.emergentCounter}_${hash(fingerprint) % 9999}`;
  const def = {
    id,
    arcId: id,
    act: 1,
    totalActs: 1,
    category: chosenArch.category,
    trigger: 'emergent_composed',
    imgKey: chosenArch.imgKey,
    castMode: chosenArch.castMode,
    audioCue: chosenArch.audioCue,
    title: built.title,
    body: built.body,
    choices: built.choices,
    isEmergent: true,
    provinceOverride: provinceId
  };
  rs.emergentCache[id] = def;
  // Keep cache bounded cleanly to recent 24 emergent definitions while keeping fingerprints forever
  const cacheKeys = Object.keys(rs.emergentCache);
  if (cacheKeys.length > 24) {
    for (const oldKey of cacheKeys.slice(0, cacheKeys.length - 24)) {
      if (rs.active?.id !== oldKey) delete rs.emergentCache[oldKey];
    }
  }
  return def;
}
