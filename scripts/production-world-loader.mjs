/**
 * Node loader for the authoritative Reign 1450 V5 production world.
 * Consumed by release verification, event audits, AI observers, and endurance tests.
 */
import { readFileSync } from 'node:fs';
import { buildProductionWorld } from '../src/production-world.js';

export function loadProductionWorld() {
 const baseWorld = JSON.parse(readFileSync(new URL('../data/world.json', import.meta.url), 'utf8'));
 const historicalReference = JSON.parse(readFileSync(new URL('../data/historical-polities-1450.json', import.meta.url), 'utf8'));
 return buildProductionWorld(baseWorld, historicalReference);
}
