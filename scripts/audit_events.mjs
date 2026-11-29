import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import {
 EVENTS,
 SOVEREIGN_CONTENT_EVENTS,
 DECISIONS,
 SOVEREIGN_MANDATES,
 ALL_EVENTS,
 ALL_DECISIONS,
 allContentStats
} from '../src/expanded-content.js';
import {
 EMERGENT_EVENTS,
 REACTIVE_EMERGENT_EVENTS,
 EXTENDED_EMERGENT_EVENTS,
 EXTENDED_REACTIVE_EVENTS,
 DLC_EMERGENT_EVENTS,
 EMERGENT_DECISIONS,
 EXTENDED_EMERGENT_DECISIONS
} from '../src/emergent-content.js';
import { REGIONAL_DECISIONS } from '../src/chronicle-systems.js';
import { createGame, advanceMonth } from '../src/simulation.js';
import { buildHistoricalWorld, expandHistoricalWorld } from '../src/historical-world.js';

function normText(s) {
 return String(s || '')
  .toLowerCase()
  .replace(/[^a-z0-9\s]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();
}

function reachableGraph(events) {
 const byId = new Map(events.map(e => [e.id, e]));
 const roots = events.filter(e => String(e.trigger || '') !== 'followup');
 const visited = new Set();
 const queue = roots.map(e => e.id);
 while (queue.length) {
  const id = queue.shift();
  if (visited.has(id)) continue;
  visited.add(id);
  const ev = byId.get(id);
  if (!ev) continue;
  for (const ch of ev.choices || []) {
   if (ch?.next && byId.has(ch.next) && !visited.has(ch.next)) {
    queue.push(ch.next);
   }
  }
 }
 const unreachableFollowUps = events
  .filter(e => String(e.trigger || '') === 'followup' && !visited.has(e.id))
  .map(e => e.id);
 return { roots: roots.length, reachableCount: visited.size, unreachableFollowUps };
}

export function runEventAudit({ simulateHorizons = true, writeReport = simulateHorizons } = {}) {
 const canonicalStats = allContentStats();
 const allEvents = [
  ...EVENTS.map(e => ({ ...e, _source: 'baseline' })),
  ...SOVEREIGN_CONTENT_EVENTS.map(e => ({ ...e, _source: 'sovereign' })),
  ...EMERGENT_EVENTS.map(e => ({ ...e, _source: 'emergent' })),
  ...EXTENDED_EMERGENT_EVENTS.map(e => ({ ...e, _source: 'extended_emergent' })),
  ...EXTENDED_REACTIVE_EVENTS.map(e => ({ ...e, _source: 'extended_reactive' }))
 ];
 const supplementalEmergentEvents = [
  ...REACTIVE_EMERGENT_EVENTS.map(e => ({ ...e, _source: 'reactive_emergent' })),
  ...DLC_EMERGENT_EVENTS.map(e => ({ ...e, _source: 'dlc_emergent' }))
 ];
 const combinedEvents = [...allEvents, ...supplementalEmergentEvents];

 const idCounts = new Map();
 const byId = new Map();
 for (const ev of combinedEvents) {
  idCounts.set(ev.id, (idCounts.get(ev.id) || 0) + 1);
  if (!byId.has(ev.id)) byId.set(ev.id, ev);
 }
 const duplicateIds = [...idCounts.entries()].filter(([, c]) => c > 1).map(([id, count]) => ({ id, count }));

 const reachableTriggerIds = [];
 const followUpOnlyIds = [];
 const referencedFollowUps = new Set();
 const orphanFollowUps = [];
 const choiceCountDistribution = {};
 const effectsDistribution = {};
 const categoryCounts = {};
 const titleCounts = new Map();
 const descStemMap = new Map();
 const regionReligionCoverage = { regions: 0, religions: 0, governments: 0, cultures: 0, global: 0 };

 for (const ev of combinedEvents) {
  categoryCounts[ev.category || 'Uncategorized'] = (categoryCounts[ev.category || 'Uncategorized'] || 0) + 1;
  const trig = String(ev.trigger || '');
  if (trig === 'followup') followUpOnlyIds.push(ev.id);
  else reachableTriggerIds.push(ev.id);

  if (trig.startsWith('region_')) regionReligionCoverage.regions++;
  else if (/faith|religion|heresy|piety|crusade|holywar/i.test(trig + ' ' + ev.category)) regionReligionCoverage.religions++;
  else if (/gov|council|estate|republic|shogun|sultan|nomad/i.test(trig + ' ' + ev.category)) regionReligionCoverage.governments++;
  else if (/culture|heritage|language/i.test(trig + ' ' + ev.category)) regionReligionCoverage.cultures++;
  else regionReligionCoverage.global++;

  const tNorm = normText(ev.title);
  titleCounts.set(tNorm, (titleCounts.get(tNorm) || 0) + 1);

  const dWords = normText(ev.description).split(' ').slice(0, 12).join(' ');
  if (dWords) descStemMap.set(dWords, (descStemMap.get(dWords) || 0) + 1);

  const choices = Array.isArray(ev.choices) ? ev.choices : [];
  choiceCountDistribution[choices.length] = (choiceCountDistribution[choices.length] || 0) + 1;

  for (const ch of choices) {
   if (ch?.next) {
    referencedFollowUps.add(ch.next);
    if (!byId.has(ch.next)) orphanFollowUps.push({ from: ev.id, missingNext: ch.next });
   }
   for (const key of Object.keys(ch?.effects || {})) {
    effectsDistribution[key] = (effectsDistribution[key] || 0) + 1;
   }
  }
 }

 const duplicateTitles = [...titleCounts.entries()].filter(([, c]) => c > 1).map(([title, count]) => ({ title, count }));
 const nearDuplicateDescriptions = [...descStemMap.entries()].filter(([, c]) => c > 1).map(([stem, count]) => ({ stem, count }));

 const qualityTiers = { tierA: 0, tierB: 0, tierC: 0, utility: 0 };
 for (const ev of combinedEvents) {
  const choices = Array.isArray(ev.choices) ? ev.choices : [];
  const hasNext = choices.some(c => Boolean(c?.next));
  const effectKeys = new Set(choices.flatMap(c => Object.keys(c?.effects || {})));
  const isSpecific = !['land', 'followup'].includes(String(ev.trigger || ''));
  if (ev.trigger === 'followup' && choices.length <= 2 && effectKeys.size <= 2) {
   qualityTiers.utility++;
  } else if (hasNext || (choices.length >= 3 && effectKeys.size >= 3 && isSpecific)) {
   qualityTiers.tierA++;
  } else if (choices.length >= 2 && effectKeys.size >= 2) {
   qualityTiers.tierB++;
  } else {
   qualityTiers.tierC++;
  }
 }

 const graphStats = reachableGraph(allEvents);
 const fullGraphStats = reachableGraph(combinedEvents);

 // Decisions & Mandates Audit
 const allDecisions = [
  ...DECISIONS.map(d => ({ ...d, _source: 'baseline' })),
  ...SOVEREIGN_MANDATES.map(d => ({ ...d, _source: 'sovereign_mandate' })),
  ...EMERGENT_DECISIONS.map(d => ({ ...d, _source: 'emergent' })),
  ...EXTENDED_EMERGENT_DECISIONS.map(d => ({ ...d, _source: 'extended_emergent' }))
 ];
 const decIdCounts = new Map();
 for (const d of allDecisions) {
  decIdCounts.set(d.id, (decIdCounts.get(d.id) || 0) + 1);
 }
 const duplicateDecisionIds = [...decIdCounts.entries()].filter(([, c]) => c > 1).map(([id, count]) => ({ id, count }));
 const reachableDecisions = allDecisions.filter(d => typeof d.id === 'string' && d.id.length > 0).length;

 let simulatedEncounters = null;
 if (simulateHorizons) {
  const base = JSON.parse(readFileSync('data/world.json', 'utf8'));
  const hist = JSON.parse(readFileSync('data/historical-polities-1450.json', 'utf8'));
  const world = expandHistoricalWorld(buildHistoricalWorld(base, hist));
  const seen10y = new Set();
  const seen25y = new Set();
  const observedDecisions = new Set();
  const lastSeenTurn = new Map();
  const repeatIntervals = [];

  for (const realm of ['vijayanagara', 'england', 'ottomans']) {
   const g = createGame(world, realm);
   g.kingdom.difficulty = 'peaceful';
   const months = realm === 'vijayanagara' ? 300 : 120;
   for (let m = 0; m < months; m++) {
    advanceMonth(g, world);
    const active = g.expanded?.realms?.[realm]?.active;
    if (active?.id) {
     if (m < 120) seen10y.add(active.id);
     seen25y.add(active.id);
     if (realm === 'vijayanagara') {
      const prev = lastSeenTurn.get(active.id);
      if (prev !== undefined && prev !== g.turn && m - prev > 1) repeatIntervals.push(m - prev);
      lastSeenTurn.set(active.id, g.turn);
     }
    }
    for (const h of g.expanded?.history || []) {
     if (h.kind === 'event' || h.kind === 'opened' || h.kind === 'followup') {
      if (m < 120) seen10y.add(h.id);
      seen25y.add(h.id);
     }
     if (h.kind === 'decision') observedDecisions.add(h.id);
    }
    for (const did of Object.keys(g.expanded?.realms?.[realm]?.decisions || {})) {
     observedDecisions.add(did);
    }
   }
  }
  simulatedEncounters = {
   realmsSampled: ['vijayanagara', 'england', 'ottomans'],
   unique10y: seen10y.size,
   unique25y: seen25y.size,
   observedDecisions: observedDecisions.size,
   repeatCount25y: repeatIntervals.length,
   minRepeatMonths: repeatIntervals.length ? Math.min(...repeatIntervals) : null
  };
 }

 const report = {
  generatedAt: new Date().toISOString(),
  canonicalStats,
  events: {
   definitions: allEvents.length,
   supplementalReactiveAndDlc: supplementalEmergentEvents.length,
   totalWithSupplemental: combinedEvents.length,
   unique: new Set(allEvents.map(e => e.id)).size,
   uniqueWithSupplemental: byId.size,
   duplicateIds,
   reachable: graphStats.reachableCount,
   reachableWithSupplemental: fullGraphStats.reachableCount,
   unreachableFollowUps: fullGraphStats.unreachableFollowUps,
   observed10y: simulatedEncounters?.unique10y ?? null,
   observed25y: simulatedEncounters?.unique25y ?? null
  },
  decisions: {
   definitions: allDecisions.length,
   regionalCharterDecisions: Object.keys(REGIONAL_DECISIONS).length,
   unique: decIdCounts.size,
   duplicateIds: duplicateDecisionIds,
   reachable: reachableDecisions,
   observed: simulatedEncounters?.observedDecisions ?? null
  },
  // Legacy top-level keys retained for compatibility with existing tests/report consumers
  totalIds: allEvents.length,
  uniqueIds: new Set(allEvents.map(e => e.id)).size,
  duplicateIds,
  reachableTriggerCount: reachableTriggerIds.length,
  followUpOnlyCount: followUpOnlyIds.length,
  referencedFollowUpCount: referencedFollowUps.size,
  orphanFollowUps,
  duplicateTitleCount: duplicateTitles.length,
  nearDuplicateDescriptionStemCount: nearDuplicateDescriptions.length,
  choiceCountDistribution,
  effectsDistribution: Object.fromEntries(Object.entries(effectsDistribution).sort((a, b) => b[1] - a[1]).slice(0, 24)),
  regionReligionCoverage,
  categoryCounts,
  qualityTiers,
  simulatedEncounters
 };

 if (writeReport) {
  mkdirSync('verification', { recursive: true });
  writeFileSync('verification/event-audit.json', JSON.stringify(report, null, 2) + '\n', 'utf8');
 }
 return report;
}

if (import.meta.url === `file://${process.argv[1]}`) {
 const rep = runEventAudit({ simulateHorizons: true });
 console.log(
  `Event Audit: events defs=${rep.events.definitions} (with supplemental=${rep.events.totalWithSupplemental}), ` +
  `unique=${rep.events.unique}, reachable=${rep.events.reachable}, dupes=${rep.events.duplicateIds.length}, orphans=${rep.orphanFollowUps.length} | ` +
  `decisions defs=${rep.decisions.definitions} (+${rep.decisions.regionalCharterDecisions} regional), unique=${rep.decisions.unique}, dupes=${rep.decisions.duplicateIds.length}`
 );
 if (rep.simulatedEncounters) {
  console.log(
   `Simulated encounters (3 starts): events 10y=${rep.simulatedEncounters.unique10y}, 25y=${rep.simulatedEncounters.unique25y}, ` +
   `decisions=${rep.simulatedEncounters.observedDecisions}`
  );
 }
 if (rep.events.duplicateIds.length || rep.decisions.duplicateIds.length || rep.orphanFollowUps.length) {
  process.exit(1);
 }
}
