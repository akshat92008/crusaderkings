/**
 * Reign 1450 — Causal Politics Engine (5 Political Power Blocs, Influence Balance,
 * Approval Dynamics, Rebellion Risk, Typed Character Grievances & Bloc Concessions).
 * Deterministic (zero Math.random), serializable, coupled to policies, wars, economy, and battles.
 */

import { capitalCausalProfile } from './causal-economy.js';
import { recordCausalEvent } from './causal-chronicle.js';
import { faithPoliticalImpact } from './faith-institutions.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);

export const POWER_BLOCS = Object.freeze({
  nobility:  { id: 'nobility',  name: 'Landed Nobility',     icon: '👑', focus: 'Levies, estates, and feudal charters' },
  merchants: { id: 'merchants', name: 'Merchant Syndicates', icon: '⚖',  focus: 'Trade routes, credit, and low tariffs' },
  guilds:    { id: 'guilds',    name: 'Craft Guilds',        icon: '⚒',  focus: 'Urban workshops, fair taxes, and grain prices' },
  clergy:    { id: 'clergy',    name: 'Clergy & Orders',     icon: '✦',  focus: 'Legitimacy, tolerance laws, and public order' },
  military:  { id: 'military',  name: 'Military Households', icon: '⚔',  focus: 'Standing armies, victories, and martial patronage' }
});

export const POWER_BLOC_KEYS = Object.freeze(Object.keys(POWER_BLOCS));

function normalizeInfluence(blocs) {
  let sum = 0;
  for (const k of POWER_BLOC_KEYS) {
    blocs[k].influence = clamp(num(blocs[k].influence), 5, 65);
    sum += blocs[k].influence;
  }
  if (sum <= 0) {
    for (const k of POWER_BLOC_KEYS) blocs[k].influence = 20;
    return;
  }
  let assigned = 0;
  POWER_BLOC_KEYS.forEach((k, idx) => {
    if (idx === POWER_BLOC_KEYS.length - 1) {
      blocs[k].influence = Math.max(5, Math.round((100 - assigned) * 10) / 10);
    } else {
      const scaled = Math.round((blocs[k].influence / sum) * 1000) / 10;
      blocs[k].influence = scaled;
      assigned += scaled;
    }
  });
}

function defaultRealmPolitics(realmId, faction) {
  const gov = String(faction?.government || '').toLowerCase();
  const isRepublic = gov.includes('republic') || gov.includes('merchant') || gov.includes('league');
  const isTheocracy = gov.includes('theocra') || gov.includes('order') || gov.includes('papal');
  const isSultanate = gov.includes('sultan') || gov.includes('empire') || gov.includes('khan');

  const blocs = {
    nobility:  { influence: isRepublic ? 16 : isSultanate ? 24 : 30, approval: 12 },
    merchants: { influence: isRepublic ? 34 : 18, approval: 10 },
    guilds:    { influence: isRepublic ? 22 : 16, approval: 10 },
    clergy:    { influence: isTheocracy ? 34 : 18, approval: 14 },
    military:  { influence: isSultanate ? 24 : 18, approval: 14 }
  };
  normalizeInfluence(blocs);

  return {
    realmId,
    blocs,
    dominantBloc: 'nobility',
    rebellionRisk: 6,
    lastBlocActionTurn: -12,
    history: []
  };
}

export function initCausalPolitics(g, world = null) {
  if (!g || typeof g !== 'object') return null;
  const cp = (g.causalPolitics ??= {
    version: 1,
    lastTick: -1,
    realms: {},
    grievances: []
  });
  cp.realms ??= {};
  cp.grievances ??= [];

  for (const [rid, f] of Object.entries(g.factions || {})) {
    if (rid === 'independent') continue;
    if (!cp.realms[rid]) {
      cp.realms[rid] = defaultRealmPolitics(rid, f);
    } else {
      const r = cp.realms[rid];
      r.blocs ??= defaultRealmPolitics(rid, f).blocs;
      for (const k of POWER_BLOC_KEYS) {
        r.blocs[k] ??= { influence: 20, approval: 10 };
      }
      normalizeInfluence(r.blocs);
      r.history ??= [];
    }
  }
  return cp;
}

export function addTypedGrievance(g, personId, {
  type = 'political_slight',
  source = '',
  weight = -8,
  durationTurns = 36,
  summary = 'harbors a grievance against the crown'
} = {}) {
  const cp = initCausalPolitics(g);
  if (!cp || !personId) return null;
  const person = g.politics?.people?.[personId];
  const realmId = person?.realm || g.player;
  const entry = {
    id: `grv_${g.turn || 0}_${personId}_${cp.grievances.length}`,
    personId,
    personName: person?.name || personId,
    realmId,
    type,
    source,
    weight: Math.round(num(weight)),
    createdTurn: g.turn || 0,
    expiresTurn: (g.turn || 0) + Math.max(6, Math.round(num(durationTurns))),
    summary
  };
  cp.grievances.unshift(entry);
  cp.grievances = cp.grievances.slice(0, 120);
  if (person && Array.isArray(person.grievances)) {
    person.grievances.unshift(entry);
    person.grievances = person.grievances.slice(0, 16);
  }
  return entry;
}

export function realmGrievances(g, realmId) {
  const cp = g?.causalPolitics;
  if (!cp?.grievances) return [];
  const turn = g.turn || 0;
  return cp.grievances.filter(x => x.realmId === realmId && x.expiresTurn > turn);
}

export function applyPolicyBlocImpact(g, realmId, key, value) {
  const cp = initCausalPolitics(g);
  const r = cp?.realms?.[realmId];
  if (!r) return;
  if (key === 'tax') {
    if (value === 2) {
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval - 14, -100, 100);
      r.blocs.merchants.approval = clamp(r.blocs.merchants.approval - 12, -100, 100);
      r.blocs.nobility.approval = clamp(r.blocs.nobility.approval - 10, -100, 100);
    } else if (value === 0) {
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval + 10, -100, 100);
      r.blocs.merchants.approval = clamp(r.blocs.merchants.approval + 8, -100, 100);
    }
  } else if (key === 'levy') {
    if (value === 2) {
      r.blocs.military.influence = clamp(r.blocs.military.influence + 5, 5, 65);
      r.blocs.military.approval = clamp(r.blocs.military.approval + 10, -100, 100);
      r.blocs.nobility.approval = clamp(r.blocs.nobility.approval - 14, -100, 100);
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval - 8, -100, 100);
    } else if (value === 0) {
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval + 6, -100, 100);
      r.blocs.military.approval = clamp(r.blocs.military.approval - 6, -100, 100);
    }
  } else if (key === 'tolerance') {
    if (value === 2) {
      r.blocs.merchants.approval = clamp(r.blocs.merchants.approval + 8, -100, 100);
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval + 6, -100, 100);
      r.blocs.clergy.approval = clamp(r.blocs.clergy.approval - 10, -100, 100);
    } else if (value === 0) {
      r.blocs.clergy.approval = clamp(r.blocs.clergy.approval + 10, -100, 100);
      r.blocs.clergy.influence = clamp(r.blocs.clergy.influence + 4, 5, 65);
      r.blocs.merchants.approval = clamp(r.blocs.merchants.approval - 6, -100, 100);
    }
  }
  normalizeInfluence(r.blocs);
}

export function tickCausalPolitics(g, world = null) {
  const cp = initCausalPolitics(g, world);
  if (!cp || cp.lastTick === g.turn) return cp;
  cp.lastTick = g.turn;

  // Expire old typed grievances
  cp.grievances = cp.grievances.filter(x => x.expiresTurn > g.turn);

  const landByRealm = new Map();
  for (const p of Object.values(g.provinces || {})) {
    if (!p?.owner || p.owner === 'independent') continue;
    const ctrl = g.campaignWar?.occupations?.[p.id]?.by || p.owner;
    if (ctrl !== p.owner) continue;
    let arr = landByRealm.get(p.owner);
    if (!arr) { arr = []; landByRealm.set(p.owner, arr); }
    arr.push(p);
  }
  const activeWarRealms = new Set();
  for (const w of Object.values(g.conflict?.wars || {})) {
    if (w?.status === 'active') {
      if (w.attacker) activeWarRealms.add(w.attacker);
      if (w.defender) activeWarRealms.add(w.defender);
    }
  }
  for (const [rid, f] of Object.entries(g.factions || {})) {
    if (!f || rid === 'independent') continue;
    const r = cp.realms[rid] ?? (cp.realms[rid] = defaultRealmPolitics(rid, f));
    const ce = g.causalEconomy?.realms?.[rid];
    const atWar = activeWarRealms.has(rid);
    const tradeCount = Object.values(f.treaties || {}).filter(t => ['trade', 'alliance', 'marriage'].includes(t)).length;

    // Gradual structural influence drift driven by real state conditions
    if (atWar) {
      r.blocs.military.influence += 0.45;
      r.blocs.nobility.influence += 0.25;
      r.blocs.merchants.approval = clamp(r.blocs.merchants.approval - 0.8, -100, 100);
    } else {
      r.blocs.merchants.influence += 0.15 + tradeCount * 0.08;
      r.blocs.guilds.influence += 0.12;
    }

    if ((ce?.debt || 0) > 150) {
      r.blocs.merchants.influence += 0.35;
    }
    if (f.policies?.tax === 2) {
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval - 1.0, -100, 100);
      r.blocs.merchants.approval = clamp(r.blocs.merchants.approval - 0.7, -100, 100);
    } else if (f.policies?.tax === 0) {
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval + 0.6, -100, 100);
    }

    if ((ce?.shortages?.grain || 0) > 0.2) {
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval - 1.5, -100, 100);
      r.blocs.clergy.approval = clamp(r.blocs.clergy.approval - 0.9, -100, 100);
    }
    if ((ce?.inflation || 0) > 0.15) {
      r.blocs.merchants.approval = clamp(r.blocs.merchants.approval - 1.2, -100, 100);
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval - 1.0, -100, 100);
    }

    // Living Capital buildings directly reshape political power blocs
    const cap = capitalCausalProfile(g, rid);
    if (cap.commerce > 0) {
      r.blocs.merchants.influence += Math.min(0.9, cap.commerce * 0.22);
      if (cap.blockaded || cap.occupied) {
        r.blocs.merchants.approval = clamp(r.blocs.merchants.approval - 2.4, -100, 100);
      } else {
        r.blocs.merchants.approval = clamp(r.blocs.merchants.approval + 0.35, -100, 100);
      }
    }
    if (cap.martial > 0) {
      r.blocs.military.influence += Math.min(0.8, cap.martial * 0.18);
    }
    if (cap.sacred > 0) {
      r.blocs.clergy.influence += Math.min(0.75, cap.sacred * 0.22);
      r.blocs.clergy.approval = clamp(r.blocs.clergy.approval + 0.4, -100, 100);
    }
    if (cap.scholarly > 0) {
      r.blocs.guilds.influence += Math.min(0.7, cap.scholarly * 0.2);
    }
    if (cap.palace > 0) {
      r.blocs.nobility.influence += Math.min(0.6, cap.palace * 0.22);
      f.legitimacy = clamp(num(f.legitimacy) + 0.15 * cap.palace, 0, 100);
    }

    // Crossroads Eras world transformations reshape estates & ideological friction
    const cRealm = g.crossroads?.realms?.[rid];
    const eras = new Set(cRealm?.adopted || []);
    const chartered = new Set(cRealm?.chartered || []);
    if (eras.has('gunpowder_foundry')) {
      r.blocs.military.influence += 0.32;
      if (!chartered.has('gunpowder_foundry')) {
        r.blocs.nobility.approval = clamp(r.blocs.nobility.approval - 0.55, -100, 100);
      }
    }
    if (eras.has('printing_press')) {
      r.blocs.guilds.influence += 0.3;
      r.blocs.guilds.approval = clamp(r.blocs.guilds.approval + 0.4, -100, 100);
      if (!chartered.has('printing_press')) {
        r.blocs.clergy.approval = clamp(r.blocs.clergy.approval - 0.5, -100, 100);
      }
    }
    if (eras.has('oceanic_navigation')) {
      r.blocs.merchants.influence += 0.38;
      r.blocs.merchants.approval = clamp(r.blocs.merchants.approval + 0.45, -100, 100);
      r.blocs.nobility.approval = clamp(r.blocs.nobility.approval - 0.25, -100, 100);
    }
    if (eras.has('chartered_finance')) {
      r.blocs.merchants.influence += 0.28;
    }

    // P1.2: Living Religion & Clergy Politics directly drive clergy bloc mood and sway
    const faithImpact = faithPoliticalImpact(g, rid, landByRealm.get(rid) || []);
    if (faithImpact) {
      if (faithImpact.clergyApprovalDrift) {
        r.blocs.clergy.approval = clamp(r.blocs.clergy.approval + faithImpact.clergyApprovalDrift, -100, 100);
      }
      if (faithImpact.clergyInfluenceDrift) {
        r.blocs.clergy.influence = clamp(r.blocs.clergy.influence + faithImpact.clergyInfluenceDrift, 5, 65);
      }
      if (faithImpact.excommunicated) {
        r.blocs.nobility.approval = clamp(r.blocs.nobility.approval - 0.6, -100, 100);
      }
    }

    // Gentle mean reversion toward neutral-positive during stable peace
    for (const k of POWER_BLOC_KEYS) {
      const targetApp = f.stability >= 60 ? 12 : -5;
      r.blocs[k].approval = Number(clamp(r.blocs[k].approval + Math.sign(targetApp - r.blocs[k].approval) * 0.35, -100, 100).toFixed(1));
    }

    normalizeInfluence(r.blocs);

    // Dominant bloc & weighted rebellion risk
    let dom = 'nobility';
    let domInf = -1;
    let disaffection = 0;
    for (const k of POWER_BLOC_KEYS) {
      const b = r.blocs[k];
      if (b.influence > domInf) { domInf = b.influence; dom = k; }
      if (b.approval < 0) {
        disaffection += ((-b.approval) / 100) * (b.influence / 100) * 140;
      }
    }
    const activeGrv = cp.grievances.filter(x => x.realmId === rid).length;
    const legPenalty = Math.max(0, 55 - num(f.legitimacy)) * 0.45;
    r.dominantBloc = dom;
    r.rebellionRisk = Math.round(clamp(disaffection + activeGrv * 4 + legPenalty + (ce?.fiscalStress || 0) * 0.2, 0, 100));
  }

  return cp;
}

export function causalPoliticsModifiers(g, realmId) {
  const r = g?.causalPolitics?.realms?.[realmId];
  if (!r) {
    return { taxMod: 1, levyMod: 1, tradeMod: 1, unrestMod: 0, rebellionRisk: 0, dominantBloc: 'nobility' };
  }
  const b = r.blocs;
  const taxMod = Number(clamp(1 + (b.guilds.approval / 100) * 0.08 + (b.nobility.approval / 100) * 0.05, 0.85, 1.15).toFixed(3));
  const tradeMod = Number(clamp(1 + (b.merchants.approval / 100) * 0.14, 0.82, 1.18).toFixed(3));
  const levyMod = Number(clamp(1 + (b.military.approval / 100) * 0.1 + (b.nobility.approval / 100) * 0.06, 0.84, 1.18).toFixed(3));
  const unrestMod = Number(clamp(((b.clergy.approval < 0 ? -b.clergy.approval : 0) + (b.guilds.approval < 0 ? -b.guilds.approval : 0)) / 70, 0, 3).toFixed(2));
  return {
    taxMod,
    levyMod,
    tradeMod,
    unrestMod,
    rebellionRisk: r.rebellionRisk || 0,
    dominantBloc: r.dominantBloc || 'nobility'
  };
}

export function blocAction(g, realmId, blocId, kind) {
  const cp = initCausalPolitics(g);
  const f = g?.factions?.[realmId];
  const r = cp?.realms?.[realmId];
  const bloc = r?.blocs?.[blocId];
  const def = POWER_BLOCS[blocId];
  if (!f || !r || !bloc || !def) return { ok: false, msg: 'Unknown political power bloc.' };

  const note = text => {
    r.history.unshift({ turn: g.turn || 0, year: g.year || 1450, blocId, kind, text });
    r.history = r.history.slice(0, 24);
    if (realmId === g.player && Array.isArray(g.log)) {
      g.log.unshift({ date: `${g.year || 1450} · month ${(g.month || 0) + 1}`, text });
      g.log = g.log.slice(0, 35);
    }
  };

  if (kind === 'patronize') {
    if (f.treasury < 110) return { ok: false, msg: 'Need 110 gold to patronize this bloc.' };
    f.treasury -= 110;
    bloc.approval = clamp(bloc.approval + 16, -100, 100);
    bloc.influence = clamp(bloc.influence + 3.5, 5, 65);
    normalizeInfluence(r.blocs);
    f.stability = clamp(f.stability + 2, 0, 100);
    note(`Royal patronage granted to ${def.name} (+16 approval, +3.5% influence).`);
    return { ok: true, msg: `Patronized ${def.name} (+16 approval, +2 stability).` };
  }

  if (kind === 'concede_charter') {
    bloc.approval = clamp(bloc.approval + 24, -100, 100);
    bloc.influence = clamp(bloc.influence + 8, 5, 65);
    f.legitimacy = clamp(f.legitimacy - 3, 0, 100);
    normalizeInfluence(r.blocs);
    note(`Conceded estate charter to ${def.name} (+24 approval, +8% influence, −3 legitimacy).`);
    recordCausalEvent(g, {
      realmId,
      category: 'politics',
      title: `Charter Conceded to ${def.name}`,
      narrative: `the crown conceded an estate charter to ${def.name} (influence ${r.blocs[blocId].influence}%) to preserve court peace`,
      causeTags: ['fiscal', 'shortage', 'succession', 'politics'],
      tags: ['politics', 'charter', blocId]
    });
    return { ok: true, msg: `Conceded charter to ${def.name} (+24 approval, +8% influence).` };
  }

  if (kind === 'curb_influence') {
    if ((f.prestige || 0) < 10) return { ok: false, msg: 'Need 10 prestige to curb bloc influence.' };
    f.prestige = Math.max(0, f.prestige - 10);
    bloc.influence = clamp(bloc.influence - 8, 5, 65);
    bloc.approval = clamp(bloc.approval - 14, -100, 100);
    f.legitimacy = clamp(f.legitimacy + 3, 0, 100);
    normalizeInfluence(r.blocs);
    note(`Curbed ${def.name} privileges (−8% influence, −14 approval, +3 legitimacy).`);
    recordCausalEvent(g, {
      realmId,
      category: 'politics',
      title: `${def.name} Curbed by Royal Edict`,
      narrative: `the crown curbed ${def.name} privileges (−8% influence), stiffening royal authority at the cost of estate resentment`,
      causeTags: ['politics', 'charter', 'fiscal'],
      tags: ['politics', 'curb', blocId]
    });
    return { ok: true, msg: `Curbed ${def.name} (−8% influence, +3 legitimacy).` };
  }

  return { ok: false, msg: 'Unknown bloc action.' };
}

export function causalPoliticsView(g, realmId) {
  const cp = initCausalPolitics(g);
  const r = cp?.realms?.[realmId];
  if (!r) return null;
  const mods = causalPoliticsModifiers(g, realmId);
  const blocs = POWER_BLOC_KEYS.map(k => ({
    ...POWER_BLOCS[k],
    influence: Number((r.blocs[k]?.influence || 0).toFixed(1)),
    approval: Math.round(r.blocs[k]?.approval || 0)
  }));
  return {
    ...mods,
    blocs,
    grievances: realmGrievances(g, realmId),
    history: r.history || []
  };
}
