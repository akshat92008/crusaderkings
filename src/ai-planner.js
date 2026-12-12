import {humanControlsRealm} from './player-career.js';
import {controller} from './campaign-war.js';
import {invasionReserved} from './invasion-reservations.js';
import {embarked} from './naval-systems.js';
import {syncRegiments} from './military-systems.js';
import {enactRealmPolicy} from './simulation.js';
import {groupBy} from './group-by.js';
/**
 * Reign 1450 — Unified Strategic AI Goal Planner & Shared Consequence Forecast API.
 * Both AI and Player UI query forecastActionConsequences() so decisions evaluate
 * Economy + Politics + Dynasty + Diplomacy + Military together before acting.
 * Deterministic (zero Math.random), serializable.
 */
import { causalEconomyModifiers, fiscalCrisisAction } from './causal-economy.js';
import { causalPoliticsModifiers } from './causal-politics.js';
import { realmCredibility } from './treaty-negotiation.js';
import { personalityProfile } from './strategic-ai.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = n => (Number.isFinite(n) ? n : 0);

/**
 * Shared Consequence Forecast API consumed by BOTH the Unified AI Planner
 * and the Player Explainability UI.
 */
export function forecastActionConsequences(g, world, realmId, action) {
  const f = g?.factions?.[realmId];
  if (!f || !action) return { ok: false, risks: [], benefits: [], warnings: [], score: 0, rationale: 'No active realm.' };

  const ce = g.causalEconomy?.realms?.[realmId];
  const cp = g.causalPolitics?.realms?.[realmId];
  const econMod = causalEconomyModifiers(g, realmId);
  const risks = [];
  const benefits = [];
  const warnings = [];
  let score = 0;

  if (action.type === 'declare_war') {
    const target = g.factions?.[action.target];
    if (!target) return { ok: false, risks: ['Invalid target'], benefits: [], warnings: [], score: -100, rationale: 'Invalid target.' };

    // 1. Economic & harvest feasibility
    const grainShortage = num(ce?.shortages?.grain);
    const weaponShortage = num(ce?.shortages?.weapons);
    if (grainShortage > 0.15 || f.food < 40) {
      risks.push(`Grain shortage (${Math.round(grainShortage * 100)}%) & food price ${econMod.foodPriceIndex.toFixed(2)}× will inflate campaign supply costs`);
      score -= 28;
    }
    if (weaponShortage > 0.2) {
      risks.push(`Weapon shortage (${Math.round(weaponShortage * 100)}%) lowers combat readiness by −${Math.round(econMod.readinessPenalty * 100)}%`);
      score -= 18;
    }
    if (f.treasury < 160 || (ce?.debt || 0) > 250) {
      risks.push(`Fragile treasury (${f.treasury}g, debt ${ce?.debt || 0}g) risks fiscal crisis during mobilisation`);
      score -= 30;
    }

    // 2. Political power bloc consequences
    const merchants = cp?.blocs?.merchants;
    const nobility = cp?.blocs?.nobility;
    if (merchants && merchants.approval < -10) {
      risks.push(`Merchant Syndicates are already displeased (${Math.round(merchants.approval)}) and trade disruption will worsen unrest`);
      score -= 16;
    }
    if (nobility && nobility.influence >= 40) {
      warnings.push(`Raising feudal levies will further empower Landed Nobility (already ${Math.round(nobility.influence)}% influence)`);
      score -= 8;
    }

    // 3. Dynastic & succession vulnerability
    const pol = g.politics?.realms?.[realmId];
    const ruler = pol?.ruler ? g.politics?.people?.[pol.ruler] : null;
    if ((f.legitimacy || 60) < 52 || pol?.claimantCrisis?.active || (ruler && ruler.age >= 58)) {
      risks.push('Contested succession or aging ruler makes war politically hazardous');
      score -= 20;
    }

    // 4. Diplomatic network of target
    const targetAllies = Object.entries(target.treaties || {}).filter(([, t]) => ['alliance', 'marriage'].includes(t)).map(([id]) => id);
    if (targetAllies.length > 0) {
      risks.push(`${target.name} holds ${targetAllies.length} marriage/alliance partner(s) who may intervene`);
      score -= targetAllies.length * 14;
    }

    // 5. Force comparison
    const ownTroops = Object.values(g.armies || {}).filter(a => a.owner === realmId).reduce((s, a) => s + num(a.infantry) + num(a.archers) + num(a.cavalry), 0);
    const enemyTroops = Object.values(g.armies || {}).filter(a => a.owner === action.target).reduce((s, a) => s + num(a.infantry) + num(a.archers) + num(a.cavalry), 0);
    const ratio = ownTroops / Math.max(60, enemyTroops);
    if (ratio >= 1.35) {
      benefits.push(`Favorable field force ratio (${ratio.toFixed(2)}× against ${target.name})`);
      score += Math.min(35, Math.round((ratio - 1) * 30));
    } else if (ratio < 0.95) {
      risks.push(`Unfavorable force balance (${ratio.toFixed(2)}× vs ${target.name})`);
      score -= 26;
    }

    const rationale = score >= 0
      ? `Campaign against ${target.name} is strategically viable (score ${score}): ${benefits[0] || 'manageable risk profile'}.`
      : `War against ${target.name} is inadvisable (score ${score}): ${risks.slice(0, 3).join('; ')}.`;
    return { ok: score >= 0, score, risks, benefits, warnings, rationale };
  }

  if (action.type === 'set_policy') {
    const { key, value } = action;
    if (key === 'tax' && value === 2) {
      benefits.push('Raises monthly tax receipts by ~50%');
      risks.push('Reduces household welfare, raises unrest (+2/mo), and angers Guilds (−14), Merchants (−12), Nobility (−10)');
      score = (f.treasury < 100 ? 15 : -10);
    } else if (key === 'levy' && value === 2) {
      benefits.push('Expands troop muster capacity and empowers Military Households (+10)');
      risks.push('Removes provincial workforce, angers Landed Nobility (−14) & Guilds (−8), raises unrest');
      score = -8;
    } else {
      benefits.push('Balances estate expectations and lowers domestic unrest');
      score = 10;
    }
    return { ok: true, score, risks, benefits, warnings, rationale: [...benefits, ...risks].join(' · ') };
  }

  if (action.type === 'fiscal_action') {
    if (action.fiscalType === 'merchant_loan') {
      benefits.push('Immediate treasury liquidity to prevent army desertion and stability collapse');
      risks.push('Adds guild debt with monthly interest and increases Merchant Syndicate political leverage');
    } else if (action.fiscalType === 'emergency_tax') {
      benefits.push('Immediate gold without long-term debt');
      risks.push('+9 unrest across all districts, −5 stability, angers Guilds & Merchants');
    } else if (action.fiscalType === 'debase_coin') {
      benefits.push('Immediate coinage liquidity');
      risks.push('+14% market price inflation across all 8 strategic goods and −6 legitimacy');
    } else if (action.fiscalType === 'grant_noble_privilege') {
      benefits.push('Immediate gold and +3 stability from aristocratic support');
      risks.push('Grants permanent Noble Tax Exemption Charter (−8% tax base, +12% noble power)');
    }
    return { ok: true, score: 5, risks, benefits, warnings, rationale: `${benefits[0] || ''} Trade-off: ${risks[0] || ''}` };
  }

  return { ok: true, score: 0, risks, benefits, warnings, rationale: 'Standard state action.' };
}

export function initAiPlanner(g) {
  if (!g || typeof g !== 'object') return null;
  const ap = (g.aiPlanner ??= {
    version: 1,
    lastTick: -1,
    plans: {}
  });
  ap.plans ??= {};
  return ap;
}

/**
 * Compute unified multi-system strategic goal and resource budget for a realm.
 */
export function planRealmStrategy(g, world, realmId) {
  const ap = initAiPlanner(g);
  const f = g.factions?.[realmId];
  if (!ap || !f || realmId === 'independent') return null;

  const ce = g.causalEconomy?.realms?.[realmId];
  const cp = g.causalPolitics?.realms?.[realmId];
  const prof = personalityProfile(g, realmId);
  const pol = g.politics?.realms?.[realmId];
  const activeWars = Object.values(g.conflict?.wars || {}).filter(w => w.status === 'active' && [w.attacker, w.defender].includes(realmId));

  let goal = 'consolidate_economy';
  let budget = { warChest: 0.25, capital: 0.35, diplomacy: 0.2, debtRelief: 0.2 };
  let rationale = 'Balanced internal development and trade expansion.';

  if (f.treasury < 0 || (ce?.fiscalStress || 0) >= 50 || (ce?.debt || 0) >= 350) {
    goal = 'fiscal_recovery';
    budget = { warChest: 0.1, capital: 0.15, diplomacy: 0.15, debtRelief: 0.6 };
    rationale = `Fiscal stress (${ce?.fiscalStress || 0}/100, treasury ${f.treasury}g, debt ${ce?.debt || 0}g) demands recovery before foreign wars.`;
  } else if ((f.legitimacy || 60) < 50 || pol?.claimantCrisis?.active || (cp?.rebellionRisk || 0) >= 48) {
    goal = 'secure_succession';
    budget = { warChest: 0.2, capital: 0.2, diplomacy: 0.35, debtRelief: 0.25 };
    rationale = `Domestic instability (legitimacy ${Math.round(f.legitimacy)}%, rebellion risk ${cp?.rebellionRisk || 0}%) prioritizes crown legitimacy and estate peace.`;
  } else if (activeWars.length > 0) {
    goal = 'prosecute_war';
    budget = { warChest: 0.65, capital: 0.1, diplomacy: 0.15, debtRelief: 0.1 };
    rationale = `Active war effort allocates 65% of resources to logistics and readiness.`;
  } else if (cp?.dominantBloc === 'merchants' || prof.id === 'diplomatic' || prof.id === 'steward') {
    goal = 'mercantile_expansion';
    budget = { warChest: 0.15, capital: 0.45, diplomacy: 0.3, debtRelief: 0.1 };
    rationale = `Merchant influence and stewardship focus prioritize markets, trade pacts, and capital commerce.`;
  } else if (['martial', 'ambitious', 'zealous'].includes(prof.id) && f.treasury >= 240 && (ce?.shortages?.grain || 0) < 0.2) {
    goal = 'opportunistic_conquest';
    budget = { warChest: 0.55, capital: 0.2, diplomacy: 0.15, debtRelief: 0.1 };
    rationale = `Strong reserves and harvest stability support border expansion against vulnerable neighbors.`;
  } else if (realmCredibility(g, realmId) < 55 || (g.diplomacy?.threat?.[realmId] || 0) >= 35) {
    goal = 'defensive_coalition';
    budget = { warChest: 0.35, capital: 0.25, diplomacy: 0.3, debtRelief: 0.1 };
    rationale = `Elevated diplomatic threat drives defensive alliances and fortification.`;
  }

  const plan = {
    realmId,
    turn: g.turn || 0,
    goal,
    personality: prof.id,
    budget,
    allowOffensiveWar: goal === 'opportunistic_conquest' || (goal === 'consolidate_economy' && f.treasury >= 360 && (ce?.shortages?.grain || 0) < 0.15 && (cp?.rebellionRisk || 0) < 35),
    rationale
  };
  ap.plans[realmId] = plan;
  return plan;
}

/**
 * Evaluate whether an AI realm should launch a war using unified multi-system forecast.
 */
export function aiUnifiedWarApproval(g, world, attackerId, defenderId) {
  const plan = planRealmStrategy(g, world, attackerId);
  if (!plan || !plan.allowOffensiveWar) {
    return { approved: false, score: -40, reason: plan?.rationale || 'Realm posture forbids offensive war.' };
  }
  const forecast = forecastActionConsequences(g, world, attackerId, { type: 'declare_war', target: defenderId });
  return {
    approved: forecast.ok && forecast.score >= 5,
    score: forecast.score,
    reason: forecast.rationale,
    risks: forecast.risks,
    benefits: forecast.benefits
  };
}

export function tickUnifiedAiPlanner(g, world, fiscal = null) {
  const ap = initAiPlanner(g);
  if (!ap || ap.lastTick === g.turn) return ap;
  ap.lastTick = g.turn;

  if (g.turn % 6 !== 0) return ap;
  const provincesByOwner=groupBy(Object.values(g.provinces||{}),p=>p.owner);

  const armiesByOwner = groupBy(Object.values(g.armies || {}), army=>army.owner);
  const atWar = new Set(Object.values(g.conflict?.wars || {}).filter(w=>w.status==='active')
    .flatMap(w=>[w.attacker,w.defender,...(w.allies?.attacker||[]),...(w.allies?.defender||[])]));
  const troopTypes = ['infantry','archers','cavalry'];
  const strength = army=>troopTypes.reduce((total,type)=>total+num(army[type]),0);

  for (const [rid, f] of Object.entries(g.factions || {})) {
    if (!f || rid === 'independent' || humanControlsRealm(g,rid)) continue;
    const owned = provincesByOwner.get(rid)||[];
    if (!owned.length) continue;

    const plan = planRealmStrategy(g, world, rid);
    const ce = g.causalEconomy?.realms?.[rid];

    // Keep a field reserve and never reduce troops committed to a campaign.
    const flow = fiscal?.get(rid)?.balance ?? 0;
    const strain = flow < 0 && f.treasury + flow * 9 < 120;
    const cashFloor = Math.max(g.strategy?.plans?.[rid]?.readiness?.reserve ?? 0, 240 + Math.max(0, -flow * 9));
    const native = (armiesByOwner.get(rid) || []).filter(a=>!a.contingent);
    const controlled = owned.filter(p=>controller(g,p.id)===rid);
    if (!controlled.length) continue;
    const profile = plan.personality;
    const fieldReserve = Math.min(360, 100 + controlled.length * 15 + (profile==='cautious'?30:0));
    const fieldArmies = native.filter(a=>!embarked(g,a.id) && controller(g,a.province)===rid);
    if (strain && !atWar.has(rid)) {
      let capacity = Math.max(0,fieldArmies.reduce((total,army)=>total+strength(army),0)-fieldReserve);
      let reductions = Math.ceil(-flow / .08);
      fieldArmies.sort((a,b)=>strength(b)-strength(a)||a.id.localeCompare(b.id));
      for (const army of fieldArmies) {
        if (invasionReserved(g,army.id)) continue;
        const total = strength(army);
        const released = Math.min(capacity,reductions,Math.floor(total*.25),Math.max(0,total-35));
        if (!released) continue;
        let remaining = released;
        for (const type of troopTypes) {
          const cut = Math.floor(released * num(army[type]) / total);
          army[type] -= cut;
          remaining -= cut;
        }
        for (const type of troopTypes) {
          const cut = Math.min(remaining,army[type]);
          army[type] -= cut;
          remaining -= cut;
        }
        syncRegiments(g,army);
        capacity -= released;
        reductions -= released;
        if (!reductions || !capacity) break;
      }
    }

    // Bridge existing obligations with the same loans and concessions
    // available to the player. Leave the recovery of disarmed courts to mustering.
    if ((plan.goal==='fiscal_recovery'||strain) && f.treasury<0 && native.some(army=>strength(army)>0)) {
      if ((ce?.debt||0)<600) fiscalCrisisAction(g,rid,'merchant_loan');
      else fiscalCrisisAction(g,rid,'grant_noble_privilege');
    }

    // 2. Policy tuning based on unified political/economic state
    if (f.policies) {
      const avgUnrest = owned.reduce((s, p) => s + num(p.unrest), 0) / owned.length;
      const strategy = g.strategy?.plans?.[rid];
      const ease = f.policies.tax === 2 && (avgUnrest >= 55 || (f.treasury > 900 && avgUnrest > 25));
      const raise = strain && avgUnrest < 30 && f.stability >= 50 && f.policies.tax < 2;
      if ((ease || raise) && f.treasury >= 180 && (strategy?.lastPolicyTurn ?? -24) <= g.turn - 12) {
        if (enactRealmPolicy(g,rid,'tax',ease ? 1 : 2).ok && strategy) strategy.lastPolicyTurn=g.turn;
      }
    }

    // 3. Repay debt when healthy
    if ((ce?.debt || 0) > 0 && f.treasury >= cashFloor + 240) {
      fiscalCrisisAction(g, rid, 'repay_debt');
    }
  }

  return ap;
}
