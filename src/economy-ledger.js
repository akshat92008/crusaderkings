// Authoritative monthly financial ledger for Reign 1450.
// Single canonical formula consumed by advanceMonth(), empireStats(), HUD tooltips, and Crown Economy panels.

export function createLedgerEntry({ source = '', sink = '', realm = '', amount = 0, category = 'other', turn = 0 } = {}) {
 return {
  source,
  sink,
  realm,
  amount: Math.round(Number.isFinite(amount) ? amount : 0),
  category,
  turn: Number.isFinite(turn) ? turn : 0
 };
}

export function softCapTaxMultiplier(rawMultiplier) {
 const m = Math.max(0.25, Number.isFinite(rawMultiplier) ? rawMultiplier : 1);
 if (m <= 1.45) return m;
 // Dampen compounding multi-system tax multipliers above 1.45x to avoid exponential runaway.
 return Math.min(2.35, 1.45 + (m - 1.45) * 0.45);
}

export function buildMonthlyLedger({
 realm = '',
 turn = 0,
 landed = true,
 provinces = 0,
 population = 0,
 treasury = 0,
 stewardship = 0,
 tech = 1,
 taxIncome = 0,
 tradeIncomeTotal = 0,
 tradePosts = 0,
 earlyRelief = false,
 debtService = 0,
 palace = 0,
 militaryPay = 0,
 logistics = 0,
 navalUpkeep = 0,
 foodUpkeep = 0,
 grossFood = 0
} = {}) {
 if (!landed) {
  return {
   realm,
   turn,
   entries: [],
   summary: {
    taxes: 0,
    trade: 0,
    trade_posts: 0,
    extraordinary_income: 0,
    tribute: 0,
    military_pay: 0,
    logistics: 0,
    naval_upkeep: 0,
    administration: 0,
    reserve_leakage: 0,
    construction: 0,
    palace: 0,
    relief: 0,
    court: 0,
    debt_service: 0,
    crisis_costs: 0
   },
   income: 0,
   administration: 0,
   reserveLeakage: 0,
   upkeep: 0,
   balance: 0,
   safeReserve: 0,
   foodDelta: 0
  };
 }

 const taxes = Math.max(0, Math.round(taxIncome));
 const trade = Math.max(0, Math.round(tradeIncomeTotal));
 const tradePostsIncome = Math.max(0, Math.round(tradePosts));
 const income = taxes + trade + tradePostsIncome;

 const milPay = Math.max(0, Math.round(militaryPay));
 const supplyCost = Math.max(0, Math.round(logistics));
 const navalCost = Math.max(0, Math.round(navalUpkeep));

 const bureauCapacity = Math.min(0.42, Math.max(0, stewardship) * 0.035 + Math.max(0, tech - 1) * 0.02);
 // Sparse districts share staff. Each keeps a quarter of a full office
 // even if depopulated. At 20 population per province all are fully staffed.
 const staffed = provinces * .25 + Math.min(provinces,Math.max(0,population)/20) * .75;
 // Collection and oversight costs rise on exceptional receipts. Only
 // marginal income above the threshold pays the surcharge.
 const threshold = Math.max(400,20*provinces);
 const oversight = Math.max(0,income-threshold) * .4;
 const rawAdmin = Math.pow(Math.max(1, staffed), 1.24) * 2.35 + Math.max(0,population)*.044 + oversight;
 // Very sparse wide polities (e.g. Arctic/steppe confederations with <18 pop/district across 16+ districts)
 // govern through decentralized kin/clan networks rather than a full sedentary bureaucracy.
 const sparseConfederation = provinces >= 16 && (population / Math.max(1, provinces)) < 18;
 const insolventAusterity = treasury < -200;
 const rawScaledAdmin = Math.max(2, Math.round(rawAdmin * (1 - bureauCapacity)));
 const administration = (sparseConfederation || insolventAusterity)
  ? Math.min(rawScaledAdmin, Math.max(insolventAusterity ? 4 : 12, Math.round(income * 0.45)))
  : rawScaledAdmin;

 // Standing court patronage, palace administration & garrison overhead scales with realm prosperity and footprint.
 const rawCourt = Math.max(4, Math.round(income * 0.16 + staffed * 2.6));
 const court = (sparseConfederation || insolventAusterity)
  ? Math.min(rawCourt, Math.max(insolventAusterity ? 3 : 8, Math.round(income * 0.30)))
  : rawCourt;

 const annualIncome = Math.max(240, income * 12);
 // Scale protected reserve proportionally with realm income so small or defeated
 // kingdoms do not hoard 10x–60x annual revenue before court patronage & relief engage.
 const baseReserve = Math.max(2500, Math.round(annualIncome * 1.3));
 // Taper giant-empire safe reserves so mega-states cannot accumulate multi-million idle hoards.
 const safeReserve = baseReserve > 25000 ? Math.round(25000 + Math.sqrt(baseReserve - 25000) * 80) : baseReserve;
 const curTreasury = Number.isFinite(treasury) ? treasury : 0;
 const excessTreasury = Math.max(0, curTreasury - safeReserve);
 const tier2Excess = Math.max(0, curTreasury - Math.max(safeReserve * 1.5, 11500));
 // Progressive reserve pressure models court patronage, currency drag & administrative leakage.
 const reserveLeakage = excessTreasury > 0
  ? Math.max(1, Math.round(excessTreasury * 0.022 + tier2Excess * 0.038))
  : 0;

 const fixed = milPay + supplyCost + navalCost + administration + court + reserveLeakage + debtService + palace;
 // A funded crown remits part of this month's surplus to the provinces.
 // Never draw down savings to fund relief. The fraction ramps over six months of revenue.
 const surplus = Math.max(0,income-fixed);
 const dividend = Math.round(surplus * Math.min(1,excessTreasury / Math.max(600,6*income)));
 // An optional standing order advances relief when there is unrest, without
 // paying twice or drawing money from savings during a deficit.
 const early = earlyRelief && curTreasury >= 0 ? Math.min(12*provinces,Math.floor(surplus/4)) : 0;
 const relief = Math.max(dividend,early);
 const upkeep = fixed + relief;
 const balance = income - upkeep;

 const entries = [
  createLedgerEntry({ source: 'provinces', sink: realm, realm, amount: taxes, category: 'taxes', turn }),
  createLedgerEntry({ source: 'trade_network', sink: realm, realm, amount: trade, category: 'trade', turn }),
  createLedgerEntry({ source: 'trade_posts', sink: realm, realm, amount: tradePostsIncome, category: 'trade_posts', turn }),
  createLedgerEntry({ source: realm, sink: 'armies', realm, amount: -milPay, category: 'military_pay', turn }),
  createLedgerEntry({ source: realm, sink: 'supply_lines', realm, amount: -supplyCost, category: 'logistics', turn }),
  createLedgerEntry({ source: realm, sink: 'fleets', realm, amount: -navalCost, category: 'naval_upkeep', turn }),
  createLedgerEntry({ source: realm, sink: 'bureaucracy', realm, amount: -administration, category: 'administration', turn }),
  createLedgerEntry({ source: realm, sink: 'court', realm, amount: -court, category: 'court', turn }),
  createLedgerEntry({ source: realm, sink: 'palace', realm, amount: -palace, category: 'palace', turn }),
  createLedgerEntry({ source: realm, sink: 'creditors', realm, amount: -debtService, category: 'debt_service', turn }),
  createLedgerEntry({ source: realm, sink: 'provinces', realm, amount: -relief, category: 'relief', turn }),
  createLedgerEntry({ source: realm, sink: 'court_leakage', realm, amount: -reserveLeakage, category: 'reserve_leakage', turn })
 ].filter(entry => entry.amount !== 0);

 return {
  realm,
  turn,
  entries,
  summary: {
   taxes,
   trade,
   trade_posts: tradePostsIncome,
   extraordinary_income: 0,
   tribute: 0,
   military_pay: milPay,
   logistics: supplyCost,
   naval_upkeep: navalCost,
   administration,
   reserve_leakage: reserveLeakage,
   construction: 0,
   court, palace, relief,
   debt_service: debtService,
   crisis_costs: 0
  },
  income,
  administration,
  // Informational components only. The fee is included in administration.
  staffing:{staffed,threshold,fee:administration-Math.max(2,Math.round((rawAdmin-oversight)*(1-bureauCapacity)))},
  court,
  reserveLeakage,
  upkeep,
  balance,
  safeReserve,
  foodDelta: Math.round(grossFood - foodUpkeep)
 };
}
