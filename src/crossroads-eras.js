/**
 * Sovereign: 1450 — Original Identity Pillar 1: Global Crossroads Eras
 * Tracks historical-divergence macro institutions (Gunpowder, Oceanic Navigation,
 * Printing Press, Chartered Finance, First Contact) across 1450-1650 campaigns.
 * Deterministic, zero Math.random().
 */
import {hometownModifiers} from './hometown.js';
import {recordCausalEvent} from './causal-chronicle.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);
const ok = (msg, extra = {}) => ({ ok: true, msg, ...extra });
const no = (msg, extra = {}) => ({ ok: false, msg, ...extra });

export const CROSSROADS_ERAS = Object.freeze({
 gunpowder_foundry: {
  id: 'gunpowder_foundry',
  name: 'Gunpowder Foundries',
  unlockYear: 1450,
  cost: 160,
  desc: 'Bronze cannon foundries & siege trains transform bastion warfare and state armories.',
  tradeoff: 'Higher ordnance upkeep & aristocratic anxiety until chartered by royal writ.',
  mod: { siege: 1.18, levy: 1.06, unrest: 0.4, vassalOpinion: -3 }
 },
 oceanic_navigation: {
  id: 'oceanic_navigation',
  name: 'Oceanic Navigation',
  unlockYear: 1458,
  cost: 180,
  desc: 'Caravels, astrolabes, and monsoon charts open transoceanic spice and bullion corridors.',
  tradeoff: 'Coastal merchant guilds demand admiralty privileges over inland magnates.',
  mod: { trade: 1.16, prestigeMonthly: 0.4, vassalOpinion: -1 }
 },
 printing_press: {
  id: 'printing_press',
  name: 'Printing Press & Chanceries',
  unlockYear: 1465,
  cost: 170,
  desc: 'Movable-type edicts standardize royal law, accelerate scholarship, and spread pamphlets.',
  tradeoff: 'Broadsheets stir doctrinal debate (+0.5 provincial unrest unless licensed).',
  mod: { researchBonus: 1.5, tax: 1.06, unrest: 0.5 }
 },
 chartered_finance: {
  id: 'chartered_finance',
  name: 'Chartered Finance & Bourses',
  unlockYear: 1475,
  cost: 200,
  desc: 'Bills of exchange, maritime insurance, and sovereign credit lower borrowing friction.',
  tradeoff: 'Traditional agrarian houses resent Crown reliance on merchant bankers.',
  mod: { tax: 1.1, trade: 1.12, vassalOpinion: -2 }
 },
 first_contact: {
  id: 'first_contact',
  name: 'Global First Contact',
  unlockYear: 1490,
  cost: 220,
  desc: 'Embassy interpreters, botanical exchanges, and hemispheric silver redefine diplomacy.',
  tradeoff: 'Imported silver & customs disputes require constant chancery oversight.',
  mod: { trade: 1.15, levy: 1.04, vassalOpinion: 4, unrest: 0.3 }
 }
});

 export const CROSSROADS_SPECIALIZATIONS = Object.freeze({
  tercio_pike_shot: { id: 'tercio_pike_shot', era: 'gunpowder_foundry', branchGroup: 'gunpowder_doctrine', name: 'Standing Tercio & Pike-Shot', desc: 'Combined pike-and-shot squares boost field levy power (+12% levy, +8% infantry morale).', mod: { levy: 1.12 } },
  siege_ordnance_corps: { id: 'siege_ordnance_corps', era: 'gunpowder_foundry', branchGroup: 'gunpowder_doctrine', name: 'Royal Siege Ordnance', desc: 'Heavy bronze bombards shatter fortresses rapidly (+25% siege efficiency, +4% tax).', mod: { siege: 1.25, tax: 1.04 } },
  chartered_armadas: { id: 'chartered_armadas', era: 'oceanic_navigation', branchGroup: 'maritime_doctrine', name: 'Chartered Trade Armadas', desc: 'Armed spice convoys expand oceanic trade yields (+16% trade).', mod: { trade: 1.16 } },
  cartographic_crown: { id: 'cartographic_crown', era: 'oceanic_navigation', branchGroup: 'maritime_doctrine', name: 'Royal Cartographic Schools', desc: 'Astronomical navigation academies accelerate research (+2.0 research, +0.5 prestige/mo).', mod: { researchBonus: 2.0, prestigeMonthly: 0.5 } },
  central_chanceries: { id: 'central_chanceries', era: 'printing_press', branchGroup: 'chancery_doctrine', name: 'Codified Chancery Edicts', desc: 'Printed royal statutes tighten tax rolls and order (+10% tax, -0.4 unrest).', mod: { tax: 1.10, unrest: -0.4 } },
  republic_of_letters: { id: 'republic_of_letters', era: 'printing_press', branchGroup: 'chancery_doctrine', name: 'Academies & Broadsheets', desc: 'Scholarly printing houses speed scientific diffusion (+2.5 research, +6% trade).', mod: { researchBonus: 2.5, trade: 1.06 } }
 });

 export function initCrossroads(g, world = null) {
 if (!g || typeof g !== 'object') return null;
 const c = (g.crossroads ??= {
  version: 1,
  lastTick: -1,
  globalUnlocked: ['gunpowder_foundry'],
  realms: {},
  history: []
 });
 c.globalUnlocked ??= ['gunpowder_foundry'];
 c.realms ??= {};
 c.history ??= [];

 for (const realm of Object.keys(g.politics?.realms || {})) {
  if (!c.realms[realm]) {
   const initialAdopted = [];
   const fac = g.factions?.[realm];
   if (['ottomans', 'ming', 'france', 'imperial', 'timurids'].includes(realm) || (fac?.tech || 1) >= 2) {
    initialAdopted.push('gunpowder_foundry');
   }
   c.realms[realm] = { adopted: initialAdopted, progress: {}, lastInvest: -24 };
  }
 }
 return c;
}

export function crossroadsModifiers(g, realm) {
 const c = g?.crossroads?.realms?.[realm];
 const out = { tax: 1, levy: 1, trade: 1, siege: 1, researchBonus: 0, vassalOpinion: 0, prestigeMonthly: 0, unrest: 0 };
 if (!c || !Array.isArray(c.adopted)) return out;
  const chSet = new Set(c.chartered || []);
  for (const eid of c.adopted) {
   const def = CROSSROADS_ERAS[eid];
   if (!def?.mod) continue;
   if (def.mod.tax) out.tax *= def.mod.tax;
   if (def.mod.levy) out.levy *= def.mod.levy;
   if (def.mod.trade) out.trade *= def.mod.trade;
   if (def.mod.siege) out.siege *= def.mod.siege;
   if (def.mod.researchBonus) out.researchBonus += def.mod.researchBonus;
   if (def.mod.vassalOpinion) out.vassalOpinion += chSet.has(eid) && def.mod.vassalOpinion < 0 ? 0 : def.mod.vassalOpinion;
   if (def.mod.prestigeMonthly) out.prestigeMonthly += def.mod.prestigeMonthly;
   if (def.mod.unrest) out.unrest += chSet.has(eid) && def.mod.unrest > 0 ? 0 : def.mod.unrest;
  }
 for (const sid of (c.specializations || [])) {
  const sp = CROSSROADS_SPECIALIZATIONS[sid];
  if (!sp?.mod) continue;
  if (sp.mod.tax) out.tax *= sp.mod.tax;
  if (sp.mod.levy) out.levy *= sp.mod.levy;
  if (sp.mod.trade) out.trade *= sp.mod.trade;
  if (sp.mod.siege) out.siege *= sp.mod.siege;
  if (sp.mod.researchBonus) out.researchBonus += sp.mod.researchBonus;
  if (sp.mod.prestigeMonthly) out.prestigeMonthly += sp.mod.prestigeMonthly;
  if (sp.mod.unrest) out.unrest += sp.mod.unrest;
 }
 return out;
}

export function crossroadsView(g, realm = g?.player) {
 const c = initCrossroads(g);
 if (!c || !realm) return null;
 const rs = c.realms[realm] || { adopted: [], progress: {} };
 const year = g.year || 1450;
 const eras = Object.values(CROSSROADS_ERAS).map(e => {
  const unlocked = year >= e.unlockYear || c.globalUnlocked.includes(e.id) || num(rs.progress[e.id]) >= 50;
  const adopted = rs.adopted.includes(e.id);
  const progress = Math.min(100, num(rs.progress[e.id]));
   return {
    ...e,
    unlocked,
    adopted,
    chartered: (rs.chartered || []).includes(e.id),
    progress,
    canAdopt: !adopted && unlocked && (g.factions?.[realm]?.treasury || 0) >= e.cost
   };
 });
 return {
  eras,
  specializations: Object.values(CROSSROADS_SPECIALIZATIONS).map(sp => {
   const selected = (rs.specializations || []).includes(sp.id);
   const siblingPicked = (rs.specializations || []).some(id => CROSSROADS_SPECIALIZATIONS[id]?.branchGroup === sp.branchGroup);
   return {
    ...sp,
    eraAdopted: rs.adopted.includes(sp.era),
    selected,
    lockedByBranch: siblingPicked && !selected,
    canSelect: rs.adopted.includes(sp.era) && !siblingPicked && (g.factions?.[realm]?.treasury || 0) >= 120
   };
  }),
  selectedSpecializations: [...(rs.specializations || [])],
  adoptedCount: rs.adopted.length,
  modifiers: crossroadsModifiers(g, realm),
  history: c.history.filter(h => h.realm === realm || !h.realm).slice(0, 8)
 };
}

export function crossroadsAction(g, world, type, id = '') {
 const c = initCrossroads(g, world);
 const realm = g?.player;
 const f = g?.factions?.[realm];
 if (!c || !f) return no('No active realm.');
 const rs = (c.realms[realm] ??= { adopted: [], specializations: [], progress: {}, lastInvest: -24 });

 if (type === 'specialize') {
  const sp = CROSSROADS_SPECIALIZATIONS[id];
  if (!sp) return no('Unknown Crossroads specialization.');
  if (!rs.adopted.includes(sp.era)) return no(`Adopt ${CROSSROADS_ERAS[sp.era]?.name || sp.era} first.`);
  rs.specializations ??= [];
  if (rs.specializations.includes(id)) return no(`${sp.name} is already enacted.`);
  if (rs.specializations.some(sid => CROSSROADS_SPECIALIZATIONS[sid]?.branchGroup === sp.branchGroup)) {
   return no('Another specialization in this branch is already committed.');
  }
  if (f.treasury < 120) return no(`Enacting ${sp.name} requires 120 gold.`);
  f.treasury -= 120;
  rs.specializations.push(id);
  f.prestige = num(f.prestige) + 8;
  c.history.unshift({ year: g.year || 1450, turn: g.turn || 0, realm, id, text: `${f.name} specialized in ${sp.name}.` });
  if (c.history.length > 60) c.history.length = 60;
  return ok(`Specialized in ${sp.name}.`);
 }

 if (type === 'adopt' || type === 'sponsor') {
  const def = CROSSROADS_ERAS[id];
  if (!def) return no('Unknown Crossroads institution.');
  if (rs.adopted.includes(id)) return no(`${def.name} is already adopted.`);
  const year = g.year || 1450;
  const unlocked = year >= def.unlockYear || c.globalUnlocked.includes(id) || num(rs.progress[id]) >= 50;
  if (!unlocked) return no(`${def.name} emerges after ${def.unlockYear} or with 50% patron research.`);
  if (f.treasury < def.cost) return no(`Adopting ${def.name} requires ${def.cost} gold.`);
  f.treasury -= def.cost;
  rs.adopted.push(id);
  rs.progress[id] = 100;
  if (!c.globalUnlocked.includes(id)) c.globalUnlocked.push(id);
  f.prestige = num(f.prestige) + 12;

  // Immediate cross-system political & narrative ripple across estates
  const rPol = g.causalPolitics?.realms?.[realm];
  if (rPol?.blocs) {
   if (id === 'gunpowder_foundry') {
    rPol.blocs.military.influence = clamp(rPol.blocs.military.influence + 5, 5, 65);
    rPol.blocs.military.approval = clamp(rPol.blocs.military.approval + 10, -100, 100);
    rPol.blocs.nobility.approval = clamp(rPol.blocs.nobility.approval - 10, -100, 100);
   } else if (id === 'printing_press') {
    rPol.blocs.guilds.influence = clamp(rPol.blocs.guilds.influence + 5, 5, 65);
    rPol.blocs.guilds.approval = clamp(rPol.blocs.guilds.approval + 12, -100, 100);
    rPol.blocs.clergy.approval = clamp(rPol.blocs.clergy.approval - 9, -100, 100);
   } else if (id === 'oceanic_navigation') {
    rPol.blocs.merchants.influence = clamp(rPol.blocs.merchants.influence + 6, 5, 65);
    rPol.blocs.merchants.approval = clamp(rPol.blocs.merchants.approval + 14, -100, 100);
    rPol.blocs.nobility.approval = clamp(rPol.blocs.nobility.approval - 5, -100, 100);
   } else if (id === 'chartered_finance') {
    rPol.blocs.merchants.influence = clamp(rPol.blocs.merchants.influence + 5, 5, 65);
    rPol.blocs.merchants.approval = clamp(rPol.blocs.merchants.approval + 10, -100, 100);
   }
  }
  recordCausalEvent(g, {
   realmId: realm,
   category: 'crossroads',
   title: `Crossroads Era: ${def.name}`,
   narrative: `${f.name} adopted ${def.name}, reshaping commodity markets, military doctrine, and estate power`,
   causeTags: ['economy', 'politics', 'war'],
   tags: ['crossroads', id]
  });

  c.history.unshift({ year, turn: g.turn || 0, realm, id, text: `${f.name} adopted ${def.name}.` });
  if (c.history.length > 60) c.history.length = 60;
  if (Array.isArray(g.log)) g.log.unshift({ date: `${year} · month ${(g.month || 0) + 1}`, text: `Crossroads Milestone: Adopted ${def.name}!` });
  return ok(`Adopted ${def.name} (+12 prestige).`);
 }

 if (type === 'research' || type === 'patronize') {
  const def = CROSSROADS_ERAS[id];
  if (!def) return no('Select a Crossroads institution to patronize.');
  if (rs.adopted.includes(id)) return no('Already adopted.');
  if ((g.turn || 0) - (rs.lastInvest ?? -24) < 6) return no('Crossroads patronage requires 6 months between grants.');
  if (f.treasury < 80) return no('Crossroads research patronage requires 80 gold.');
  f.treasury -= 80;
  rs.lastInvest = g.turn || 0;
  rs.progress[id] = clamp(num(rs.progress[id]) + 35, 0, 100);
  return ok(`Funded ${def.name} scholars (${rs.progress[id]}% readiness).`);
 }

 if (type === 'charter') {
  const def = CROSSROADS_ERAS[id];
  if (!def || !rs.adopted.includes(id)) return no('Adopt that Crossroads institution first.');
  rs.chartered ??= [];
  if (rs.chartered.includes(id)) return no(`${def.name} estates are already reconciled by charter.`);
  if ((f.prestige || 0) < 12) return no('Issuing a mitigating royal charter requires 12 prestige.');
  f.prestige -= 12;
  f.stability = clamp(num(f.stability) + 4, 0, 100);
  rs.chartered.push(id);
  return ok(`Royal charter eased estate pushback against ${def.name} (+4 stability).`);
 }

 return no('Unknown Crossroads action.');
}

export function tickCrossroads(g, world = null) {
 const c = initCrossroads(g, world);
 if (!c || c.lastTick === g.turn) return;
 c.lastTick = g.turn;

 const year = g.year || 1450;
 for (const def of Object.values(CROSSROADS_ERAS)) {
  if (year >= def.unlockYear && !c.globalUnlocked.includes(def.id)) {
   c.globalUnlocked.push(def.id);
   if (def.id === 'printing_press') c.printingPressActivated = true;
  }
 }
 if (c.globalUnlocked.includes('printing_press')) c.printingPressActivated = true;

 if ((g.turn || 0) % 6 !== 0) return;
 for (const [realm, f] of Object.entries(g.factions || {})) {
  if (!f || realm === 'independent' || !c.realms[realm]) continue;
  const rs = c.realms[realm];
  const r = g.politics?.people?.[g.politics?.realms?.[realm]?.ruler];
  const learning = r?.skills?.learning || 2;
  const scholarBoost = Math.round((hometownModifiers(g, realm).knowledge || 1) * 2);
  for (const def of Object.values(CROSSROADS_ERAS)) {
   if (rs.adopted.includes(def.id)) continue;
   if (year >= def.unlockYear || c.globalUnlocked.includes(def.id)) {
    // Neighbor & trade-pact diffusion accelerates technological spread across borders.
    const tradePeers = Object.values(g.kingdom?.tradePacts || {}).filter(p => p.partners?.includes(realm)).flatMap(p => p.partners).filter(x => x !== realm);
    const diffused = tradePeers.some(peer => c.realms[peer]?.adopted?.includes(def.id)) ? 4 : 0;
    rs.progress[def.id] = clamp(num(rs.progress[def.id]) + 2 + learning + scholarBoost + diffused, 0, 100);
   }
  }
  // Autonomous AI adoption & diverse branching specialization once wealthy & unlocked
  if (realm !== g.player && f.treasury >= 650 && (g.turn || 0) % 12 === 0) {
   const next = Object.values(CROSSROADS_ERAS).find(e => !rs.adopted.includes(e.id) && (year >= e.unlockYear || c.globalUnlocked.includes(e.id)) && f.treasury >= e.cost + 300);
   if (next) {
    f.treasury -= next.cost;
    rs.adopted.push(next.id);
    rs.progress[next.id] = 100;
    f.prestige = num(f.prestige) + 10;
   }
   rs.specializations ??= [];
   const availSpecs = Object.values(CROSSROADS_SPECIALIZATIONS).filter(sp =>
    rs.adopted.includes(sp.era) && !rs.specializations.some(sid => CROSSROADS_SPECIALIZATIONS[sid]?.branchGroup === sp.branchGroup)
   );
   if (availSpecs.length && f.treasury >= 360) {
    const pickIdx = (String(realm).length + (g.seed || 1450) + (f.policies?.tax || 0)) % availSpecs.length;
    const picked = availSpecs[pickIdx];
    f.treasury -= 120;
    rs.specializations.push(picked.id);
   }
  }
 }
}
