import {developProvince,recruitmentQuote,raiseRealmLevy} from './simulation.js';
// Reign 1450 — 10/10 Ruthless Real-Ruler Rival AI & Anti-Snowball Hegemon Engine
// Solves late-game grand strategy snowballing: rivals form 2-hop Anti-Hegemon Coalitions,
// launch coordinated multi-front punitive wars, bankroll your rebellious vassals & enemies,
// betray uneasy alliances via Realpolitik, and exploit wars/successions like real monarchs.
// 100% deterministic (zero Math.random), zero DOM dependencies, fully serializable.

import { humanControlsRealm } from './player-career.js';
import { controller, declareCasusBelliWar, availableCasusBelli } from './campaign-war.js';
import {
  initDiplomacy,
  diplomaticThreat,
  addDiplomaticThreat,
  coalitionAgainst,
  joinCoalition,
  leaveCoalition,
  nonAggression,
  hasHostageBar,
  triggerDefensiveCallToArms
} from './diplomacy-systems.js';
import { hasTruce, initConflict } from './political-conflict.js';
import { campaignArmyPower } from './border-battle.js';
import { armyReadiness, syncRegiments } from './military-systems.js';
import { embarked } from './naval-systems.js';
import { addStress } from './character-agency.js';

const cap = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);
const pair = (a, b) => [a, b].sort().join('|');
const troops = a => Math.max(0, num(a?.infantry) + num(a?.archers) + num(a?.cavalry));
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

export const AI_DIFFICULTY_PROFILES = Object.freeze({
  peaceful: {
    id: 'peaceful',
    label: 'Peaceful',
    shortDesc: 'No AI invasions or covert attacks against your realm.',
    aggressionMult: 0,
    maxInvasionsBase: 0,
    coalitionThreshold: 999,
    covertCadence: 999,
    vultureBonus: 0,
    rivalScaleBonus: 0,
    warCooldown: 999
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    shortDesc: 'Character-driven rivals who awaken if you grow into a Superpower.',
    aggressionMult: 1.0,
    maxInvasionsBase: 1,
    coalitionThreshold: 28,
    covertCadence: 9,
    vultureBonus: 10,
    rivalScaleBonus: 0.12,
    warCooldown: 16
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    shortDesc: 'Competitive rivals, multi-front coalitions, and active covert subversion.',
    aggressionMult: 1.25,
    maxInvasionsBase: 2,
    coalitionThreshold: 20,
    covertCadence: 6,
    vultureBonus: 20,
    rivalScaleBonus: 0.28,
    warCooldown: 10
  },
  ruthless: {
    id: 'ruthless',
    label: 'Ruthless (10/10)',
    shortDesc: 'Real-ruler hostility: synchronized coalition wars, fifth-column rebel funding, betrayals, and multi-front dogpiles.',
    aggressionMult: 1.55,
    maxInvasionsBase: 3,
    coalitionThreshold: 14,
    covertCadence: 4,
    vultureBonus: 32,
    rivalScaleBonus: 0.50,
    warCooldown: 6
  }
});

export function aiDifficultyProfile(g) {
  const id = g?.kingdom?.difficulty || 'normal';
  return AI_DIFFICULTY_PROFILES[id] || AI_DIFFICULTY_PROFILES.normal;
}

export function isHostileDifficulty(g) {
  const id = g?.kingdom?.difficulty || 'normal';
  return id === 'hard' || id === 'ruthless';
}

export function isRuthlessDifficulty(g) {
  return (g?.kingdom?.difficulty || 'normal') === 'ruthless';
}

export function initHegemonAI(g) {
  if (!g || typeof g !== 'object') return null;
  const h = (g.hegemonAI ??= {
    version: 1,
    lastTick: -1,
    lastCovertTurn: -12,
    lastPunitiveWarTurn: -24,
    lastSubsidyTurn: -12,
    lastBetrayalTurn: -24,
    counterIntelUntil: -1,
    garrisonMobilizedUntil: -1,
    divideCooldown: {},
    operationsLog: [],
    punitiveWarsCount: 0,
    subversionCount: 0,
    subsidyCount: 0,
    betrayalCount: 0
  });
  h.divideCooldown ??= {};
  h.operationsLog ??= [];
  return h;
}

function logIntel(g, entry) {
  const h = initHegemonAI(g);
  if (!h) return;
  h.operationsLog.unshift({
    turn: g.turn || 0,
    year: g.year || 1450,
    ...entry
  });
  h.operationsLog = h.operationsLog.slice(0, 30);
  if (Array.isArray(g.log) && entry.headline) {
    g.log.unshift({ date: `${g.year || 1450} · month ${(g.month || 0) + 1}`, text: entry.headline });
    g.log = g.log.slice(0, 45);
  }
}

function realmOwnedProvinces(g, realm) {
  return Object.values(g?.provinces || {}).filter(p => p && p.owner === realm && controller(g, p.id) === realm);
}

function realmArmyPower(g, realm) {
  return Object.values(g?.armies || {})
    .filter(a => a && a.owner === realm && !a.contingent && !embarked(g, a.id))
    .reduce((n, a) => n + campaignArmyPower(a, armyReadiness(g, a)), 0);
}

function activeWarBetween(g, a, b) {
  return Object.values(g?.conflict?.wars || {}).find(
    w => w && w.status === 'active' && ((w.attacker === a && w.defender === b) || (w.attacker === b && w.defender === a))
  );
}

function alliedRealms(g, a, b) {
  return ['alliance', 'marriage'].includes(g?.factions?.[a]?.treaties?.[b])
    || ['alliance', 'marriage'].includes(g?.factions?.[b]?.treaties?.[a]);
}

function rel(g, a, b) {
  return num(g?.factions?.[a]?.relations?.[b]);
}

function setRel(g, a, b, delta) {
  if (!g?.factions?.[a] || !g?.factions?.[b]) return;
  g.factions[a].relations ??= {};
  g.factions[a].relations[b] = cap(num(g.factions[a].relations[b]) + delta, -100, 100);
}

/**
 * Compute provinces within N hops of a realm (1-hop = immediate border, 2-hop = regional neighbors).
 */
export function realmsWithinHops(g, world, originRealm, maxHops = 2) {
  const byId = new Map((world?.provinces || []).map(p => [p.id, p]));
  const dist = new Map();
  const queue = [];
  for (const p of Object.values(g?.provinces || {})) {
    if (p && controller(g, p.id) === originRealm) {
      dist.set(p.id, 0);
      queue.push(p.id);
    }
  }
  const realmHop = new Map();
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    const d = dist.get(id);
    if (d >= maxHops + 2) continue;
    const owner = controller(g, id);
    if (owner && owner !== originRealm && owner !== 'independent' && g.factions?.[owner]) {
      const hop = d <= 1 ? 1 : 2;
      if (!realmHop.has(owner) || hop < realmHop.get(owner)) realmHop.set(owner, hop);
      if (hop >= maxHops) continue;
    }
    for (const nid of byId.get(id)?.neighbors || []) {
      if (dist.has(nid)) continue;
      dist.set(nid, d + 1);
      queue.push(nid);
    }
  }
  return realmHop;
}

/**
 * 5-Tier Superpower / Hegemon Assessment:
 * Prevents late-game boredom by waking up regional & continental rivals as the player expands.
 */
export function playerHegemonProfile(g, world = null, realm = g?.player) {
  const diff = aiDifficultyProfile(g);
  const owned = realmOwnedProvinces(g, realm);
  const provCount = owned.length;
  const myPower = realmArmyPower(g, realm);

  const otherPowers = Object.keys(g?.factions || {})
    .filter(id => id !== realm && id !== 'independent' && !g.factions[id]?.rebel)
    .map(id => ({ id, power: realmArmyPower(g, id), provs: realmOwnedProvinces(g, id).length }))
    .filter(x => x.provs > 0)
    .sort((a, b) => b.power - a.power);

  const avgTopRivalPower = otherPowers.length
    ? otherPowers.slice(0, 4).reduce((s, x) => s + x.power, 0) / Math.min(4, otherPowers.length)
    : 120;
  const powerRatio = myPower / Math.max(80, avgTopRivalPower);
  const infamy = diplomaticThreat(g, realm);
  const activeWars = Object.values(g?.conflict?.wars || {}).filter(
    w => w && w.status === 'active' && [w.attacker, w.defender].includes(realm)
  );
  const coalition = coalitionAgainst(g, realm);
  const coalitionCount = coalition?.members?.length || 0;

  let tier = 0;
  if (provCount >= 24 || (provCount >= 18 && powerRatio >= 2.2) || infamy >= 75) tier = 4;
  else if (provCount >= 16 || (provCount >= 12 && powerRatio >= 1.75) || infamy >= 55) tier = 3;
  else if (provCount >= 10 || (provCount >= 7 && powerRatio >= 1.4) || infamy >= 38) tier = 2;
  else if (provCount >= 6 || powerRatio >= 1.15 || infamy >= 20) tier = 1;

  // On Ruthless, rivals perceive your rise one tier sooner once you expand past 4 provinces
  if (diff.id === 'ruthless' && provCount >= 5) tier = Math.min(4, tier + 1);

  const tierMeta = [
    { label: 'Contender', tone: 'neutral', summary: 'Predatory neighbors watch for exposed borders, war exhaustion, and regencies.' },
    { label: 'Regional Power', tone: 'warn', summary: 'Border rivals sign defensive pacts, fortify frontiers, and coordinate war subsidies.' },
    { label: 'Great Power', tone: 'warn', summary: '2-hop rivals awaken, join Anti-Hegemon coalitions, and fund your restless vassals.' },
    { label: 'Superpower', tone: 'danger', summary: 'Uneasy allies consider Realpolitik betrayal; coalitions prepare multi-front punitive wars.' },
    { label: 'Existential Hegemon', tone: 'danger', summary: 'Continental rivals bury ancient feuds to launch synchronized multi-front wars and fifth-column revolts.' }
  ][tier];

  // Threat index 0..100
  const score = cap(
    Math.round(
      Math.max(0, provCount - 3) * 3.1
      + Math.max(0, powerRatio - 0.8) * 18
      + infamy * 0.55
      + coalitionCount * 7
      + (diff.id === 'ruthless' ? 14 : diff.id === 'hard' ? 7 : 0)
    ),
    0,
    100
  );

  // Max simultaneous invasion fronts allowed against the player
  const maxSimultaneousThreats = diff.id === 'peaceful'
    ? 0
    : diff.id === 'ruthless'
      ? (tier >= 3 ? 3 : 2)
      : diff.id === 'hard'
        ? (tier >= 2 ? 2 : 1)
        : (tier >= 3 ? 2 : 1);

  // Coalition Punitive War Readiness (0..100)
  const h = g?.hegemonAI || {};
  const punitiveReadiness = diff.id === 'peaceful'
    ? 0
    : cap(
      coalitionCount * 22
      + tier * 10
      + (activeWars.length > 0 ? 18 : 0)
      + ((g?.factions?.[realm]?.stability ?? 75) < 55 ? 14 : 0)
      + (diff.id === 'ruthless' ? 15 : diff.id === 'hard' ? 8 : 0)
      - Math.max(0, ((h.lastPunitiveWarTurn ?? -36) + 24 - (g?.turn || 0)) * 2),
      0,
      100
    );

  // Vulture Vulnerability Check (does the player look distracted or bleeding?)
  const pol = g?.politics?.realms?.[realm];
  const ruler = pol?.ruler ? g?.politics?.people?.[pol.ruler] : null;
  const civilWar = Object.values(g?.conflict?.factions || {}).some(x => x && x.realm === realm && x.status === 'civil war');
  const vulnerableReasons = [];
  if (activeWars.length > 0) vulnerableReasons.push(`tied down in ${activeWars.length} war(s)`);
  if (civilWar) vulnerableReasons.push('embroiled in civil war');
  if (pol?.regent || pol?.claimantCrisis?.active || (ruler && ruler.age < 18)) vulnerableReasons.push('succession / regency weakness');
  if ((g?.factions?.[realm]?.stability ?? 75) < 50) vulnerableReasons.push('low domestic stability');
  if ((g?.factions?.[realm]?.treasury ?? 200) < 60) vulnerableReasons.push('depleted treasury');

  return {
    realm,
    difficulty: diff.id,
    difficultyLabel: diff.label,
    tier,
    tierLabel: tierMeta.label,
    tierTone: tierMeta.tone,
    tierSummary: tierMeta.summary,
    score,
    provCount,
    myPower: Math.round(myPower),
    avgTopRivalPower: Math.round(avgTopRivalPower),
    powerRatio: Number(powerRatio.toFixed(2)),
    infamy: Math.round(infamy),
    coalitionCount,
    coalitionMembers: (coalition?.members || []).map(id => ({
      id,
      name: g?.factions?.[id]?.name || id,
      relations: Math.round(rel(g, id, realm)),
      power: Math.round(realmArmyPower(g, id))
    })),
    punitiveReadiness,
    maxSimultaneousThreats,
    vulnerable: vulnerableReasons.length > 0,
    vulnerableReasons,
    counterIntelActive: (h.counterIntelUntil ?? -1) > (g?.turn || 0),
    counterIntelMonths: Math.max(0, (h.counterIntelUntil ?? -1) - (g?.turn || 0)),
    garrisonMobilized: (h.garrisonMobilizedUntil ?? -1) > (g?.turn || 0),
    garrisonMonths: Math.max(0, (h.garrisonMobilizedUntil ?? -1) - (g?.turn || 0)),
    operationsLog: (h.operationsLog || []).slice(0, 12),
    stats: {
      punitiveWars: h.punitiveWarsCount || 0,
      subversions: h.subversionCount || 0,
      subsidies: h.subsidyCount || 0,
      betrayals: h.betrayalCount || 0
    }
  };
}

/**
 * 1. Anti-Hegemon Diplomatic Awakening & Realpolitik Betrayal:
 * - Wakes up 1-hop and 2-hop rivals (and continental powers at Tier 3+).
 * - Drives Hegemon Fear diplomatic decay so snowballing players cannot buy eternal complacency.
 * - Triggers Realpolitik Alliance Betrayal if a former ally fears becoming the Hegemon's next meal.
 * - Forges Rival-to-Rival Defensive Alliances specifically to block the player.
 */
function runHegemonDiplomacy(g, world, profile, h) {
  const player = g.player;
  const diff = aiDifficultyProfile(g);
  const hopMap = realmsWithinHops(g, world, player, profile.tier >= 2 ? 2 : 1);

  // Add continental Great Powers at Tier 3+ (Existential Superpower alarms the whole continent!)
  const playerContinent = world?.factions?.find(f => f.id === player)?.continent;
  const candidates = new Set(hopMap.keys());
  if (profile.tier >= 3 && playerContinent) {
    for (const wf of world.factions || []) {
      if (wf.id !== player && wf.continent === playerContinent && realmOwnedProvinces(g, wf.id).length >= 3) {
        candidates.add(wf.id);
      }
    }
  }

  // Passive Hegemon Infamy floor when player owns huge territory so threat doesn't decay to 0 while conquering continents
  if (profile.tier >= 2 && g.turn % 6 === 0) {
    const floor = profile.tier === 4 ? 52 : profile.tier === 3 ? 34 : 18;
    const cur = diplomaticThreat(g, player);
    if (cur < floor) addDiplomaticThreat(g, player, Math.min(4, floor - cur));
  }

  const awakenedList = [...candidates].filter(id => {
    const f = g.factions?.[id];
    return f && !f.rebel && !humanControlsRealm(g, id) && realmOwnedProvinces(g, id).length > 0;
  }).sort();

  for (const rid of awakenedList) {
    const f = g.factions[rid];
    const hop = hopMap.get(rid) || 3;

    // Hegemon Fear relation drift (real rulers dread an unstoppable neighbor!)
    if (profile.tier >= 1 && g.turn % 6 === 0) {
      const fearDecay = -(profile.tier + (diff.id === 'ruthless' ? 2 : diff.id === 'hard' ? 1 : 0)) + (hop > 1 ? 1 : 0);
      if (fearDecay < 0 && rel(g, rid, player) > -85) {
        setRel(g, rid, player, fearDecay);
      }
    }

    // Realpolitik Alliance Betrayal: at Tier 3+ (or Tier 2 on Ruthless), uneasy allies break treaties to contain you!
    if (
      alliedRealms(g, rid, player)
      && (profile.tier >= 3 || (diff.id === 'ruthless' && profile.tier >= 2))
      && (g.turn - (h.lastBetrayalTurn ?? -24)) >= 18
      && rel(g, rid, player) < (diff.id === 'ruthless' ? 35 : 15)
      && !activeWarBetween(g, rid, player)
    ) {
      delete f.treaties?.[player];
      delete g.factions[player]?.treaties?.[rid];
      setRel(g, rid, player, -22);
      setRel(g, player, rid, -22);
      h.lastBetrayalTurn = g.turn;
      h.betrayalCount = (h.betrayalCount || 0) + 1;
      joinCoalition(g, rid, player);
      logIntel(g, {
        kind: 'betrayal',
        actor: rid,
        actorName: f.name,
        headline: `REALPOLITIK BETRAYAL: ${f.name} broke their treaty with ${g.factions[player].name} and joined the Anti-Hegemon Coalition!`
      });
      continue;
    }

    // Join Anti-Hegemon Coalition (1-hop, 2-hop, or continental Great Power)
    if (
      !activeWarBetween(g, rid, player)
      && !alliedRealms(g, rid, player)
      && !nonAggression(g, rid, player)
      && !hasHostageBar(g, rid, player)
    ) {
      const myRel = rel(g, rid, player);
      const shouldJoin = (
        diplomaticThreat(g, player) >= diff.coalitionThreshold
        || (profile.tier >= 2 && myRel < (diff.id === 'ruthless' ? 15 : 5))
        || (profile.tier >= 3 && myRel < 25)
        || (diff.id === 'ruthless' && hop === 1 && myRel <= -15)
      );
      if (shouldJoin) {
        const coal = coalitionAgainst(g, player);
        if (!coal?.members?.includes(rid) || coal.expires <= g.turn + 8) {
          const res = joinCoalition(g, rid, player);
          if (res.ok && !coal?.members?.includes(rid)) {
            logIntel(g, {
              kind: 'coalition',
              actor: rid,
              actorName: f.name,
              headline: `COALITION ALARM: ${f.name} rallied into the containment league against ${g.factions[player].name}.`
            });
          }
        }
      }
    }
  }

  // Rival-to-Rival Coalition Solidarity: coalition members bury old feuds and ally with EACH OTHER!
  const coal = coalitionAgainst(g, player);
  if (coal && coal.members.length >= 2 && g.turn % 6 === 0) {
    for (let i = 0; i < coal.members.length; i++) {
      for (let j = i + 1; j < coal.members.length; j++) {
        const a = coal.members[i], b = coal.members[j];
        if (!g.factions[a] || !g.factions[b] || activeWarBetween(g, a, b)) continue;
        // Improve mutual relations among coalition partners
        if (rel(g, a, b) < 35) setRel(g, a, b, 8);
        if (rel(g, b, a) < 35) setRel(g, b, a, 8);
        // Seal mutual alliance if facing Superpower player
        if (profile.tier >= 2 && !alliedRealms(g, a, b) && rel(g, a, b) >= 15) {
          g.factions[a].treaties ??= {};
          g.factions[b].treaties ??= {};
          g.factions[a].treaties[b] = 'alliance';
          g.factions[b].treaties[a] = 'alliance';
        }
      }
    }
  }
}

/**
 * 2. Coordinated Anti-Hegemon Coalition Punitive War:
 * Solves Paradox's #1 late-game flaw: instead of sitting passively while the player devours
 * neighbors one by one, coalitions declare synchronized multi-front Containment Wars!
 */
function runCoordinatedCoalitionStrike(g, world, profile, h) {
  const player = g.player;
  const diff = aiDifficultyProfile(g);
  if (diff.id === 'peaceful') return null;

  const coal = coalitionAgainst(g, player);
  if (!coal || coal.members.length < 2) return null;

  const cooldown = diff.id === 'ruthless' ? 18 : diff.id === 'hard' ? 24 : 30;
  if ((g.turn - (h.lastPunitiveWarTurn ?? -36)) < cooldown) return null;

  const threshold = diff.id === 'ruthless' ? 58 : diff.id === 'hard' ? 68 : 78;
  if (profile.punitiveReadiness < threshold) return null;

  const hop1 = realmsWithinHops(g, world, player, 1);
  // Find coalition members who border the player, aren't barred by truce/pact, and have real armies
  const strikeReady = coal.members.filter(id => {
    const f = g.factions[id];
    if (!f || humanControlsRealm(g, id) || activeWarBetween(g, id, player)) return false;
    if (alliedRealms(g, id, player) || nonAggression(g, id, player) || hasTruce(g, id, player) || hasHostageBar(g, id, player)) return false;
    return hop1.get(id) === 1 && realmArmyPower(g, id) >= 65 && (f.treasury ?? 0) >= 120;
  }).sort((a, b) => realmArmyPower(g, b) - realmArmyPower(g, a));

  if (!strikeReady.length) return null;

  // Combined coalition strength check (coalition strikes when combined coalition power rivals the player OR player is distracted/vulnerable!)
  const combinedCoalPower = coal.members.reduce((n, id) => n + realmArmyPower(g, id), 0);
  const ratio = combinedCoalPower / Math.max(90, profile.myPower);
  const minRatio = profile.vulnerable ? 0.62 : (diff.id === 'ruthless' ? 0.72 : 0.85);
  if (ratio < minRatio) return null;

  // Launch Coordinated Coalition War! Up to 2 bordering coalition realms open synchronized fronts (3 on Ruthless Tier 4!)
  const maxAttackers = diff.id === 'ruthless' && profile.tier >= 3 ? 3 : 2;
  const launchers = strikeReady.slice(0, maxAttackers);
  const declaredWars = [];

  for (const attacker of launchers) {
    const cbs = availableCasusBelli(g, world, attacker, player);
    let warObj=null;
    for(const choice of cbs){
      const result=declareCasusBelliWar(g,world,attacker,player,choice.cb,choice.target);
      if(result.ok){warObj=result.war;break;}
    }
    if (warObj) {
      warObj.coalitionWar = true;
      warObj.allies ??= { attacker: [], defender: [] };
      // Pull remaining coalition partners into the war as allies
      for (const partner of coal.members) {
        if (partner !== attacker && !warObj.allies.attacker.includes(partner) && !activeWarBetween(g, partner, attacker)) {
          warObj.allies.attacker.push(partner);
        }
      }
      declaredWars.push({ attacker, warId: warObj.id });
    }
  }

  if (declaredWars.length) {
    h.lastPunitiveWarTurn = g.turn;
    h.punitiveWarsCount = (h.punitiveWarsCount || 0) + 1;
    const names = declaredWars.map(x => g.factions[x.attacker]?.name || x.attacker).join(' & ');
    logIntel(g, {
      kind: 'punitive_war',
      actor: declaredWars[0].attacker,
      actorName: names,
      headline: `COALITION PUNITIVE WAR: ${names} launched a synchronized containment strike against ${g.factions[player].name}!`
    });
    return declaredWars;
  }
  return null;
}

/**
 * 3. Fifth-Column Covert Subversion & War Subsidies (Real-Ruler Hostility!):
 * - Bankrolls the player's disgruntled vassal factions (especially when the player is at war or in succession!)
 * - Subsidizes the player's wartime enemies with gold + fresh levies so wars become genuine wars of attrition
 * - Incites frontier unrest & erodes vassal loyalty in overextended conquered provinces
 */
function runHostileCovertOps(g, world, profile, h) {
  const player = g.player;
  const diff = aiDifficultyProfile(g);
  if (diff.id === 'peaceful') return null;

  // Respect Counter-Intelligence Purge shielding!
  if ((h.counterIntelUntil ?? -1) > g.turn) return null;

  // Activate at Tier 1+ on Hard/Ruthless, or Tier 2+ on Normal
  const minTier = diff.id === 'ruthless' ? 0 : diff.id === 'hard' ? 1 : 2;
  if (profile.tier < minTier) return null;
  if ((g.turn - (h.lastCovertTurn ?? -12)) < diff.covertCadence) return null;

  const coal = coalitionAgainst(g, player);
  const hopMap = realmsWithinHops(g, world, player, 2);
  const hostileSponsors = [...new Set([...(coal?.members || []), ...hopMap.keys()])]
    .filter(id => {
      const f = g.factions?.[id];
      if (!f || id === player || f.rebel || humanControlsRealm(g, id)) return false;
      if (alliedRealms(g, id, player)) return false;
      return (f.treasury ?? 0) >= 180 && (rel(g, id, player) <= -10 || coal?.members?.includes(id) || diff.id === 'ruthless');
    })
    .sort((a, b) => (g.factions[b].treasury || 0) - (g.factions[a].treasury || 0) || a.localeCompare(b));

  if (!hostileSponsors.length) return null;
  const sponsorId = hostileSponsors[hash(`${g.seed}:${g.turn}:covert`) % Math.min(3, hostileSponsors.length)];
  const sponsor = g.factions[sponsorId];

  // Priority A: War Subsidy to an active enemy currently fighting the player!
  const playerWars = Object.values(g.conflict?.wars || {}).filter(
    w => w && w.status === 'active' && !w.civilWar && [w.attacker, w.defender].includes(player)
  );
  if (playerWars.length && (g.turn - (h.lastSubsidyTurn ?? -12)) >= 6) {
    const enemyId = playerWars
      .map(w => (w.attacker === player ? w.defender : w.attacker))
      .find(id => id !== sponsorId && g.factions[id] && !activeWarBetween(g, sponsorId, id));
    if (enemyId && sponsor.treasury >= 190) {
      const enemy = g.factions[enemyId];
      sponsor.treasury -= 140;
      enemy.treasury += 140;
      h.lastCovertTurn = g.turn;
      h.lastSubsidyTurn = g.turn;
      h.subsidyCount = (h.subsidyCount || 0) + 1;
      logIntel(g, {
        kind: 'war_subsidy',
        actor: sponsorId,
        actorName: sponsor.name,
        target: enemyId,
        headline: `FOREIGN WAR SUBSIDY: ${sponsor.name} funneled 140g to ${enemy.name} to bleed your campaign!`
      });
      return { kind: 'war_subsidy', sponsor: sponsorId, beneficiary: enemyId };
    }
  }

  // Priority B: Bankroll a Player Vassal Faction toward Ultimatum / Civil War!
  const organizingFactions = Object.values(g.conflict?.factions || {})
    .filter(x => x && x.realm === player && ['organizing', 'ultimatum'].includes(x.status))
    .sort((a, b) => (b.pressure || 0) - (a.pressure || 0));

  if (organizingFactions.length && sponsor.treasury >= 170) {
    const fac = organizingFactions[0];
    sponsor.treasury -= 120;
    const boost = diff.id === 'ruthless' ? 24 : diff.id === 'hard' ? 18 : 14;
    fac.pressure = cap(num(fac.pressure) + boost, 0, 100);
    fac.discontent = fac.pressure;
    fac.power = Math.round(num(fac.power) * 1.15 + 25);
    fac.foreignSponsor = sponsorId;
    if (fac.pressure >= 70 && fac.status === 'organizing') {
      fac.status = 'ultimatum';
      fac.deadline = g.turn + 5;
    }
    h.lastCovertTurn = g.turn;
    h.subversionCount = (h.subversionCount || 0) + 1;
    logIntel(g, {
      kind: 'fund_faction',
      actor: sponsorId,
      actorName: sponsor.name,
      factionId: fac.id,
      headline: `FIFTH-COLUMN SUBVERSION: ${sponsor.name} secretly bankrolled your ${fac.kind} faction (+${boost} pressure, now ${fac.pressure}%).`
    });
    return { kind: 'fund_faction', sponsor: sponsorId, factionId: fac.id, pressure: fac.pressure };
  }

  // Priority C: Incite Frontier Unrest & Disloyal Vassals in Overextended Border Provinces
  const owned = realmOwnedProvinces(g, player);
  const frontierTargets = owned
    .filter(p => {
      const wp = world?.provinces?.find(x => x.id === p.id);
      return wp?.neighbors?.some(nid => controller(g, nid) !== player);
    })
    .sort((a, b) => (b.unrest || 0) - (a.unrest || 0) || a.id.localeCompare(b.id));

  const targetProv = frontierTargets[0] || owned[0];
  if (targetProv && sponsor.treasury >= 160) {
    sponsor.treasury -= 100;
    const unrestHit = diff.id === 'ruthless' ? 20 : diff.id === 'hard' ? 15 : 11;
    targetProv.unrest = cap(num(targetProv.unrest) + unrestHit, 0, 100);
    const holding = g.politics?.holdings?.[targetProv.id];
    const rulerId = g.politics?.realms?.[player]?.ruler;
    if (holding && holding.lord && holding.lord !== rulerId) {
      holding.loyalty = cap(num(holding.loyalty) - (diff.id === 'ruthless' ? 16 : 11), 0, 100);
    }
    // Sovereign feels the weight of foreign intrigue
    if (rulerId && g.politics?.people?.[rulerId]?.alive && diff.id === 'ruthless') {
      addStress(g, rulerId, 6, `foreign agitators backed by ${sponsor.name}`);
    }
    h.lastCovertTurn = g.turn;
    h.subversionCount = (h.subversionCount || 0) + 1;
    logIntel(g, {
      kind: 'incite_frontier',
      actor: sponsorId,
      actorName: sponsor.name,
      province: targetProv.id,
      headline: `FRONTIER AGITATION: Agents of ${sponsor.name} incited unrest in ${targetProv.name || targetProv.id} (+${unrestHit} unrest).`
    });
    return { kind: 'incite_frontier', sponsor: sponsorId, province: targetProv.id };
  }

  return null;
}

/**
 * 4. Late-Game Rival Great Power Military & Fortification Scaling:
 * Prevents AI empires from stagnating against a superpower player by reinforcing coalition war chests,
 * erecting border fortresses facing the Hegemon, and keeping armies battle-ready.
 */
function runRivalSuperpowerScaling(g, world, profile) {
  const player = g.player;
  const diff = aiDifficultyProfile(g);
  if (diff.id === 'peaceful' || (profile.tier < 1 && diff.id !== 'ruthless')) return;
  if (g.turn % 6 !== 0) return;

  const coal = coalitionAgainst(g, player);
  const hop1 = realmsWithinHops(g, world, player, 1);
  const rivals = [...new Set([...(coal?.members || []), ...hop1.keys()])]
    .filter(id => id !== player && g.factions?.[id] && !g.factions[id].rebel && !humanControlsRealm(g, id));

  for (const rid of rivals) {
    const f = g.factions[rid];
    const owned = realmOwnedProvinces(g, rid);
    if (!owned.length) continue;

    // Smart Fortification on borders facing the Hegemon
    if ((f.treasury ?? 0) >= 220) {
      const borderProv = owned.find(p => {
        const wp = world?.provinces?.find(x => x.id === p.id);
        return (p.buildings?.fort || 0) < 2 && wp?.neighbors?.some(nid => controller(g, nid) === player);
      });
      if (borderProv) {
        developProvince(g,rid,borderProv.id,'fort',world);
      }
    }

    // Coalition / Ruthless War Mobilization: ensure rival field armies replenish morale & levies to contest the Hegemon
    const scaleMult = diff.rivalScaleBonus * (1 + profile.tier * 0.25);
    if (scaleMult > 0) {
      const myArmies = Object.values(g.armies || {}).filter(a => a && a.owner === rid && !a.contingent && !embarked(g, a.id));
      const total = myArmies.reduce((n, a) => n + troops(a), 0);
      const targetFloor = Math.round(Math.min(profile.myPower * 0.65, (140 + owned.length * 48) * (1 + scaleMult)));
      if (total < targetFloor && myArmies.length && (f.treasury ?? 0) >= 110 && (f.food ?? 0) >= 20) {
        const lead = myArmies.sort((a, b) => troops(b) - troops(a))[0];
        const add = Math.min(48, Math.max(12, Math.round((targetFloor - total) * 0.22)));
        const quote=recruitmentQuote(g,lead.province,'infantry',rid,null,add);
        if(quote?.available && f.treasury>=quote.cost+70)
          raiseRealmLevy(g,rid,lead.province,'infantry',lead.id,add);
      }
    }
  }
}

/**
 * Main Monthly Tick for the 10/10 Hegemon Rival AI Engine.
 */
export function tickHegemonRivalAI(g, world, fiscal = null) {
  const h = initHegemonAI(g);
  if (!h || !g?.player || !g.factions?.[g.player] || h.lastTick === g.turn) return null;
  h.lastTick = g.turn;

  const diff = aiDifficultyProfile(g);
  if (diff.id === 'peaceful') return null;

  // Give the player a clean initial opening grace window on turn 0-2 unless already at war
  if ((g.turn || 0) < 3) return null;

  const profile = playerHegemonProfile(g, world, g.player);

  // 1. Diplomatic Awakening, 2-Hop Coalitions, Realpolitik Betrayal, Coalition Solidarity
  runHegemonDiplomacy(g, world, profile, h);

  // 2. Late-game Rival Empire Fortification & War Mobilization Scaling
  runRivalSuperpowerScaling(g, world, profile);

  // 3. Coordinated Multi-Front Coalition Punitive War
  const punitive = runCoordinatedCoalitionStrike(g, world, profile, h);

  // 4. Fifth-Column Covert Subversion (Fund Player Vassals / War Subsidies / Incite Frontier)
  const covert = runHostileCovertOps(g, world, profile, h);

  // 5. Ensure any defender fighting the player calls in ALL coalition partners & allies
  for (const w of Object.values(g.conflict?.wars || {})) {
    if (w && w.status === 'active' && w.attacker === g.player && !w.civilWar) {
      triggerDefensiveCallToArms(g, world, w);
    }
  }

  void fiscal;
  return { profile, punitive, covert };
}

// ============================================================================
// PLAYER COUNTER-PLAY & LIVE DIFFICULTY CONTROLS
// ============================================================================
export function setRivalAiDifficulty(g, mode) {
  if (!AI_DIFFICULTY_PROFILES[mode]) return { ok: false, msg: 'Unknown Rival AI difficulty mode.' };
  g.kingdom ??= {};
  g.kingdom.difficulty = mode;
  const prof = AI_DIFFICULTY_PROFILES[mode];
  if (Array.isArray(g.log)) {
    g.log.unshift({ date: `${g.year || 1450} · month ${(g.month || 0) + 1}`, text: `RIVAL SOVEREIGN AI SET TO ${prof.label.toUpperCase()}: ${prof.shortDesc}` });
    g.log = g.log.slice(0, 45);
  }
  return { ok: true, msg: `Rival AI set to ${prof.label}.`, mode };
}

export function counterIntelligencePurge(g, realm = g?.player) {
  const h = initHegemonAI(g);
  const f = g?.factions?.[realm];
  if (!h || !f) return { ok: false, msg: 'Invalid realm.' };
  const cost = 110;
  if ((f.treasury || 0) < cost) return { ok: false, msg: `Need ${cost}g to launch a Counter-Intelligence Purge.` };
  if ((h.counterIntelUntil ?? -1) > g.turn + 4) return { ok: false, msg: 'Royal Counter-Intelligence network is already active.' };

  f.treasury -= cost;
  h.counterIntelUntil = g.turn + 12;

  // Roll back foreign-backed vassal faction pressure and stabilize frontier unrest
  let purgedFactions = 0;
  for (const fac of Object.values(g.conflict?.factions || {})) {
    if (fac && fac.realm === realm && ['organizing', 'ultimatum'].includes(fac.status)) {
      fac.pressure = Math.max(0, num(fac.pressure) - 24);
      fac.discontent = fac.pressure;
      delete fac.foreignSponsor;
      if (fac.status === 'ultimatum' && fac.pressure < 60) fac.status = 'organizing';
      purgedFactions++;
    }
  }
  for (const p of realmOwnedProvinces(g, realm)) {
    p.unrest = Math.max(0, num(p.unrest) - 6);
  }

  const msg = `Counter-Intelligence Purge swept foreign agents (${purgedFactions} faction(s) disrupted, 12m covert shield).`;
  logIntel(g, { kind: 'counter_intel', actor: realm, actorName: f.name, headline: msg });
  return { ok: true, msg, purgedFactions, shieldUntil: h.counterIntelUntil };
}

export function divideCoalitionRival(g, targetId = null, realm = g?.player) {
  const h = initHegemonAI(g);
  const f = g?.factions?.[realm];
  const coal = coalitionAgainst(g, realm);
  if (!h || !f) return { ok: false, msg: 'Invalid realm.' };
  if (!coal || !coal.members.length) return { ok: false, msg: 'No active Anti-Hegemon Coalition to divide.' };

  const chosenId = (targetId && coal.members.includes(targetId))
    ? targetId
    : coal.members.slice().sort((a, b) => rel(g, b, realm) - rel(g, a, realm))[0];
  const target = g.factions?.[chosenId];
  if (!target) return { ok: false, msg: 'No eligible coalition rival found.' };

  const cdUntil = h.divideCooldown?.[chosenId] || 0;
  if (cdUntil > g.turn) return { ok: false, msg: `Secret envoys to ${target.name} on cooldown (${cdUntil - g.turn}m left).` };

  const cost = 150;
  if ((f.treasury || 0) < cost) return { ok: false, msg: `Need ${cost}g to bribe and divide ${target.name}.` };

  f.treasury -= cost;
  target.treasury = num(target.treasury) + 75;
  setRel(g, chosenId, realm, 22);
  setRel(g, realm, chosenId, 12);
  h.divideCooldown[chosenId] = g.turn + 12;
  leaveCoalition(g, chosenId, realm);
  const d = initDiplomacy(g);
  d.pacts[pair(realm, chosenId)] = { members: [realm, chosenId], until: g.turn + 24 };

  const msg = `Divide & Bribe succeeded: ${target.name} broke ranks from the coalition and signed a 2-year secret truce!`;
  logIntel(g, { kind: 'divide_coalition', actor: chosenId, actorName: target.name, headline: msg });
  return { ok: true, msg, targetId: chosenId };
}

export function mobilizeFrontierGarrisons(g, realm = g?.player) {
  const h = initHegemonAI(g);
  const f = g?.factions?.[realm];
  if (!h || !f) return { ok: false, msg: 'Invalid realm.' };
  const cost = 120;
  if ((f.treasury || 0) < cost) return { ok: false, msg: `Need ${cost}g to mobilize Frontier Garrisons.` };
  if ((h.garrisonMobilizedUntil ?? -1) > g.turn + 3) return { ok: false, msg: 'Frontier Garrisons are already mobilized.' };

  f.treasury -= cost;
  h.garrisonMobilizedUntil = g.turn + 12;
  for (const a of Object.values(g.armies || {})) {
    if (a && a.owner === realm && !a.contingent) {
      a.morale = cap(num(a.morale) + 12, 0, 100);
    }
  }
  const msg = 'Frontier Garrisons mobilized for 12 months (+12 army morale and heightened border defense).';
  logIntel(g, { kind: 'mobilize_garrisons', actor: realm, actorName: f.name, headline: msg });
  return { ok: true, msg, until: h.garrisonMobilizedUntil };
}
