/**
 * Reign 1450 — Multi-Clause Treaty Negotiation & Diplomatic Credibility Engine.
 * Supports multi-clause peace conferences (province cessions, war reparations, gold indemnities,
 * trade concessions, humiliations, truce extensions, dynastic pledges) with transparent War Score
 * budgets, AI acceptance breakdown, and realm credibility tracking.
 * Deterministic (zero Math.random), serializable.
 */
import { controller, transferProvince, settleOccupations } from './campaign-war.js';
import { endWar, warExhaustion } from './political-conflict.js';
import { addDiplomaticThreat } from './diplomacy-systems.js';
import { recordCausalEvent } from './causal-chronicle.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);
const pair = (a, b) => [a, b].sort().join('|');

export const TREATY_CLAUSES = Object.freeze({
  cede_province:    { id: 'cede_province',    name: 'Cede Border Province',    baseCost: 26, category: 'territory', desc: 'Transfers legal ownership of an occupied or border province.' },
  war_reparations:  { id: 'war_reparations',  name: 'War Reparations (36 mo)', baseCost: 18, category: 'finance',   desc: 'Loser transfers 15% of monthly tax receipts for 3 years.' },
  gold_indemnity:   { id: 'gold_indemnity',   name: 'Treasury Indemnity',      baseCost: 12, category: 'finance',   desc: 'Immediate gold payment of up to 240g.' },
  trade_concession: { id: 'trade_concession', name: 'Mercantile Concession',   baseCost: 14, category: 'commerce',  desc: 'Establishes favorable merchant treaty and lowers tariffs.' },
  humiliate_rival:  { id: 'humiliate_rival',  name: 'Humiliate Rival Court',   baseCost: 15, category: 'prestige',  desc: '+18 prestige to victor, −20 prestige to defeated court.' },
  extend_truce:     { id: 'extend_truce',     name: 'Extended 5-Year Truce',   baseCost: -8, category: 'concession',desc: 'Guarantees a 60-month peace window, making terms easier to accept.' },
  dynastic_pledge:  { id: 'dynastic_pledge',  name: 'Dynastic Non-Aggression', baseCost: -10,category: 'concession',desc: 'Seals a 48-month non-aggression pact alongside peace.' }
});

export function initTreatySystem(g) {
  if (!g || typeof g !== 'object') return null;
  const ts = (g.treaties ??= {
    version: 1,
    lastTick: -1,
    credibility: {},
    reparations: [],
    archive: []
  });
  ts.credibility ??= {};
  ts.reparations ??= [];
  ts.archive ??= [];
  for (const rid of Object.keys(g.factions || {})) {
    if (rid === 'independent') continue;
    ts.credibility[rid] ??= 75;
  }
  return ts;
}

export function realmCredibility(g, realmId) {
  const ts = initTreatySystem(g);
  return Math.round(clamp(num(ts?.credibility?.[realmId] ?? 75), 0, 100));
}

export function recordDiplomaticBreach(g, realmId, reason = 'treaty breach', penalty = 18) {
  const ts = initTreatySystem(g);
  if (!ts || !realmId) return 75;
  ts.credibility[realmId] = Math.round(clamp((ts.credibility[realmId] ?? 75) - Math.abs(penalty), 0, 100));
  ts.archive.unshift({ turn: g.turn || 0, year: g.year || 1450, type: 'breach', realmId, reason, delta: -Math.abs(penalty) });
  ts.archive = ts.archive.slice(0, 60);
  return ts.credibility[realmId];
}

export function recordDiplomaticHonor(g, realmId, reason = 'honored commitment', bonus = 6) {
  const ts = initTreatySystem(g);
  if (!ts || !realmId) return 75;
  ts.credibility[realmId] = Math.round(clamp((ts.credibility[realmId] ?? 75) + Math.abs(bonus), 0, 100));
  return ts.credibility[realmId];
}

export function provinceWarScoreCost(g, provinceId, occupiedByProposer = false) {
  const p = g?.provinces?.[provinceId];
  if (!p) return 30;
  const base = 18 + Math.round(num(p.development) * 1.4) + num(p.buildings?.fort) * 5;
  return Math.round(clamp(occupiedByProposer ? base * 0.85 : base * 1.25, 16, 55));
}

export function eligibleCessionProvinces(g, world, proposer, target, warId = null) {
  const names = new Map((world?.provinces || []).map(p => [p.id, p.name]));
  const rows = [];
  for (const pr of Object.values(g.provinces || {})) {
    if (pr.owner !== target) continue;
    const occ = g.campaignWar?.occupations?.[pr.id];
    const occupiedByProposer = occ?.by === proposer;
    const meta = (world?.provinces || []).find(x => x.id === pr.id);
    const bordersProposer = (meta?.neighbors || []).some(nid => g.provinces?.[nid]?.owner === proposer || controller(g, nid) === proposer);
    if (!occupiedByProposer && !bordersProposer) continue;
    rows.push({
      id: pr.id,
      name: names.get(pr.id) || pr.id,
      occupied: occupiedByProposer,
      cost: provinceWarScoreCost(g, pr.id, occupiedByProposer)
    });
  }
  return rows.sort((a, b) => Number(b.occupied) - Number(a.occupied) || a.cost - b.cost || a.id.localeCompare(b.id));
}

/**
 * Evaluate a multi-clause peace or diplomatic treaty proposal with full explainability breakdown.
 */
export function evaluateTreatyProposal(g, world, { proposer, target, warId = null, clauses = [] } = {}) {
  initTreatySystem(g);
  const pFac = g?.factions?.[proposer];
  const tFac = g?.factions?.[target];
  if (!pFac || !tFac || proposer === target) {
    return { accepted: false, acceptanceScore: -100, warScoreAvailable: 0, totalCost: 0, breakdown: [], summary: 'Invalid diplomatic parties.' };
  }

  const war = warId ? g.conflict?.wars?.[warId] : Object.values(g.conflict?.wars || {}).find(w => w.status === 'active' && pair(w.attacker, w.defender) === pair(proposer, target));
  const ourWarScore = war ? (war.attacker === proposer ? num(war.score) : -num(war.score)) : 0;
  const targetExhaustion = war ? warExhaustion(g, target, war) : 0;
  const proposerCred = realmCredibility(g, proposer);

  let totalCost = 0;
  const clauseSummaries = [];
  for (const cl of clauses) {
    const def = TREATY_CLAUSES[cl.type];
    if (!def) continue;
    if (cl.type === 'cede_province' && cl.provinceId) {
      const occ = g.campaignWar?.occupations?.[cl.provinceId]?.by === proposer;
      const cost = provinceWarScoreCost(g, cl.provinceId, occ);
      totalCost += cost;
      clauseSummaries.push(`Cede ${cl.provinceId} (${cost} WS)`);
    } else {
      totalCost += def.baseCost;
      clauseSummaries.push(`${def.name} (${def.baseCost >= 0 ? def.baseCost : def.baseCost} WS)`);
    }
  }

  const breakdown = [];
  const baseReluctance = war ? -18 : -24;
  breakdown.push({ label: 'Base Court Reluctance', value: baseReluctance });

  if (war) {
    const wsContrib = Math.round(ourWarScore * 0.95);
    breakdown.push({ label: `War Score (${ourWarScore >= 0 ? '+' : ''}${ourWarScore})`, value: wsContrib });
    if (targetExhaustion > 0) {
      const exContrib = Math.round(targetExhaustion * 0.45);
      breakdown.push({ label: `Enemy War Exhaustion (${Math.round(targetExhaustion)}%)`, value: exContrib });
    }
  } else {
    const relContrib = Math.round(num(tFac.relations?.[proposer]) * 0.45);
    breakdown.push({ label: `Bilateral Opinion (${num(tFac.relations?.[proposer])})`, value: relContrib });
  }

  const costPenalty = -Math.round(totalCost * 0.85);
  breakdown.push({ label: `Treaty Demands Cost (${totalCost} WS)`, value: costPenalty });

  const credDelta = Math.round((proposerCred - 65) * 0.35);
  if (credDelta !== 0) {
    breakdown.push({ label: `Proposer Credibility (${proposerCred}/100)`, value: credDelta });
  }

  // Relative military strength leverage
  const ownTroops = Object.values(g.armies || {}).filter(a => a.owner === proposer).reduce((s, a) => s + num(a.infantry) + num(a.archers) + num(a.cavalry), 0);
  const targetTroops = Object.values(g.armies || {}).filter(a => a.owner === target).reduce((s, a) => s + num(a.infantry) + num(a.archers) + num(a.cavalry), 0);
  const strengthBonus = Math.round(clamp(((ownTroops / Math.max(40, targetTroops)) - 1) * 18, -20, 26));
  if (strengthBonus !== 0) {
    breakdown.push({ label: 'Military Strength Balance', value: strengthBonus });
  }

  // Debt / fiscal crisis pressure on target makes them more eager for peace
  const targetStress = g.causalEconomy?.realms?.[target]?.fiscalStress || 0;
  if (targetStress >= 30) {
    const stressBonus = Math.round((targetStress - 25) * 0.3);
    breakdown.push({ label: `Target Fiscal Stress (${targetStress}/100)`, value: stressBonus });
  }

  const acceptanceScore = breakdown.reduce((s, x) => s + x.value, 0);
  const accepted = acceptanceScore >= 0;

  return {
    accepted,
    acceptanceScore,
    warScoreAvailable: Math.max(0, Math.round(ourWarScore + 15)),
    totalCost,
    credibilityProposer: proposerCred,
    breakdown,
    clauses: clauseSummaries,
    summary: accepted
      ? `${tFac.name} will accept this treaty (score +${acceptanceScore}).`
      : `${tFac.name} rejects these terms (score ${acceptanceScore}). Reduce demands or raise war score.`
  };
}

/**
 * Execute an accepted multi-clause treaty proposal atomically.
 */
export function executeTreatyProposal(g, world, { proposer, target, warId = null, clauses = [] } = {}) {
  const ts = initTreatySystem(g);
  const evalRes = evaluateTreatyProposal(g, world, { proposer, target, warId, clauses });
  if (!evalRes.accepted) {
    return { ok: false, msg: evalRes.summary, evaluation: evalRes };
  }

  const pFac = g.factions[proposer];
  const tFac = g.factions[target];
  const war = warId ? g.conflict?.wars?.[warId] : Object.values(g.conflict?.wars || {}).find(w => w.status === 'active' && pair(w.attacker, w.defender) === pair(proposer, target));

  let truceMonths = 36;
  let provincesCeded = 0;
  const appliedNotes = [];

  for (const cl of clauses) {
    if (cl.type === 'cede_province' && cl.provinceId && g.provinces?.[cl.provinceId]?.owner === target) {
      // Do not annex target's last province unless war score is overwhelming (>=75)
      const targetLand = Object.values(g.provinces).filter(p => p.owner === target);
      if (targetLand.length > 1 || (war && Math.abs(war.score) >= 75)) {
        transferProvince(g, cl.provinceId, proposer);
        provincesCeded++;
        appliedNotes.push(`ceded ${cl.provinceId}`);
      }
    } else if (cl.type === 'war_reparations') {
      ts.reparations.push({
        id: `rep_${g.turn || 0}_${target}_${proposer}`,
        payer: target,
        payee: proposer,
        rate: 0.15,
        untilTurn: (g.turn || 0) + 36
      });
      appliedNotes.push('war reparations (15% tax for 36 mo)');
    } else if (cl.type === 'gold_indemnity') {
      const amount = Math.min(240, Math.max(60, Math.round(Math.max(0, tFac.treasury) * 0.45)));
      tFac.treasury -= amount;
      pFac.treasury += amount;
      appliedNotes.push(`${amount}g indemnity`);
    } else if (cl.type === 'trade_concession') {
      pFac.treaties[target] = 'trade';
      tFac.treaties[proposer] = 'trade';
      appliedNotes.push('mercantile concession');
    } else if (cl.type === 'humiliate_rival') {
      pFac.prestige = (pFac.prestige || 0) + 18;
      tFac.prestige = Math.max(0, (tFac.prestige || 0) - 20);
      appliedNotes.push('court humiliation');
    } else if (cl.type === 'extend_truce') {
      truceMonths += 24;
      appliedNotes.push('extended 5-year truce');
    } else if (cl.type === 'dynastic_pledge') {
      g.diplomacy ??= { version: 1, pacts: {}, guarantees: {}, aid: {}, passage: {}, tributes: {}, hostages: {}, coalitions: {}, threat: {}, history: [], lastTick: -1 };
      g.diplomacy.pacts[pair(proposer, target)] = { members: [proposer, target], until: (g.turn || 0) + 48 };
      appliedNotes.push('dynastic non-aggression pact');
    }
  }

  if (provincesCeded > 0) {
    addDiplomaticThreat(g, proposer, provincesCeded * 8);
  }

  if (war && war.status === 'active') {
    settleOccupations(g, war, 'white');
    endWar(g, war, clauses.length ? 'negotiated_treaty' : 'white');
  }

  g.conflict ??= { version: 1, wars: {}, truces: {}, claims: {}, factions: {}, schemes: {}, council: {}, history: [] };
  g.conflict.truces ??= {};
  g.conflict.truces[pair(proposer, target)] = Math.max(g.conflict.truces[pair(proposer, target)] || 0, (g.turn || 0) + truceMonths);

  recordDiplomaticHonor(g, proposer, 'negotiated settlement', 3);
  const summary = `Treaty signed between ${pFac.name} and ${tFac.name}: ${appliedNotes.join(', ') || 'white peace'}.`;
  recordCausalEvent(g, {
    realmId: proposer,
    category: 'diplomacy',
    title: `Treaty Signed with ${tFac.name}`,
    narrative: `${pFac.name} concluded a multi-clause accord with ${tFac.name} (${appliedNotes.join(', ') || 'white peace'})`,
    causeTags: ['war', 'battle', 'shortage', 'fiscal'],
    tags: ['treaty', 'diplomacy']
  });
  ts.archive.unshift({ turn: g.turn || 0, year: g.year || 1450, type: 'treaty', proposer, target, clauses: appliedNotes, summary });
  ts.archive = ts.archive.slice(0, 60);
  if (Array.isArray(g.log)) {
    g.log.unshift({ date: `${g.year || 1450} · month ${(g.month || 0) + 1}`, text: summary });
    g.log = g.log.slice(0, 35);
  }

  return { ok: true, msg: summary, evaluation: evalRes };
}

export function tickTreatySystem(g, world = null) {
  const ts = initTreatySystem(g);
  if (!ts || ts.lastTick === g.turn) return ts;
  ts.lastTick = g.turn;

  // Tick active monthly war reparations
  const active = [];
  for (const rep of ts.reparations) {
    if (rep.untilTurn <= g.turn || !g.factions[rep.payer] || !g.factions[rep.payee]) continue;
    const payer = g.factions[rep.payer];
    const payee = g.factions[rep.payee];
    const ownedCount = Object.values(g.provinces || {}).filter(p => p.owner === rep.payer).length;
    if (!ownedCount) continue;
    const transfer = Math.max(8, Math.min(75, Math.round(ownedCount * 6 * rep.rate + Math.max(0, payer.treasury) * 0.015)));
    payer.treasury -= transfer;
    payee.treasury += transfer;
    active.push(rep);
  }
  ts.reparations = active;

  // Gradual diplomatic credibility recovery every 6 months
  if (g.turn % 6 === 0) {
    for (const rid of Object.keys(ts.credibility)) {
      if (ts.credibility[rid] < 75) ts.credibility[rid] = Math.min(75, ts.credibility[rid] + 1);
    }
  }

  return ts;
}
