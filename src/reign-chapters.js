/**
 * Sovereign: 1450 — Original Identity Pillar 2: Monarch Reign Chapters & Legacy Epithets
 * Tracks 3 concrete per-monarch Reign Objectives, milestone progress, chronicled
 * epithets, and a Dynasty Legacy Summary across reigns. Deterministic, zero Math.random().
 */
import { hashStr } from './ck2-deep-systems.js';
import { recordCausalEvent } from './causal-chronicle.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);
const ok = (msg, extra = {}) => ({ ok: true, msg, ...extra });
const no = (msg, extra = {}) => ({ ok: false, msg, ...extra });

export const REIGN_OBJECTIVE_TEMPLATES = Object.freeze([
 {
  id: 'obj_border_consolidator',
  title: 'Consolidate the Realm',
  desc: 'Expand royal holdings by at least +2 provinces beyond accession.',
  epithet: 'the Conqueror',
  reward: { prestige: 22, legitimacy: 8, stability: 4 },
  check: (g, realm, ch) => {
   const cur = Object.values(g.provinces || {}).filter(p => p.owner === realm).length;
   return { progress: Math.max(0, cur - ch.startProvinces), target: 2 };
  }
 },
 {
  id: 'obj_crown_coffers',
  title: 'Golden Treasury of State',
  desc: 'Accumulate at least 750 gold in the royal coffers.',
  epithet: 'the Golden',
  reward: { prestige: 18, stability: 5 },
  check: (g, realm) => {
   const tr = Math.round(num(g.factions?.[realm]?.treasury));
   return { progress: tr, target: 750 };
  }
 },
 {
  id: 'obj_civic_harmony',
  title: 'Pillar of Crown Order',
  desc: 'Achieve Stability 85% and Legitimacy 78% concurrently.',
  epithet: 'the Lawgiver',
  reward: { prestige: 20, legitimacy: 8 },
  check: (g, realm) => {
   const f = g.factions?.[realm];
   const met = (f?.stability >= 85 && f?.legitimacy >= 78) ? 100 : Math.min(99, Math.round(((f?.stability || 0) / 85 + (f?.legitimacy || 0) / 78) * 50));
   return { progress: met, target: 100 };
  }
 },
 {
  id: 'obj_sacred_patron',
  title: 'Defender of Sacred Learning',
  desc: 'Reach 45 personal Piety or found a temple/sanctuary endowment.',
  epithet: 'the Pious',
  reward: { piety: 20, legitimacy: 6, prestige: 14 },
  check: (g, realm, ch, ruler) => {
   const p = Math.round(num(ruler?.piety));
   return { progress: p, target: 45 };
  }
 },
 {
  id: 'obj_grand_diplomat',
  title: 'Architect of Concord',
  desc: 'Maintain at least 2 foreign treaties/alliances or reach Prestige 65.',
  epithet: 'the Magnanimous',
  reward: { prestige: 20, stability: 4 },
  check: (g, realm) => {
   const f = g.factions?.[realm];
   const allies = Object.values(f?.treaties || {}).filter(t => ['alliance', 'nonaggression', 'trade'].includes(t)).length;
   const score = Math.min(100, allies * 45 + Math.round(num(f?.prestige)));
   return { progress: score, target: 65 };
  }
 },
 {
  id: 'obj_secure_succession',
  title: 'Secure the Royal House',
  desc: 'Raise at least two living dynastic children or govern for 8 years.',
  epithet: 'the Steadfast',
  reward: { legitimacy: 10, prestige: 15 },
  check: (g, realm, ch, ruler) => {
   const kids = (ruler?.children || []).filter(cid => g.politics?.people?.[cid]?.alive).length;
   const years = Math.max(0, (g.year || 1450) - ch.startYear);
   return { progress: Math.max(kids * 50, years * 13), target: 100 };
  }
 },
 {
  id: 'obj_restore_treasury',
  title: 'Restore the Empty Treasury',
  desc: 'Retire guild debt below 80g and lift crown reserves above 350g.',
  epithet: 'the Restorer',
  reward: { prestige: 22, legitimacy: 10, stability: 6 },
  check: (g, realm) => {
   const tr = Math.round(num(g.factions?.[realm]?.treasury));
   const debt = Math.round(num(g.causalEconomy?.realms?.[realm]?.debt));
   const score = (tr >= 350 && debt <= 80) ? 100 : Math.min(95, Math.max(0, Math.round((tr / 350) * 65 + (debt <= 80 ? 35 : Math.max(0, 35 - debt / 12)))));
   return { progress: score, target: 100 };
  }
 },
 {
  id: 'obj_secure_crown',
  title: 'Secure the Crown',
  desc: 'End succession disputes, reach Legitimacy 72%, and keep Rebellion Risk under 25%.',
  epithet: 'the Unifier',
  reward: { prestige: 24, legitimacy: 12, stability: 6 },
  check: (g, realm) => {
   const leg = num(g.factions?.[realm]?.legitimacy);
   const risk = num(g.causalPolitics?.realms?.[realm]?.rebellionRisk);
   const crisis = !!g.politics?.realms?.[realm]?.claimantCrisis || !!g.successionPipeline?.activeBargain?.[realm];
   const met = !crisis && leg >= 72 && risk < 25;
   return { progress: met ? 100 : Math.min(95, Math.round((leg / 72) * 65 + (risk < 25 ? 25 : 0) + (!crisis ? 10 : 0))), target: 100 };
  }
 },
 {
  id: 'obj_break_rival',
  title: 'Break the Frontier Rival',
  desc: 'Win a field battle or expand realm holdings beyond accession borders.',
  epithet: 'the Victorious',
  reward: { prestige: 26, legitimacy: 8 },
  check: (g, realm, ch) => {
   const cur = Object.values(g.provinces || {}).filter(p => p.owner === realm).length;
   const gained = cur > ch.startProvinces;
   const wonBattle = g.lastBattleReport?.attackerRealm === realm && g.lastBattleReport?.victory && (g.lastBattleReport?.turn || 0) >= ch.startTurn;
   return { progress: gained || wonBattle ? 100 : 25, target: 100 };
  }
 },
 {
  id: 'obj_patron_letters',
  title: 'Patron of the Written Word',
  desc: 'Adopt Printing Press or master 2 royal innovations while keeping Stability >= 65%.',
  epithet: 'the Illuminator',
  reward: { prestige: 20, legitimacy: 8, stability: 4 },
  check: (g, realm) => {
   const hasPrint = (g.crossroads?.realms?.[realm]?.adopted || []).includes('printing_press');
   const innoCount = (g.identity?.realms?.[realm]?.innovations || []).length;
   const stab = num(g.factions?.[realm]?.stability);
   const met = (hasPrint || innoCount >= 2) && stab >= 65;
   return { progress: met ? 100 : Math.min(90, (hasPrint ? 55 : innoCount * 28) + Math.round(stab * 0.4)), target: 100 };
  }
 }
]);

export function assignChapterForRuler(g, realm, rulerOrId) {
 const ruler = typeof rulerOrId === 'string' ? g.politics?.people?.[rulerOrId] : rulerOrId;
 if (!ruler) return null;
 const owned = Object.values(g.provinces || {}).filter(p => p.owner === realm).length;
 const f = g.factions?.[realm];
 const rEcon = g.causalEconomy?.realms?.[realm];
 const rPol = g.causalPolitics?.realms?.[realm];
 const hasPrint = (g.crossroads?.realms?.[realm]?.adopted || []).includes('printing_press');
 const atWar = Object.values(g.conflict?.wars || {}).some(w => w.status === 'active' && [w.attacker, w.defender].includes(realm));

 const byId = id => REIGN_OBJECTIVE_TEMPLATES.find(t => t.id === id);
 const chosen = [];
 const pushUnique = tpl => { if (tpl && !chosen.some(x => x.id === tpl.id)) chosen.push(tpl); };

 // Situation-driven accession objectives based on actual realm crisis & monarch profile
 if ((f?.treasury ?? 500) < 180 || (rEcon?.debt || 0) > 80 || (rEcon?.fiscalStress || 0) >= 30) {
  pushUnique(byId('obj_restore_treasury'));
 }
 if ((f?.legitimacy ?? 70) < 60 || g.politics?.realms?.[realm]?.claimantCrisis || g.successionPipeline?.activeBargain?.[realm] || (rPol?.rebellionRisk || 0) >= 28) {
  pushUnique(byId('obj_secure_crown'));
 }
 if (atWar || num(ruler?.skills?.martial) >= 4 || (ruler?.traits || []).includes('ambitious')) {
  pushUnique(byId('obj_break_rival'));
 }
 if (hasPrint || num(ruler?.skills?.learning) >= 4 || num(ruler?.skills?.stewardship) >= 4) {
  pushUnique(byId('obj_patron_letters'));
 }

 const baseIdx = hashStr(`chapter:${realm}:${ruler.id}:${g.year || 1450}`) % 6;
 for (const off of [0, 1, 2, 3, 4, 5]) {
  if (chosen.length >= 3) break;
  pushUnique(REIGN_OBJECTIVE_TEMPLATES[(baseIdx + off) % 6]);
 }

 return {
  rulerId: ruler.id,
  rulerName: ruler.name,
  house: ruler.house,
  startYear: g.year || 1450,
  startTurn: g.turn || 0,
  startProvinces: owned,
  epithet: ruler.epithet || null,
  objectives: chosen.slice(0, 3).map(tpl => ({
   id: tpl.id,
   title: tpl.title,
   desc: tpl.desc,
   epithet: tpl.epithet,
   completed: false,
   completedTurn: null,
   claimed: false
  }))
 };
}

export function initReignChapters(g) {
 if (!g || typeof g !== 'object') return null;
 const rc = (g.reignChapters ??= { version: 1, lastTick: -1, active: {}, legacyLog: [], permanentEffects: {}, monuments: {}, grievances: {} });
 rc.active ??= {};
 rc.legacyLog ??= [];
 rc.permanentEffects ??= {};
 rc.monuments ??= {};
 rc.grievances ??= {};

 for (const [realm, rs] of Object.entries(g.politics?.realms || {})) {
  const ruler = rs?.ruler ? g.politics?.people?.[rs.ruler] : null;
  if (!ruler?.alive) continue;
  const cur = rc.active[realm];
  if (!cur || cur.rulerId !== ruler.id) {
   if (cur && cur.rulerId) {
    const doneCount = (cur.objectives || []).filter(o => o.completed).length;
    const f = g.factions?.[realm];
    const inDebt = (f?.treasury || 0) < 0 || (f?.stability || 50) < 35;
    if (inDebt) {
     const list = (rc.grievances[realm] ??= []);
     list.unshift(`${cur.rulerName} left ${(f?.treasury || 0) < 0 ? 'crown debts' : 'realm unrest'} (${g.year || 1450})`);
     if (list.length > 8) list.length = 8;
    }
    if (doneCount >= 1) {
     const eff = (rc.permanentEffects[realm] ??= { taxBonus: 0, tradeBonus: 0, orderBonus: 0, chapters: 0 });
     eff.chapters += 1;
     eff.taxBonus = Math.min(0.15, Number((eff.taxBonus + 0.015 * doneCount).toFixed(3)));
     eff.tradeBonus = Math.min(0.15, Number((eff.tradeBonus + 0.012 * doneCount).toFixed(3)));
     const mons = (rc.monuments[realm] ??= []);
     mons.unshift({ year: g.year || 1450, title: `Memorial of ${cur.rulerName}${cur.epithet ? ' ' + cur.epithet : ''}`, bonus: `+${Math.round(doneCount * 1.5)}% tax & trade tradition` });
     if (mons.length > 10) mons.length = 10;
    }
    const curProvs = Object.values(g.provinces || {}).filter(p => p.owner === realm).length;
    const memories = (g.politics?.people?.[cur.rulerId]?.memories || []).slice(-4);
    const completedList = (cur.objectives || []).filter(o => o.completed).map(o => o.title);
    const missedList = (cur.objectives || []).filter(o => !o.completed).map(o => o.title);
    const retrospective = `${cur.rulerName}${cur.epithet ? ' ' + cur.epithet : ''} ruled ${cur.startYear}–${g.year || 1450} (${doneCount}/${(cur.objectives || []).length} objectives fulfilled; realm delta ${curProvs - (cur.startProvinces || curProvs) >= 0 ? '+' : ''}${curProvs - (cur.startProvinces || curProvs)} provinces).`;
    rc.legacyLog.unshift({
     realm,
     rulerId: cur.rulerId,
     rulerName: cur.rulerName,
     epithet: cur.epithet || (doneCount >= 2 ? 'the Diligent' : null),
     startYear: cur.startYear,
     endYear: g.year || 1450,
     objectivesCompleted: doneCount,
     completedObjectives: completedList,
     missedObjectives: missedList,
     provinceDelta: curProvs - (cur.startProvinces || curProvs),
     highlights: memories,
     retrospective,
     debtNote: inDebt ? 'Inherited crown strain' : null,
     score: doneCount * 150 + Math.max(1, (g.year || 1450) - cur.startYear) * 15
    });
    if (rc.legacyLog.length > 60) rc.legacyLog.length = 60;
   }
   rc.active[realm] = assignChapterForRuler(g, realm, ruler);
  } else {
   for (const o of cur.objectives || []) {
    if (!o.title) {
     const tpl = REIGN_OBJECTIVE_TEMPLATES.find(t => t.id === o.id);
     if (tpl) { o.title = tpl.title; o.desc = tpl.desc; o.epithet = tpl.epithet; }
    }
   }
  }
 }
 return rc;
}

export function tickReignChapters(g) {
 const rc = initReignChapters(g);
 if (!rc || rc.lastTick === g.turn) return;
 rc.lastTick = g.turn;

 for (const [realm, ch] of Object.entries(rc.active)) {
  const ruler = g.politics?.people?.[ch.rulerId];
  const f = g.factions?.[realm];
  if (!ruler?.alive || !f) continue;

  for (const obj of ch.objectives) {
   if (obj.completed) continue;
   const tpl = REIGN_OBJECTIVE_TEMPLATES.find(t => t.id === obj.id);
   if (!tpl) continue;
   const res = tpl.check(g, realm, ch, ruler);
   if (res.progress >= res.target) {
    obj.completed = true;
    obj.completedTurn = g.turn || 0;
    obj.claimed = true;
    if (tpl.reward.prestige) {
     f.prestige = num(f.prestige) + tpl.reward.prestige;
     ruler.prestige = num(ruler.prestige) + tpl.reward.prestige;
    }
    if (tpl.reward.piety) {
     f.piety = num(f.piety) + tpl.reward.piety;
     ruler.piety = num(ruler.piety) + tpl.reward.piety;
    }
    if (tpl.reward.legitimacy) f.legitimacy = clamp(num(f.legitimacy) + tpl.reward.legitimacy, 0, 100);
    if (tpl.reward.stability) f.stability = clamp(num(f.stability) + tpl.reward.stability, 0, 100);
    if (!ch.epithet) {
     ch.epithet = obj.epithet;
     ruler.epithet = obj.epithet;
    }
    recordCausalEvent(g, {
     realmId: realm,
     category: 'dynasty',
     title: `${ruler.name} Earned "${obj.epithet}"`,
     narrative: `${ruler.name} fulfilled "${obj.title}" and was hailed as ${ruler.name} ${obj.epithet}`,
     causeTags: ['succession', 'fiscal', 'war', 'crossroads', 'politics'],
     tags: ['reign_chapter', 'epithet']
    });
    if (realm === g.player && Array.isArray(g.log)) {
     g.log.unshift({
      date: `${g.year || 1450} · month ${(g.month || 0) + 1}`,
      text: `Reign Chapter Fulfilled: ${obj.title}! ${ruler.name} earned "${obj.epithet}".`
     });
     if (g.log.length > 45) g.log.length = 45;
    }
   }
  }
 }
}

export function reignLegacyModifiers(g, realm) {
 const eff = g?.reignChapters?.permanentEffects?.[realm];
 if (!eff) return { tax: 1, trade: 1, chapters: 0 };
 return {
  tax: 1 + Math.min(0.15, num(eff.taxBonus)),
  trade: 1 + Math.min(0.15, num(eff.tradeBonus)),
  chapters: num(eff.chapters)
 };
}

export function reignChaptersView(g, realm = g?.player) {
 const rc = initReignChapters(g);
 if (!rc || !realm) return null;
 const ch = rc.active[realm];
 const ruler = ch ? g.politics?.people?.[ch.rulerId] : null;
 const objectives = (ch?.objectives || []).map(obj => {
  const tpl = REIGN_OBJECTIVE_TEMPLATES.find(t => t.id === obj.id);
  const res = tpl && ruler ? tpl.check(g, realm, ch, ruler) : { progress: 0, target: 1 };
  return { ...obj, progress: res.progress, target: res.target };
 });
 return {
  chapter: ch ? { ...ch, objectives } : null,
  legacyLog: rc.legacyLog.filter(x => x.realm === realm).slice(0, 12),
  monuments: (rc.monuments?.[realm] || []).slice(0, 6),
  grievances: (rc.grievances?.[realm] || []).slice(0, 4),
  permanentEffects: reignLegacyModifiers(g, realm)
 };
}

export function generateLegacySummary(g, realm = g?.player) {
 const v = reignChaptersView(g, realm);
 if (!v) return { totalScore: 0, reigns: [], currentEpithet: null };
 const completedCur = (v.chapter?.objectives || []).filter(o => o.completed).length;
 const curScore = completedCur * 150 + Math.max(0, (g.year || 1450) - (v.chapter?.startYear || 1450)) * 15;
 const pastScore = v.legacyLog.reduce((s, r) => s + (r.score || 0), 0);
 return {
  totalScore: curScore + pastScore,
  currentEpithet: v.chapter?.epithet || null,
  completedCurrent: completedCur,
  reigns: v.legacyLog
 };
}

export function reignAction(g, world, type, id = '') {
 const rc = initReignChapters(g);
 const realm = g?.player;
 const ch = rc?.active?.[realm];
 if (!ch) return no('No active Reign Chapter.');
 if (type === 'refresh-objective') {
  const idx = ch.objectives.findIndex(o => o.id === id && !o.completed);
  if (idx < 0) return no('Select an uncompleted Reign Objective to swap.');
  const used = new Set(ch.objectives.map(o => o.id));
  const alt = REIGN_OBJECTIVE_TEMPLATES.find(t => !used.has(t.id));
  if (!alt) return no('No alternate Reign Objective available.');
  ch.objectives[idx] = { id: alt.id, title: alt.title, desc: alt.desc, epithet: alt.epithet, completed: false, completedTurn: null, claimed: false };
  return ok(`Reign Objective revised to "${alt.title}".`);
 }
 return no('Unknown Reign Chapter action.');
}
