import {effectiveCharacterSkill} from './character-agency.js';
import {BannerRenderer} from './banner-renderer.js';
import {arrangeCardArmy, freeDeploymentCell, moveCard, cardRole, cardBattleOutcome, cardFormationChoices, toggleCardReserve, chooseAiBattlePreset, assignAiReserves, coordinateCardBattleAI} from './simple-card-battle.js';
import {fieldFrameSteps, renderInterval} from './render-performance.js';
import {browserFieldAudio, browserBattleMusic, browserCampaignAudio} from './field-audio.js';
import {unitBadgeLabel} from './field-visuals.js';
import {participatingArmies, aggregateForce, combinedFieldStats, packActiveRegiments, packSpecialistRegiments} from './field-forces.js';
import {cameraDestination, blendCamera, battleRoster} from './battle-presentation.js';
import {initializeFieldGroup, issueFieldOrder, fieldTarget, fieldStrength, stepField, coordinateFieldAI, terrainHeight, issueGroupMoveOrder, issueGroupTargetOrder, triggerRallyHorn, ensureTacticalStats} from './field-tactics.js';
import {REGIMENTS, armyReadiness, regimentProfile, createSiegeState, siegeTarget, siegeDamage, siegeBreached} from './military-systems.js';
import {armyFormationSlots, militaryDoctrine, startingTroops, combatStatistics, chooseCounterFormation, availableFormations} from './military-doctrines.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => {
  const d = Math.hypot(...a) || 1;
  return a.map(x => x / d);
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
function formation(id, side, type, order, start, ratio, color) {
  const count = type === 'cavalry' ? 15 : type === 'archers' ? 24 : 36;
  const x = (order - 2.5) * 10;
  const z = side === 'attacker' ? 24 : -24;
  const speed = type === 'cavalry' ? 6.8 : type === 'archers' ? 3.6 : 4.5;
  const range = type === 'archers' ? 15 : 2.5;
  const damage = type === 'cavalry' ? 18 : type === 'archers' ? 9 : 11;
  return {
    id, side, type, x, z, targetX: x, targetZ: z, orderX: x, orderZ: z, order,
    life: 100, initial: count, units: count, displayUnits: count, morale: 100,
    baseSpeed: speed, baseRange: range, baseDamage: damage, speed, range, damage,
    armor: 1, cavalryCounter: 1, cooldown: 0, color, enabled: ratio > 0, routed: ratio <= 0,
    lossScale: ratio, phase: order * 0.87
  };
}

function attachTactics(group, faction, formationId) {
  const doctrine = militaryDoctrine(faction);
  const selected = availableFormations(faction,group.simpleField).some(f=>f.id===formationId) ? formationId : doctrine.formations[0];
  const stats = combatStatistics(faction, group.type, selected);
  group.doctrine = doctrine.id;
  group.specialist = doctrine.unique;
  group.formationId = selected;
  const p = group.profile || { speed: 1, range: 1, damage: 1, armor: 1, counter: 1 };
  const r = group.readiness || { speed: 1, power: 1 };
  group.speed = group.baseSpeed * stats.speed * p.speed * r.speed;
  group.range = group.baseRange * stats.range * p.range;
  group.damage = group.baseDamage * stats.damage * p.damage * r.power;
  group.armor = stats.defense * p.armor;
  group.cavalryCounter = stats.cavalryCounter * p.counter;
  return group;
}

function buildBattleSummaryReasons({
  victory,
  roster,
  tacticalStats,
  tacticalBySide,
  fieldBattle,
  hasSiege = false,
  fortBreached,
  elapsed,
  groups
}) {
  const winnerSide = victory ? 'attacker' : 'defender';
  const loserSide = victory ? 'defender' : 'attacker';
  const winRoster = roster?.[winnerSide] || { initial: 0, surviving: 0, losses: 0, routed: 0 };
  const loseRoster = roster?.[loserSide] || { initial: 0, surviving: 0, losses: 0, routed: 0 };
  const hasSideData = !!(tacticalBySide && (
    Object.values(tacticalBySide.attacker || {}).some(v => v > 0) ||
    Object.values(tacticalBySide.defender || {}).some(v => v > 0)
  ));
  const winStats = hasSideData ? (tacticalBySide?.[winnerSide] || {}) : (tacticalStats || {});
  const loseStats = hasSideData ? (tacticalBySide?.[loserSide] || {}) : {};
  const candidates = [];
  const add = (score, text) => {
    if (text && !candidates.some(c => c.text === text)) candidates.push({ score, text });
  };

  const winInitial = Math.max(0, winRoster.initial || 0);
  const loseInitial = Math.max(0, loseRoster.initial || 0);
  if (winInitial >= Math.max(1, loseInitial) * 1.8 && winInitial > 0) {
    add(95, victory ? 'Overwhelming numbers held the field' : 'Overwhelming enemy numbers broke the battle line');
  } else if (loseInitial >= Math.max(1, winInitial) * 1.6 && winInitial > 0) {
    add(82, victory ? 'Tactical execution overcame superior enemy numbers' : 'Enemy tactics overcame a numerical disadvantage');
  }

  if (!fieldBattle || hasSiege) {
    if (victory && fortBreached) add(92, 'Breached fortifications opened the assault');
    else if (!victory && !fortBreached) add(92, 'Intact fortifications repelled the assault');
  }

  const encirclements = winStats.encirclements || 0;
  const flankStrikes = winStats.flankStrikes || 0;
  if (encirclements > 0) {
    add(90, victory
      ? 'Flank & rear encirclement collapsed enemy morale'
      : 'Flank & rear encirclement collapsed your morale');
  } else if (flankStrikes >= 2) {
    add(76, victory
      ? 'Flanking maneuvers shattered enemy cohesion'
      : 'Enemy flanking maneuvers shattered your cohesion');
  }

  if ((winStats.bracedCounters || 0) >= 1 || (!hasSideData && (tacticalStats?.bracedCounters || 0) >= 1 && (groups || []).some(g => g.side === winnerSide && (g.kind === 'pikemen' || g.kind === 'spearmen' || g.formationId === 'pike_square' || g.formationId === 'shield_wall')))) {
    add(88, victory
      ? 'Braced infantry spearmen blunted enemy cavalry charges'
      : 'Braced enemy spearmen blunted your cavalry charges');
  }

  if ((winStats.cavalryCharges || 0) >= 1) {
    add(84, victory
      ? 'Heavy cavalry shock broke enemy lines'
      : 'Enemy cavalry shock broke through your lines');
  }

  if ((winStats.highGroundShots || 0) >= 2) {
    add(80, victory
      ? 'Archers on high ground dominated the skirmish'
      : 'Enemy archers on high ground dominated the skirmish');
  } else if ((winStats.volleyHits || 0) >= 4 && (loseRoster.losses || 0) > 0) {
    add(68, victory
      ? 'Sustained arrow volleys thinned enemy ranks before melee'
      : 'Sustained enemy arrow volleys thinned your ranks');
  }

  if ((winStats.ralliesUsed || 0) >= 1) {
    add(64, victory
      ? 'Timely commander rallies steadied wavering regiments'
      : 'Enemy commander rallies steadied their battle line');
  }

  const loseRoutFrac = loseInitial > 0 ? (loseRoster.routed || 0) / loseInitial : 0;
  if (victory && loseRoutFrac >= 0.35) {
    add(72, 'Enemy morale collapsed under sustained pressure');
  } else if (!victory) {
    const attSurv = roster?.attacker?.surviving || 0;
    const attRout = roster?.attacker?.routed || 0;
    if (attSurv > 0 && attRout < attSurv && (roster?.defender?.surviving || 0) > 0 && (elapsed || 0) < 220 && (loseStats.encirclements || 0) === 0) {
      add(70, 'The army withdrew to preserve remaining forces');
    } else if (attRout > 0) {
      add(72, 'Regimental morale broke under enemy pressure');
    }
  }

  if (fieldBattle && (elapsed || 0) >= 220) {
    add(60, 'Battle decided at dusk by remaining field strength');
  }

  if (!candidates.length) {
    add(50, victory ? 'Disciplined formations held the field' : 'Enemy formations held the stronger ground');
  }
  if (candidates.length < 2 && (loseRoster.losses || 0) > 0) {
    add(40, victory ? 'Superior combat readiness inflicted decisive casualties' : 'Heavy casualties forced the army off the field');
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(c => c.text);
}

export class BattleGame {
  constructor(canvas, descriptor = {}, game = {}, onFinish = () => {}, onStatus = null, opts = {}) {
    const win = globalThis.window;
    const doc = globalThis.document;
    const nowMs = () => globalThis.performance?.now?.() ?? Date.now();

    this.canvas = canvas;
    this.descriptor = descriptor;
    const isSiege = !!descriptor.siegeMode || (!descriptor.fieldBattle && !descriptor.showcase);
    this.simpleField = !!descriptor.simpleField && (!!descriptor.fieldBattle || !!descriptor.siegeMode);
    this.game = game;
    this.onFinish = onFinish;
    this.onStatus = onStatus;
    this.onSelect = opts?.onSelect || descriptor?.onSelect || null;
    this.overlayCanvas = opts?.overlayCanvas || descriptor?.overlayCanvas || doc?.getElementById?.('battle-overlay') || null;
    this.running = true;
    this.paused = Boolean(descriptor.interactive);
    this.deployment = Boolean(descriptor.interactive);
    this.lifecycle = this.deployment ? 'Deployment' : 'Active';
    this.done = false;
    this.elapsed = 0;
    this.selected = 0;
    this.selectedGroupId = null;
    this.battleSpeed = 1;
    this.rallyCooldowns = {};
    this.fieldSeed = 1450;
    this.battleSeed = ((game?.campaignSeed??1450) ^ Math.imul(game?.turn??0,31) ^ (descriptor.fieldRevision??0))>>>0;
    this.effects = [];
    ensureTacticalStats(this);
    this.camera = { yaw: 0.25, distance: 56, target: [0, 0.5, 4], eye: [0, 32, 54] };
    this.drag = null;
    this.keys = new Set();
    this.projectiles = [];
    this.audio = browserFieldAudio(descriptor.soundEnabled !== false);
    this.music = browserBattleMusic(descriptor.soundEnabled !== false);
    this.last = nowMs();

    const coarse = win?.matchMedia?.('(pointer: coarse)')?.matches || false;
    const province = game?.provinces?.[descriptor.to];
    const staticProv = game?.world?.provinces?.find?.(p => p.id === descriptor.to);
    const rawFort = descriptor.fortLevel ?? (province?.buildings?.fort || 0);
    const fortLevel = isSiege ? (descriptor.siegeMode ? Math.max(1, rawFort) : rawFort) : 0;
    const desertFactions = new Set(['mamluks', 'delhi', 'bahmani', 'gujarat', 'malwa', 'morocco', 'tunis', 'mali', 'songhai', 'arabia', 'timurids', 'persia', 'oman', 'yemen', 'safavids']);
    const biome = desertFactions.has(game?.player) || desertFactions.has(descriptor.enemy) ? 'desert' : 'temperate';
    this.biome = biome;
    this.terrainType = descriptor.terrain || province?.terrain || staticProv?.terrain || (biome === 'desert' ? 'desert' : 'plains');

    this.capitalLayout = null;
    const chosen={canvas,renderer:new BannerRenderer(canvas,this.terrainType),mode:'banner'};
    canvas = chosen.canvas;
    this.canvas = canvas;
    this.ctx = chosen.renderer;
    if (this.ctx) this.ctx.terrainType = this.terrainType;
    this.rendererMode = chosen.mode;
    this.ctx.setGraphicsQuality?.(descriptor.graphicsQuality||'medium');
    this.mobile = coarse;
    this.frameRemainder = 0;

    this.terrainProps=[];
    this.terrainGrid=null;

    const playerFaction = game?.factions?.[game?.player] || { id: game?.player || 'attacker', name: 'Attacker', color: '#4b98b3' };
    const enemy = game?.factions?.[descriptor.enemy] || { id: descriptor.enemy || 'defender', name: 'Defender', color: '#b86855' };
    const fieldArmy = game?.armies?.[descriptor.attacker];
    const garrison = startingTroops(playerFaction, descriptor.defenseMode ? (descriptor.defenseGarrison || 90) : 0);
    const alliedFieldArmies = participatingArmies(game, descriptor.playerArmies || [descriptor.attacker], game?.player, descriptor.defenseMode ? descriptor.to : descriptor.from, descriptor.showcase ? null : descriptor.enemy);
    const hostileFieldArmies = participatingArmies(game, descriptor.enemyArmies || [descriptor.enemyArmy], descriptor.enemy, descriptor.defenseMode ? descriptor.from : descriptor.to, descriptor.showcase ? null : game?.player);
    const hostileGarrison = startingTroops(enemy, descriptor.defenseMode ? 0 : descriptor.defenseGarrison || 0);
    const fieldStats = (armies, reserve, type) => combinedFieldStats(armies, reserve, a => armyReadiness(game, a), (a, t) => regimentProfile(game, a, t), type);

    const a = descriptor.fieldBattle
      ? (alliedFieldArmies.length ? aggregateForce(alliedFieldArmies, garrison) : startingTroops(playerFaction, Math.max(85, descriptor.attackTroops || descriptor.defenseGarrison || 110)))
      : fieldArmy
        ? { ...fieldArmy, ...Object.fromEntries(['infantry', 'archers', 'cavalry'].map(t => [t, (fieldArmy[t] || 0) + garrison[t]])) }
        : descriptor.attackTroops ? startingTroops(playerFaction, Math.max(85, descriptor.attackTroops)) : garrison;
    const enemyArmy = descriptor.enemyArmy && game?.armies?.[descriptor.enemyArmy];
    const enemies = descriptor.fieldBattle && !descriptor.showcase
      ? aggregateForce(hostileFieldArmies, hostileGarrison)
      : enemyArmy
        ? { ...enemyArmy, ...Object.fromEntries(['infantry', 'archers', 'cavalry'].map(t => [t, (enemyArmy[t] || 0) + (descriptor.defenseMode ? 0 : startingTroops(enemy, descriptor.defenseGarrison || 0)[t])])) }
        : startingTroops(enemy, Math.max(95, (descriptor.defenseTroops || 0) + (descriptor.defenseMode ? 0 : descriptor.defenseGarrison || 0)));

    this.siege = isSiege ? createSiegeState(fortLevel, !!descriptor.defenseMode, this.capitalLayout) : null;
    if (this.siege) {
      const sumEngines = armies => {
        const out = { ram: 0, catapult: 0, bombard: 0 };
        for (const arm of armies || []) {
          const eng = game?.military?.armies?.[arm?.id]?.engines;
          if (!eng) continue;
          out.ram += Math.max(0, Number(eng.ram) || 0);
          out.catapult += Math.max(0, Number(eng.catapult) || 0);
          out.bombard += Math.max(0, Number(eng.bombard) || 0);
        }
        return out;
      };
      const atkArmies = alliedFieldArmies.length ? alliedFieldArmies : (fieldArmy ? [fieldArmy] : []);
      const defArmies = hostileFieldArmies.length ? hostileFieldArmies : (enemyArmy ? [enemyArmy] : []);
      this.siege.attackerEngines = descriptor.attackerEngines
        ? { ram: 0, catapult: 0, bombard: 0, ...descriptor.attackerEngines }
        : sumEngines(atkArmies);
      this.siege.defenderEngines = descriptor.defenderEngines
        ? { ram: 0, catapult: 0, bombard: 0, ...descriptor.defenderEngines }
        : sumEngines(defArmies);
    }
    this.groups = [];

    const slotCount = force => this.simpleField ? Math.min(12, Math.max(3, Math.ceil((force.infantry + force.archers + force.cavalry) / 100))) : 6;
    const mySlots = armyFormationSlots(playerFaction, a, slotCount(a));
    const enemySlots = armyFormationSlots(enemy, enemies, slotCount(enemies));
    const myDoctrine = militaryDoctrine(playerFaction);
    const enemyDoctrine = militaryDoctrine(enemy);

    const packedAttacker = this.simpleField
      ? packSpecialistRegiments(a, alliedFieldArmies, game.military?.armies, REGIMENTS, slotCount(a))
      : packActiveRegiments(a, mySlots, myDoctrine);
    const packedDefender = this.simpleField
      ? packSpecialistRegiments(enemies, hostileFieldArmies, game.military?.armies, REGIMENTS, slotCount(enemies))
      : packActiveRegiments(enemies, enemySlots, enemyDoctrine);

    const sideCommander = (armies, realmId) => {
      for (const army of armies) {
        const name = armyReadiness(game, army).commander;
        const cmdId = game.military?.armies?.[army.id]?.commander;
        const character = game?.politics?.people?.[cmdId];
        if (name && character) return {id: cmdId, name, martial: effectiveCharacterSkill(game, character, 'martial')};
      }
      const rulerId = game?.politics?.realms?.[realmId]?.ruler;
      const ruler = game?.politics?.people?.[rulerId];
      return ruler?.alive ? {id: rulerId, name: ruler.name, martial: effectiveCharacterSkill(game, ruler, 'martial')} : null;
    };
    this.commanders = {
      attacker: sideCommander(alliedFieldArmies, game?.player),
      defender: sideCommander(hostileFieldArmies, descriptor.enemy)
    };
    this.generalFallen = { attacker: false, defender: false };
    this.battleEvents = [];
    const atkMartial = descriptor.commanderMartial?.attacker ?? this.commanders?.attacker?.martial ?? 0;
    const defMartial = descriptor.commanderMartial?.defender ?? this.commanders?.defender?.martial ?? 0;

    for (const entry of packedAttacker) {
      const idx = entry.slotIndex;
      const home = descriptor.defenseMode ? -1 : 1;
      const position = this.simpleField ? home * (entry.type === 'archers' ? 34 : entry.type === 'cavalry' ? 25 : 19) : descriptor.defenseMode ? -26 : 24;
      const startX = this.simpleField ? (idx - (packedAttacker.length - 1) / 2) * Math.min(8,112/Math.max(1,packedAttacker.length-1)) : (idx - (packedAttacker.length - 1) / 2) * 10;
      const g = formation('p' + idx, 'attacker', entry.type, idx, [0, 0], entry.troops, '#4b98b3');
      g.x = startX;
      g.targetX = startX;
      g.orderX = startX;
      g.z = position;
      g.targetZ = position;
      g.orderZ = position;
      g.kind = entry.kind;
      g.lane = entry.lane;
      g.life = 100;
      g.initialLife = 100;
      g.troopCount = entry.troops;
      g.troops = entry.troops;
      g.maxTroops = entry.troops;
      g.routed = false;
      if (descriptor.fieldBattle) Object.assign(g, fieldStats(alliedFieldArmies, garrison, entry.type));
      else {
        g.profile = regimentProfile(game, a, entry.type);
        g.readiness = armyReadiness(game, a);
      }
      g.simpleField=this.simpleField;
      g.isCommander = idx === 0;
      if (g.isCommander && this.commanders?.attacker) {
        g.commanderName = this.commanders.attacker.name;
        g.commanderId = this.commanders.attacker.id || null;
      }
      g.realmId = game?.player || playerFaction?.id || null;
      g.commanderMartial = atkMartial;
      if (this.simpleField && entry.profile) {g.profile = entry.profile; g.specialistId = entry.specialistId; if(g.specialistId==='horsebow')g.baseRange=5;}
      g.morale = this.simpleField ? Math.max(50, g.readiness.morale) : g.readiness.morale;
      attachTactics(g, playerFaction, this.simpleField ? (cardRole(g)==='ranged'?'volley_line':cardRole(g)==='mounted'?'cavalry_wedge':g.kind==='pikemen'||g.kind==='spearmen'?'pike_square':'shield_wall') : myDoctrine.formations[0]);
      if (descriptor.fieldBattle) {
        g.defenseMode = !!descriptor.defenseMode;
        initializeFieldGroup(g);
        g.terrainType = this.terrainType;
        if (descriptor.defenseMode) {
          g.facingZ *= -1;
          g.facing = Math.atan2(g.facingX, g.facingZ);
        }
      }
      this.groups.push(g);
    }

    for (const entry of packedDefender) {
      const idx = entry.slotIndex;
      const home = descriptor.defenseMode ? 1 : -1;
      const position = this.simpleField ? home * (entry.type === 'archers' ? 34 : entry.type === 'cavalry' ? 25 : 19) : descriptor.defenseMode ? 24 : -24;
      const startX = this.simpleField ? (idx - (packedDefender.length - 1) / 2) * Math.min(8,112/Math.max(1,packedDefender.length-1)) : (idx - (packedDefender.length - 1) / 2) * 10;
      const g = formation('e' + idx, 'defender', entry.type, idx, [0, 0], entry.troops, enemy?.color || '#b86855');
      g.x = startX;
      g.targetX = startX;
      g.orderX = startX;
      g.z = position;
      g.targetZ = position;
      g.orderZ = position;
      g.kind = entry.kind;
      g.lane = entry.lane;
      g.life = 100;
      g.initialLife = 100;
      g.troopCount = entry.troops;
      g.troops = entry.troops;
      g.maxTroops = entry.troops;
      g.routed = false;
      if (descriptor.fieldBattle && !descriptor.showcase) Object.assign(g, fieldStats(hostileFieldArmies, hostileGarrison, entry.type));
      else {
        g.profile = regimentProfile(game, enemyArmy || enemies, entry.type);
        g.readiness = armyReadiness(game, enemyArmy || enemies);
      }
      g.simpleField=this.simpleField;
      g.isCommander = idx === 0;
      if (g.isCommander && this.commanders?.defender) {
        g.commanderName = this.commanders.defender.name;
        g.commanderId = this.commanders.defender.id || null;
      }
      g.realmId = enemy?.id || descriptor.enemy || null;
      g.commanderMartial = defMartial;
      if (this.simpleField && entry.profile) {g.profile = entry.profile; g.specialistId = entry.specialistId; if(g.specialistId==='horsebow')g.baseRange=5;}
      g.morale = this.simpleField ? Math.max(50, g.readiness.morale) : g.readiness.morale;
      attachTactics(g, enemy, this.simpleField ? (cardRole(g)==='ranged'?'volley_line':cardRole(g)==='mounted'?'cavalry_wedge':g.kind==='pikemen'||g.kind==='spearmen'?'pike_square':'shield_wall') : enemyDoctrine.formations[idx % enemyDoctrine.formations.length]);
      if (descriptor.fieldBattle) {
        g.defenseMode = !!descriptor.defenseMode;
        initializeFieldGroup(g);
        g.terrainType = this.terrainType;
        if (descriptor.defenseMode) {
          g.facingZ *= -1;
          g.facing = Math.atan2(g.facingX, g.facingZ);
        }
      }
      this.groups.push(g);
    }

    if(this.simpleField){
      arrangeCardArmy(this.groups,'attacker',descriptor.defenseMode?-1:1);
      const aiPreset=chooseAiBattlePreset(this.groups,'defender',{siege:!!this.siege,terrain:this.terrainType});
      arrangeCardArmy(this.groups,'defender',descriptor.defenseMode?1:-1,aiPreset);
      assignAiReserves(this.groups,'defender',{siege:!!this.siege,difficulty:this.game?.kingdom?.difficulty||'normal'});
      this.enemyPosture=this.siege?'Siege defense':aiPreset==='defensive'?'Defensive line':aiPreset==='cavalry_assault'?'Cavalry vanguard':aiPreset==='flanks'?'Flanking wings':'Deploying';
      if (this.siege) {
        const holdSide = this.siege.assaultSide === 'attacker' ? 'defender' : 'attacker';
        for (const g of this.groups) {
          if (g.side === holdSide) moveCard(g, { x: g.x, z: Math.min(-24, -Math.abs(g.z) - 8) });
        }
      }
      this.camera.distance = this.ctx?.isThreeBattle ? 86 : 105;
    }
    this.selected = 0;
    this.selectedGroupId = this.groups[0]?.side === 'attacker' ? this.groups[0].id : null;
    this.selectedIds = new Set(this.selectedGroupId ? [this.selectedGroupId] : []);
    this.selectionBox = null;

    this.terrain = [];
    let randSeed = 1450;
    const rng = () => ((randSeed = (randSeed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 105; i++) {
      const x = (rng() - 0.5) * 125;
      const z = (rng() - 0.5) * 100;
      if (Math.abs(z) < 33 && Math.abs(x) < 44) continue;
      this.terrain.push({ x, z, h: 1.4 + rng() * 5, r: rng(), type: rng() > 0.55 ? 'tree' : 'rock' });
    }

    if (!this.deployment) browserCampaignAudio.setMode('silent');

    this.controlGroups = new Map();
    this.attackMoveArmed=false;
    this.delegated=false;
    this._onKeyDown = e => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(doc?.activeElement?.tagName)) return;
      this.keys.add(e.key.toLowerCase());
      if (/^Digit[1-9]$/.test(e.code)) {
        const num = Number(e.code.slice(-1));
        const idx = num - 1;
        if (e.ctrlKey || e.metaKey) {
          const ids = this.selectedGroups().map(g => g.id);
          if (ids.length) {
            this.controlGroups.set(num, ids);
            e.preventDefault();
          }
          return;
        }
        const saved = this.controlGroups.get(num);
        const savedIds = Array.isArray(saved) ? saved : (saved ? [saved] : []);
        const liveSaved = savedIds.filter(id => this.groups.some(g => g.id === id && g.side === 'attacker' && !g.routed && g.life > 0));
        if (liveSaved.length) {
          this.selectGroups(liveSaved, liveSaved[0]);
        } else if (this.groups[idx]?.side === 'attacker') {
          this.selectGroup(idx);
        }
      }
      if (e.code === 'Space'&&!e.defaultPrevented&&!e.repeat) {
        if (!this.deployment && !this.done) this.togglePause();
        e.preventDefault();
      }
    };
    this._onKeyUp = e => this.keys.delete(e.key.toLowerCase());
    this._onWheel = e => {
      e.preventDefault();
      if (this.ctx?.isBannerRenderer) {
        this.ctx.setZoom(this.ctx.zoom + (e.deltaY < 0 ? 0.12 : -0.12));
        return;
      }
      this.cameraGoal = null;
      this.camera.distance = clamp(this.camera.distance + e.deltaY * 0.065, this.ctx?.isThreeBattle ? 14 : 24, 145);
    };
    this._onContext = e => e.preventDefault();
    this._onDown = e => {
      this.audio?.unlock();
      if (e.button === 2) {
        e.preventDefault();
        if(this.simpleField&&!this.deployment){
          if(this.descriptor.fieldBattle&&!this.done){
            const rect=canvas.getBoundingClientRect?.()||{left:0,top:0};
            this.fieldClick(e.clientX-rect.left,e.clientY-rect.top,e.shiftKey);
          }
          return;
        }
        const rect = canvas.getBoundingClientRect?.() || { left: 0, top: 0 };
        const rx = Number.isFinite(e.clientX) ? e.clientX - rect.left : e.offsetX;
        const ry = Number.isFinite(e.clientY) ? e.clientY - rect.top : e.offsetY;
        const target = this.rayGround(rx, ry);
        const units = this.selectedGroups();
        const group = units[0] || this.selectedGroup();
        if (target && group?.side === 'attacker' && !group.routed) {
          if (this.simpleField && this.deployment) {
            this.placeRegiment(group, target[0], target[2]);
            return;
          }
          if (this.descriptor.fieldBattle) {
            const n = units.length;
            let ordered = false;
            units.forEach((u, i) => {
              const ox = n > 1 ? (i - (n - 1) / 2) * 8 : 0;
              if (issueGroupMoveOrder(u, target[0] + ox, target[2], { queue: Boolean(e.shiftKey) })) ordered = true;
            });
            if (ordered) {
              this.audio?.play('order');
              this.report();
            }
            return;
          }
          group.targetX = clamp(target[0], -64, 64);
          group.targetZ = clamp(target[2], -46, 46);
          group.manual = true;
        }
        return;
      }
      if (e.button === 0||e.button===1) {
        if(e.button===1)e.preventDefault();
        if (this.ctx?.isBannerRenderer) {
          const rect = canvas.getBoundingClientRect?.() || { left: 0, top: 0 };
          const lx = Number.isFinite(e.clientX) ? e.clientX - rect.left : e.offsetX;
          const ly = Number.isFinite(e.clientY) ? e.clientY - rect.top : e.offsetY;
          if (this.ctx.hitMinimap?.(lx, ly)) {
            this.ctx.panToMinimapPoint(this, lx, ly);
            return;
          }
        }
        const rect = canvas.getBoundingClientRect?.() || { left: 0, top: 0 };
        const lx = Number.isFinite(e.clientX) ? e.clientX - rect.left : e.offsetX;
        const ly = Number.isFinite(e.clientY) ? e.clientY - rect.top : e.offsetY;
        this.drag = { x: e.clientX, y: e.clientY, startX: lx, startY: ly, curX: lx, curY: ly, box: e.button===0&&(e.shiftKey||(this.simpleField&&!this.deployment&&e.pointerType!=='touch'&&!e.altKey)), additive:!!e.shiftKey, pan:e.button===1||e.altKey, moved: 0, pointer: e.pointerId };
        canvas.setPointerCapture?.(e.pointerId);
      }
    };
    this._onMove = e => {
      if (this.drag && this.drag.pointer === e.pointerId) {
        const dx = e.clientX - this.drag.x;
        const dy = e.clientY - this.drag.y;
        this.drag.x = e.clientX;
        this.drag.y = e.clientY;
        this.drag.moved += Math.hypot(dx, dy);
        if (this.drag.box) {
          const r = canvas.getBoundingClientRect?.() || { left: 0, top: 0 };
          this.drag.curX = e.clientX - r.left;
          this.drag.curY = e.clientY - r.top;
          if (this.drag.moved > 6) {
            this.selectionBox = { x0: this.drag.startX, y0: this.drag.startY, x1: this.drag.curX, y1: this.drag.curY };
          }
          return;
        }
        if (this.drag.moved > 3) {
          if (this.ctx?.isBannerRenderer) {
            this.ctx.panBy(dx, dy);
          } else {
            this.cameraGoal = null;
            this.camera.target[0] -= dx * 0.08;
            this.camera.target[2] -= dy * 0.08;
          }
        }
      }
    };
    this._onUp = e => {
      if (this.drag?.pointer !== e.pointerId) return;
      if (this.drag.box && this.drag.moved >= 10) {
        const box = {
          minX: Math.min(this.drag.startX, this.drag.curX),
          maxX: Math.max(this.drag.startX, this.drag.curX),
          minY: Math.min(this.drag.startY, this.drag.curY),
          maxY: Math.max(this.drag.startY, this.drag.curY)
        };
        this.selectionBox = null;
        this.selectBox(box,this.drag.additive);
      } else if (this.drag.moved < 8&&!this.drag.pan) {
        const r = canvas.getBoundingClientRect?.() || { left: 0, top: 0 };
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        if(this.attackMoveArmed)this.fieldClick(x,y,e.shiftKey);
        else this.handleCanvasTap(x, y, { shiftKey: Boolean(e.shiftKey || this.drag.additive),touch:e.pointerType==='touch' });
      }
      this.selectionBox = null;
      this.drag = null;
    };
    this._onCancel = () => { this.selectionBox = null; this.drag = null; };
    this._onContextLost = e => {
      e.preventDefault();
      this.renderLost = true;
      this.paused = true;
      this.audio?.silence();
      this.music?.sync(false);
      this.report();
    };
    this._onVisibility = () => {
      this.last = nowMs();
      this.frameRemainder = 0;
      if (doc?.hidden) this.audio?.silence();
      this.music?.sync(!doc?.hidden && !this.paused && !this.done && !this.deployment && !this.renderLost);
    };
    this._onRallyBtn = () => { this.rallyHorn('attacker'); };
    this._onSpeedBtn = () => { this.setBattleSpeed(this.simpleField?(this.battleSpeed===1?2:this.battleSpeed===2?4:1):this.battleSpeed >= 2 ? 1 : 2); };

    win?.addEventListener?.('keydown', this._onKeyDown);
    win?.addEventListener?.('keyup', this._onKeyUp);
    canvas?.addEventListener?.('wheel', this._onWheel, { passive: false });
    canvas?.addEventListener?.('contextmenu', this._onContext);
    canvas?.addEventListener?.('pointerdown', this._onDown);
    win?.addEventListener?.('pointermove', this._onMove);
    win?.addEventListener?.('pointerup', this._onUp);
    canvas?.addEventListener?.('pointercancel', this._onCancel);
    canvas?.addEventListener?.('webglcontextlost', this._onContextLost);
    doc?.addEventListener?.('visibilitychange', this._onVisibility);

    this._rallyEl = doc?.getElementById?.('battle-rally') || null;
    this._speedEl = doc?.getElementById?.('battle-speed') || null;
    this._rallyEl?.addEventListener?.('click', this._onRallyBtn);
    this._speedEl?.addEventListener?.('click', this._onSpeedBtn);

    this.report();
    this.loop = this.loop.bind(this);
    if (typeof globalThis.requestAnimationFrame === 'function') {
      this.raf = globalThis.requestAnimationFrame(this.loop);
    }
  }

  selectedGroup() {
    const g = this.groups?.[this.selected];
    if (g) return g;
    if (this.selectedGroupId) return this.groups?.find(x => x.id === this.selectedGroupId) || null;
    return null;
  }

  selectedGroups() {
    const out = [];
    if (this.selectedIds?.size) {
      for (const g of this.groups || []) {
        if (g && g.side === 'attacker' && !g.routed && g.life > 0 && this.selectedIds.has(g.id)) out.push(g);
      }
    }
    if (!out.length) {
      const primary = this.selectedGroup();
      if (primary && primary.side === 'attacker' && !primary.routed && primary.life > 0) out.push(primary);
    }
    return out;
  }

  isSelected(g) {
    if (!g) return false;
    if (this.selectedIds?.size) return this.selectedIds.has(g.id);
    return this.selectedGroup()?.id === g.id;
  }

  selectGroup(indexOrId) {
    const idx = typeof indexOrId === 'number'
      ? indexOrId
      : this.groups.findIndex(g => g.id === indexOrId);
    const g = this.groups?.[idx];
    if (!g || g.side !== 'attacker' || g.routed || g.life <= 0) return null;
    this.selected = idx;
    this.selectedGroupId = g.id;
    this.selectedIds = new Set([g.id]);
    this.onSelect?.(g);
    this.report();
    return g;
  }

  selectGroups(ids, primaryId = null) {
    const valid = [];
    for (const id of ids || []) {
      const g = this.groups.find(u => u.id === id && u.side === 'attacker' && !u.routed && u.life > 0);
      if (g && !valid.some(v => v.id === g.id)) valid.push(g);
    }
    if (!valid.length) return [];
    const primary = (primaryId && valid.find(g => g.id === primaryId)) || valid[0];
    this.selected = this.groups.indexOf(primary);
    this.selectedGroupId = primary.id;
    this.selectedIds = new Set(valid.map(g => g.id));
    this.onSelect?.(primary);
    this.report();
    return valid;
  }

  toggleGroupSelection(indexOrId) {
    const idx = typeof indexOrId === 'number'
      ? indexOrId
      : this.groups.findIndex(g => g.id === indexOrId);
    const g = this.groups?.[idx];
    if (!g || g.side !== 'attacker' || g.routed || g.life <= 0) return null;
    if (!this.selectedIds) this.selectedIds = new Set(this.selectedGroupId ? [this.selectedGroupId] : []);
    if (this.selectedIds.has(g.id)) {
      if (this.selectedIds.size > 1) {
        this.selectedIds.delete(g.id);
        if (this.selectedGroupId === g.id) {
          const next = this.selectedGroups()[0];
          if (next) {
            this.selected = this.groups.indexOf(next);
            this.selectedGroupId = next.id;
          }
        }
      }
    } else {
      this.selectedIds.add(g.id);
      this.selected = idx;
      this.selectedGroupId = g.id;
    }
    this.onSelect?.(this.selectedGroup());
    this.report();
    return g;
  }

  selectBox(box,additive=false) {
    if (!box) return [];
    const hits = [];
    for (const g of this.groups || []) {
      if (!g || g.side !== 'attacker' || g.routed || g.life <= 0) continue;
      const gy = terrainHeight(g.x, g.z, this.terrainType);
      const p = this.project([g.x, gy + 1.4, g.z]);
      if (!p) continue;
      if (p[0] >= box.minX && p[0] <= box.maxX && p[1] >= box.minY && p[1] <= box.maxY) {
        hits.push(g.id);
      }
    }
    return hits.length ? this.selectGroups(additive?[...this.selectedGroups().map(g=>g.id),...hits]:hits, hits[0]) : [];
  }

  selectMatchingUnits(refGroup = this.selectedGroup()) {
    if (!refGroup || refGroup.side !== 'attacker') return [];
    const refRole = cardRole(refGroup);
    const matching = (this.groups || [])
      .filter(g => g && g.side === 'attacker' && !g.routed && g.life > 0 && (g.type === refGroup.type || cardRole(g) === refRole))
      .map(g => g.id);
    return matching.length ? this.selectGroups(matching, refGroup.id) : [];
  }

  setBattleSpeed(speed) {
    this.battleSpeed = this.simpleField&&Number(speed)>=4?4:Number(speed)>=2?2:1;
    const doc = globalThis.document;
    const btn = this._speedEl || doc?.getElementById?.('battle-speed');
    if (btn) {
      btn.textContent = `${this.battleSpeed}×`;
      btn.setAttribute?.('aria-pressed', String(this.battleSpeed > 1));
    }
    this.report();
    return this.battleSpeed;
  }

  rallyHorn(side = 'attacker') {
    const res = triggerRallyHorn(this, side);
    if (res.ok) {
      this.audio?.unlock();
      if (!this.audio?.play('rally')) this.audio?.play('horn');
      this.report();
    }
    return res;
  }

  setGraphicsQuality(level) {
    if (this.ctx?.setGraphicsQuality) this.ctx.setGraphicsQuality(level);
    try { globalThis.localStorage?.setItem?.('crown-of-nations.gfx-quality', level); } catch {}
    this.report();
  }

  arrangeCards(preset='balanced') {
    if(!this.simpleField||!this.deployment||this.done)return false;
    const ok=arrangeCardArmy(this.groups,'attacker',this.descriptor.defenseMode?-1:1,preset);
    this.report();return ok;
  }
  toggleReserve(){
    if(!this.deployment||this.done)return false;
    const ok=toggleCardReserve(this.groups,this.selectedGroup());
    if(ok){this.audio?.play('order');this.report();}return ok;
  }
  placeRegiment(group, x, z) {
    if ((!this.deployment&&!group?.reserve) || this.done || !group || group.side !== 'attacker' || group.routed) return false;
    const home = this.descriptor.defenseMode ? -1 : 1;
    const cell=freeDeploymentCell(this.groups,group,x,z,home);
    if(!cell)return false;
    moveCard(group,cell);group.reserve=false;group.deployFlash=.7;
    issueFieldOrder(group, 'advance');
    group.deploymentRevision = (group.deploymentRevision || 0) + 1;
    this.report();
    return true;
  }
  fieldClick(x,y,queue=false){
    if(this.deployment||this.done||!this.descriptor.fieldBattle)return false;
    const units=this.selectedGroups().filter(u=>!u.reserve);
    if(!units.length)return false;
    let target=null,nearest=30;
    for(const enemy of this.groups){
      if(enemy.side!=='defender'||enemy.routed||enemy.reserve||enemy.life<=0)continue;
      const p=this.project([enemy.x,1.4,enemy.z]);
      if(!p)continue;
      const distance=Math.hypot(p[0]-x,p[1]-y);
      if(distance<nearest){nearest=distance;target=enemy}
    }
    const point=this.rayGround(x,y);
    if(!target&&!point)return false;
    units.sort((a,b)=>a.x-b.x||a.id.localeCompare(b.id));
    const spacing=Math.min(9,120/Math.max(1,units.length-1));
    const half=spacing*(units.length-1)/2;
    const center=point?clamp(point[0],-64+half,64-half):0;
    let accepted=false;
    for(const [i,u] of units.entries()){
      const ok=target?issueGroupTargetOrder(u,target):
       issueGroupMoveOrder(u,center-half+i*spacing,point[2],{queue,attackMove:this.attackMoveArmed});
      if(ok)accepted=true;
    }
    if(!accepted)return false;
    this.delegated=false;
    this.attackMoveArmed=false;
    this.audio?.play('order');this.report();
    return true;
  }

  fieldCommand(action){
    if(this.deployment||this.done||!this.descriptor.fieldBattle)return false;
    if(action==='delegate'){
      this.delegated=!this.delegated;
      this.attackMoveArmed=false;
      this.nextFieldPlan=0;
      for(const g of this.groups){
        if(g.side!=='attacker'||g.reserve||g.routed)continue;
        issueFieldOrder(g,this.delegated?'advance':'hold');
        g.focusTargetId=g.focusTarget=null;g.manualOrder=false;
      }
    }else if(action==='sweep'){
      this.attackMoveArmed=!this.attackMoveArmed;
    }else{
      if(!['advance','stop','hold','fallback','brace'].includes(action))return false;
      const selected=this.selectedGroups().filter(g=>!g.reserve);
      if(!selected.length)return false;
      this.delegated=this.attackMoveArmed=false;
      for(const g of selected){
        issueFieldOrder(g,action==='stop'?'hold':action);
        g.manualOrder=true;
        g.focusTarget=g.focusTargetId=g.cardTargetId=null;
        g.targetX=g.moveX;g.targetZ=g.moveZ;
        g.vx=g.vz=0;g.moving=false;
      }
    }
    this.audio?.play('order');this.report();return true;
  }

  handleCanvasTap(x, y, opts = {}) {
    if (this.done) return null;
    if(this.simpleField&&this.deployment){const p=this.rayGround(x,y),g=this.selectedGroup();if(p&&this.placeRegiment(g,p[0],p[2]))return {action:'move',group:g,point:[g.x,g.z]};return null;}
    if(this.simpleField&&!this.deployment){const g=this.selectedGroup(),p=this.rayGround(x,y);if(g?.reserve&&p&&this.placeRegiment(g,p[0],p[2]))return {action:'deploy',group:g,point:[g.x,g.z]};}

    if (this.tapMove) {
      const p = this.rayGround(x, y);
      this.tapMove = false;
      const sel = this.selectedGroup();
      if (p && sel && sel.side === 'attacker' && !sel.routed) {
        if (this.simpleField && this.deployment) {
          if (!this.placeRegiment(sel, p[0], p[2])) return null;
        } else if (this.descriptor?.fieldBattle) {
          issueGroupMoveOrder(sel, p[0], p[2]);
        } else {
          sel.targetX = clamp(p[0], -64, 64);
          sel.targetZ = clamp(p[2], -46, 46);
          sel.moveX = sel.targetX;
          sel.moveZ = sel.targetZ;
          sel.manual = true;
        }
        this.audio?.play('order');
        this.report();
        return { action: 'move', group: sel, point: [p[0], p[2]] };
      }
      this.report();
      return null;
    }

    // 1. Check allied active regiments first
    let bestAllyIdx = -1;
    let bestAllyDist = 28;
    for (let i = 0; i < this.groups.length; i++) {
      const g = this.groups[i];
      if (!g || g.side !== 'attacker' || g.routed || g.life <= 0) continue;
      const gy = terrainHeight(g.x, g.z, this.terrainType);
      const p = this.project([g.x, gy + 1.4, g.z]);
      if (!p) continue;
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < bestAllyDist) {
        bestAllyIdx = i;
        bestAllyDist = d;
      }
    }
    if (bestAllyIdx >= 0) {
      const clicked = this.groups[bestAllyIdx];
      const nowTap = globalThis.performance?.now?.() ?? Date.now();
      const isDoubleTap = !opts?.shiftKey && this._lastTapUnitId === clicked.id && (nowTap - (this._lastTapAt || 0)) <= 340;
      this._lastTapUnitId = clicked.id;
      this._lastTapAt = nowTap;
      if (isDoubleTap) {
        const matched = this.selectMatchingUnits(clicked);
        return matched.length ? { action: 'select-type', group: clicked, selectedCount: matched.length } : null;
      }
      const selected = opts?.shiftKey ? this.toggleGroupSelection(bestAllyIdx) : this.selectGroup(bestAllyIdx);
      return selected ? { action: 'select', group: selected, selectedCount: this.selectedGroups().length } : null;
    }

    const units = this.selectedGroups();
    const sel = units[0] || this.selectedGroup();
    if (!units.length || !sel || sel.side !== 'attacker' || sel.routed || sel.life <= 0) return null;

    if(this.simpleField&&this.descriptor.fieldBattle&&!this.deployment&&!this.tapMove){
      if(opts.touch&&this.fieldClick(x,y,opts.shiftKey))return {action:'order',group:sel};
      return null;
    }
    // 2. Check enemy active regiments to issue focus target order
    let bestEnemy = null;
    let bestEnemyDist = 28;
    for (const e of this.groups) {
      if (!e || e.side !== 'defender' || e.routed || e.life <= 0) continue;
      const ey = terrainHeight(e.x, e.z, this.terrainType);
      const p = this.project([e.x, ey + 1.4, e.z]);
      if (!p) continue;
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < bestEnemyDist) {
        bestEnemy = e;
        bestEnemyDist = d;
      }
    }
    if (bestEnemy) {
      if (this.simpleField && this.deployment) return null;
      for (const u of units) {
        if (this.descriptor?.fieldBattle) {
          issueGroupTargetOrder(u, bestEnemy);
        } else {
          u.focusTargetId = bestEnemy.id;
          u.focusTarget = bestEnemy.id;
          u.targetX = bestEnemy.x;
          u.targetZ = bestEnemy.z;
          u.manual = true;
        }
      }
      this.audio?.play('order');
      this.report();
      return { action: 'target', group: sel, groups: units, target: bestEnemy };
    }

    // 3. Tap empty battlefield ground -> direct (or spaced line) move order
    const groundPt = this.rayGround(x, y);
    if (groundPt) {
      if (this.simpleField && this.deployment) {
        if (!this.placeRegiment(sel, groundPt[0], groundPt[2])) return null;
      } else {
        const n = units.length;
        units.forEach((u, i) => {
          const ox = n > 1 ? (i - (n - 1) / 2) * 8 : 0;
          const gx = clamp(groundPt[0] + ox, -64, 64);
          const gz = clamp(groundPt[2], -46, 46);
          if (this.descriptor?.fieldBattle) {
            issueGroupMoveOrder(u, gx, gz, { queue: Boolean(opts?.shiftKey) });
          } else {
            u.targetX = gx;
            u.targetZ = gz;
            u.moveX = gx;
            u.moveZ = gz;
            u.manual = true;
          }
        });
      }
      this.audio?.play('order');
      this.report();
      return { action: 'move', group: sel, groups: units, point: [groundPt[0], groundPt[2]] };
    }
    return null;
  }

  focusCamera(mode) {
    const goal = cameraDestination(mode, this.groups, this.selected);
    if (!goal) return false;
    if (this.ctx?.isThreeBattle) {
      goal.distance = mode === 'overview' ? 86 : mode === 'tactical' ? 48 : 19;
      goal.target[1] = terrainHeight(goal.target[0], goal.target[2], this.terrainType) + 0.6;
    }
    this.cameraGoal = goal;
    return true;
  }

  updateCamera(dt) {
    const c = this.camera, k = this.keys;
    if (['q', 'e', 'w', 'a', 's', 'd'].some(x => k.has(x))) this.cameraGoal = null;
    if (this.cameraGoal && blendCamera(c, this.cameraGoal, dt)) this.cameraGoal = null;
    if (k.has('q')) c.yaw -= dt * 0.9;
    if (k.has('e')) c.yaw += dt * 0.9;
    if (k.has('w')) c.target[2] -= dt * 22;
    if (k.has('s')) c.target[2] += dt * 22;
    if (k.has('a')) c.target[0] -= dt * 22;
    if (k.has('d')) c.target[0] += dt * 22;
    c.target[0] = clamp(c.target[0], -90, 90);
    c.target[2] = clamp(c.target[2], -75, 75);
  }

  getCamera() {
    const c = this.camera, y = c.yaw, d = c.distance;
    const pitch = this.ctx?.isThreeBattle ? 0.75 : 0.72;
    const spread = this.ctx?.isThreeBattle ? 0.66 : 0.68;
    const eye = [c.target[0] + Math.sin(y) * d * spread, c.target[1] + d * pitch, c.target[2] + Math.cos(y) * d * spread];
    return { eye, target: c.target };
  }

  cameraVectors() {
    const { eye, target } = this.getCamera();
    const forward = norm(sub(target, eye));
    const right = norm(cross(forward, [0, 1, 0]));
    const up = cross(right, forward);
    return { eye, forward, right, up };
  }

  rayGround(px, py) {
    if(this.ctx?.isBannerRenderer)return this.ctx.ground(this,px,py);
    const { eye, forward, right, up } = this.cameraVectors();
    const w = this.canvas?.clientWidth || this.canvas?.width || 900;
    const h = this.canvas?.clientHeight || this.canvas?.height || 600;
    const ratio = w / h, t = Math.tan((this.ctx?.isThreeBattle ? (this.ctx.camera?.fov || 48) : 60) * Math.PI / 360);
    const u = (2 * px / w - 1) * ratio * t;
    const v = (1 - 2 * py / h) * t;
    const dir = norm([
      forward[0] + right[0] * u + up[0] * v,
      forward[1] + right[1] * u + up[1] * v,
      forward[2] + right[2] * u + up[2] * v
    ]);
    if (dir[1] >= -1e-4) return null;
    let distRay = -eye[1] / dir[1];
    const terrain = this.terrainType || 'plains';
    for (let i = 0; i < 4; i++) {
      const rx = eye[0] + distRay * dir[0];
      const ry = eye[1] + distRay * dir[1];
      const rz = eye[2] + distRay * dir[2];
      const groundY = terrainHeight(rx, rz, terrain);
      distRay += (ry - groundY) / (-dir[1]);
    }
    const hx = eye[0] + distRay * dir[0];
    const hz = eye[2] + distRay * dir[2];
    return [hx, terrainHeight(hx, hz, terrain), hz];
  }

  project(p) {
    if(this.ctx?.isBannerRenderer)return this.ctx.project(this,p[0],p[2],p[1]);
    const { eye, forward, right, up } = this.cameraVectors();
    const d = sub(p, eye);
    const depth = dot(d, forward);
    if (depth <= 0.5) return null;
    const w = this.canvas?.clientWidth || this.canvas?.width || 900;
    const h = this.canvas?.clientHeight || this.canvas?.height || 600;
    const scale = h / (2 * Math.tan((this.ctx?.isThreeBattle ? (this.ctx.camera?.fov || 48) : 60) * Math.PI / 360));
    return [w / 2 + dot(d, right) * scale / depth, h / 2 - dot(d, up) * scale / depth];
  }

  report() {
    const sel = this.groups?.[this.selected] ?? null;
    if (sel) this.selectedGroupId = sel.id;
    const rallyCooldown = Math.max(0, (this.rallyCooldowns?.attacker ?? 0) - (this.elapsed || 0));

    const doc = globalThis.document;
    const focusEl = doc?.getElementById?.('battle-focus');
    if (focusEl) {
      if (sel && !sel.routed && sel.life > 0) {
        const badge = unitBadgeLabel(sel);
        const troops = Math.max(0, Math.round(sel.troops ?? (sel.troopCount || 0) * clamp(sel.life / Math.max(1, sel.initialLife || 100), 0, 1)));
        const flags = sel.statusFlags?.length ? ` · ${sel.statusFlags.join(' ')}` : '';
        const tgtName = sel.focusTargetId ? ` → ${sel.focusTargetId}` : '';
        focusEl.hidden = false;
        focusEl.textContent = `${badge} ${troops} · ${(sel.terrainName || this.terrainType || 'plains').toUpperCase()} · ${(sel.fieldOrder || 'advance').toUpperCase()}${tgtName}${flags}`;
      } else {
        focusEl.hidden = true;
        focusEl.textContent = '';
      }
    }
    const speedEl = this._speedEl || doc?.getElementById?.('battle-speed');
    if (speedEl) {
      speedEl.textContent = `${this.battleSpeed || 1}×`;
    }
    const rallyEl = this._rallyEl || doc?.getElementById?.('battle-rally');
    if (rallyEl) {
      rallyEl.disabled = rallyCooldown > 0 || !!this.done || !!this.deployment;
      rallyEl.textContent = rallyCooldown > 0 ? `⚑ RALLY (${Math.ceil(rallyCooldown)}s)` : '⚑ RALLY';
    }

    if (this.onStatus) {
      this.onStatus({
        groups: this.groups,
        commanders: this.commanders,
        generalFallen: { ...(this.generalFallen || { attacker: false, defender: false }) },
        battleEvents: (this.battleEvents || []).slice(-6),
        selected: this.selected,
        selectedIds: this.selectedGroups().map(g=>g.id),
        attackMoveArmed:this.attackMoveArmed,delegated:this.delegated,
        selectedGroupId: this.selectedGroupId,
        selectedGroup: sel,
        battleSpeed: this.battleSpeed || 1,
        speed: this.battleSpeed || 1,
        terrain: this.terrainType,
        rallyCooldown,
        paused: this.paused,
        elapsed: this.elapsed,
        deployment: this.deployment,
        siege: this.siege,
        enemyPosture: this.enemyPosture,
        tapMove: this.tapMove,
        rendererMode: this.rendererMode,
        reserveCount: this.groups.filter(g=>g.side==='attacker'&&g.reserve).length,
        renderLost: !!this.renderLost,
        tacticalStats: { ...ensureTacticalStats(this) },
        roster: {
          attacker: battleRoster(this.groups, 'attacker', !!this.descriptor?.fieldBattle),
          defender: battleRoster(this.groups, 'defender', !!this.descriptor?.fieldBattle)
        }
      });
    }
  }

  setFormation(index, id) {
    const g = this.groups?.[index];
    if (!g || g.side !== 'attacker' || g.routed || !(this.simpleField?cardFormationChoices(g,availableFormations(this.game.factions[this.game.player],true)):availableFormations(this.game.factions[this.game.player])).some(f => f.id === id) || this.done || (this.simpleField&&!this.deployment&&!this.descriptor.fieldBattle)) return false;
    if(!this.deployment&&this.simpleField&&g.formationId!==id)g.reformTime=2;
    attachTactics(g, this.game.factions[this.game.player], id);
    if (g.type === 'infantry') g.kind = g.specialistId === 'pikes' || id === 'pike_square' ? 'pikemen' : g.specialistId === 'spearmen' ? 'spearmen' : 'infantry';
    if (this.deployment) g.deploymentRevision = (g.deploymentRevision || 0) + 1;
    this.report();
    return true;
  }

  setLane(index, lane) {
    if (!this.deployment || ![0, 1, 2].includes(lane)) return false;
    const g = this.groups?.[index];
    if (!g || g.side !== 'attacker' || g.routed) return false;
    if(this.simpleField)return this.placeRegiment(g,(lane-1)*36,g.z);
    const sameLaneOffset = this.simpleField ? ((g.slot ?? index) % 4 - 1.5) * 4.5 : ((g.slot ?? index) % 2 - 0.5) * 4.5;
    g.lane = lane;
    g.x = (lane - 1) * 24 + sameLaneOffset;
    g.orderX = g.x;
    g.targetX = g.x;
    g.anchorX = g.x;
    g.moveX = g.x;
    g.anchorZ = g.z;
    g.moveZ = g.z;
    g.deploymentRevision = (g.deploymentRevision || 0) + 1;
    this.report();
    return true;
  }

  regimentOrder(order) {
    if(this.done||this.deployment||!this.simpleField)return false;
    const active=this.groups.filter(g=>!g.routed&&g.life>0);
    const ours=active.filter(g=>g.side==='attacker');
    const enemy=active.filter(g=>g.side==='defender'&&!g.reserve);
    if(!enemy.length)return false;
    if(order==='commit'){
      const reserves=ours.filter(g=>g.reserve);
      if(!reserves.length)return false;
      for(const g of reserves){
        g.reserve=false;
        g.deployFlash=.7;
        issueFieldOrder(g,'advance');
      }
      this.rallyHorn('attacker');
    }else{
      const wing=order==='flank';
      const regiments=ours.filter(g=>!g.reserve&&cardRole(g)===(wing?'mounted':'ranged'));
      if(!regiments.length)return false;
      const selected=this.selectedGroup();
      const priority=g=>wing?Number(cardRole(g)==='ranged'):Number(['pikemen','elephants','pikes'].includes(g.specialistId||g.kind));
      const target=enemy.find(g=>g.id===selected?.focusTargetId)||enemy.sort((a,b)=>priority(b)-priority(a)||a.life-b.life)[0];
      for(const g of regiments){
        if(wing)attachTactics(g,this.game.factions[this.game.player],'flank');
        issueGroupTargetOrder(g,target);
      }
    }
    this.audio?.play('order');
    this.report();
    return true;
  }

  command(index, order, point, all = false) {
    if(this.simpleField&&!this.deployment&&!this.done)this.delegated=this.attackMoveArmed=false;
    if(['flank','volley','commit'].includes(order))return this.regimentOrder(order);
    if(!all&&this.simpleField&&index===this.selected&&!point)return this.fieldCommand(order);
    if (!this.descriptor?.fieldBattle || this.done || this.deployment) return false;
    const groups = all ? this.groups.filter(g => g.side === 'attacker') : [this.groups[index]];
    let changed = false;
    for (const g of groups) {
      if (g?.side === 'attacker' && issueFieldOrder(g, order, point)) {
        if (this.simpleField) {
          g.focusTargetId = null;
          g.focusTarget = null;
        }
        changed = true;
      }
    }
    if (changed) {
      this.audio?.play('order');
      this.report();
    }
    return changed;
  }

  startAssault() {
    if (!this.deployment || this.renderLost) return false;
    if (this.simpleField) for (const g of this.groups) if (!g.routed) {issueFieldOrder(g, 'advance');g.cardTargetId=null;}
    this.deployment = false;
    this.lifecycle = 'Active';
    this.paused = false;
    this.frameRemainder = 0;
    browserCampaignAudio.setMode('silent');
    this.audio?.unlock();
    this.music?.sync(!globalThis.document?.hidden);
    this.audio?.play('horn');
    this.last = globalThis.performance?.now?.() ?? Date.now();
    this.report();
    return true;
  }

  autoResolve() {
    if(this.done||this.renderLost||!this.simpleField)return false;
    if(this.deployment&&!this.startAssault())return false;
    this.fastForward=true;
    this.battleSpeed=1;
    // Match live fixed steps, including reserves, siege and morale rules.
    try {
      for(let i=0;i<3600&&!this.done;i++)this.update(1/30);
    } finally {this.fastForward=false;}
    return this.done;
  }

  _siegeRoll() {
    this._siegeSeed = ((this._siegeSeed ?? 145019) * 1664525 + 1013904223) >>> 0;
    return this._siegeSeed / 4294967296;
  }

  update(dt) {
    if (this.done) return;
    const speed = Number.isFinite(this.battleSpeed) && this.battleSpeed > 0 ? this.battleSpeed : 1;
    const subSteps = speed > 1 && dt > 0.025 ? Math.ceil(speed) : 1;
    const sdt = (dt * speed) / subSteps;

    for (let step = 0; step < subSteps && !this.done; step++) {
      this.elapsed += sdt;
      if (this.descriptor?.fieldBattle || this.simpleField) {
        if (this.nextFieldPlan === undefined || this.elapsed >= this.nextFieldPlan) {
          if (this.simpleField) {
            if(this.delegated)coordinateCardBattleAI(this,{side:'attacker',difficulty:this.game?.kingdom?.difficulty||'normal'});
            coordinateCardBattleAI(this, { difficulty: this.game?.kingdom?.difficulty || 'normal' });
            this.nextFieldPlan = this.elapsed + 2.5;
          } else {
            coordinateFieldAI(this);
            this.nextFieldPlan = this.elapsed + 3;
          }
        }
        if (!this.simpleField && this.elapsed % 6 < sdt) {
          const enemyFaction = this.game?.factions?.[this.descriptor?.enemy];
          for (const g of this.groups.filter(g => g.side === 'defender' && !g.routed)) {
            const e = fieldTarget(g, this.groups.filter(o => o.side === 'attacker' && !o.routed));
            if (e && enemyFaction) attachTactics(g, enemyFaction, chooseCounterFormation(enemyFaction, e.type, g.type));
          }
        }
        stepField(this, sdt);
        if(!this.fastForward)this.audio?.update(this.groups, this.elapsed, this.camera);
        if(this.simpleField){const outcome=cardBattleOutcome(this.groups,this.elapsed,!!this.descriptor.defenseMode,this.siege);if(outcome){this.finishReason=outcome.reason;this.finish(outcome.victory,outcome.attacker,outcome.defender);return;}continue;}
        const activeAttackers = this.groups.some(g => g.side === 'attacker' && !g.routed && (g.life ?? 0) > 0 && (g.troopCount ?? g.maxTroops ?? 1) > 0);
        const activeDefenders = this.groups.some(g => g.side === 'defender' && !g.routed && (g.life ?? 0) > 0 && (g.troopCount ?? g.maxTroops ?? 1) > 0);
        const l = fieldStrength(this.groups, 'attacker');
        const r = fieldStrength(this.groups, 'defender');
        if (!activeAttackers || !activeDefenders || l <= 0 || r <= 0 || this.elapsed >= 220) {
          this.finish((l > 0 && activeAttackers) && (!activeDefenders || r <= 0 || l > r), l, r);
          return;
        }
        continue;
      }

      // Siege branch (backward compatible with tactical-siege.test.mjs, deterministic RNG)
      for (const g of this.groups) {
        if (g.routed) continue;
        g.phase += sdt * (g.type === 'cavalry' ? 10 : 5);
        const enemies = this.groups.filter(o => o.side !== g.side && !o.routed);
        const e = enemies.sort((a, b) => dist([a.x, 0, a.z], [g.x, 0, g.z]) - dist([b.x, 0, b.z], [g.x, 0, g.z]))[0];
        const structure = siegeTarget(this.siege, g);
        if (structure) {
          const distance = Math.hypot(g.x - structure.x, g.z - structure.z);
          const range = Math.max(g.range, g.readiness?.siege > 0 ? 14 : 3);
          g.cooldown -= sdt;
          if (distance <= range) {
            if (g.cooldown <= 0) {
              g.cooldown = 1.2;
              siegeDamage(this.siege, structure.id, g.damage * 0.36 + (g.readiness?.siege || 0) * 0.10 / Math.max(1, this.groups.filter(o => o.side === g.side && !o.routed).length));
              if (range > 4) this.projectiles.push({ sx: g.x, sz: g.z, tx: structure.x, tz: structure.z, t: 0, kind: 'arrow' });
            }
            continue;
          }
          if (!g.manual) {
            g.targetX = structure.x;
            g.targetZ = structure.z;
          }
          const d = Math.hypot(g.targetX - g.x, g.targetZ - g.z);
          if (d > 0.3) {
            const moveStep = Math.min(d, sdt * g.speed);
            g.x += (g.targetX - g.x) / d * moveStep;
            g.z += (g.targetZ - g.z) / d * moveStep;
          } else g.manual = false;
          continue;
        }
        if (!e) continue;
        let dd = dist([g.x, 0, g.z], [e.x, 0, e.z]);
        if (g.side === 'defender' && this.elapsed % 6 < sdt) {
          const enemyFaction = this.game?.factions?.[this.descriptor?.enemy];
          if (enemyFaction) attachTactics(g, enemyFaction, chooseCounterFormation(enemyFaction, e.type, g.type));
        }
        if (g.side === 'defender' || (!g.manual && g.side === 'attacker')) {
          if (g.type === 'archers' && dd <= g.range * 0.9) {
            g.targetX = g.x;
            g.targetZ = g.z;
          } else {
            g.targetX = e.x;
            g.targetZ = e.z;
            if (this.siege && !siegeBreached(this.siege) && g.side !== this.siege.assaultSide) {
              g.targetZ = Math.min(-21, g.targetZ);
            }
          }
        }
        const d = Math.hypot(g.targetX - g.x, g.targetZ - g.z);
        if (d > 0.3) {
          const moveStep = Math.min(d, sdt * g.speed * (g.life / 100 * 0.4 + 0.6));
          g.x += (g.targetX - g.x) / d * moveStep;
          g.z += (g.targetZ - g.z) / d * moveStep;
        } else if (g.manual) {
          g.manual = false;
        }
        dd = dist([g.x, 0, g.z], [e.x, 0, e.z]);
        g.cooldown -= sdt;
        if (dd < g.range && g.cooldown <= 0) {
          g.cooldown = g.type === 'archers' ? 1.2 : 0.8;
          const damage = g.damage * (0.75 + 0.25 * g.life / 100) * (g.type === 'cavalry' && e.type === 'archers' ? 1.6 : 1) *
            (g.type === 'cavalry' ? 1 / Math.max(0.6, e.cavalryCounter) : 1) /
            Math.max(0.6, e.armor) * (0.82 + this._siegeRoll() * 0.30);
          e.life = Math.max(0, e.life - damage * 0.18);
          e.morale = Math.max(0, e.morale - damage * 0.29);
          if (g.type === 'archers') this.projectiles.push({ sx: g.x, sz: g.z, tx: e.x, tz: e.z, t: 0, kind: 'arrow' });
          if (e.life < 8 || e.morale < 13) {
            e.routed = true;
            e.life = 0;
          }
        }
      }
      for (const p of this.projectiles) p.t += sdt * 2.3;
      this.projectiles = this.projectiles.filter(p => p.t <= 1);
      const left = this.groups.filter(g => g.side === 'attacker' && !g.routed && (g.life ?? 100) > 0);
      const right = this.groups.filter(g => g.side === 'defender' && !g.routed && (g.life ?? 100) > 0);
      if (left.length === 0 || (right.length === 0 && (siegeBreached(this.siege) || this.siege?.assaultSide === 'defender')) || this.elapsed >= 220) {
        const leftPower = left.reduce((s, g) => s + g.life, 0);
        const rightPower = right.reduce((s, g) => s + g.life, 0);
        const win = left.length > 0 && (this.siege?.assaultSide === 'defender' && !siegeBreached(this.siege) || right.length === 0 || leftPower > rightPower) && (this.siege?.assaultSide !== 'attacker' || siegeBreached(this.siege));
        this.finish(win, leftPower, rightPower);
        return;
      }
    }
  }

  render() {
    this.ctx?.renderBattle(this);
  }

  renderOverlay(overlayCanvasArg = null) {
    const doc = globalThis.document;
    const oc = overlayCanvasArg || this.overlayCanvas || doc?.getElementById?.('battle-overlay') || null;
    if (!oc) return false;
    const ctx = oc.getContext?.('2d');
    if (!ctx) return false;

    const w = oc.clientWidth || this.canvas?.clientWidth || oc.width || 900;
    const h = oc.clientHeight || this.canvas?.clientHeight || oc.height || 600;
    const dpr = Math.min(globalThis.window?.devicePixelRatio || 1, 2);
    if (oc.width !== Math.round(w * dpr) || oc.height !== Math.round(h * dpr)) {
      oc.width = Math.round(w * dpr);
      oc.height = Math.round(h * dpr);
    }
    ctx.setTransform?.(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const terrain = this.descriptor?.fieldBattle ? this.terrainType : null;
    const sel = this.selectedGroup();
    // Continuous deployment: no grid dots.

    // Selected regiment movement vector & focus target crosshair
    if (sel && !sel.routed && sel.life > 0) {
      const sy = terrain ? terrainHeight(sel.x, sel.z, terrain) : 0;
      const startPt = this.project([sel.x, sy + 0.35, sel.z]);
      const mx = sel.moveX ?? sel.anchorX;
      const mz = sel.moveZ ?? sel.anchorZ;
      if (startPt && Number.isFinite(mx) && Number.isFinite(mz) && Math.hypot(mx - sel.x, mz - sel.z) > 0.6) {
        const my = terrain ? terrainHeight(mx, mz, terrain) : 0;
        const endPt = this.project([mx, my + 0.35, mz]);
        if (endPt) {
          ctx.save?.();
          ctx.setLineDash?.([6, 4]);
          ctx.strokeStyle = 'rgba(243, 214, 155, 0.9)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(startPt[0], startPt[1]);
          ctx.lineTo(endPt[0], endPt[1]);
          ctx.stroke();
          ctx.setLineDash?.([]);
          ctx.fillStyle = '#f3d69b';
          ctx.beginPath();
          ctx.arc(endPt[0], endPt[1], 4.5, 0, TAU);
          ctx.fill();
          ctx.restore?.();
        }
      }

      if (sel.focusTargetId) {
        const tgt = this.groups.find(g => g.id === sel.focusTargetId && !g.routed && g.life > 0);
        if (tgt) {
          const ty = terrain ? terrainHeight(tgt.x, tgt.z, terrain) : 0;
          const tgtPt = this.project([tgt.x, ty + 1.0, tgt.z]);
          if (startPt && tgtPt) {
            ctx.save?.();
            ctx.setLineDash?.([5, 3]);
            ctx.strokeStyle = 'rgba(232, 92, 76, 0.92)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(startPt[0], startPt[1]);
            ctx.lineTo(tgtPt[0], tgtPt[1]);
            ctx.stroke();
            ctx.setLineDash?.([]);
            // Target crosshair
            ctx.beginPath();
            ctx.arc(tgtPt[0], tgtPt[1], 11, 0, TAU);
            ctx.stroke();
            for (const [dx, dy] of [[15, 0], [-15, 0], [0, 15], [0, -15]]) {
              ctx.beginPath();
              ctx.moveTo(tgtPt[0] + dx * 0.55, tgtPt[1] + dy * 0.55);
              ctx.lineTo(tgtPt[0] + dx, tgtPt[1] + dy);
              ctx.stroke();
            }
            ctx.restore?.();
          }
        }
      }
    }

    // Overhead HP, Morale, Badge, Troop Count, and Status Tags
    const tagColors = {
      GENERAL: '#f3d69b',
      AURA: '#d9c579',
      CHARGE: '#e8a448',
      BRACED: '#7ab3d6',
      ENCIRCLED: '#ff5252',
      FLANKED: '#e36354',
      EXHAUSTED: '#d98236',
      RIVER_CROSS: '#5db3d6',
      ROUT: '#c74c4c',
      COVER: '#6bb87b',
      HIGH_GROUND: '#d9c579',
      RALLIED: '#f2da83',
      SKIRMISH: '#89c4b8'
    };

    const occupiedLabels = [];
    const labelPriority = g => g === sel ? 0 : g.id === sel?.focusTargetId ? 1 : g.side === 'attacker' ? 2 : 3;
    const labelGroups = [...this.groups].sort((a, b) => labelPriority(a) - labelPriority(b));
    for (const g of labelGroups) {
      const maxT = g.troopCount ?? g.maxTroops ?? g.troops ?? 0;
      if (maxT <= 0 || g.life <= 0 || (g.routed && (g.routAge || 0) >= 3)) continue;
      const gy = terrain ? terrainHeight(g.x, g.z, terrain) : 0;
      const pt = this.project([g.x, gy + (this.ctx?.isThreeBattle ? 2.7 : 5.7), g.z]);
      if (!pt || pt[0] < -40 || pt[0] > w + 40 || pt[1] < -30 || pt[1] > h + 30) continue;

      const isSel = g === sel;
      if (this.ctx?.isThreeBattle && !g.routed && (isSel || sel?.focusTargetId === g.id)) {
        const gPt = this.project([g.x, gy + 0.15, g.z]);
        if (gPt) {
          ctx.save?.();
          ctx.beginPath();
          ctx.ellipse(gPt[0], gPt[1], 32, 16, 0, 0, TAU);
          ctx.strokeStyle = isSel ? 'rgba(243, 214, 155, 0.92)' : 'rgba(232, 92, 76, 0.92)';
          ctx.lineWidth = isSel ? 2.4 : 2;
          ctx.stroke();
          ctx.restore?.();
        }
      }
      const badge = unitBadgeLabel(g);
      const count = g.routed ? 0 : Math.max(0, Math.round(g.troops ?? maxT * clamp(g.life / Math.max(1, g.initialLife || 100), 0, 1)));
      const hpFrac = clamp((g.life || 0) / Math.max(1, g.initialLife || 100), 0, 1);
      const moraleFrac = clamp((g.morale || 0) / 100, 0, 1);
      const bw = 46;
      const bx = pt[0] - bw / 2;
      const by = pt[1] - 18;
      if (this.ctx?.isThreeBattle) {
        const rect = [pt[0] - 47, by - 12, pt[0] + 47, by + 28];
        if (occupiedLabels.some(r => rect[0] < r[2] && rect[2] > r[0] && rect[1] < r[3] && rect[3] > r[1])) continue;
        occupiedLabels.push(rect);
      }

      // Slim diegetic heraldic pennant badge (no opaque bulky rectangle over 3D troops)
      ctx.save?.();
      ctx.fillStyle = isSel ? 'rgba(28, 24, 16, 0.86)' : 'rgba(13, 21, 22, 0.72)';
      ctx.beginPath?.();
      ctx.moveTo?.(bx - 4, by - 11);
      ctx.lineTo?.(bx + bw + 4, by - 11);
      ctx.lineTo?.(bx + bw + 4, by + 2);
      ctx.lineTo?.(pt[0], by + 6);
      ctx.lineTo?.(bx - 4, by + 2);
      ctx.closePath?.();
      ctx.fill?.();
      ctx.strokeStyle = isSel ? '#f3d69b' : (g.side === 'attacker' ? '#6eb8c4' : '#d46458');
      ctx.lineWidth = isSel ? 1.8 : 1;
      ctx.stroke?.();

      // Faction diamond pip + Unit badge + count
      ctx.fillStyle = g.side === 'attacker' ? '#e4c37e' : '#d46458';
      ctx.fillRect(bx - 1, by - 8, 4, 7);
      ctx.fillStyle = '#f5ecd7';
      ctx.font = 'bold 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${badge} ${count}`, pt[0] + 2, by - 1);

      // Compact HP & Morale micro-hairlines tucked cleanly under pennant
      ctx.fillStyle = '#141c1d';
      ctx.fillRect(bx, by + 7, bw, 3);
      ctx.fillStyle = g.side === 'attacker' ? '#63c97f' : '#dc5b4e';
      ctx.fillRect(bx, by + 7, bw * hpFrac, 3);
      ctx.fillStyle = '#141c1d';
      ctx.fillRect(bx, by + 11, bw, 2.5);
      ctx.fillStyle = moraleFrac > 0.35 ? '#ecc365' : '#d98236';
      ctx.fillRect(bx, by + 11, bw * moraleFrac, 2.5);

      // Status tag callout
      const rawFlags = g.statusFlags && g.statusFlags.length ? g.statusFlags : (g.routed ? ['ROUT'] : []);
      const flags = (g.encircled && !g.routed && !rawFlags.includes('ENCIRCLED') ? ['ENCIRCLED', ...rawFlags] : rawFlags).slice(0, 2);
      if (flags.length) {
        const label = flags.map(f => f === 'HIGH_GROUND' ? 'HIGH' : f).join(' · ');
        const primaryColor = tagColors[flags[0]] || '#d6c09a';
        const pillW = Math.max(bw + 4, Math.ceil(label.length * 5.2) + 8);
        ctx.fillStyle = 'rgba(10, 16, 17, 0.78)';
        ctx.fillRect(pt[0] - pillW / 2, by + 16, pillW, 10);
        ctx.fillStyle = primaryColor;
        ctx.font = 'bold 8px system-ui, sans-serif';
        ctx.fillText(label, pt[0], by + 23.5);
      }
      ctx.restore?.();
    }
    return true;
  }

  loop(now) {
    if (!this.running) return;
    const dt = clamp((now - this.last) / 1000, 0, 0.2);
    this.last = now;
    if (globalThis.document?.hidden || this.renderLost) {
      this.frameRemainder = 0;
      this.raf = globalThis.requestAnimationFrame?.(this.loop);
      return;
    }
    if(!this.ctx?.isBannerRenderer)this.updateCamera(Math.min(dt, 0.05));
    else {
      const step=Math.min(dt,.05)*480;
      this.ctx.panBy?.((Number(this.keys.has('arrowleft'))-Number(this.keys.has('arrowright')))*step,
       (Number(this.keys.has('arrowup'))-Number(this.keys.has('arrowdown')))*step);
    }
    const before = this.elapsed;
    if (this.descriptor?.fieldBattle || this.simpleField) {
      const next = fieldFrameSteps(this.frameRemainder, dt, !this.paused && !this.done);
      this.frameRemainder = next.remainder;
      for (let i = 0; i < next.steps && !this.done; i++) this.update(1 / 30);
    } else if (!this.paused && !this.done) {
      this.update(Math.min(dt, 0.045));
    }
    const interval = this.ctx?.isSoftwareGl ? 66 : renderInterval(false, this.mobile);
    if (this.lastRenderAt == null || now - this.lastRenderAt >= interval - 2) {
      this.render();
      this.lastRenderAt = now;
    }
    if (Math.floor(this.elapsed * 2) !== Math.floor(before * 2)) this.report();
    if (this.ctx?.isSoftwareGl) {
      this._swTimer = globalThis.setTimeout?.(() => {
        if (this.running) this.raf = globalThis.requestAnimationFrame?.(this.loop);
      }, 33);
    } else {
      this.raf = globalThis.requestAnimationFrame?.(this.loop);
    }
  }

  finish(victory, leftPower, rightPower = null) {
    if (this.done) return;
    this.done = true;
    this.paused = true;
    this.music?.sync(false);
    this.audio?.silence();
    this.audio?.play(victory ? 'victory' : 'defeat');
    const roster = {
      attacker: battleRoster(this.groups, 'attacker', !!this.descriptor?.fieldBattle),
      defender: battleRoster(this.groups, 'defender', !!this.descriptor?.fieldBattle)
    };
    const fraction = roster.attacker.fraction;
    const enemies = roster.defender.fraction;
    const tacticalStats = { ...ensureTacticalStats(this) };
    this.lifecycle = 'Resolved';
    const computedReasons = buildBattleSummaryReasons({
      victory,
      roster,
      tacticalStats,
      tacticalBySide: this.tacticalBySide,
      fieldBattle: !!this.descriptor?.fieldBattle,
      hasSiege: !!this.siege,
      fortBreached: !!this.siege && siegeBreached(this.siege),
      elapsed: this.elapsed,
      groups: this.groups
    });
    const finishPrefix = this.finishReason === 'withdrawal' ? 'The commander withdrew the army in good order'
      : this.finishReason === 'deadlock' ? 'Exhaustion halted both lines before a breakthrough'
      : this.finishReason === 'time limit' ? 'Field strength at dusk decided the engagement'
      : null;
    const summaryReasons = finishPrefix ? [finishPrefix, ...computedReasons].slice(0, 4) : computedReasons;
    this.summaryReasons = summaryReasons;
    this.report();
    this.onFinish({
      victory,
      attackerRemaining: fraction,
      enemyRemaining: enemies,
      roster,
      fieldBattle: !!this.descriptor?.fieldBattle,
      fortBreached: !!this.siege && siegeBreached(this.siege),
      generalFallen: { ...(this.generalFallen || { attacker: false, defender: false }) },
      reason: this.finishReason || null,
      seconds: Math.round(this.elapsed),
      tacticalStats,
      tacticalBySide:this.tacticalBySide,
      summaryReasons,
      lifecycle: 'Applied'
    });
    this.lifecycle = 'Recovery';
  }

  retreat() {
    if(this.simpleField&&this.deployment)return;
    this.finishReason='withdrawal';
    this.finish(false, this.groups.filter(g => g.side === 'attacker' && !g.routed).reduce((s, g) => s + g.life, 0));
  }

  setSound(enabled) {
    this.audio?.setEnabled(enabled);
    this.music?.sync(!this.paused && !this.done && !this.deployment && !this.renderLost && !globalThis.document?.hidden, enabled);
  }

  togglePause() {
    if (this.deployment || this.done || this.renderLost) return;
    this.paused = !this.paused;
    this.frameRemainder = 0;
    if (this.paused) this.audio?.silence();
    else this.audio?.unlock();
    this.music?.sync(!this.paused && !globalThis.document?.hidden);
    this.report();
  }

  stop() {
    this.running = false;
    this.audio?.close();
    this.music?.close();
    browserCampaignAudio.unlink(this.audio);
    browserCampaignAudio.unlink(this.music);
    browserCampaignAudio.resumeMode();

    const win = globalThis.window;
    const doc = globalThis.document;
    doc?.removeEventListener?.('visibilitychange', this._onVisibility);
    globalThis.cancelAnimationFrame?.(this.raf);
    if (this._swTimer) { globalThis.clearTimeout?.(this._swTimer); this._swTimer = null; }
    win?.removeEventListener?.('keydown', this._onKeyDown);
    win?.removeEventListener?.('keyup', this._onKeyUp);
    this.canvas?.removeEventListener?.('wheel', this._onWheel);
    this.canvas?.removeEventListener?.('contextmenu', this._onContext);
    this.canvas?.removeEventListener?.('pointerdown', this._onDown);
    win?.removeEventListener?.('pointermove', this._onMove);
    win?.removeEventListener?.('pointerup', this._onUp);
    this.canvas?.removeEventListener?.('pointercancel', this._onCancel);
    this.canvas?.removeEventListener?.('webglcontextlost', this._onContextLost);
    this._rallyEl?.removeEventListener?.('click', this._onRallyBtn);
    this._speedEl?.removeEventListener?.('click', this._onSpeedBtn);

    if (this.overlayCanvas) {
      const octx = this.overlayCanvas.getContext?.('2d');
      octx?.clearRect?.(0, 0, this.overlayCanvas.width || 0, this.overlayCanvas.height || 0);
    }

    const gl = this.ctx?.gl;
    this.ctx?.dispose?.();
    try { gl?.getExtension?.('WEBGL_lose_context')?.loseContext(); } catch {}
    this.ctx = null;
    this.scenery = null;
  }
}
