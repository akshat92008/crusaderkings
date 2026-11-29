// Thin authoritative contract layer wrapping existing simulation owners.
// Environment-agnostic (Node & browser) canonical state, Query, Command, DomainEvent, LedgerEntry, ValidationResult.

import { advanceMonth, empireStats, controlled, setPolicy, build, recruit, startMarch, negotiate } from '../simulation.js';
import { createLedgerEntry } from '../economy-ledger.js';

export function ValidationResult(ok, message = '', { code = ok ? 'OK' : 'INVALID', details = null } = {}) {
 return { ok: Boolean(ok), code, message: String(message || ''), details };
}

export function DomainEvent({ id, category = 'simulation', realm = '', turn = 0, payload = {} } = {}) {
 return { id: String(id || ''), category, realm, turn, payload };
}

export { createLedgerEntry as LedgerEntry };

function stableSortValue(value) {
 if (Array.isArray(value)) return value.map(stableSortValue);
 if (value && typeof value === 'object') {
  const out = {};
  for (const key of Object.keys(value).sort()) {
   const v = value[key];
   if (v !== undefined) out[key] = stableSortValue(v);
  }
  return out;
 }
 return value;
}

export function canonicalizeGameState(game) {
 return JSON.stringify(stableSortValue(game));
}

export function hashCanonicalGameState(game) {
 const str = canonicalizeGameState(game);
 let h1 = 0x811c9dc5;
 let h2 = 0x9e3779b9;
 for (let i = 0; i < str.length; i++) {
  const c = str.charCodeAt(i);
  h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
  h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
 }
 return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0') + ':' + str.length;
}

export class WorldQuery {
 constructor(game, world) {
  this.game = game;
  this.world = world;
 }
 faction(realmId = this.game?.player) {
  return this.game?.factions?.[realmId] || null;
 }
 ownedProvinces(realmId = this.game?.player) {
  return controlled(this.game, realmId);
 }
 realmStats(realmId = this.game?.player) {
  return empireStats(this.game, realmId);
 }
 ledger(realmId = this.game?.player) {
  return empireStats(this.game, realmId).ledger;
 }
 activeWars(realmId = this.game?.player) {
  return Object.values(this.game?.conflict?.wars || {}).filter(w => w.status === 'active' && [w.attacker, w.defender].includes(realmId));
 }
}

export function dispatchCommand(game, world, command) {
 if (!command || typeof command.type !== 'string') {
  return ValidationResult(false, 'Missing command type.', { code: 'BAD_COMMAND' });
 }
 const p = command.payload || {};
 let raw;
 switch (command.type) {
  case 'SET_POLICY':
   raw = setPolicy(game, p.key, p.value);
   break;
  case 'BUILD_PROVINCE':
   raw = build(game, p.provinceId, p.kind);
   break;
  case 'RECRUIT':
   raw = recruit(game, p.provinceId, p.type);
   break;
  case 'MARCH':
   raw = startMarch(game, world, p.fromId, p.toId);
   break;
  case 'NEGOTIATE':
   raw = negotiate(game, p.other, p.action, world);
   break;
  default:
   return ValidationResult(false, `Unsupported command type: ${command.type}`, { code: 'UNKNOWN_COMMAND' });
 }
 return ValidationResult(raw?.ok, raw?.msg || '', { code: raw?.ok ? 'OK' : 'REJECTED', details: raw });
}

export function SimulationTick(game, world) {
 const beforeTurn = game.turn;
 const beforeLogLen = game.log?.length || 0;
 advanceMonth(game, world);
 const stats = empireStats(game, game.player);
 const newLogs = (game.log || []).slice(0, Math.max(0, (game.log?.length || 0) - beforeLogLen + 1));
 const domainEvents = newLogs.map((entry, idx) => DomainEvent({
  id: `turn_${game.turn}_${idx}`,
  category: 'chronicle',
  realm: game.player,
  turn: game.turn,
  payload: entry
 }));
 return {
  previousTurn: beforeTurn,
  turn: game.turn,
  year: game.year,
  month: game.month,
  ledger: stats.ledger,
  domainEvents,
  validation: ValidationResult(game.turn === beforeTurn + 1, 'Tick completed')
 };
}
