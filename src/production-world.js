// Retain each atlas generation for worldForSave. Only the last is a new campaign.
import {buildHistoricalWorld, expandHistoricalWorld, densifyHistoricalWorld} from './historical-world.js';
import {populateGlobalKingdoms} from './world-kingdoms-1450.js';

export function buildCampaignWorlds(legacy, history) {
 const atlasV2 = buildHistoricalWorld(legacy, history);
 const atlasV3 = expandHistoricalWorld(atlasV2);
 const atlasV4 = densifyHistoricalWorld(atlasV3);
 const atlasWorld = populateGlobalKingdoms(atlasV4);
 return {legacy, atlasV2, atlasV3, atlasV4, atlasWorld};
}
