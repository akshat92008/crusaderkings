/**
 * Reign 1450 — Causal Economy Engine (8 Strategic Goods, Prices, Shortages, Workforce, Debt & Fiscal Crises).
 * Deterministic (zero Math.random), serializable, coupled bidirectionally to provinces, armies,
 * Living Capital, power blocs, and tactical battles.
 */

import { recordCausalEvent } from './causal-chronicle.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);

/**
 * Inspect Living Capital buildings & occupation/blockade status so capital infrastructure
 * drives economy, famine resilience, import capacity, and political power blocs directly.
 */
export function capitalCausalProfile(g, realmId) {
  const h = g?.hometown?.realms?.[realmId];
  const capId = h?.capital || g?.kingdom?.courts?.[realmId]?.capital || null;
  const prov = capId ? g?.provinces?.[capId] : null;
  const occBy = capId ? g?.campaignWar?.occupations?.[capId]?.by : null;
  const occupied = !!(occBy && occBy !== realmId);
  const blockaded = !!(capId && (g?.naval?.blockades?.[capId] || prov?.blockaded));
  const bLegacy = prov?.buildings || {};
  const bHome = (capId && g?.hometown?.buildings?.[capId]) || {};
  const lv = k => Math.max(0, Math.floor(num(bHome[k] ?? bLegacy[k] ?? 0)));

  const commerce = lv('market') + lv('tradehall') * 1.5 + lv('bank') * 1.8 + lv('mint') * 1.6 + lv('guild') * 1.1;
  const storage = lv('granary') + lv('warehouse') * 1.5 + lv('reservoir');
  const martial = lv('barracks') + lv('academy') * 1.5 + lv('arsenal') * 1.8 + lv('stable') * 0.8 + lv('foundry') + lv('forge');
  const scholarly = lv('school') + lv('library') * 1.3 + lv('university') * 1.8 + lv('archives') * 1.4 + lv('observatory') * 1.5;
  const sacred = lv('chapel') * 1.5 + lv('cathedral') * 2.2;
  const palace = lv('palace');
  const fort = lv('fort') + lv('citadel') * 1.6 + lv('watchtower') * 0.5 + lv('gatehouse') * 0.6;
  const disruptionMult = occupied ? 0.25 : blockaded ? 0.55 : 1.0;

  return {
    capitalId: capId,
    level: num(h?.level || 1),
    occupied,
    blockaded,
    commerce: Number((commerce * disruptionMult).toFixed(2)),
    rawCommerce: Number(commerce.toFixed(2)),
    storage: Number((storage * (occupied ? 0.35 : 1)).toFixed(2)),
    famineResilience: Number(clamp(storage * 0.14 * (occupied ? 0.3 : 1), 0, 0.55).toFixed(2)),
    importCapacity: Number(clamp(commerce * 0.08 * disruptionMult, 0, 0.45).toFixed(2)),
    martial: Number((martial * (occupied ? 0.4 : 1)).toFixed(2)),
    scholarly: Number(scholarly.toFixed(2)),
    sacred: Number(sacred.toFixed(2)),
    palace,
    fort: Number(fort.toFixed(2)),
    palaceUpkeep: Math.round(palace * 4)
  };
}

export const STRATEGIC_GOODS = Object.freeze({
  grain:   { id: 'grain',   name: 'Grain & Provisions', basePrice: 10, category: 'subsistence', icon: '🌾' },
  timber:  { id: 'timber',  name: 'Ship Timber',        basePrice: 14, category: 'construction', icon: '🪵' },
  iron:    { id: 'iron',    name: 'Iron Ore',           basePrice: 18, category: 'industry', icon: '⛏' },
  horses:  { id: 'horses',  name: 'Warhorses',          basePrice: 26, category: 'military', icon: '🐎' },
  cloth:   { id: 'cloth',   name: 'Fine Cloth',         basePrice: 16, category: 'commerce', icon: '🧵' },
  salt:    { id: 'salt',    name: 'Preserving Salt',    basePrice: 15, category: 'subsistence', icon: '🧂' },
  stone:   { id: 'stone',   name: 'Cut Stone',          basePrice: 17, category: 'construction', icon: '🪨' },
  weapons: { id: 'weapons', name: 'Arms & Armor',       basePrice: 28, category: 'military', icon: '⚔' }
});

export const STRATEGIC_GOOD_KEYS = Object.freeze(Object.keys(STRATEGIC_GOODS));

function defaultRealmEconomy(realmId, g) {
  const goods = {};
  const prices = {};
  const shortages = {};
  const supply = {};
  const demand = {};
  for (const [k, def] of Object.entries(STRATEGIC_GOODS)) {
    goods[k] = k === 'grain' ? 60 : k === 'weapons' ? 32 : 28;
    prices[k] = def.basePrice;
    shortages[k] = 0;
    supply[k] = 10;
    demand[k] = 9;
  }
  return {
    realmId,
    goods,
    prices,
    shortages,
    supply,
    demand,
    inflation: 0,
    debt: 0,
    interestPaidLastMonth: 0,
    fiscalStress: 0,
    workforceRatio: 1,
    charters: [],
    lastFiscalActionTurn: -12,
    history: []
  };
}

export function initCausalEconomy(g, world = null) {
  if (!g || typeof g !== 'object') return null;
  const ce = (g.causalEconomy ??= {
    version: 1,
    lastTick: -1,
    realms: {},
    globalPrices: Object.fromEntries(STRATEGIC_GOOD_KEYS.map(k => [k, STRATEGIC_GOODS[k].basePrice]))
  });
  ce.realms ??= {};
  ce.globalPrices ??= Object.fromEntries(STRATEGIC_GOOD_KEYS.map(k => [k, STRATEGIC_GOODS[k].basePrice]));
  for (const rid of Object.keys(g.factions || {})) {
    if (rid === 'independent') continue;
    if (!ce.realms[rid]) ce.realms[rid] = defaultRealmEconomy(rid, g);
    else {
      const r = ce.realms[rid];
      r.goods ??= {};
      r.prices ??= {};
      r.shortages ??= {};
      r.supply ??= {};
      r.demand ??= {};
      r.charters ??= [];
      r.history ??= [];
      for (const k of STRATEGIC_GOOD_KEYS) {
        r.goods[k] ??= k === 'grain' ? 60 : 28;
        r.prices[k] ??= STRATEGIC_GOODS[k].basePrice;
        r.shortages[k] ??= 0;
        r.supply[k] ??= 10;
        r.demand[k] ??= 9;
      }
      r.inflation ??= 0;
      r.debt ??= 0;
      r.fiscalStress ??= 0;
      r.workforceRatio ??= 1;
    }
  }
  return ce;
}

function terrainGoodBonus(terrain) {
  switch (terrain) {
    case 'plains': return { grain: 1.35, horses: 1.3, cloth: 1.05 };
    case 'forest': return { timber: 1.55, grain: 0.9, iron: 1.05 };
    case 'hills': return { iron: 1.4, stone: 1.35, cloth: 1.1 };
    case 'highlands': return { stone: 1.45, iron: 1.35, horses: 0.8 };
    case 'mountains': return { iron: 1.55, stone: 1.6, grain: 0.7 };
    case 'desert': return { salt: 1.6, horses: 1.25, grain: 0.65 };
    case 'marsh': return { salt: 1.3, timber: 1.1, grain: 0.85 };
    default: return { grain: 1.0 };
  }
}

export function crownCharges(g, realm, cap = capitalCausalProfile(g, realm)) {
  const account = g.causalEconomy?.realms?.[realm];
  const debt = account?.debtWorkout ? 0 : account?.debt || 0;
  const rate = g.crossroads?.realms?.[realm]?.adopted?.includes('chartered_finance') ? 0.01 : 0.015;
  return {debtService: debt > 0 ? Math.max(1, Math.round(debt * rate)) : 0, palace: cap.palaceUpkeep};
}

export function tickCausalEconomy(g, world = null, settled = null) {
  const ce = initCausalEconomy(g, world);
  if (!ce || ce.lastTick === g.turn) return ce;
  ce.lastTick = g.turn;

  const provMeta = new Map((world?.provinces || []).map(p => [p.id, p]));
  const provsByOwner = new Map();
  for (const pr of Object.values(g.provinces || {})) {
    let arr = provsByOwner.get(pr.owner);
    if (!arr) { arr = []; provsByOwner.set(pr.owner, arr); }
    arr.push(pr);
  }
  const armiesByOwner = new Map();
  for (const a of Object.values(g.armies || {})) {
    let arr = armiesByOwner.get(a.owner);
    if (!arr) { arr = []; armiesByOwner.set(a.owner, arr); }
    arr.push(a);
  }
  const peopleByRealm = new Map();
  for (const person of Object.values(g.politics?.people || {})) {
    if (!person || !person.alive || !person.realm) continue;
    let arr = peopleByRealm.get(person.realm);
    if (!arr) { arr = []; peopleByRealm.set(person.realm, arr); }
    arr.push(person);
  }
  const atWarRealms = new Set();
  for (const w of Object.values(g.conflict?.wars || {})) {
    if (w && w.status === 'active') {
      if (w.attacker) atWarRealms.add(w.attacker);
      if (w.defender) atWarRealms.add(w.defender);
    }
  }
  const factionsByRealm = new Map();
  for (const fc of Object.values(g.conflict?.factions || {})) {
    if (!fc || !fc.realm || fc.active === false) continue;
    let arr = factionsByRealm.get(fc.realm);
    if (!arr) { arr = []; factionsByRealm.set(fc.realm, arr); }
    arr.push(fc);
  }

  const globalSupply = Object.fromEntries(STRATEGIC_GOOD_KEYS.map(k => [k, 0]));
  const globalDemand = Object.fromEntries(STRATEGIC_GOOD_KEYS.map(k => [k, 0]));

  for (const [rid, f] of Object.entries(g.factions || {})) {
    if (!f || rid === 'independent') continue;
    const r = ce.realms[rid] ?? (ce.realms[rid] = defaultRealmEconomy(rid, g));
    const owned = provsByOwner.get(rid) || [];
    if (!owned.length) continue;

    // Workforce slowly recovers toward 1.0 during peace
    const atWar = atWarRealms.has(rid);
    r.workforceRatio = clamp(r.workforceRatio + (atWar ? -0.004 : 0.012), 0.55, 1.0);

    const taxPenalty = f.policies?.tax === 2 ? 0.92 : f.policies?.tax === 0 ? 1.06 : 1.0;
    const levyPenalty = f.policies?.levy === 2 ? 0.9 : 1.0;
    const prodMult = r.workforceRatio * taxPenalty * levyPenalty;

    const sup = Object.fromEntries(STRATEGIC_GOOD_KEYS.map(k => [k, 0]));
    const dem = Object.fromEntries(STRATEGIC_GOOD_KEYS.map(k => [k, 0]));

    const cap = capitalCausalProfile(g, rid);
    const adoptedEras = new Set(g.crossroads?.realms?.[rid]?.adopted || []);
    const hasGunpowder = adoptedEras.has('gunpowder_foundry');
    const hasOceanic = adoptedEras.has('oceanic_navigation');
    const hasFinance = adoptedEras.has('chartered_finance');
    const hasContact = adoptedEras.has('first_contact');

    let totalPop = 0;
    let totalDev = 0;
    let coastalCount = 0;
    let occupiedCount = 0;
    let blockadedCount = 0;
    for (const pr of owned) {
      const meta = provMeta.get(pr.id);
      const tBonus = terrainGoodBonus(meta?.terrain || pr.terrain || 'plains');
      const pop = Math.max(4, num(pr.population));
      const dev = Math.max(1, num(pr.development));
      const unrestDrag = clamp(1 - num(pr.unrest) / 160, 0.4, 1);
      const occBy = g.campaignWar?.occupations?.[pr.id]?.by;
      const isOccupied = !!(occBy && occBy !== rid);
      const isBlockaded = !!(g.naval?.blockades?.[pr.id] || pr.blockaded);
      if (isOccupied) occupiedCount++;
      if (isBlockaded) blockadedCount++;
      if (meta?.coastal) coastalCount++;
      const accessMult = isOccupied ? 0.18 : isBlockaded ? 0.65 : 1.0;

      const farms = num(pr.buildings?.farm);
      const markets = num(pr.buildings?.market);
      const barracks = num(pr.buildings?.barracks);
      const forts = num(pr.buildings?.fort);

      totalPop += pop;
      totalDev += dev;

      const coastalOceanic = meta?.coastal && hasOceanic && !isBlockaded && !isOccupied ? 1.28 : 1.0;
      sup.grain += (2.4 + pop * 0.045 + farms * 3.8) * (tBonus.grain || 1) * unrestDrag * prodMult * accessMult;
      sup.timber += (1.1 + dev * 0.25 + farms * 0.4) * (tBonus.timber || 1) * unrestDrag * prodMult * accessMult;
      sup.iron += (0.85 + dev * 0.22 + barracks * 0.6) * (tBonus.iron || 1) * unrestDrag * prodMult * accessMult;
      sup.horses += (0.75 + farms * 0.55 + barracks * 0.45) * (tBonus.horses || 1) * unrestDrag * prodMult * accessMult;
      sup.cloth += (0.95 + markets * 1.9 + dev * 0.18) * (tBonus.cloth || 1) * unrestDrag * prodMult * accessMult * coastalOceanic;
      sup.salt += (0.85 + markets * 0.9 + (meta?.coastal ? 1.4 : 0)) * (tBonus.salt || 1) * unrestDrag * prodMult * accessMult * coastalOceanic;
      sup.stone += (0.8 + dev * 0.2 + forts * 0.5) * (tBonus.stone || 1) * unrestDrag * prodMult * accessMult;
      sup.weapons += (0.7 + barracks * 1.85 + dev * 0.16) * (hasGunpowder ? 1.25 : 1.0) * unrestDrag * prodMult * accessMult;
    }

    // Living Capital infrastructure directly feeds strategic goods supply & import capacity
    if (cap.commerce > 0) {
      sup.cloth += cap.commerce * 1.35;
      sup.salt += cap.commerce * 1.1;
      sup.iron += cap.commerce * 0.65;
    }
    if (cap.storage > 0) {
      sup.grain += cap.storage * 1.6;
    }
    if (cap.martial > 0) {
      sup.weapons += cap.martial * 1.45;
      sup.horses += cap.martial * 0.55;
      sup.iron += cap.martial * 0.5;
    }

    // Active trade treaties and capital import capacity alleviate bottlenecks (disrupted by blockades!)
    const tradePartners = Object.values(f.treaties || {}).filter(t => ['trade', 'alliance', 'marriage'].includes(t)).length;
    const blockadeDrag = owned.length ? clamp(1 - (blockadedCount + occupiedCount) / (owned.length * 1.3), 0.35, 1) : 1;
    const tradeBoost = 1 + Math.min(0.45, (tradePartners * 0.06 + cap.importCapacity + (hasOceanic && coastalCount ? 0.08 : 0)) * blockadeDrag);
    for (const k of STRATEGIC_GOOD_KEYS) sup[k] = Number((sup[k] * tradeBoost).toFixed(2));

    // Demand driven by population, development, standing armies, active wars, and Crossroads transformations
    const realmArmies = armiesByOwner.get(rid) || [];
    let inf = 0, arc = 0, cav = 0;
    for (const a of realmArmies) {
      inf += num(a.infantry);
      arc += num(a.archers);
      cav += num(a.cavalry);
    }
    const troops = inf + arc + cav;
    const warMult = atWar ? 1.32 : 1.0;

    dem.grain = Number((totalPop * 0.042 + troops * 0.018 * warMult).toFixed(2));
    dem.timber = Number((owned.length * 0.95 + totalDev * 0.16 + Object.values(g.naval?.fleets || {}).filter(fl => fl.realm === rid).length * 1.4).toFixed(2));
    dem.iron = Number(((owned.length * 0.7 + troops * 0.0085 * warMult) * (hasGunpowder ? 1.18 : 1.0)).toFixed(2));
    dem.horses = Number((owned.length * 0.5 + cav * 0.028 * warMult).toFixed(2));
    dem.cloth = Number((totalPop * 0.015 + owned.length * 0.75).toFixed(2));
    dem.salt = Number((totalPop * 0.014 + troops * 0.006 * warMult).toFixed(2));
    dem.stone = Number((owned.length * 0.72 + totalDev * 0.14).toFixed(2));
    dem.weapons = Number(((owned.length * 0.55 + troops * 0.014 * warMult) * (hasGunpowder ? 1.22 : 1.0)).toFixed(2));

    // Market clearing: update stockpiles, shortages, and local prices
    const inflDecay = hasFinance ? 0.009 : 0.006;
    const silverInfl = hasContact ? 0.004 : 0;
    r.inflation = clamp(Number((r.inflation - inflDecay + silverInfl).toFixed(4)), 0, 0.75);
    for (const k of STRATEGIC_GOOD_KEYS) {
      const sVal = Math.max(0.1, sup[k]);
      const dVal = Math.max(0.1, dem[k]);
      r.supply[k] = sVal;
      r.demand[k] = dVal;
      globalSupply[k] += sVal;
      globalDemand[k] += dVal;

      const net = sVal - dVal;
      const capCap = k === 'grain' ? 400 + cap.storage * 35 : 400;
      r.goods[k] = Number(clamp(num(r.goods[k]) + net * 0.45, 0, capCap).toFixed(1));
      let deficitRatio = net < 0 && r.goods[k] < dVal * 1.5 ? clamp((-net) / Math.max(1, dVal), 0, 0.95) : 0;
      // Capital granaries & warehouses directly cushion grain famine severity
      if (k === 'grain' && deficitRatio > 0 && cap.famineResilience > 0) {
        deficitRatio = Number((deficitRatio * (1 - cap.famineResilience)).toFixed(3));
      }
      r.shortages[k] = Number(deficitRatio.toFixed(3));

      const scarcityMult = clamp(dVal / Math.max(0.5, sVal), 0.65, 2.2);
      const stockBuffer = r.goods[k] < 6 ? 1.22 : r.goods[k] > 90 ? 0.9 : 1.0;
      r.prices[k] = Number((STRATEGIC_GOODS[k].basePrice * scarcityMult * stockBuffer * (1 + r.inflation)).toFixed(1));
    }

    // Debt interest (lowered by Chartered Finance) & Living Capital palace upkeep
    const paid = settled?.get(rid)?.charges;
    const charges = paid ?? crownCharges(g, rid, cap);
    r.interestPaidLastMonth = charges.debtService;
    if (!paid) f.treasury = Math.round(f.treasury - charges.debtService - charges.palace);

    // Fiscal stress 0..100
    const negTreasury = f.treasury < 0 ? Math.min(45, Math.abs(f.treasury) * 0.12) : f.treasury < 120 ? 14 : 0;
    const debtStress = Math.min(35, r.debt * 0.05);
    const inflStress = Math.min(20, r.inflation * 55);
    const shortageStress = Math.min(20, (r.shortages.grain + r.shortages.weapons) * 18);
    r.fiscalStress = Math.round(clamp(negTreasury + debtStress + inflStress + shortageStress, 0, 100));

    // Severe grain shortage raises provincial unrest, reduces food reserve, and chronicles the shock
    if (r.shortages.grain > 0.25) {
      f.food = clamp(Math.round(f.food - Math.round(r.shortages.grain * 24)), -1000, 50000);
      for (const pr of owned) {
        pr.unrest = clamp(pr.unrest + Number((r.shortages.grain * 2.2).toFixed(1)), 0, 100);
      }
      if ((g.turn || 0) - (r.lastShortageChronicleTurn ?? -99) >= 12) {
        r.lastShortageChronicleTurn = g.turn || 0;
        recordCausalEvent(g, {
          realmId: rid,
          category: 'economy',
          title: 'Severe Grain Shortage',
          narrative: `grain shortage (${Math.round(r.shortages.grain * 100)}%) drove bread prices to ${r.prices.grain}g and stirred urban unrest`,
          causeTags: ['war', 'battle', 'blockade'],
          tags: ['shortage', 'grain', 'economy']
        });
      }
    }

    // P2.2 EU5 Personal Creditors: hostile wealthy financiers bankroll active claimant factions
    const cred = personalCreditorView(g, rid, peopleByRealm.get(rid) || []);
    if (cred && cred.claimantFundingRisk && (g.turn || 0) - (r.lastCreditorFundingTurn ?? -99) >= 6) {
      const factions = factionsByRealm.get(rid) || [];
      const claimantFac = factions.find(fc => fc.kind === 'claimant' || fc.type === 'claimant') || factions[0];
      const person = cred.creditorId ? g.politics?.people?.[cred.creditorId] : null;
      if (claimantFac && person) {
        person.wealth = Math.max(0, (person.wealth || 0) - 35);
        claimantFac.pressure = clamp((claimantFac.pressure || 0) + 4, 0, 100);
        claimantFac.strength = (claimantFac.strength || 0) + 4;
        r.lastCreditorFundingTurn = g.turn || 0;
        recordCausalEvent(g, {
          realmId: rid,
          category: 'fiscal',
          title: 'Hostile Financier Bankrolls Claimants',
          narrative: `${cred.creditorName} (${cred.creditorHouse}) secretly funnelled 35g into ${claimantFac.name || 'a rival court faction'}`,
          causeTags: ['debt', 'fiscal', 'shortage'],
          tags: ['fiscal', 'creditor', 'claimant', 'politics']
        });
      }
    }
  }

  for (const k of STRATEGIC_GOOD_KEYS) {
    const ratio = clamp((globalDemand[k] || 1) / Math.max(1, globalSupply[k] || 1), 0.7, 1.9);
    ce.globalPrices[k] = Number((STRATEGIC_GOODS[k].basePrice * ratio).toFixed(1));
  }

  return ce;
}

export function causalEconomyModifiers(g, realmId) {
  const r = g?.causalEconomy?.realms?.[realmId];
  if (!r) {
    return {
      foodPriceIndex: 1.0,
      equipmentRatio: 1.0,
      readinessPenalty: 0,
      taxMultiplier: 1.0,
      buildCostMultiplier: 1.0,
      unrestDelta: 0,
      inflation: 0,
      debt: 0,
      fiscalStress: 0,
      workforceRatio: 1.0
    };
  }
  const foodPriceIndex = Number(clamp((r.prices.grain || 10) / STRATEGIC_GOODS.grain.basePrice, 0.7, 2.6).toFixed(2));
  const weaponShort = clamp(num(r.shortages.weapons), 0, 1);
  const ironShort = clamp(num(r.shortages.iron), 0, 1);
  const horseShort = clamp(num(r.shortages.horses), 0, 1);
  const equipmentRatio = Number(clamp(1 - weaponShort * 0.32 - ironShort * 0.14 - horseShort * 0.08, 0.55, 1.15).toFixed(2));
  const readinessPenalty = Number(clamp(1 - equipmentRatio, 0, 0.45).toFixed(2));
  const hasNobleExemption = (r.charters || []).includes('noble_tax_exemption');
  const taxMultiplier = Number(clamp((hasNobleExemption ? 0.92 : 1.0) * (0.85 + 0.15 * num(r.workforceRatio || 1)), 0.72, 1.1).toFixed(3));
  const timberRatio = clamp((r.prices.timber || 14) / STRATEGIC_GOODS.timber.basePrice, 0.75, 2.0);
  const stoneRatio = clamp((r.prices.stone || 17) / STRATEGIC_GOODS.stone.basePrice, 0.75, 2.0);
  const buildCostMultiplier = Number(clamp(((timberRatio + stoneRatio) / 2) * (1 + num(r.inflation) * 0.6), 0.8, 2.1).toFixed(2));
  const unrestDelta = Number((num(r.shortages.grain) * 2.5 + num(r.inflation) * 4).toFixed(2));
  return {
    foodPriceIndex,
    equipmentRatio,
    readinessPenalty,
    taxMultiplier,
    buildCostMultiplier,
    unrestDelta,
    inflation: num(r.inflation),
    debt: num(r.debt),
    fiscalStress: num(r.fiscalStress),
    workforceRatio: num(r.workforceRatio || 1)
  };
}

export function applyCasualtiesToPopulation(g, realmId, provinceId, casualties) {
  const cas = Math.max(0, Math.round(num(casualties)));
  if (!g || cas <= 0) return;
  const ce = initCausalEconomy(g);
  const r = ce?.realms?.[realmId];
  const prov = g.provinces?.[provinceId];
  if (prov && prov.population > 5) {
    prov.population = Math.max(5, Number((prov.population - cas / 1400).toFixed(2)));
    prov.unrest = clamp(prov.unrest + Math.min(8, Math.round(cas / 45)), 0, 100);
  }
  if (r) {
    const ownedPop = Object.values(g.provinces || {}).filter(p => p.owner === realmId).reduce((s, p) => s + num(p.population), 0);
    const laborShock = clamp(cas / Math.max(600, ownedPop * 18), 0, 0.14);
    r.workforceRatio = Number(clamp((r.workforceRatio || 1) - laborShock, 0.55, 1.0).toFixed(3));
    r.goods.weapons = Number(Math.max(0, num(r.goods.weapons) - cas * 0.04).toFixed(1));
  }
}

function resolveRealmCreditor(g, realmId, realmPeople = null) {
  const people = g?.politics?.people || {};
  const rulerId = g?.politics?.realms?.[realmId]?.ruler || null;
  const marketPatronId = g?.hometown?.realms?.[realmId]?.patrons?.market;
  const marketPatron = marketPatronId ? people[marketPatronId] : null;
  let creditor = (marketPatron && marketPatron.alive && marketPatron.realm === realmId && marketPatron.id !== rulerId) ? marketPatron : null;
  if (!creditor) {
    const source = realmPeople || Object.values(people);
    let best = null;
    for (const p of source) {
      if (!p || !p.alive || p.realm !== realmId || p.id === rulerId) continue;
      if (!best) { best = p; continue; }
      const dw = num(p.wealth) - num(best.wealth);
      if (dw > 0) { best = p; continue; }
      if (dw < 0) continue;
      const ds = (p.skills?.stewardship || 0) - (best.skills?.stewardship || 0);
      if (ds > 0 || (ds === 0 && p.id.localeCompare(best.id) < 0)) best = p;
    }
    creditor = best || (rulerId ? people[rulerId] : null) || null;
  }
  const opinion = creditor
    ? (rulerId && g?.politics?.opinions?.[creditor.id] && Number.isFinite(g.politics.opinions[creditor.id][rulerId])
      ? Math.round(g.politics.opinions[creditor.id][rulerId])
      : Math.round((creditor.loyalty ?? 55) - 50))
    : 5;
  return { creditor, rulerId, opinion };
}

export function personalCreditorView(g, realmId = g?.player, realmPeople = null) {
  const ce = g?.causalEconomy;
  const r = ce?.realms?.[realmId] || null;
  const { creditor, opinion } = resolveRealmCreditor(g, realmId, realmPeople);
  const turn = g?.turn || 0;
  const owedDebt = Math.round(num(r?.debt));
  const inRegency = Boolean(g?.succession?.regency?.[realmId]?.active || g?.politics?.realms?.[realmId]?.regent);
  const successionAt = Number.isFinite(g?.chronicles?.realms?.[realmId]?.successionAt) ? g.chronicles.realms[realmId].successionAt : -999;
  const inSuccessionWindow = inRegency || (turn > 0 && successionAt > 0 && (turn - successionAt) <= 12);
  const appeasedActive = num(r?.creditorAppeasedUntil) > turn;
  const seizureFreeze = num(r?.creditFrozenUntil) > turn;
  const creditFrozen = Boolean(seizureFreeze || (!appeasedActive && (opinion <= -15 || (inSuccessionWindow && opinion < 5))));
  let freezeReason = 'Credit Open';
  if (seizureFreeze) freezeReason = `Syndicate Retaliation (${Math.max(1, num(r?.creditFrozenUntil) - turn)} mo left)`;
  else if (!appeasedActive && inSuccessionWindow && opinion < 5) freezeReason = 'Succession Credit Freeze (heir untested)';
  else if (!appeasedActive && opinion <= -15) freezeReason = 'Hostile Financier Boycott';
  const claimantFundingRisk = Boolean(!appeasedActive && creditor && opinion <= -25 && num(creditor.wealth) >= 80);
  const politicalDemand = seizureFreeze
    ? 'Restitution of Seized Ledgers'
    : opinion <= -15
      ? 'Court Charter & Market Concessions'
      : owedDebt >= 400
        ? 'Scheduled Debt Repayment'
        : 'Market Brokerage Guarantee';
  return {
    creditorId: creditor?.id || null,
    creditorName: creditor?.name || 'Guild Syndicate Master',
    creditorHouse: creditor?.house || 'Merchant Guilds',
    creditorWealth: Math.round(num(creditor?.wealth)),
    patronOpinion: opinion,
    owedDebt,
    creditLimit: Math.max(400, 1200 + Math.round(opinion * 4)),
    inRegency,
    inSuccessionWindow,
    appeasedActive,
    seizureFreeze,
    creditFrozen,
    freezeReason,
    claimantFundingRisk,
    politicalDemand
  };
}

export function fiscalCrisisAction(g, realmId, type) {
  const ce = initCausalEconomy(g);
  const f = g?.factions?.[realmId];
  const r = ce?.realms?.[realmId];
  if (!f || !r) return { ok: false, msg: 'Realm fiscal records unavailable.' };

  const polRealm = g.causalPolitics?.realms?.[realmId];
  const logEntry = text => {
    r.history.unshift({ turn: g.turn || 0, year: g.year || 1450, type, text });
    r.history = r.history.slice(0, 24);
    if (realmId === g.player && Array.isArray(g.log)) {
      g.log.unshift({ date: `${g.year || 1450} · month ${(g.month || 0) + 1}`, text });
      g.log = g.log.slice(0, 35);
    }
  };

  if (type === 'restructure_arrears') {
    if (r.debtWorkout || f.treasury > -450) return { ok: false, msg: 'Restructuring requires at least 450 gold in unrestructured treasury arrears.' };
    const arrears = Math.ceil(-f.treasury);
    r.debt += arrears;
    r.debtWorkout = true;
    f.treasury = 0;
    f.legitimacy = clamp(f.legitimacy - 12, 0, 100);
    if (polRealm?.blocs?.merchants) {
      polRealm.blocs.merchants.approval = clamp(polRealm.blocs.merchants.approval - 25, -100, 100);
    }
    const message = f.name + ' converted ' + arrears + ' gold in arrears into guild debt. Interest and new guild loans are suspended until repayment.';
    logEntry(message);
    recordCausalEvent(g, {realmId, category:'fiscal', title:'Crown Arrears Restructured', narrative:message,
      causeTags:['shortage','war','debt'], tags:['fiscal','debt','merchants']});
    return { ok: true, msg: message };
  }

  if (type === 'merchant_loan') {
    if (r.debtWorkout) return { ok: false, msg: 'Guild credit is suspended during repayment of restructured arrears.' };
    const cred = personalCreditorView(g, realmId);
    if (cred.creditFrozen) {
      return { ok: false, msg: `${cred.creditorName} (${cred.creditorHouse}) has frozen guild credit: ${cred.freezeReason}. Appease the financier first.` };
    }
    if (r.debt >= 1200) return { ok: false, msg: 'Merchant syndicates refuse further credit (debt cap reached).' };
    f.treasury += 220;
    r.debt += 240;
    const creditorObj = cred.creditorId ? g.politics?.people?.[cred.creditorId] : null;
    if (creditorObj) creditorObj.wealth = Math.round(num(creditorObj.wealth) + 18);
    if (polRealm?.blocs?.merchants) {
      polRealm.blocs.merchants.influence = clamp(polRealm.blocs.merchants.influence + 5, 5, 65);
      polRealm.blocs.merchants.approval = clamp(polRealm.blocs.merchants.approval + 6, -100, 100);
    }
    r.lastFiscalActionTurn = g.turn || 0;
    logEntry(`${f.name} contracted a 220g guild loan from ${cred.creditorName} (${cred.creditorHouse}) (debt now ${r.debt}g).`);
    recordCausalEvent(g, {
      realmId,
      category: 'fiscal',
      title: 'Merchant Syndicate Loan Contracted',
      narrative: `${f.name} borrowed 220g from ${cred.creditorName} of ${cred.creditorHouse} (debt ${r.debt}g), expanding mercantile leverage`,
      causeTags: ['shortage', 'war', 'battle', 'economy'],
      tags: ['fiscal', 'debt', 'merchants']
    });
    return { ok: true, msg: `Contracted 220g loan from ${cred.creditorName} (${cred.creditorHouse}) (debt: ${r.debt}g).` };
  }

  if (type === 'appease_creditor') {
    const { creditor, rulerId } = resolveRealmCreditor(g, realmId);
    const useGold = (f.treasury || 0) >= 45;
    if (!useGold && (f.prestige || 0) < 5) {
      return { ok: false, msg: 'Need 45 gold (or 5 prestige) to grant market concessions to the lead financier.' };
    }
    if (useGold) f.treasury -= 45;
    else f.prestige = Math.max(0, (f.prestige || 0) - 5);
    if (creditor) {
      if (rulerId && creditor.id !== rulerId && g.politics) {
        g.politics.opinions ??= {};
        g.politics.opinions[creditor.id] ??= {};
        const cur = Number.isFinite(g.politics.opinions[creditor.id][rulerId])
          ? g.politics.opinions[creditor.id][rulerId]
          : Math.round((creditor.loyalty ?? 55) - 50);
        g.politics.opinions[creditor.id][rulerId] = clamp(cur + 20, -100, 100);
      }
      creditor.loyalty = clamp((creditor.loyalty ?? 55) + 10, 0, 100);
      creditor.memories = Array.isArray(creditor.memories) ? creditor.memories : [];
      creditor.memories.unshift(`Granted market concessions by the Crown in ${g.year || 1450}.`);
      if (creditor.memories.length > 14) creditor.memories.length = 14;
    }
    r.creditFrozenUntil = 0;
    r.creditorAppeasedUntil = (g.turn || 0) + 24;
    if (polRealm?.blocs?.merchants) {
      polRealm.blocs.merchants.approval = clamp(polRealm.blocs.merchants.approval + 8, -100, 100);
    }
    const cname = creditor ? `${creditor.name} (${creditor.house || 'Court'})` : 'the Merchant Syndicate';
    logEntry(`${f.name} appeased ${cname} (${useGold ? '−45g' : '−5 prestige'}), restoring guild credit.`);
    recordCausalEvent(g, {
      realmId,
      category: 'fiscal',
      title: 'Lead Financier Appeased',
      narrative: `${f.name} granted brokerage concessions to ${cname}, lifting credit restrictions`,
      causeTags: ['debt', 'fiscal'],
      tags: ['fiscal', 'creditor', 'merchants']
    });
    return { ok: true, msg: `Appeased ${cname}: +20 financier opinion and guild credit reopened.` };
  }

  if (type === 'seize_creditor_assets') {
    if (num(r.creditFrozenUntil) > (g.turn || 0)) {
      return { ok: false, msg: `Creditor assets are already under crown sequestration (${r.creditFrozenUntil - (g.turn || 0)} mo left).` };
    }
    const { creditor, rulerId } = resolveRealmCreditor(g, realmId);
    f.treasury += 260;
    const cancelled = Math.min(r.debt, 180);
    r.debt = Math.max(0, r.debt - cancelled);
    if (r.debt === 0) delete r.debtWorkout;
    r.creditFrozenUntil = (g.turn || 0) + 24;
    r.creditorAppeasedUntil = 0;
    if (creditor) {
      creditor.wealth = Math.max(0, Math.round(num(creditor.wealth) - 120));
      if (rulerId && creditor.id !== rulerId && g.politics) {
        g.politics.opinions ??= {};
        g.politics.opinions[creditor.id] ??= {};
        const cur = Number.isFinite(g.politics.opinions[creditor.id][rulerId])
          ? g.politics.opinions[creditor.id][rulerId]
          : Math.round((creditor.loyalty ?? 55) - 50);
        g.politics.opinions[creditor.id][rulerId] = clamp(cur - 35, -100, 100);
      }
      creditor.loyalty = clamp((creditor.loyalty ?? 55) - 25, 0, 100);
      creditor.memories = Array.isArray(creditor.memories) ? creditor.memories : [];
      creditor.memories.unshift(`Crown seized House ${creditor.house || 'Syndicate'} coffers & ledgers in ${g.year || 1450}!`);
      creditor.grievances = Array.isArray(creditor.grievances) ? creditor.grievances : [];
      creditor.grievances.unshift({ kind: 'assets_seized', year: g.year || 1450, text: 'Crown confiscated personal banking coffers.' });
    }
    if (g.feudal?.realms?.[realmId]) {
      g.feudal.realms[realmId].tyranny = clamp((g.feudal.realms[realmId].tyranny || 0) + 12, 0, 100);
    }
    if (polRealm?.blocs?.merchants) {
      polRealm.blocs.merchants.approval = clamp(polRealm.blocs.merchants.approval - 22, -100, 100);
    }
    const cname = creditor ? `${creditor.name} (${creditor.house || 'Court'})` : 'the Merchant Syndicate';
    logEntry(`${f.name} seized the assets of ${cname} (+260g, cancelled ${cancelled}g debt, +12 tyranny, credit frozen 24 mo).`);
    recordCausalEvent(g, {
      realmId,
      category: 'fiscal',
      title: 'Creditor Assets Seized',
      narrative: `${f.name} confiscated the coffers of ${cname} (+260g, −${cancelled}g debt), triggering a 24-month guild credit freeze`,
      causeTags: ['debt', 'fiscal', 'war'],
      tags: ['fiscal', 'creditor', 'tyranny', 'merchants']
    });
    return { ok: true, msg: `Seized ${cname}'s assets (+260g, −${cancelled}g debt, +12 tyranny, credit frozen 24 mo).` };
  }

  if (type === 'emergency_tax') {
    f.treasury += 160;
    f.stability = clamp(f.stability - 5, 0, 100);
    for (const p of Object.values(g.provinces || {})) {
      if (p.owner === realmId) p.unrest = clamp(p.unrest + 9, 0, 100);
    }
    if (polRealm?.blocs) {
      if (polRealm.blocs.guilds) polRealm.blocs.guilds.approval = clamp(polRealm.blocs.guilds.approval - 12, -100, 100);
      if (polRealm.blocs.merchants) polRealm.blocs.merchants.approval = clamp(polRealm.blocs.merchants.approval - 10, -100, 100);
    }
    r.lastFiscalActionTurn = g.turn || 0;
    logEntry(`${f.name} levied an emergency hearth tax (+160g, +9 provincial unrest).`);
    recordCausalEvent(g, {
      realmId,
      category: 'fiscal',
      title: 'Emergency Hearth Tax Levied',
      narrative: `${f.name} imposed an emergency hearth tax (+160g), angering urban guilds and merchants`,
      causeTags: ['shortage', 'war', 'debt'],
      tags: ['fiscal', 'tax', 'unrest']
    });
    return { ok: true, msg: 'Emergency hearth tax collected (+160g, +9 unrest, −5 stability).' };
  }

  if (type === 'debase_coin') {
    if (r.inflation >= 0.65) return { ok: false, msg: 'Currency is already severely debased.' };
    f.treasury += 180;
    r.inflation = Number(clamp(r.inflation + 0.14, 0, 0.75).toFixed(3));
    for (const k of STRATEGIC_GOOD_KEYS) {
      r.prices[k] = Number((r.prices[k] * 1.14).toFixed(1));
    }
    f.legitimacy = clamp(f.legitimacy - 6, 0, 100);
    if (polRealm?.blocs?.merchants) {
      polRealm.blocs.merchants.approval = clamp(polRealm.blocs.merchants.approval - 8, -100, 100);
    }
    if (polRealm?.blocs?.guilds) {
      polRealm.blocs.guilds.approval = clamp(polRealm.blocs.guilds.approval - 7, -100, 100);
    }
    r.lastFiscalActionTurn = g.turn || 0;
    logEntry(`${f.name} debased the royal coinage (+180g, +14% inflation, −6 legitimacy).`);
    recordCausalEvent(g, {
      realmId,
      category: 'fiscal',
      title: 'Royal Coinage Debased',
      narrative: `${f.name} debased royal currency (+14% inflation across all 8 strategic goods), eroding legitimacy`,
      causeTags: ['shortage', 'war', 'debt'],
      tags: ['fiscal', 'inflation', 'legitimacy']
    });
    return { ok: true, msg: 'Coinage debased (+180g, +14% inflation across all 8 goods, −6 legitimacy).' };
  }

  if (type === 'grant_noble_privilege') {
    if (r.charters.includes('noble_tax_exemption')) {
      return { ok: false, msg: 'Noble Tax Exemption Charter has already been granted.' };
    }
    f.treasury += 200;
    f.stability = clamp(f.stability + 3, 0, 100);
    r.charters.push('noble_tax_exemption');
    if (polRealm?.blocs?.nobility) {
      polRealm.blocs.nobility.influence = clamp(polRealm.blocs.nobility.influence + 10, 5, 65);
      polRealm.blocs.nobility.approval = clamp(polRealm.blocs.nobility.approval + 14, -100, 100);
    }
    r.lastFiscalActionTurn = g.turn || 0;
    logEntry(`${f.name} granted the Noble Tax Exemption Charter (+200g, −8% permanent tax base).`);
    recordCausalEvent(g, {
      realmId,
      category: 'fiscal',
      title: 'Noble Tax Charter Granted',
      narrative: `${f.name} traded a permanent tax exemption for 200g, entrenching Landed Nobility power`,
      causeTags: ['shortage', 'debt', 'war', 'fiscal'],
      tags: ['fiscal', 'charter', 'nobility', 'politics']
    });
    return { ok: true, msg: 'Granted Noble Tax Exemption Charter (+200g, +3 stability, −8% tax base).' };
  }

  if (type === 'repay_debt') {
    if (r.debt <= 0) return { ok: false, msg: 'The crown holds no outstanding guild debt.' };
    const payment = Math.min(r.debt, Math.min(240, Math.max(0, Math.floor(f.treasury - 20))));
    if (payment <= 0 || (payment < 20 && payment < r.debt)) return { ok: false, msg: 'Keep 20 gold in reserve and pay at least 20 gold or settle the remaining balance.' };
    f.treasury -= payment;
    r.debt = Math.max(0, r.debt - payment);
    if (r.debt === 0) delete r.debtWorkout;
    if (polRealm?.blocs?.merchants) {
      polRealm.blocs.merchants.approval = clamp(polRealm.blocs.merchants.approval + 5, -100, 100);
    }
    r.fiscalStress = Math.max(0, r.fiscalStress - 10);
    logEntry(`${f.name} retired ${payment}g of guild debt (remaining: ${r.debt}g).`);
    return { ok: true, msg: `Repaid ${payment}g of debt (${r.debt}g remaining).` };
  }

  return { ok: false, msg: 'Unknown fiscal action.' };
}

export function causalEconomyView(g, realmId) {
  const ce = initCausalEconomy(g);
  const r = ce?.realms?.[realmId];
  if (!r) return null;
  const mods = causalEconomyModifiers(g, realmId);
  const goodsRows = STRATEGIC_GOOD_KEYS.map(k => ({
    id: k,
    name: STRATEGIC_GOODS[k].name,
    icon: STRATEGIC_GOODS[k].icon,
    category: STRATEGIC_GOODS[k].category,
    stock: r.goods[k] ?? 0,
    supply: r.supply[k] ?? 0,
    demand: r.demand[k] ?? 0,
    price: r.prices[k] ?? STRATEGIC_GOODS[k].basePrice,
    basePrice: STRATEGIC_GOODS[k].basePrice,
    shortage: r.shortages[k] ?? 0
  }));
  return {
    ...mods,
    charters: [...(r.charters || [])],
    debtWorkout: Boolean(r.debtWorkout),
    interestPaidLastMonth: r.interestPaidLastMonth || 0,
    creditor: personalCreditorView(g, realmId),
    goodsRows,
    history: r.history || []
  };
}
