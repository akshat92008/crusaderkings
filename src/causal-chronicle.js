/**
 * Reign 1450 — Causal Chronicle Storytelling Engine.
 * Automatically links economic shocks, fiscal loans, power-bloc concessions,
 * Crossroads transformations, treaties, battles, and succession crises into
 * readable multi-step cause -> effect historical chains.
 * Deterministic (zero Math.random), serializable.
 */

const num = n => (Number.isFinite(n) ? n : 0);

export function initCausalChronicle(g) {
  if (!g || typeof g !== 'object') return null;
  const cc = (g.causalChronicle ??= {
    version: 1,
    nextId: 1,
    events: [],
    chains: []
  });
  cc.events ??= [];
  cc.chains ??= [];
  cc.nextId ??= cc.events.length + 1;
  return cc;
}

/**
 * Find the most recent related causal event in a realm within a turn window
 * to link emergent multi-step history chains automatically.
 */
export function findRecentCause(g, realmId, tags = [], maxAgeTurns = 48) {
  const cc = g?.causalChronicle;
  if (!cc?.events?.length) return null;
  const turn = num(g.turn);
  const tagSet = new Set(tags);
  for (const ev of cc.events) {
    if (ev.realmId !== realmId) continue;
    if (turn - num(ev.turn) > maxAgeTurns) break;
    if (!tagSet.size || (ev.tags || []).some(t => tagSet.has(t))) {
      return ev;
    }
  }
  return null;
}

/**
 * Record a systemic event and automatically attach it to an existing causal chain
 * when a matching antecedent cause occurred recently.
 */
export function recordCausalEvent(g, {
  realmId,
  category = 'state',
  title = 'Realm Event',
  narrative = '',
  causeId = null,
  causeTags = [],
  tags = [],
  consequence = ''
} = {}) {
  const cc = initCausalChronicle(g);
  if (!cc || !realmId) return null;

  const year = num(g.year || 1450);
  const turn = num(g.turn || 0);
  const id = `cev_${cc.nextId++}`;

  let resolvedCause = causeId ? cc.events.find(e => e.id === causeId) : null;
  if (!resolvedCause && causeTags.length) {
    resolvedCause = findRecentCause(g, realmId, causeTags, 60);
  }

  const event = {
    id,
    realmId,
    year,
    turn,
    category,
    title,
    narrative: narrative || title,
    consequence,
    causeId: resolvedCause?.id || null,
    causeTitle: resolvedCause?.title || null,
    tags: [...new Set([category, ...tags])]
  };

  cc.events.unshift(event);
  if (cc.events.length > 180) cc.events.length = 180;

  // Build or extend a linked multi-step historical chain
  if (resolvedCause) {
    let chain = cc.chains.find(ch => ch.realmId === realmId && ch.eventIds.includes(resolvedCause.id));
    if (!chain) {
      chain = {
        id: `chain_${resolvedCause.id}`,
        realmId,
        startYear: resolvedCause.year,
        lastYear: year,
        eventIds: [resolvedCause.id],
        steps: [{ year: resolvedCause.year, title: resolvedCause.title, narrative: resolvedCause.narrative }],
        summary: ''
      };
      cc.chains.unshift(chain);
    }
    if (!chain.eventIds.includes(id)) {
      chain.eventIds.push(id);
      chain.lastYear = year;
      chain.steps.push({ year, title, narrative: narrative || title });
      if (chain.steps.length > 6) chain.steps = chain.steps.slice(-6);
    }
    chain.summary = synthesizeChainSummary(chain);
    // Keep most recent chains at the top
    cc.chains.sort((a, b) => b.lastYear - a.lastYear || b.eventIds.length - a.eventIds.length);
    if (cc.chains.length > 40) cc.chains.length = 40;
  }

  return event;
}

export function synthesizeChainSummary(chain) {
  if (!chain?.steps?.length) return '';
  if (chain.steps.length === 1) return `${chain.steps[0].year}: ${chain.steps[0].narrative}`;
  const parts = chain.steps.map((s, idx) => {
    const clean = String(s.narrative || s.title).replace(/\.$/, '');
    if (idx === 0) return `In ${s.year}, ${clean}`;
    if (idx === chain.steps.length - 1) return `ultimately leading (${s.year}) to: ${clean}`;
    return `which prompted (${s.year}) ${clean}`;
  });
  return `${parts.join(' → ')}.`;
}

export function causalChronicleView(g, realmId = g?.player) {
  const cc = initCausalChronicle(g);
  if (!cc || !realmId) return { chains: [], events: [] };
  const chains = cc.chains.filter(ch => ch.realmId === realmId).slice(0, 8);
  const events = cc.events.filter(ev => ev.realmId === realmId).slice(0, 14);
  return {
    chains,
    events,
    totalLinkedEvents: cc.events.filter(ev => ev.realmId === realmId && ev.causeId).length
  };
}
