/**
 * Operational Warfare, Supply Lines, Winter Attrition, Fort Zones of Control,
 * Aggressive Expansion (AE), Defensive Coalitions, and Anti-Snowball Opportunism.
 * Pure deterministic logic — zero Math.random(), browser-independent.
 */
import { controller, occupation, availableCasusBelli, declareCasusBelliWar } from './campaign-war.js';
import { hasTruce, activeWar } from './political-conflict.js';
import { nonAggression, hasHostageBar, addDiplomaticThreat } from './diplomacy-systems.js';
import { portBlocked, embarked } from './naval-systems.js';
import { recordCausalEvent } from './causal-chronicle.js';
import { humanControlsRealm } from './player-career.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);

const WORLD_PROV_CACHE = new WeakMap();
function provinceMeta(world, provinceId) {
  if (!world?.provinces) return null;
  let map = WORLD_PROV_CACHE.get(world);
  if (!map || map.size !== world.provinces.length) {
    map = new Map();
    for (const p of world.provinces) map.set(p.id, p);
    WORLD_PROV_CACHE.set(world, map);
  }
  return map.get(provinceId) || null;
}

const TERRAIN_SUPPLY_MULT = {
  plains: 1.18,
  farmland: 1.25,
  coastal: 1.15,
  forest: 0.92,
  hills: 0.88,
  highlands: 0.78,
  mountains: 0.62,
  desert: 0.58,
  marsh: 0.72,
  tundra: 0.55
};

export function isWinterMonth(month) {
  const m = ((month % 12) + 12) % 12;
  return m === 10 || m === 11 || m === 0 || m === 1;
}

export function initOperationalWarfare(g) {
  if (!g || typeof g !== 'object') return null;
  const ow = (g.operationalWar ??= {
    version: 1,
    lastTick: -1,
    ae: {},
    coalitions: {},
    provinceSupply: {},
    fortZoc: {}
  });
  ow.ae ??= {};
  ow.coalitions ??= {};
  ow.provinceSupply ??= {};
  ow.fortZoc ??= {};
  return ow;
}

/**
 * Compute deterministic provincial supply limit (soldiers supported without attrition)
 * and Fort Zone of Control (ZoC) projection.
 */
export function evaluateProvinceSupply(g, world, provinceId) {
  const pr = g.provinces?.[provinceId];
  if (!pr) return { supplyLimit: 400, winter: false, fortLevel: 0, zocBy: [], terrain: 'plains' };
  const meta = provinceMeta(world, provinceId);
  const terrain = meta?.terrain || pr.terrain || 'plains';
  const winter = isWinterMonth(g.month || 0);
  const tMult = TERRAIN_SUPPLY_MULT[terrain] ?? 1.0;
  const occ = occupation(g, provinceId);
  const farms = num(pr.buildings?.farm);
  const dev = Math.max(1, num(pr.development));
  const pop = Math.max(4, num(pr.population));
  const rawLimit = (240 + pop * 4.5 + dev * 36 + farms * 95) * tMult;
  const seasonMult = winter ? (['mountains', 'highlands', 'tundra'].includes(terrain) ? 0.55 : 0.7) : 1.0;
  const occMult = occ ? 0.65 : 1.0;
  const supplyLimit = Math.max(120, Math.round(rawLimit * seasonMult * occMult));

  const fortLevel = num(pr.buildings?.fort);
  const zocSet = new Set();
  const ctrl = controller(g, provinceId);
  if (fortLevel >= 1 && ctrl && ctrl !== 'independent') zocSet.add(ctrl);
  for (const nid of (meta?.neighbors || [])) {
    const npr = g.provinces?.[nid];
    if (!npr || num(npr.buildings?.fort) < 1) continue;
    const nctrl = controller(g, nid);
    if (nctrl && nctrl !== 'independent') zocSet.add(nctrl);
  }

  return {
    supplyLimit,
    winter,
    fortLevel,
    zocBy: [...zocSet],
    terrain
  };
}

/**
 * Fort Zone of Control defense multiplier for assaulting a province screened by enemy forts.
 */
export function fortZocDefenseBonus(g, world, attackerId, targetProvinceId) {
  const pr = g.provinces?.[targetProvinceId];
  if (!pr) return { multiplier: 1, enemyFortLevels: 0, screened: false };
  const meta = provinceMeta(world, targetProvinceId);
  const targetCtrl = controller(g, targetProvinceId);
  let enemyFortLevels = num(pr.buildings?.fort);
  let adjacentForts = 0;
  for (const nid of (meta?.neighbors || [])) {
    const npr = g.provinces?.[nid];
    if (!npr) continue;
    const nctrl = controller(g, nid);
    if (nctrl === targetCtrl && nctrl !== attackerId && num(npr.buildings?.fort) >= 1) {
      adjacentForts += num(npr.buildings?.fort);
    }
  }
  const totalScreening = enemyFortLevels + adjacentForts * 0.6;
  const multiplier = Number(clamp(1 + totalScreening * 0.11, 1, 1.55).toFixed(3));
  return {
    multiplier,
    enemyFortLevels,
    adjacentForts,
    screened: adjacentForts > 0 || enemyFortLevels >= 1
  };
}

/**
 * Determine whether a field army has an unbroken land or coastal supply line back to friendly territory.
 */
export function evaluateArmySupplyLine(g, world, army, openPortRealms = null) {
  if (!army || !army.province) return { status: 'supplied', attritionRate: 0, supplyLimit: 500 };
  const owner = army.owner;
  const provCtrl = controller(g, army.province);
  const f = g.factions?.[owner];
  const isAllied = id => id === owner || ['alliance', 'marriage'].includes(f?.treaties?.[id]);
  const info = evaluateProvinceSupply(g, world, army.province);
  const size = Math.max(0, Math.round(num(army.infantry) + num(army.archers) + num(army.cavalry)));
  const overSupply = size > info.supplyLimit;

  if (isAllied(provCtrl)) {
    const attritionRate = overSupply ? (info.winter ? 0.025 : 0.012) : 0;
    return {
      status: overSupply ? (info.winter ? 'winter_strain' : 'over_supply') : 'supplied',
      attritionRate,
      supplyLimit: info.supplyLimit,
      winter: info.winter
    };
  }

  // Army is in hostile or neutral territory — trace supply to adjacent controlled province or unblockaded friendly port.
  const meta = provinceMeta(world, army.province);
  const hasAdjacentSupply = (meta?.neighbors || []).some(nid => isAllied(controller(g, nid)));
  const hasOpenPort = openPortRealms
    ? openPortRealms.has(owner)
    : Object.keys(g.naval?.ports || {}).some(pid => controller(g, pid) === owner && !portBlocked(g, pid));
  const coastalSupply = Boolean(meta?.coastal && !portBlocked(g, army.province) && hasOpenPort);

  if (hasAdjacentSupply || coastalSupply) {
    const baseRate = info.winter ? 0.032 : 0.01;
    const overRate = overSupply ? 0.02 : 0;
    return {
      status: info.winter ? 'winter_strain' : 'extended',
      attritionRate: Number((baseRate + overRate).toFixed(3)),
      supplyLimit: info.supplyLimit,
      winter: info.winter
    };
  }

  // Cut off deep in enemy territory without supply corridor!
  const cutOffRate = info.winter ? 0.075 : 0.045;
  return {
    status: 'cut_off',
    attritionRate: Number((cutOffRate + (overSupply ? 0.025 : 0)).toFixed(3)),
    supplyLimit: info.supplyLimit,
    winter: info.winter
  };
}

/**
 * Record Aggressive Expansion when a realm captures or annexes territory.
 */
export function addAggressiveExpansion(g, aggressorId, amount = 9, provinceId = null) {
  const ow = initOperationalWarfare(g);
  if (!ow || !aggressorId || aggressorId === 'independent') return 0;
  const pr = provinceId ? g.provinces?.[provinceId] : null;
  const devWeight = pr ? Math.min(6, Math.floor(num(pr.development) / 3)) : 0;
  const next = clamp(Number((num(ow.ae[aggressorId]) + amount + devWeight).toFixed(1)), 0, 120);
  ow.ae[aggressorId] = next;
  addDiplomaticThreat(g, aggressorId, Math.round(amount * 0.5));
  return next;
}

export function getCoalitionAgainst(g, targetId) {
  const ow = initOperationalWarfare(g);
  return ow?.coalitions?.[targetId] || null;
}

export function coalitionDefenseBonus(g, defenderId, attackerId) {
  const coal = getCoalitionAgainst(g, attackerId);
  if (!coal || !coal.members?.includes(defenderId)) return 0;
  return Math.min(0.35, 0.12 + coal.members.length * 0.05);
}

/**
 * Monthly tick for operational warfare:
 *  1. Supply lines, winter attrition, and province supply/ZoC telemetry
 *  2. Aggressive Expansion decay & Defensive Coalition formation
 *  3. Anti-snowball opportunistic war checks (keeps 100-year geopolitics dynamic)
 */
export function tickOperationalWarfare(g, world) {
  const ow = initOperationalWarfare(g);
  if (!ow || ow.lastTick === g.turn) return ow;
  ow.lastTick = g.turn;

  const winter = isWinterMonth(g.month || 0);
  const openPortRealms = new Set();
  for (const pid of Object.keys(g.naval?.ports || {})) {
    if (!portBlocked(g, pid)) {
      const ctrl = controller(g, pid);
      if (ctrl && ctrl !== 'independent') openPortRealms.add(ctrl);
    }
  }

  // 1. Apply deterministic supply-line and winter campaign attrition to field armies
  for (const a of Object.values(g.armies || {})) {
    if (!a || a.owner === 'independent' || a.contingent || embarked(g, a.id)) continue;
    const size = Math.round(num(a.infantry) + num(a.archers) + num(a.cavalry));
    if (size < 25) continue;
    const evalSup = evaluateArmySupplyLine(g, world, a, openPortRealms);
    a.supplyStatus = evalSup.status;
    a.supplyLimit = evalSup.supplyLimit;
    if (evalSup.attritionRate > 0) {
      const keep = clamp(1 - evalSup.attritionRate, 0.85, 1);
      a.infantry = Math.max(0, Math.floor(num(a.infantry) * keep));
      a.archers = Math.max(0, Math.floor(num(a.archers) * keep));
      a.cavalry = Math.max(0, Math.floor(num(a.cavalry) * keep));
      const moraleHit = evalSup.status === 'cut_off' ? 4 : evalSup.status === 'winter_strain' ? 2 : 1;
      a.morale = clamp(num(a.morale || 70) - moraleHit, 10, 100);
    }
  }

  // 2. Refresh lightweight province supply & Fort ZoC cache (every 6 months or turn 0/1)
  if (g.turn <= 1 || g.turn % 6 === 0) {
    const nextSup = {};
    const nextZoc = {};
    for (const p of (world?.provinces || [])) {
      const pr = g.provinces?.[p.id];
      if (!pr) continue;
      const info = evaluateProvinceSupply(g, world, p.id);
      nextSup[p.id] = info.supplyLimit;
      if (info.zocBy.length) nextZoc[p.id] = info.zocBy;
    }
    ow.provinceSupply = nextSup;
    ow.fortZoc = nextZoc;
  }

  // 3. Aggressive Expansion decay & Defensive Coalitions (checked every 6 months)
  if (g.turn % 6 === 0) {
    const provsByOwner = new Map();
    for (const pr of Object.values(g.provinces || {})) {
      if (pr.owner === 'independent') continue;
      let arr = provsByOwner.get(pr.owner);
      if (!arr) { arr = []; provsByOwner.set(pr.owner, arr); }
      arr.push(pr.id);
    }

    for (const [rid, f] of Object.entries(g.factions || {})) {
      if (!f || rid === 'independent') continue;
      const atWar = Object.values(g.conflict?.wars || {}).some(w => w.status === 'active' && [w.attacker, w.defender].includes(rid));
      const curAe = num(ow.ae[rid]);
      if (curAe > 0) {
        const decay = atWar ? 0.4 : 1.1;
        ow.ae[rid] = Math.max(0, Number((curAe - decay).toFixed(1)));
      }
      const ownedIds = provsByOwner.get(rid) || [];
      if (!ownedIds.length || ow.ae[rid] < 36) {
        if (ow.coalitions[rid] && ow.ae[rid] < 24) delete ow.coalitions[rid];
        continue;
      }

      // Find threatened bordering neighbors
      const neighborRealms = new Set();
      for (const pid of ownedIds) {
        for (const nid of (provinceMeta(world, pid)?.neighbors || [])) {
          const nOwner = g.provinces?.[nid]?.owner;
          if (nOwner && nOwner !== 'independent' && nOwner !== rid) neighborRealms.add(nOwner);
        }
      }
      const members = [];
      for (const nid of neighborRealms) {
        const nf = g.factions?.[nid];
        if (!nf || !(provsByOwner.get(nid)?.length)) continue;
        if (['alliance', 'marriage'].includes(nf.treaties?.[rid])) continue;
        if (hasTruce(g, nid, rid) || nonAggression(g, nid, rid)) continue;
        const rel = num(nf.relations?.[rid]);
        if (rel < 20 || ow.ae[rid] >= 55) members.push(nid);
      }

      if (members.length >= 2) {
        const existed = Boolean(ow.coalitions[rid]);
        ow.coalitions[rid] = {
          target: rid,
          members: members.slice(0, 6),
          formedTurn: ow.coalitions[rid]?.formedTurn ?? g.turn,
          ae: ow.ae[rid]
        };
        if (!existed) {
          recordCausalEvent(g, {
            realmId: rid,
            category: 'diplomacy',
            title: `Defensive Coalition Formed Against ${f.name}`,
            narrative: `Rapid expansion raised Aggressive Expansion to ${Math.round(ow.ae[rid])}, uniting ${members.slice(0, 4).map(m => g.factions[m]?.name || m).join(', ')} in a defensive coalition.`,
            consequence: `+${Math.round(coalitionDefenseBonus(g, members[0], rid) * 100)}% defensive coalition solidarity`,
            causeTags: ['war', 'conquest'],
            tags: ['coalition', 'diplomacy']
          });
        }
      } else if (ow.coalitions[rid]) {
        delete ow.coalitions[rid];
      }
    }
  }

  // 4. Anti-Stagnation Opportunistic Geopolitical Pulse (every 12 months, non-winter)
  // Keeps 50-100 year worlds dynamically contested when great powers suffer civil wars, fiscal crises, or excessive AE.
  if (!winter && g.turn >= 18 && g.turn % 12 === 0) {
    const activeWarsCount = Object.values(g.conflict?.wars || {}).filter(w => w.status === 'active').length;
    if (activeWarsCount < 4) {
      let launched = 0;
      const realms = Object.keys(g.factions || {}).filter(id => id !== 'independent' && !humanControlsRealm(g, id));
      for (let i = 0; i < realms.length && launched < 2; i++) {
        const rid = realms[(i + g.turn) % realms.length];
        const f = g.factions[rid];
        if (!f || f.treasury < 140 || f.stability < 48) continue;
        const alreadyFighting = Object.values(g.conflict?.wars || {}).some(w => w.status === 'active' && [w.attacker, w.defender].includes(rid));
        if (alreadyFighting) continue;

        const myProvs = Object.values(g.provinces || {}).filter(p => p.owner === rid);
        if (!myProvs.length) continue;

        // Collect bordering non-allied neighbors
        const candSet = new Set();
        for (const p of myProvs) {
          for (const nid of (provinceMeta(world, p.id)?.neighbors || [])) {
            const owner = g.provinces?.[nid]?.owner;
            if (owner && owner !== 'independent' && owner !== rid && !humanControlsRealm(g, owner)) candSet.add(owner);
          }
        }

        for (const targetId of candSet) {
          if (['alliance', 'marriage'].includes(f.treaties?.[targetId])) continue;
          if (nonAggression(g, rid, targetId) || hasTruce(g, rid, targetId) || hasHostageBar(g, rid, targetId)) continue;
          if (activeWar(g, rid, targetId)) continue;

          const rel = num(f.relations?.[targetId]);
          const targetCrisis = Boolean(
            g.politics?.realms?.[targetId]?.claimantCrisis?.active ||
            (g.causalEconomy?.realms?.[targetId]?.fiscalStress || 0) >= 48 ||
            (ow.ae[targetId] || 0) >= 36 ||
            (g.factions[targetId]?.stability || 70) < 48 ||
            (rel <= -12 && activeWarsCount < 3)
          );
          if (!targetCrisis) continue;

          const cbs = availableCasusBelli(g, world, rid, targetId);
          const cb = cbs[0];
          if (cb && (f.prestige || 0) >= (cb.prestigeCost || 0)) {
            const res = declareCasusBelliWar(g, world, rid, targetId, cb.cb, cb.target);
            if (res.ok) {
              launched++;
              recordCausalEvent(g, {
                realmId: rid,
                category: 'war',
                title: `${f.name} Exploits Crisis in ${g.factions[targetId]?.name || targetId}`,
                narrative: ow.ae[targetId] >= 42
                  ? `Coalition alarm over ${g.factions[targetId]?.name || targetId}'s Aggressive Expansion (${Math.round(ow.ae[targetId])}) prompted ${f.name} to declare formal war.`
                  : `Internal weakness in ${g.factions[targetId]?.name || targetId} prompted ${f.name} to launch an opportunistic ${cb.cb.replaceAll('_', ' ')} campaign.`,
                consequence: `Frontier war declared (${cb.cb.replaceAll('_', ' ')})`,
                causeTags: ['coalition', 'fiscal', 'succession'],
                tags: ['war', 'opportunism']
              });
              break;
            }
          }
        }
      }
    }
  }

  return ow;
}
