import {crownPeaceActive,isImprisoned} from './feudal-systems.js';
/**
 * Reign 1450 — Full Succession Transition Pipeline & Coronation Bargaining Engine.
 * Pipeline:
 *   death -> succession law evaluation -> claimant ranking -> heir legitimacy
 *   -> power-bloc & family reaction -> military commander loyalty -> treasury solvency
 *   -> foreign opportunism -> coronation bargain / civil war -> causal Chronicle record.
 * Shared identically by player and AI realms. Deterministic (zero Math.random), serializable.
 */
import { initCausalPolitics, addTypedGrievance, POWER_BLOC_KEYS } from './causal-politics.js';
import { initCausalEconomy, applyCasualtiesToPopulation } from './causal-economy.js';
import { recordCausalEvent } from './causal-chronicle.js';
import { successionCandidates } from './succession-systems.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);

export const CORONATION_BARGAINS = Object.freeze({
  confirm_noble_charters: {
    id: 'confirm_noble_charters',
    name: 'Confirm Aristocratic Charters',
    summary: 'Appease Landed Nobility & rival claimants (+18 Noble approval, +6% Noble influence, +10 Legitimacy, −8% tax charter).'
  },
  merchant_coronation_loan: {
    id: 'merchant_coronation_loan',
    name: 'Merchant Coronation Credit',
    summary: 'Raise 200g from Merchant Syndicates to fund coronation gifts (+14 Merchant approval, +200g, +220g guild debt, +8 Stability).'
  },
  military_donative: {
    id: 'military_donative',
    name: 'Grant Army Donative',
    summary: 'Distribute 150g to commanders & garrisons (+20 Military approval, secures commander loyalty, +8 Legitimacy, curbs civil war).'
  },
  assert_absolutism: {
    id: 'assert_absolutism',
    name: 'Assert Sovereign Prerogative',
    summary: 'Refuse concessions (+18 Prestige, curbs dominant bloc −6% influence, but angers opposition & risks armed rebellion).'
  }
});

export function initSuccessionPipeline(g) {
  if (!g || typeof g !== 'object') return null;
  const sp = (g.successionPipeline ??= {
    version: 1,
    activeBargain: {},
    history: []
  });
  sp.activeBargain ??= {};
  sp.history ??= [];
  return sp;
}

function rankClaimants(g, realm, deceased, heir) {
  const people = Object.values(g.politics?.people || {}).filter(p => p?.alive && p.realm === realm);
  const candidates = [];
  const lawList = successionCandidates(g, realm) || [];
  const lawRank = new Map(lawList.map((p, idx) => [p.id, idx]));

  for (const person of people) {
    if (person.id === deceased?.id || isImprisoned(g,person.id) || crownPeaceActive(g,realm,person.id)) continue;
    const isHeir = person.id === heir?.id;
    const isSameHouse = person.house && (person.house === heir?.house || person.house === deceased?.house);
    const isBastard = (person.traits || []).includes('bastard') || person.bastard;
    const isAmbitious = (person.traits || []).includes('ambitious') || (person.personality?.boldness || 0) >= 55;
    const holdsClaim = Object.values(g.feudal?.claimants || {}).some(cl => cl.person === person.id && cl.realm === realm);
    const isCommander = Object.values(g.military?.armies || {}).some(a => a.commander === person.id);
    if (!isHeir && !isSameHouse && !holdsClaim && !lawRank.has(person.id)) continue;

    let score = 40;
    if (isHeir) score += 28;
    if (lawRank.has(person.id)) score += Math.max(0, 18 - lawRank.get(person.id) * 5);
    if (person.age >= 18 && person.age <= 55) score += 10;
    else if (person.age < 16) score -= 18;
    score += num(person.skills?.diplomacy) * 2.5 + num(person.skills?.martial) * 2.2 + num(person.skills?.stewardship) * 1.5;
    if (isBastard) score += isAmbitious ? 4 : -8;
    if (isAmbitious) score += 9;
    if (isCommander) score += 8;
    if (holdsClaim) score += 10;
    score += clamp(num(person.prestige) * 0.25, -10, 20);

    candidates.push({
      id: person.id,
      name: person.name,
      age: num(person.age || 20),
      isHeir,
      commandsArmy: isCommander,
      holdsClaim,
      isBastard: !!isBastard,
      isAmbitious: !!isAmbitious,
      claimScore: Math.round(score),
      role: isHeir ? 'Designated Heir' : isBastard ? 'Popular Bastard Claimant' : isCommander ? 'Marshal Claimant' : 'Dynastic Pretender'
    });
  }

  candidates.sort((a, b) => b.claimScore - a.claimScore || a.id.localeCompare(b.id));
  return candidates.slice(0, 5);
}

export function successionOutlook(g, realm, heir) {
  const court = g.politics?.realms?.[realm];
  const ruler = g.politics?.people?.[court?.ruler];
  if (!ruler || !heir) return null;
  const rival = rankClaimants(g, realm, ruler, heir).find(candidate => !candidate.isHeir);
  return { heir, rival, law: g.feudal?.titleLaws?.['k:' + realm]?.successionLaw || court.law };
}

function evaluateForeignOpportunist(g, world, realm, heirLegitimacy, topPretender) {
  if (!topPretender || heirLegitimacy >= 62) return null;
  const f = g.factions?.[realm];
  if (!f) return null;
  const neighbors = new Set();
  const ownedIds = new Set(Object.values(g.provinces || {}).filter(p => p.owner === realm).map(p => p.id));
  for (const mp of world?.provinces || []) {
    if (!ownedIds.has(mp.id)) continue;
    for (const nid of mp.neighbors || []) {
      const o = g.provinces?.[nid]?.owner;
      if (o && o !== realm && o !== 'independent') neighbors.add(o);
    }
  }
  let best = null;
  for (const rivalId of neighbors) {
    const rf = g.factions?.[rivalId];
    if (!rf) continue;
    const rel = num(rf.relations?.[realm] ?? f.relations?.[rivalId] ?? 0);
    if (rel > 5 || num(rf.treasury) < 180) continue;
    const opportunism = Math.round((-rel) + Math.min(35, num(rf.treasury) / 25) + (62 - heirLegitimacy) * 0.6);
    if (!best || opportunism > best.opportunism) {
      best = { realmId: rivalId, realmName: rf.name || rivalId, opportunism };
    }
  }
  return best && best.opportunism >= 28 ? best : null;
}

/**
 * Execute the full multi-stage succession transition pipeline when a ruler dies
 * or when a contested succession transition is triggered.
 */
export function runSuccessionTransition(g, world, realm, deceased, heir) {
  const sp = initSuccessionPipeline(g);
  const cp = initCausalPolitics(g, world);
  const ce = initCausalEconomy(g, world);
  const f = g?.factions?.[realm];
  if (!sp || !f || !heir) return null;

  const rPol = cp?.realms?.[realm];
  const rEcon = ce?.realms?.[realm];
  const law = g.feudal?.titleLaws?.['k:' + realm]?.successionLaw || g.politics?.realms?.[realm]?.law || 'primogeniture';

  // A second accession supersedes any unresolved bargain of the previous reign.
  delete sp.activeBargain[realm];
  // 1. Claimant ranking
  const claimants = rankClaimants(g, realm, deceased, heir);
  const topPretender = claimants.find(c => !c.isHeir) || null;
  const heirEntry = claimants.find(c => c.isHeir) || { claimScore: 55 };
  const claimantGap = topPretender ? (heirEntry.claimScore - topPretender.claimScore) : 30;

  // 2. Heir legitimacy recalibration from traits, age, fiscal health, and blocs
  const fiscalDrag = Math.round(num(rEcon?.fiscalStress) * 0.25) + (num(f.treasury) < 0 ? 12 : 0);
  const minorDrag = num(heir.age) < 18 ? 14 : 0;
  const domBloc = rPol?.dominantBloc || 'nobility';
  const domApproval = num(rPol?.blocs?.[domBloc]?.approval ?? 10);
  const blocShift = Math.round(domApproval * 0.18);
  const newLegitimacy = clamp(Math.round(num(f.legitimacy) + blocShift - fiscalDrag - minorDrag - (claimantGap < 5 ? 10 : 0)), 10, 96);
  f.legitimacy = newLegitimacy;

  // 3. Military commander loyalty evaluation
  const realmArmies = Object.values(g.armies || {}).filter(a => a.owner === realm);
  const milApproval = num(rPol?.blocs?.military?.approval ?? 10);
  const militaryLoyalty = clamp(Math.round(58 + milApproval * 0.45 + (newLegitimacy - 50) * 0.35 - (num(f.treasury) < 0 ? 15 : 0)), 10, 100);

  // 4. Power bloc reactions on transition
  const blocReactions = [];
  if (rPol) {
    for (const k of POWER_BLOC_KEYS) {
      const delta = newLegitimacy >= 65 ? 3 : newLegitimacy < 40 ? -8 : -3;
      rPol.blocs[k].approval = clamp(rPol.blocs[k].approval + delta, -100, 100);
      blocReactions.push({ bloc: k, approval: Math.round(rPol.blocs[k].approval), influence: rPol.blocs[k].influence });
    }
  }

  // 5. Foreign opportunism check
  const foreignBacker = evaluateForeignOpportunist(g, world, realm, newLegitimacy, topPretender);

  // 6. Determine emergent outcome class (4 plausible outcomes from state!)
  let outcome = 'smooth_accession';
  if (newLegitimacy < 36 && militaryLoyalty < 46 && topPretender && (domApproval < -5 || num(rEcon?.fiscalStress) >= 35)) {
    outcome = 'succession_civil_war';
  } else if (foreignBacker && topPretender && (newLegitimacy < 56 || claimantGap < 14)) {
    outcome = 'foreign_backed_crisis';
  } else if (newLegitimacy < 64 || claimantGap < 16 || num(rEcon?.fiscalStress) >= 28 || domApproval < 0) {
    outcome = 'coronation_bargain';
  }

  const transition = {
    id: `succ_${realm}_${g.turn || 0}`,
    realm,
    turn: g.turn || 0,
    year: g.year || 1450,
    law,
    deceasedName: deceased?.name || 'Late Sovereign',
    heirId: heir.id,
    heirName: heir.name,
    heirAge: num(heir.age || 20),
    heirLegitimacy: newLegitimacy,
    militaryLoyalty,
    fiscalStress: num(rEcon?.fiscalStress || 0),
    dominantBloc: domBloc,
    claimants,
    topPretender,
    foreignBacker,
    outcome,
    resolved: outcome === 'smooth_accession',
    chosenBargain: null,
    blocReactions
  };

  if (outcome === 'smooth_accession') {
    f.stability = clamp(num(f.stability) + 4, 0, 100);
    recordCausalEvent(g, {
      realmId: realm,
      category: 'succession',
      title: `Peaceful Accession of ${heir.name}`,
      narrative: `${heir.name} ascended cleanly under ${law} law (legitimacy ${newLegitimacy}%, military loyalty ${militaryLoyalty}%), preserving realm order`,
      causeTags: ['economy', 'politics', 'war'],
      tags: ['succession', 'legitimacy']
    });
  } else {
    sp.activeBargain[realm] = transition;
    if (topPretender) {
      addTypedGrievance(g, topPretender.id, {
        type: 'disputed_succession',
        source: `accession:${heir.id}`,
        weight: -15,
        durationTurns: 48,
        summary: `contested ${heir.name}'s right to the throne`
      });
    }
    if (foreignBacker && g.factions[foreignBacker.realmId]) {
      // Foreign backer spends 80g to fund the claimant and sour relations
      g.factions[foreignBacker.realmId].treasury -= 80;
      f.relations[foreignBacker.realmId] = clamp(num(f.relations?.[foreignBacker.realmId]) - 18, -100, 100);
    }
    if (outcome === 'succession_civil_war') {
      // Immediate civil war shock: unrest spike, military casualties, workforce impact
      f.stability = clamp(num(f.stability) - 16, 0, 100);
      const owned = Object.values(g.provinces || {}).filter(p => p.owner === realm);
      for (const pr of owned.slice(0, 4)) {
        pr.unrest = clamp(num(pr.unrest) + 18, 0, 100);
      }
      if (owned[0]) {
        applyCasualtiesToPopulation(g, realm, owned[0].id, 140);
      }
      for (const a of realmArmies) {
        a.infantry = Math.max(10, Math.round(num(a.infantry) * 0.85));
        a.morale = clamp(num(a.morale || 70) - 14, 15, 100);
      }
    }
    recordCausalEvent(g, {
      realmId: realm,
      category: 'succession',
      title: outcome === 'succession_civil_war'
        ? `Succession Civil War Against ${topPretender?.name || 'Claimants'}`
        : outcome === 'foreign_backed_crisis'
          ? `${foreignBacker.realmName} Backs ${topPretender?.name || 'Claimant'} at Accession`
          : `Coronation Bargain Required for ${heir.name}`,
      narrative: `${heir.name}'s accession under ${law} law (legitimacy ${newLegitimacy}%, fiscal stress ${transition.fiscalStress}/100) triggered ${outcome.replaceAll('_', ' ')}${topPretender ? ` led by ${topPretender.name}` : ''}`,
      causeTags: ['fiscal', 'shortage', 'battle', 'politics', 'debt'],
      tags: ['succession', outcome, 'crisis']
    });

  }

  sp.history.unshift({
    turn: transition.turn,
    year: transition.year,
    realm,
    heirName: heir.name,
    outcome,
    topPretender: topPretender?.name || null,
    foreignBacker: foreignBacker?.realmName || null
  });
  if (sp.history.length > 50) sp.history.length = 50;

  if (!transition.resolved && realm !== g.player) {
    aiResolveSuccessionBargain(g, world, realm);
  }
  return transition;
}

/**
 * Resolve an active Coronation Bargain (used identically by Player UI and AI).
 */
export function resolveSuccessionBargain(g, world, realm, bargainId) {
  const sp = initSuccessionPipeline(g);
  const active = sp?.activeBargain?.[realm];
  const f = g?.factions?.[realm];
  const def = Object.hasOwn(CORONATION_BARGAINS,bargainId) ? CORONATION_BARGAINS[bargainId] : null;
  if (!active || !f || !def) return { ok: false, msg: 'No active coronation bargain to resolve.' };

  const rPol = initCausalPolitics(g, world)?.realms?.[realm];
  const rEcon = initCausalEconomy(g, world)?.realms?.[realm];

  if (bargainId === 'confirm_noble_charters') {
    if (rPol?.blocs?.nobility) {
      rPol.blocs.nobility.approval = clamp(rPol.blocs.nobility.approval + 18, -100, 100);
      rPol.blocs.nobility.influence = clamp(rPol.blocs.nobility.influence + 6, 5, 65);
    }
    if (rEcon && !rEcon.charters.includes('noble_tax_exemption')) {
      rEcon.charters.push('noble_tax_exemption');
    }
    f.legitimacy = clamp(num(f.legitimacy) + 10, 0, 100);
    f.stability = clamp(num(f.stability) + 6, 0, 100);
  } else if (bargainId === 'merchant_coronation_loan') {
    f.treasury += 200;
    if (rEcon) rEcon.debt += 220;
    if (rPol?.blocs?.merchants) {
      rPol.blocs.merchants.approval = clamp(rPol.blocs.merchants.approval + 14, -100, 100);
      rPol.blocs.merchants.influence = clamp(rPol.blocs.merchants.influence + 5, 5, 65);
    }
    f.stability = clamp(num(f.stability) + 8, 0, 100);
  } else if (bargainId === 'military_donative') {
    if (f.treasury < 150) return { ok: false, msg: 'Need 150 gold to grant the army donative.' };
    f.treasury -= 150;
    if (rPol?.blocs?.military) {
      rPol.blocs.military.approval = clamp(rPol.blocs.military.approval + 20, -100, 100);
      rPol.blocs.military.influence = clamp(rPol.blocs.military.influence + 5, 5, 65);
    }
    f.legitimacy = clamp(num(f.legitimacy) + 8, 0, 100);
    f.stability = clamp(num(f.stability) + 7, 0, 100);
  } else if (bargainId === 'assert_absolutism') {
    f.prestige = num(f.prestige) + 18;
    const dom = rPol?.dominantBloc || 'nobility';
    if (rPol?.blocs?.[dom]) {
      rPol.blocs[dom].influence = clamp(rPol.blocs[dom].influence - 6, 5, 65);
      rPol.blocs[dom].approval = clamp(rPol.blocs[dom].approval - 14, -100, 100);
    }
    f.stability = clamp(num(f.stability) - 5, 0, 100);
    if (active.topPretender) {
      addTypedGrievance(g, active.topPretender.id, {
        type: 'absolutist_coronation',
        source: active.heirId,
        weight: -12,
        durationTurns: 48,
        summary: `resented ${active.heirName}'s refusal of coronation concessions`
      });
    }
  }

  active.resolved = true;
  active.chosenBargain = bargainId;
  const record = sp.history.find(h => h.realm === realm && h.turn === active.turn && h.heirName === active.heirName);
  if (record) record.settlement = def.name;
  const entry=g.politics?.realms?.[realm]?.crownHistory?.[0];
  if(entry&&entry.heirId===active.heirId&&entry.turn===active.turn)entry.bargain=def.name;
  delete sp.activeBargain[realm];
  if (g.politics?.realms?.[realm]?.claimantCrisis && bargainId !== 'assert_absolutism') {
    delete g.politics.realms[realm].claimantCrisis;
  }

  recordCausalEvent(g, {
    realmId: realm,
    category: 'succession',
    title: `${active.heirName} Enacted ${def.name}`,
    narrative: `${active.heirName} settled the succession via ${def.name}, reshaping estate power and crown legitimacy`,
    causeTags: ['succession', 'crisis'],
    tags: ['succession', 'bargain', bargainId]
  });

  if (realm === g.player && Array.isArray(g.log)) {
    g.log.unshift({ date: `${g.year || 1450} · month ${(g.month || 0) + 1}`, text: `Coronation Bargain: ${def.name} enacted.` });
    g.log = g.log.slice(0, 35);
  }

  return { ok: true, msg: `Enacted ${def.name}.`, transition: active };
}

/**
 * AI realms evaluate and choose among the exact same coronation bargains as the player.
 */
export function aiResolveSuccessionBargain(g, world, realm) {
  const sp = initSuccessionPipeline(g);
  const active = sp?.activeBargain?.[realm];
  const f = g?.factions?.[realm];
  if (!active || !f) return null;

  let choice = 'confirm_noble_charters';
  if (active.militaryLoyalty < 50 && f.treasury >= 170) {
    choice = 'military_donative';
  } else if (f.treasury < 100 || active.fiscalStress >= 40) {
    choice = 'merchant_coronation_loan';
  } else if (active.heirLegitimacy >= 56 && active.militaryLoyalty >= 65) {
    choice = 'assert_absolutism';
  }
  return resolveSuccessionBargain(g, world, realm, choice);
}

export function successionPipelineView(g, realm = g?.player) {
  const sp = initSuccessionPipeline(g);
  if (!sp || !realm) return null;
  return {
    activeBargain: sp.activeBargain[realm] || null,
    history: sp.history.filter(h => h.realm === realm).slice(0, 6),
    bargains: Object.values(CORONATION_BARGAINS)
  };
}
