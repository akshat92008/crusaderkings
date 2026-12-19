/**
 * Reign 1450 — Single Authoritative Production World Constructor (Browser-Safe).
 * Produces the canonical atlas-1450-v5 world (929 districts, 122 realms) plus
 * prior atlas layers for legacy save compatibility.
 */
import { buildHistoricalWorld, expandHistoricalWorld, densifyHistoricalWorld } from './historical-world.js';
import { populateGlobalKingdoms } from './world-kingdoms-1450.js';

export const PRODUCTION_MAP_VERSION = 'atlas-1450-v5';

export function buildWorldLineage(baseWorld, historicalReference = null) {
 const atlasV2 = buildHistoricalWorld(baseWorld, historicalReference);
 const atlasV3 = expandHistoricalWorld(atlasV2);
 const atlasV4 = densifyHistoricalWorld(atlasV3);
 const atlasWorld = populateGlobalKingdoms(atlasV4);
 return { atlasV2, atlasV3, atlasV4, atlasWorld };
}

export function buildProductionWorld(baseWorld, historicalReference = null) {
 return buildWorldLineage(baseWorld, historicalReference).atlasWorld;
}
