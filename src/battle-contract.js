/**
 * Reign 1450 — Formal Campaign <-> Tactical Battle Contract & Multi-Factor Stochastic Combat.
 * Removes deterministic rock-paper-scissors bands: balanced armies yield realistic win-rate
 * distributions while terrain, weather, supply, equipment, formation, morale, doctrine, and
 * commander traits produce transparent, readable factor breakdowns in post-battle reports.
 * Deterministic via explicit seed (zero Math.random).
 */
import { terrainCombatModifiers } from './border-battle.js';
import { causalEconomyModifiers, applyCasualtiesToPopulation } from './causal-economy.js';
import { addTypedGrievance } from './causal-politics.js';
import { recordCausalEvent } from './causal-chronicle.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);
const sigmoid = x => 1 / (1 + Math.exp(-x));

const FORMATION_MATRIX = Object.freeze({
  shield_wall: { cavalry_wedge: 0.24, skirmish_screen: -0.14, balanced: 0.04, pike_square: 0.0, assault_column: 0.12 },
  cavalry_wedge: { skirmish_screen: 0.26, shield_wall: -0.22, pike_square: -0.32, balanced: 0.08, assault_column: 0.06 },
  skirmish_screen: { shield_wall: 0.14, assault_column: 0.18, cavalry_wedge: -0.24, balanced: 0.02, pike_square: 0.14 },
  pike_square: { cavalry_wedge: 0.34, assault_column: 0.08, skirmish_screen: -0.16, shield_wall: 0.0, balanced: 0.02 },
  assault_column: { shield_wall: -0.1, skirmish_screen: -0.16, balanced: 0.1, pike_square: -0.08, cavalry_wedge: -0.05 },
  balanced: { shield_wall: -0.02, cavalry_wedge: -0.06, skirmish_screen: -0.02, pike_square: -0.02, assault_column: -0.06 }
});

const WEATHER_EFFECTS = Object.freeze({
  clear: { id: 'clear', archerMult: 1.0, cavalryMult: 1.0, fatigueRate: 1.0 },
  rain: { id: 'rain', archerMult: 0.84, cavalryMult: 0.88, fatigueRate: 1.18 },
  mud: { id: 'mud', archerMult: 0.92, cavalryMult: 0.72, fatigueRate: 1.3 },
  snow: { id: 'snow', archerMult: 0.86, cavalryMult: 0.82, fatigueRate: 1.35 },
  fog: { id: 'fog', archerMult: 0.78, cavalryMult: 0.92, fatigueRate: 1.05 }
});

function deterministicRoll(seed) {
  let s = (Math.imul(Math.floor(seed) ^ 0x9e3779b9, 1664525) + 1013904223) >>> 0;
  s = (Math.imul(s ^ (s >>> 15), 2246822519) ^ (s >>> 13)) >>> 0;
  return (s >>> 0) / 4294967296;
}

/**
 * Build a complete Campaign -> Battle contract object from live campaign state.
 */
export function createBattleContract(g, {
  attackerRealm,
  defenderRealm,
  provinceId,
  attackerArmy,
  defenderArmy,
  terrain = 'plains',
  weather = 'clear',
  attackerFormation = 'balanced',
  defenderFormation = 'balanced',
  attackerObjective = 'seize_province',
  defenderObjective = 'hold_line',
  reinforcementTiming = { attackerTurns: 0, defenderTurns: 0 }
} = {}) {
  const attFac = g?.factions?.[attackerRealm];
  const defFac = g?.factions?.[defenderRealm];
  const attEcon = causalEconomyModifiers(g, attackerRealm);
  const defEcon = causalEconomyModifiers(g, defenderRealm);

  const cmdStats = (army, realmId) => {
    const cmdId = g?.military?.armies?.[army?.id]?.commander;
    const person = cmdId ? g?.politics?.people?.[cmdId] : null;
    return {
      id: person?.id || null,
      name: person?.name || army?.commander || 'Commander',
      martial: num(person?.skills?.martial ?? 3),
      traits: [...(person?.traits || [])]
    };
  };

  return {
    provinceId,
    attackerRealm,
    defenderRealm,
    terrain,
    weather,
    attackerObjective,
    defenderObjective,
    reinforcementTiming,
    attacker: {
      composition: {
        infantry: Math.max(0, Math.round(num(attackerArmy?.infantry))),
        archers: Math.max(0, Math.round(num(attackerArmy?.archers))),
        cavalry: Math.max(0, Math.round(num(attackerArmy?.cavalry)))
      },
      experience: clamp(num(attackerArmy?.experience ?? 0.1), 0, 1),
      commander: cmdStats(attackerArmy, attackerRealm),
      supplyState: attackerArmy?.supplyStatus || 'supplied',
      fatigue: clamp(num(attackerArmy?.fatigue ?? 10), 0, 100),
      morale: clamp(num(attackerArmy?.morale ?? 75), 10, 100),
      doctrine: attackerArmy?.doctrine || 'feudal',
      technology: num(attFac?.tech || 1),
      formation: attackerFormation,
      equipmentRatio: attEcon.equipmentRatio,
      hasGunpowder: (g?.crossroads?.realms?.[attackerRealm]?.adopted || []).includes('gunpowder_foundry')
    },
    defender: {
      composition: {
        infantry: Math.max(0, Math.round(num(defenderArmy?.infantry))),
        archers: Math.max(0, Math.round(num(defenderArmy?.archers))),
        cavalry: Math.max(0, Math.round(num(defenderArmy?.cavalry)))
      },
      experience: clamp(num(defenderArmy?.experience ?? 0.1), 0, 1),
      commander: cmdStats(defenderArmy, defenderRealm),
      supplyState: defenderArmy?.supplyStatus || 'supplied',
      fatigue: clamp(num(defenderArmy?.fatigue ?? 8), 0, 100),
      morale: clamp(num(defenderArmy?.morale ?? 75), 10, 100),
      doctrine: defenderArmy?.doctrine || 'feudal',
      technology: num(defFac?.tech || 1),
      formation: defenderFormation,
      equipmentRatio: defEcon.equipmentRatio,
      hasGunpowder: (g?.crossroads?.realms?.[defenderRealm]?.adopted || []).includes('gunpowder_foundry')
    }
  };
}

function commanderBonus(cmd) {
  let score = num(cmd?.martial || 2) * 0.08;
  const traits = new Set(cmd?.traits || []);
  if (traits.has('strategist')) score += 0.24;
  if (traits.has('battle-hardened') || traits.has('brave')) score += 0.14;
  if (traits.has('wounded') || traits.has('infirm')) score -= 0.18;
  if (traits.has('craven')) score -= 0.16;
  return score;
}

function effectiveForce(side, terrain, weather, isDefender, oppHasGunpowder = false) {
  const tMod = terrainCombatModifiers(terrain);
  const wMod = WEATHER_EFFECTS[weather] || WEATHER_EFFECTS.clear;
  const c = side.composition || {};
  const gpInfBonus = side.hasGunpowder ? 1.1 : 1.0;
  const cavVsGunpowder = oppHasGunpowder && !side.hasGunpowder ? 0.88 : 1.0;
  const inf = Math.max(0, num(c.infantry)) * gpInfBonus;
  const arc = Math.max(0, num(c.archers)) * tMod.archers * wMod.archerMult;
  const cav = Math.max(0, num(c.cavalry)) * tMod.cavalry * wMod.cavalryMult * cavVsGunpowder * 1.25;
  const rawCount = inf + arc + cav;
  const supplyMult = side.supplyState === 'cut_off' ? 0.72 : side.supplyState === 'extended' ? 0.9 : 1.0;
  const fatigueMult = 1 - clamp(num(side.fatigue), 0, 100) * 0.0028 * wMod.fatigueRate;
  const moraleMult = 0.72 + (clamp(num(side.morale), 10, 100) / 100) * 0.42;
  const expMult = 1 + clamp(num(side.experience), 0, 1) * 0.28;
  const techMult = 1 + Math.max(0, num(side.technology) - 1) * 0.06;
  const equipMult = clamp(num(side.equipmentRatio || 1), 0.45, 1.2);
  return Math.max(1, rawCount * supplyMult * fatigueMult * moraleMult * expMult * techMult * equipMult);
}

/**
 * Resolve a battle contract with multi-factor stochastic variability and full causal post-battle report.
 */
export function resolveContractBattle(contract, seed = 1450) {
  const att = contract.attacker;
  const def = contract.defender;
  const attTotal = num(att.composition.infantry) + num(att.composition.archers) + num(att.composition.cavalry);
  const defTotal = num(def.composition.infantry) + num(def.composition.archers) + num(def.composition.cavalry);

  const attEff = effectiveForce(att, contract.terrain, contract.weather, false, !!def.hasGunpowder);
  const defEff = effectiveForce(def, contract.terrain, contract.weather, true, !!att.hasGunpowder);

  const numDelta = Math.log(attEff / Math.max(1, defEff)) * 2.1;
  const cmdDelta = commanderBonus(att.commander) - commanderBonus(def.commander);
  const moraleDelta = (num(att.morale) - num(def.morale)) * 0.015;
  const supplyDelta = (att.supplyState === 'cut_off' ? -0.35 : 0) - (def.supplyState === 'cut_off' ? -0.35 : 0);
  const equipDelta = (num(att.equipmentRatio || 1) - num(def.equipmentRatio || 1)) * 0.9;
  const formationDelta = (FORMATION_MATRIX[att.formation]?.[def.formation] ?? 0);
  const tMod = terrainCombatModifiers(contract.terrain);
  const terrainDelta = (tMod.attack - tMod.defense) * 0.75;

  // Bounded stochastic battlefield friction (fog of war, timing, morale surges)
  // ensures reasonably matched armies have non-degenerate win distributions instead of 0/100 bands.
  const u1 = deterministicRoll(seed + 17);
  const u2 = deterministicRoll(seed + 7919);
  const battleRoll = (u1 + u2) / 2; // triangular distribution centered at 0.5
  const tacticalFriction = (u1 - 0.5) * 0.55;

  const logOdds = numDelta + cmdDelta + moraleDelta + supplyDelta + equipDelta + formationDelta + terrainDelta + tacticalFriction;
  const rawRatio = attTotal / Math.max(1, defTotal);
  const winProbability = attTotal <= 0 ? 0 : rawRatio >= 4.0 ? 0.98 : rawRatio <= 0.25 ? 0.02 : clamp(sigmoid(logOdds), 0.06, 0.94);
  const victory = attTotal > 0 && battleRoll < winProbability;

  const intensity = 0.16 + Math.min(0.28, (1 - Math.abs(winProbability - 0.5) * 1.4) * 0.26);
  const attLossRate = clamp(victory ? intensity * 0.72 : intensity * 1.48, 0.04, 0.72);
  const defLossRate = clamp(victory ? intensity * 1.52 : intensity * 0.76, 0.04, 0.78);

  const regLosses = (comp, rate) => ({
    infantry: Math.round(num(comp.infantry) * rate),
    archers: Math.round(num(comp.archers) * rate * 0.85),
    cavalry: Math.round(num(comp.cavalry) * rate * 1.05)
  });
  const attCas = regLosses(att.composition, attLossRate);
  const defCas = regLosses(def.composition, defLossRate);
  const attCasTotal = attCas.infantry + attCas.archers + attCas.cavalry;
  const defCasTotal = defCas.infantry + defCas.archers + defCas.cavalry;

  const woundedDeadCommanders = [];
  if (attLossRate > 0.42 && deterministicRoll(seed + 313) < 0.35) {
    woundedDeadCommanders.push({ side: 'attacker', id: att.commander.id, name: att.commander.name, status: attLossRate > 0.62 ? 'killed' : 'wounded' });
  }
  if (defLossRate > 0.42 && deterministicRoll(seed + 619) < 0.35) {
    woundedDeadCommanders.push({ side: 'defender', id: def.commander.id, name: def.commander.name, status: defLossRate > 0.62 ? 'killed' : 'wounded' });
  }

  const capturedCharacters = [];
  if (victory && defLossRate >= 0.48 && def.commander.id && deterministicRoll(seed + 911) < 0.4) {
    capturedCharacters.push({ id: def.commander.id, name: def.commander.name, capturedBy: contract.attackerRealm });
  } else if (!victory && attLossRate >= 0.48 && att.commander.id && deterministicRoll(seed + 977) < 0.4) {
    capturedCharacters.push({ id: att.commander.id, name: att.commander.name, capturedBy: contract.defenderRealm });
  }

  const factorBreakdown = [
    { factor: 'Force & Quality', delta: Math.round(numDelta * 18), detail: `${attTotal} vs ${defTotal} effective ratio ${(attEff / defEff).toFixed(2)}×` },
    { factor: 'Terrain', delta: Math.round(terrainDelta * 25), detail: `${contract.terrain} (${contract.weather})` },
    { factor: 'Formation', delta: Math.round(formationDelta * 30), detail: `${att.formation} vs ${def.formation}` },
    { factor: 'Commander', delta: Math.round(cmdDelta * 25), detail: `${att.commander.name} (M:${att.commander.martial}) vs ${def.commander.name} (M:${def.commander.martial})` },
    { factor: 'Supply & Equipment', delta: Math.round((supplyDelta + equipDelta) * 22), detail: `Supply ${att.supplyState}/${def.supplyState}, equip ${Math.round(att.equipmentRatio * 100)}%/${Math.round(def.equipmentRatio * 100)}%` },
    { factor: 'Morale', delta: Math.round(moraleDelta * 22), detail: `${Math.round(att.morale)} vs ${Math.round(def.morale)}` },
    { factor: 'Battlefield Fortune', delta: Math.round(tacticalFriction * 22), detail: 'Timing, visibility, and local skirmish momentum' }
  ];

  return {
    victory,
    winProbability: Number(winProbability.toFixed(3)),
    attackerRemaining: Number(clamp(1 - attLossRate, 0.05, 0.98).toFixed(3)),
    defenderRemaining: Number(clamp(1 - defLossRate, 0.05, 0.98).toFixed(3)),
    casualtiesByRegiment: { attacker: attCas, defender: defCas },
    totalCasualties: { attacker: attCasTotal, defender: defCasTotal },
    woundedDeadCommanders,
    routedUnits: {
      attacker: victory ? 0 : Math.max(1, Math.round(attLossRate * 4)),
      defender: victory ? Math.max(1, Math.round(defLossRate * 4)) : 0
    },
    capturedCharacters,
    equipmentLosses: {
      attackerWeapons: Math.round(attCasTotal * 0.45),
      attackerHorses: Math.round(attCas.cavalry * 0.8),
      defenderWeapons: Math.round(defCasTotal * 0.45),
      defenderHorses: Math.round(defCas.cavalry * 0.8)
    },
    experienceGained: { attacker: Number((victory ? 0.07 : 0.03).toFixed(2)), defender: Number((victory ? 0.03 : 0.07).toFixed(2)) },
    warScore: victory ? Math.min(28, Math.max(6, Math.round((defCasTotal / Math.max(40, defTotal)) * 26))) : -Math.min(28, Math.max(6, Math.round((attCasTotal / Math.max(40, attTotal)) * 26))),
    prestige: { attacker: victory ? 10 : -6, defender: victory ? -6 : 10 },
    provinceDevastation: Math.min(22, Math.max(3, Math.round((attCasTotal + defCasTotal) / 38))),
    armyReadiness: {
      attacker: Math.round(clamp((1 - attLossRate * 0.8) * 100, 20, 100)),
      defender: Math.round(clamp((1 - defLossRate * 0.8) * 100, 20, 100))
    },
    factorBreakdown
  };
}

/**
 * Propagate battle contract outputs back into population, workforce, markets, power blocs, and grievances.
 */
export function applyBattleContractConsequences(g, contract, result) {
  if (!g || !contract || !result) return;
  applyCasualtiesToPopulation(g, contract.attackerRealm, contract.provinceId, result.totalCasualties?.attacker || 0);
  applyCasualtiesToPopulation(g, contract.defenderRealm, contract.provinceId, result.totalCasualties?.defender || 0);

  // Political power bloc impact: victory boosts military prestige; heavy defeat angers nobility & military
  const applyBlocShift = (realmId, won, cas) => {
    const rPol = g.causalPolitics?.realms?.[realmId];
    if (!rPol) return;
    if (won) {
      if (rPol.blocs.military) rPol.blocs.military.approval = clamp(rPol.blocs.military.approval + 6, -100, 100);
    } else {
      if (rPol.blocs.military) rPol.blocs.military.approval = clamp(rPol.blocs.military.approval - 8, -100, 100);
      if (rPol.blocs.nobility && cas >= 80) rPol.blocs.nobility.approval = clamp(rPol.blocs.nobility.approval - 6, -100, 100);
    }
  };
  applyBlocShift(contract.attackerRealm, result.victory, result.totalCasualties?.attacker || 0);
  applyBlocShift(contract.defenderRealm, !result.victory, result.totalCasualties?.defender || 0);

  // Store commander battlefield grievances on disastrous defeats
  if (!result.victory && contract.attacker?.commander?.id && (result.totalCasualties?.attacker || 0) >= 90) {
    addTypedGrievance(g, contract.attacker.commander.id, {
      type: 'battlefield_loss',
      source: contract.provinceId,
      weight: -10,
      durationTurns: 48,
      summary: `led a costly defeat at ${contract.provinceId}`
    });
  }

  // Record battle into Causal Chronicle for emergent history chains
  const attCas = result.totalCasualties?.attacker || 0;
  const defCas = result.totalCasualties?.defender || 0;
  recordCausalEvent(g, {
    realmId: contract.attackerRealm,
    category: 'war',
    title: result.victory ? `Field Victory at ${contract.provinceId}` : `Field Defeat at ${contract.provinceId}`,
    narrative: `${result.victory ? 'won' : 'lost'} the field battle at ${contract.provinceId} (${attCas} own casualties vs ${defCas} enemy), straining local labor and military prestige`,
    causeTags: ['war', 'shortage', 'politics', 'crossroads'],
    tags: ['battle', 'war', result.victory ? 'victory' : 'defeat']
  });

  // Persist last post-battle report for UI inspection
  g.lastBattleReport = {
    turn: g.turn || 0,
    year: g.year || 1450,
    provinceId: contract.provinceId,
    attackerRealm: contract.attackerRealm,
    defenderRealm: contract.defenderRealm,
    victory: result.victory,
    winProbability: result.winProbability,
    totalCasualties: result.totalCasualties,
    factorBreakdown: result.factorBreakdown
  };
}
