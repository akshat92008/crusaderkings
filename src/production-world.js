/**
 * Reign 1450 — Single Authoritative Production World Constructor (Browser-Safe).
 * Produces the canonical atlas-1450-v5 world (929 districts, 122 realms) plus
 * prior atlas layers for legacy save compatibility.
 */
import { buildHistoricalWorld, expandHistoricalWorld, densifyHistoricalWorld } from './historical-world.js';
import { populateGlobalKingdoms } from './world-kingdoms-1450.js';

export const PRODUCTION_MAP_VERSION = 'atlas-1450-v5';

// Display-name corrections for mislabeled capital districts on atlas-1450-v5.
// IDs, centroids, geometry, and neighbors are left untouched for save compatibility.
export const CAPITAL_DISPLAY_NAMES_1450 = Object.freeze({
 'p70-v5p0': 'Vijayanagara',
 'p90': 'Bidar',
 'p88-sub-v5p0': 'Delhi',
 'p9': 'Paris',
 'p4': 'London',
 'p8': 'Dijon',
 'p8-2': 'Sardinia',
 'p1-sub': 'Lisbon',
 'p2-2': 'Edinburgh',
 'p48-1': 'Edirne',
 'p6-4-sub': 'Candia (Crete)',
 'p8-1': 'Corsica',
 'p12-sub': 'Kraków',
 'p7-sub': 'Akershus (Oslo)',
 'p74-sub': 'Herat',
 'p50': 'Erzincan',
 'p132': 'Beijing',
 'p123-sub': 'Thăng Long',
 'p115': 'Ayutthaya',
 'p142-sub': 'Kyoto',
 'p112': 'Altai Steppe',
 'p78': 'Ahmedabad',
 'p107-sub': 'Gaur'
});

function applyCapitalDisplayNames(world) {
 if (!world?.provinces) return world;
 for (const p of world.provinces) {
  const corrected = CAPITAL_DISPLAY_NAMES_1450[p.id];
  if (corrected) p.name = corrected;
 }
 return world;
}

// Scale oversized flat starting treasuries to ~2.0 years of baseline provincial
// tax so small 1-3 province realms do not begin at 4x-5x annual income while
// keeping starting capitals funded and large realms like Ming untouched.
function balanceStartingTreasuries(world) {
 if (!world?.factions || !world?.provinces) return world;
 const byOwner = new Map();
 for (const p of world.provinces) {
  if (!byOwner.has(p.owner)) byOwner.set(p.owner, []);
  byOwner.get(p.owner).push(p);
 }
 for (const f of world.factions) {
  const owned = byOwner.get(f.id);
  if (!owned?.length) continue;
  const estMonthly = Math.max(12, owned.reduce((sum, p) => sum + ((p.population || 0) * (1 + (p.development || 0) * 0.14)) * 0.35 * (1 - (p.unrest || 0) / 170), 0));
  const cap = Math.round(Math.max(420, estMonthly * 30));
  if (Number.isFinite(f.initialTreasury) && f.initialTreasury > cap) {
   f.initialTreasury = cap;
  }
 }
 return world;
}

export function buildWorldLineage(baseWorld, historicalReference = null) {
 const atlasV2 = buildHistoricalWorld(baseWorld, historicalReference);
 const atlasV3 = expandHistoricalWorld(atlasV2);
 const atlasV4 = densifyHistoricalWorld(atlasV3);
 const atlasWorld = balanceStartingTreasuries(applyCapitalDisplayNames(populateGlobalKingdoms(atlasV4)));
 return { atlasV2, atlasV3, atlasV4, atlasWorld };
}

export function buildProductionWorld(baseWorld, historicalReference = null) {
 return buildWorldLineage(baseWorld, historicalReference).atlasWorld;
}
