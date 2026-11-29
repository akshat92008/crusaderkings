/**
 * Featured 8 Great Powers Asymmetric Flavor + Universal Sovereign Crown Decisions.
 * Gives each flagship 1450 power bespoke passive identity, opening crisis walkthrough,
 * and interactive Crown Decisions wired into Causal Economy, Power Blocs, and Chronicle.
 */
import { recordCausalEvent } from './causal-chronicle.js';
import { initCausalPolitics } from './causal-politics.js';
import { initCausalEconomy } from './causal-economy.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export const GREAT_POWER_PROFILES = {
  ottomans: {
    title: 'The Sublime Porte',
    doctrineTag: 'Janissary Corps & Imperial Artillery',
    crisisBrief: 'Constantinople stands besieged between your Rumelian and Anatolian heartlands. Balance the Janissary Corps against the provincial Timariot nobles as you forge a gunpowder empire.',
    passives: { taxMod: 1.08, tradeMod: 1.04, militaryLabel: '+15% Siege & Artillery Readiness' },
    decisions: [
      {
        id: 'ottoman_devshirme',
        name: 'Expand the Devshirme & Janissary Corps',
        cost: 180,
        cooldown: 36,
        summary: '+120 elite infantry at capital, +8 Military Bloc loyalty, +6 Prestige, −6 Noble loyalty.',
        apply(g, realmId, capProv) {
          addCapitalTroops(g, realmId, capProv, { infantry: 120 });
          shiftBloc(g, realmId, 'military', 6, 8);
          shiftBloc(g, realmId, 'nobles', -4, -6);
          g.factions[realmId].prestige = (g.factions[realmId].prestige || 0) + 6;
          return 'New Janissary ortas parade before the Porte, strengthening crown infantry over provincial beys.';
        }
      },
      {
        id: 'ottoman_great_bombard',
        name: 'Cast the Great Bombard of Adrianople',
        cost: 210,
        cooldown: 48,
        summary: '+10 Prestige, +6 Legitimacy, adopts Gunpowder Foundry momentum, +2.5% mint inflation.',
        apply(g, realmId) {
          g.factions[realmId].prestige = (g.factions[realmId].prestige || 0) + 10;
          g.factions[realmId].legitimacy = clamp((g.factions[realmId].legitimacy || 65) + 6, 0, 100);
          const ce = initCausalEconomy(g)?.realms?.[realmId];
          if (ce) ce.inflation = clamp(Number((ce.inflation + 0.025).toFixed(3)), 0, 0.75);
          const xr = g.crossroads?.realms?.[realmId];
          if (xr && !xr.adopted?.includes('gunpowder_foundry')) {
            xr.adopted = [...(xr.adopted || []), 'gunpowder_foundry'];
          }
          return 'Master founder Orban casts colossal bronze bombards, shaking fortress walls across the Balkans.';
        }
      }
    ]
  },
  vijayanagara: {
    title: 'Empire of Victory',
    doctrineTag: 'Nayankara Lords & Malabar Spice Emporia',
    crisisBrief: 'Rival Deccan sultanates press along the Krishna River while Malabar ports beckon Indian Ocean merchants. Balance Nayankara military estates with temple and guild prosperity.',
    passives: { taxMod: 1.05, tradeMod: 1.14, militaryLabel: '+15% Monsoon Trade & War Elephant Heritage' },
    decisions: [
      {
        id: 'vijaya_nayankara',
        name: 'Charter the Nayankara Military Estates',
        cost: 160,
        cooldown: 36,
        summary: '+90 cavalry & +60 infantry at capital, +8 Noble loyalty, +5 Prestige.',
        apply(g, realmId, capProv) {
          addCapitalTroops(g, realmId, capProv, { infantry: 60, cavalry: 90 });
          shiftBloc(g, realmId, 'nobles', 5, 8);
          g.factions[realmId].prestige = (g.factions[realmId].prestige || 0) + 5;
          return 'Nayaka captains muster armored horse and foot beneath the banners of Hampi.';
        }
      },
      {
        id: 'vijaya_spice_emporia',
        name: 'Open Malabar Spice & Horse Emporia',
        cost: 170,
        cooldown: 42,
        summary: '+10 Merchant loyalty, +6 Stability, permanent +6% spice trade prosperity.',
        apply(g, realmId) {
          shiftBloc(g, realmId, 'merchants', 6, 10);
          g.factions[realmId].stability = clamp((g.factions[realmId].stability || 70) + 6, 0, 100);
          const gp = initGreatPowerFlavor(g);
          gp.bonuses[realmId] = { ...(gp.bonuses[realmId] || {}), tradeMod: ((gp.bonuses[realmId]?.tradeMod || 1) * 1.06) };
          return 'Arabian warhorses and pepper cargoes flood Bhatkal and Honavar under royal customs charters.';
        }
      }
    ]
  },
  ming: {
    title: 'The Great Ming',
    doctrineTag: 'Mandate of Heaven & Grand Secretariat',
    crisisBrief: 'Following the Tumu Crisis along the northern steppe, the Forbidden City debates whether to fortify the frontier passes or reopen maritime expeditions across the Southern Seas.',
    passives: { taxMod: 1.1, tradeMod: 1.05, militaryLabel: '+12% Imperial Granary & Bureaucratic Yield' },
    decisions: [
      {
        id: 'ming_treasure_fleet',
        name: 'Dispatch a New Southern Treasure Fleet',
        cost: 240,
        cooldown: 48,
        summary: '+16 Prestige, +10 Merchant loyalty, permanent +8% maritime trade, −5 Noble loyalty.',
        apply(g, realmId) {
          g.factions[realmId].prestige = (g.factions[realmId].prestige || 0) + 16;
          shiftBloc(g, realmId, 'merchants', 7, 10);
          shiftBloc(g, realmId, 'nobles', -3, -5);
          const gp = initGreatPowerFlavor(g);
          gp.bonuses[realmId] = { ...(gp.bonuses[realmId] || {}), tradeMod: ((gp.bonuses[realmId]?.tradeMod || 1) * 1.08) };
          return 'Nine-masted baochuan junks sail from Nanjing, restoring tributary commerce across the Indies.';
        }
      },
      {
        id: 'ming_northern_wall',
        name: 'Fortify the Northern Frontier Passes',
        cost: 220,
        cooldown: 48,
        summary: '+1 Fort level on a key province, +8 Stability, +8 Military loyalty.',
        apply(g, realmId, capProv) {
          const target = Object.values(g.provinces || {}).find(p => p.owner === realmId && (p.buildings?.fort || 0) < 3) || capProv;
          if (target) target.buildings.fort = clamp((target.buildings.fort || 0) + 1, 0, 3);
          g.factions[realmId].stability = clamp((g.factions[realmId].stability || 70) + 8, 0, 100);
          shiftBloc(g, realmId, 'military', 4, 8);
          return 'Watchtowers and masonry garrisons rise across the northern passes to blunt steppe raids.';
        }
      }
    ]
  },
  france: {
    title: 'Crown of the Lilies',
    doctrineTag: "Compagnies d'Ordonnance & Royal Centralization",
    crisisBrief: 'The Hundred Years’ War nears its climax. Reclaim continental fiefs, forge Europe’s first permanent standing army, and curb autonomous royal dukes.',
    passives: { taxMod: 1.07, tradeMod: 1.04, militaryLabel: '+12% Gendarme Cavalry & Crown Authority' },
    decisions: [
      {
        id: 'france_ordonnance',
        name: "Expand the Compagnies d'Ordonnance",
        cost: 190,
        cooldown: 36,
        summary: '+80 cavalry & +80 infantry at capital, +8 Military loyalty, −5 Noble autonomy.',
        apply(g, realmId, capProv) {
          addCapitalTroops(g, realmId, capProv, { infantry: 80, cavalry: 80 });
          shiftBloc(g, realmId, 'military', 5, 8);
          shiftBloc(g, realmId, 'nobles', -5, -4);
          return 'Permanent salaried companies of armored gendarmes answer solely to the French Crown.';
        }
      },
      {
        id: 'france_pragmatic_sanction',
        name: 'Enforce the Pragmatic Sanction of Bourges',
        cost: 140,
        cooldown: 42,
        summary: '+10 Legitimacy, +6% royal tax yield, −7 Clergy loyalty.',
        apply(g, realmId) {
          g.factions[realmId].legitimacy = clamp((g.factions[realmId].legitimacy || 65) + 10, 0, 100);
          shiftBloc(g, realmId, 'clergy', -4, -7);
          const gp = initGreatPowerFlavor(g);
          gp.bonuses[realmId] = { ...(gp.bonuses[realmId] || {}), taxMod: ((gp.bonuses[realmId]?.taxMod || 1) * 1.06) };
          return 'Gallican royal courts assert fiscal sovereignty over church benefices across the realm.';
        }
      }
    ]
  },
  venice: {
    title: 'La Serenissima',
    doctrineTag: 'The Venetian Arsenal & Maritime Republic',
    crisisBrief: 'Your galley fleets link Alexandria, Constantinople, and the Adriatic. Defend the Stato da Màr from Ottoman expansion while keeping merchant patricians prosperous.',
    passives: { taxMod: 1.02, tradeMod: 1.22, militaryLabel: '+22% Maritime Trade & Arsenal Shipbuilding' },
    decisions: [
      {
        id: 'venice_arsenal',
        name: 'Double Output at the Venetian Arsenal',
        cost: 195,
        cooldown: 36,
        summary: '+10 Merchant loyalty, +8 Prestige, +80 infantry marine guard.',
        apply(g, realmId, capProv) {
          addCapitalTroops(g, realmId, capProv, { infantry: 80 });
          shiftBloc(g, realmId, 'merchants', 5, 10);
          g.factions[realmId].prestige = (g.factions[realmId].prestige || 0) + 8;
          return 'Assembly-line shipwrights launch fresh war galleys into the Lagoon in record time.';
        }
      },
      {
        id: 'venice_levant_convoy',
        name: 'Charter the Levantine Muda Convoy',
        cost: 120,
        cooldown: 30,
        summary: '+260g immediate net bullion profit, +6 Merchant loyalty, +4% trade yield.',
        apply(g, realmId) {
          g.factions[realmId].treasury += 260;
          shiftBloc(g, realmId, 'merchants', 4, 6);
          const gp = initGreatPowerFlavor(g);
          gp.bonuses[realmId] = { ...(gp.bonuses[realmId] || {}), tradeMod: ((gp.bonuses[realmId]?.tradeMod || 1) * 1.04) };
          return 'State-protected merchant convoys return from Beirut and Alexandria laden with silk and cloves.';
        }
      }
    ]
  },
  england: {
    title: 'The Plantagenet Crown',
    doctrineTag: 'Parliamentary Subsidies & Royal Longbowmen',
    crisisBrief: 'Continental defeats and dynastic faction strains press the Crown. Manage Parliament’s purse strings and marshal English yeomanry before civil war erupts.',
    passives: { taxMod: 1.06, tradeMod: 1.08, militaryLabel: '+16% Longbow Archery & Channel Defense' },
    decisions: [
      {
        id: 'england_parliament_subsidy',
        name: 'Summon Parliament for a Crown Subsidy',
        cost: 0,
        cooldown: 36,
        summary: '+260g emergency treasury, +6 Merchant & Peasant power, −5 Legitimacy.',
        apply(g, realmId) {
          g.factions[realmId].treasury += 260;
          g.factions[realmId].legitimacy = clamp((g.factions[realmId].legitimacy || 65) - 5, 0, 100);
          shiftBloc(g, realmId, 'merchants', 5, 4);
          shiftBloc(g, realmId, 'peasants', 4, 4);
          return 'The Commons grant a fifteenth-and-tenth subsidy in exchange for redress of grievances.';
        }
      },
      {
        id: 'england_yeoman_longbows',
        name: 'Commission Royal Yeomanry Longbowmen',
        cost: 165,
        cooldown: 36,
        summary: '+140 archers at capital, +8 Military loyalty, +5 Prestige.',
        apply(g, realmId, capProv) {
          addCapitalTroops(g, realmId, capProv, { archers: 140 });
          shiftBloc(g, realmId, 'military', 4, 8);
          g.factions[realmId].prestige = (g.factions[realmId].prestige || 0) + 5;
          return 'Shire arrays assemble seasoned yew-bowmen along the southern coast.';
        }
      }
    ]
  },
  mamluks: {
    title: 'Sultanate of Cairo',
    doctrineTag: 'Mamluk Furusiyya & Red Sea Chokepoint',
    crisisBrief: 'Cairo commands the wealthiest spice artery between the Indian Ocean and Europe. Keep the Burji Mamluk emirs loyal while guarding Syria from northern rivals.',
    passives: { taxMod: 1.04, tradeMod: 1.16, militaryLabel: '+16% Red Sea Spice Tariffs & Elite Cavalry' },
    decisions: [
      {
        id: 'mamluk_red_sea_tariff',
        name: 'Levy the Karimi Spice Monopolies',
        cost: 0,
        cooldown: 36,
        summary: '+240g treasury customs windfall, +5% trade tariff yield, −8 Merchant loyalty.',
        apply(g, realmId) {
          g.factions[realmId].treasury += 240;
          shiftBloc(g, realmId, 'merchants', -3, -8);
          const gp = initGreatPowerFlavor(g);
          gp.bonuses[realmId] = { ...(gp.bonuses[realmId] || {}), tradeMod: ((gp.bonuses[realmId]?.tradeMod || 1) * 1.05) };
          return 'Royal customs houses at Jeddah and Alexandria collect heavy bullion dues on eastern spices.';
        }
      },
      {
        id: 'mamluk_furusiyya',
        name: 'Sponsor Furusiyya Cavalry Academies',
        cost: 185,
        cooldown: 36,
        summary: '+110 elite cavalry at Cairo, +10 Military loyalty, +6 Prestige.',
        apply(g, realmId, capProv) {
          addCapitalTroops(g, realmId, capProv, { cavalry: 110 });
          shiftBloc(g, realmId, 'military', 5, 10);
          g.factions[realmId].prestige = (g.factions[realmId].prestige || 0) + 6;
          return 'Hippodrome drills sharpen lance and composite-bow horsemanship across the Cairo citadel.';
        }
      }
    ]
  },
  inca: {
    title: 'Tawantinsuyu',
    doctrineTag: "Qhapaq Ñan Highways & Mit'a Redistribution",
    crisisBrief: 'From Cusco, the Sapa Inca binds the Four Quarters through stone highways, mountain storehouses, and rotational labor. Expand imperial infrastructure across the Andes.',
    passives: { taxMod: 1.09, tradeMod: 1.02, militaryLabel: '+20% Andean Logistics & Imperial Storehouses' },
    decisions: [
      {
        id: 'inca_qhapaq_nan',
        name: 'Extend the Qhapaq Ñan Imperial Roads',
        cost: 155,
        cooldown: 36,
        summary: '+1 Development in up to 3 provinces, +8 Stability, +8 Peasant loyalty.',
        apply(g, realmId) {
          const owned = Object.values(g.provinces || {}).filter(p => p.owner === realmId).slice(0, 3);
          for (const p of owned) p.development = clamp((p.development || 1) + 1, 1, 20);
          g.factions[realmId].stability = clamp((g.factions[realmId].stability || 70) + 8, 0, 100);
          shiftBloc(g, realmId, 'peasants', 4, 8);
          return 'Chasqui runners speed across newly paved suspension bridges linking highland storehouses.';
        }
      },
      {
        id: 'inca_mita_levy',
        name: "Convene the Imperial Mit'a Labor Levy",
        cost: 0,
        cooldown: 30,
        summary: '+400 royal food stores, +110 infantry, +5 Legitimacy, −6 Peasant loyalty.',
        apply(g, realmId, capProv) {
          g.factions[realmId].food = clamp((g.factions[realmId].food || 0) + 400, -1000, 50000);
          addCapitalTroops(g, realmId, capProv, { infantry: 110 });
          g.factions[realmId].legitimacy = clamp((g.factions[realmId].legitimacy || 65) + 5, 0, 100);
          shiftBloc(g, realmId, 'peasants', -2, -6);
          return 'Qullqa granaries brim with dried maize and chuño as rotational contingents answer Cusco.';
        }
      }
    ]
  },
  ashikaga: {
    title: 'Muromachi Bakufu',
    doctrineTag: 'Shugo Daimyo Balance & Kangō Tally Trade',
    crisisBrief: 'Rival shugo lords vie for influence in Kyoto while lucrative tally ships link Hakata and Sakai to Ming China. Hold the shogunate together before the provinces descend into civil war.',
    passives: { taxMod: 1.04, tradeMod: 1.12, militaryLabel: '+15% Samurai Retinue & Tally Trade Charters' },
    decisions: [
      {
        id: 'ashikaga_kango_trade',
        name: 'License the Kangō Tally Ships',
        cost: 110,
        cooldown: 36,
        summary: '+250g silver & silk profit, +9 Merchant approval, +6% maritime trade.',
        apply(g, realmId) {
          g.factions[realmId].treasury += 250;
          shiftBloc(g, realmId, 'merchants', 5, 9);
          const gp = initGreatPowerFlavor(g);
          gp.bonuses[realmId] = { ...(gp.bonuses[realmId] || {}), tradeMod: ((gp.bonuses[realmId]?.tradeMod || 1) * 1.06) };
          return 'Official tally-bearing ships sail from Sakai to Ningbo, filling Kyoto coffers with copper coin and silk.';
        }
      },
      {
        id: 'ashikaga_hokoshu_guard',
        name: 'Expand the Shogunal Hōkōshū Guard',
        cost: 175,
        cooldown: 36,
        summary: '+100 elite infantry & +40 cavalry at Kyoto, +8 Military approval, +6 Legitimacy.',
        apply(g, realmId, capProv) {
          addCapitalTroops(g, realmId, capProv, { infantry: 100, cavalry: 40 });
          shiftBloc(g, realmId, 'military', 5, 8);
          g.factions[realmId].legitimacy = clamp((g.factions[realmId].legitimacy || 65) + 6, 0, 100);
          return 'Direct shogunal retainers assemble beneath the two-bar standard in Kyoto to check ambitious shugo houses.';
        }
      }
    ]
  },
  castile: {
    title: 'Crown of Castile',
    doctrineTag: 'Santa Hermandad & Iberian Caravel Enterprise',
    crisisBrief: 'Castilian grandees test royal authority while the southern frontier of Granada and the Atlantic sealanes offer unrivaled glory. Curb rebellious magnates and finance maritime discovery.',
    passives: { taxMod: 1.06, tradeMod: 1.1, militaryLabel: '+14% Tercios-in-Waiting & Atlantic Trade' },
    decisions: [
      {
        id: 'castile_hermandad',
        name: 'Charter the Santa Hermandad',
        cost: 150,
        cooldown: 36,
        summary: '+10 Stability, +80 infantry & +40 archers, +7 Guild approval, −5 Nobility influence.',
        apply(g, realmId, capProv) {
          addCapitalTroops(g, realmId, capProv, { infantry: 80, archers: 40 });
          g.factions[realmId].stability = clamp((g.factions[realmId].stability || 70) + 10, 0, 100);
          shiftBloc(g, realmId, 'guilds', 4, 7);
          shiftBloc(g, realmId, 'nobility', -5, -4);
          return 'Municipal brotherhoods patrol Castilian highways under royal writ, imposing peace on defiant magnates.';
        }
      },
      {
        id: 'castile_seville_consulado',
        name: 'Establish the Seville Maritime Consulado',
        cost: 160,
        cooldown: 42,
        summary: '+8 Prestige, +9 Merchant approval, permanent +7% trade yield.',
        apply(g, realmId) {
          g.factions[realmId].prestige = (g.factions[realmId].prestige || 0) + 8;
          shiftBloc(g, realmId, 'merchants', 6, 9);
          const gp = initGreatPowerFlavor(g);
          gp.bonuses[realmId] = { ...(gp.bonuses[realmId] || {}), tradeMod: ((gp.bonuses[realmId]?.tradeMod || 1) * 1.07) };
          return 'Andalusian caravels and wool convoys clear the Guadalquivir under a unified Castilian maritime guild.';
        }
      }
    ]
  }
};

const UNIVERSAL_PROFILE = {
  title: 'Sovereign Charter',
  doctrineTag: 'Crown Administration & Frontier Defense',
  crisisBrief: 'Consolidate your heartland provinces, cultivate loyal estates, and invest in royal markets and frontier forts before rivals test your borders.',
  passives: { taxMod: 1.03, tradeMod: 1.03, militaryLabel: 'Balanced Sovereign Charter' },
  decisions: [
    {
      id: 'universal_cadastre',
      name: 'Conduct a Royal Land Cadastre',
      cost: 140,
      cooldown: 42,
      summary: '+5% crown tax yield, +5 Legitimacy, −4 Noble loyalty.',
      apply(g, realmId) {
        g.factions[realmId].legitimacy = clamp((g.factions[realmId].legitimacy || 65) + 5, 0, 100);
        shiftBloc(g, realmId, 'nobles', -3, -4);
        const gp = initGreatPowerFlavor(g);
        gp.bonuses[realmId] = { ...(gp.bonuses[realmId] || {}), taxMod: ((gp.bonuses[realmId]?.taxMod || 1) * 1.05) };
        return 'Royal surveyors assess hidden estates, expanding direct crown revenue.';
      }
    },
    {
      id: 'universal_frontier_muster',
      name: 'Issue a Frontier Garrison Charter',
      cost: 150,
      cooldown: 36,
      summary: '+90 infantry & +40 archers at capital, +6 Military loyalty.',
      apply(g, realmId, capProv) {
        addCapitalTroops(g, realmId, capProv, { infantry: 90, archers: 40 });
        shiftBloc(g, realmId, 'military', 4, 6);
        return 'Border castellans muster fresh companies to hold the realm’s marches.';
      }
    }
  ]
};

function addCapitalTroops(g, realmId, capProv, add) {
  const pid = capProv?.id || Object.values(g.provinces || {}).find(p => p.owner === realmId)?.id;
  if (!pid) return;
  let army = Object.values(g.armies || {}).find(a => a.owner === realmId && a.province === pid && !a.contingent);
  if (!army) {
    army = {
      id: 'a' + (g.nextId++),
      owner: realmId,
      province: pid,
      infantry: 0,
      archers: 0,
      cavalry: 0,
      experience: 0.12,
      morale: 82,
      commander: `Captain of ${g.factions[realmId]?.name || realmId}`
    };
    g.armies[army.id] = army;
  }
  army.infantry = (army.infantry || 0) + (add.infantry || 0);
  army.archers = (army.archers || 0) + (add.archers || 0);
  army.cavalry = (army.cavalry || 0) + (add.cavalry || 0);
  army.morale = clamp((army.morale || 78) + 4, 10, 100);
}

function shiftBloc(g, realmId, blocId, influenceDelta = 0, approvalDelta = 0) {
  const cp = initCausalPolitics(g)?.realms?.[realmId];
  if (!cp?.blocs) return;
  const resolved = blocId === 'nobles' ? 'nobility' : blocId === 'peasants' ? 'guilds' : blocId;
  const b = cp.blocs[resolved];
  if (!b) return;
  b.influence = clamp((b.influence ?? 20) + influenceDelta, 5, 65);
  b.approval = clamp((b.approval ?? 0) + approvalDelta, -100, 100);
}

export function initGreatPowerFlavor(g) {
  if (!g || typeof g !== 'object') return null;
  const gp = (g.greatPowers ??= {
    version: 1,
    enacted: {},
    bonuses: {}
  });
  gp.enacted ??= {};
  gp.bonuses ??= {};
  return gp;
}

export function getGreatPowerProfile(realmId) {
  return GREAT_POWER_PROFILES[realmId] || UNIVERSAL_PROFILE;
}

export function greatPowerModifiers(g, realmId) {
  const prof = getGreatPowerProfile(realmId);
  const dyn = g?.greatPowers?.bonuses?.[realmId] || {};
  return {
    taxMod: Number((prof.passives.taxMod * (dyn.taxMod || 1)).toFixed(3)),
    tradeMod: Number((prof.passives.tradeMod * (dyn.tradeMod || 1)).toFixed(3))
  };
}

export function enactGreatPowerDecision(g, realmId, decisionId) {
  const gp = initGreatPowerFlavor(g);
  const f = g?.factions?.[realmId];
  if (!gp || !f) return { ok: false, msg: 'Realm unavailable.' };
  const prof = getGreatPowerProfile(realmId);
  const dec = prof.decisions.find(d => d.id === decisionId);
  if (!dec) return { ok: false, msg: 'Unknown crown decision.' };

  const key = `${realmId}:${decisionId}`;
  const lastTurn = gp.enacted[key];
  if (Number.isFinite(lastTurn) && (g.turn - lastTurn) < dec.cooldown) {
    const wait = dec.cooldown - (g.turn - lastTurn);
    return { ok: false, msg: `${dec.name} available again in ${wait} months.` };
  }
  if (f.treasury < dec.cost) {
    return { ok: false, msg: `Need ${dec.cost} gold to enact ${dec.name}.` };
  }

  f.treasury -= dec.cost;
  const capProv = Object.values(g.provinces || {}).find(p => p.owner === realmId);
  const effectText = dec.apply(g, realmId, capProv);
  gp.enacted[key] = g.turn || 0;

  recordCausalEvent(g, {
    realmId,
    category: 'politics',
    title: `${prof.title}: ${dec.name}`,
    narrative: effectText,
    consequence: `Signature crown decree enacted (${dec.cost}g)`,
    causeTags: ['fiscal', 'politics', 'war'],
    tags: ['crown_decision', 'politics']
  });

  return { ok: true, msg: `${dec.name}: ${effectText}` };
}

export function renderGreatPowerFlavorPanel(g, esc = s => String(s ?? '')) {
  const realmId = g?.player;
  const f = g?.factions?.[realmId];
  if (!f) return '';
  const gp = initGreatPowerFlavor(g);
  const prof = getGreatPowerProfile(realmId);
  const mods = greatPowerModifiers(g, realmId);
  const ae = Math.round(g.operationalWar?.ae?.[realmId] || 0);
  const coal = g.operationalWar?.coalitions?.[realmId];

  const decisionCards = prof.decisions.map(dec => {
    const key = `${realmId}:${dec.id}`;
    const last = gp.enacted[key];
    const onCd = Number.isFinite(last) && ((g.turn || 0) - last) < dec.cooldown;
    const wait = onCd ? dec.cooldown - ((g.turn || 0) - last) : 0;
    const cantAfford = f.treasury < dec.cost;
    const label = onCd
      ? `Enacted (ready in ${wait} mo)`
      : `Enact · ${dec.cost > 0 ? dec.cost + 'g' : 'No gold cost'}`;
    return `<div class="gp-decision-card">
      <div class="gs-bloc-head"><strong>${esc(dec.name)}</strong><em>${dec.cost > 0 ? dec.cost + 'g' : 'Charter'}</em></div>
      <p class="smallnote">${esc(dec.summary)}</p>
      <div class="gs-btn-row"><button type="button" class="rowbtn" data-action="great-power-decision" data-id="${esc(dec.id)}" ${(onCd || cantAfford) ? 'disabled' : ''}>${esc(label)}</button></div>
    </div>`;
  }).join('');

  return `<section class="gs-panel gp-flavor-panel" aria-label="Great Power Identity">
    <div class="gs-header">
      <div><h3>♛ ${esc(prof.title)}</h3><p class="smallnote">${esc(prof.doctrineTag)}</p></div>
      <span class="gs-badge ${coal ? 'gs-danger' : ae >= 30 ? 'gs-warn' : 'gs-good'}">${coal ? `Coalition (${coal.members.length})` : `AE ${ae}`}</span>
    </div>
    <p class="smallnote">${esc(prof.crisisBrief)}</p>
    <div class="gp-passive-chips">
      <span class="gs-badge">Tax ${Math.round((mods.taxMod - 1) * 100) >= 0 ? '+' : ''}${Math.round((mods.taxMod - 1) * 100)}%</span>
      <span class="gs-badge">Trade ${Math.round((mods.tradeMod - 1) * 100) >= 0 ? '+' : ''}${Math.round((mods.tradeMod - 1) * 100)}%</span>
      <span class="gs-badge">${esc(prof.passives.militaryLabel)}</span>
    </div>
    <h4 class="gs-subhead">Signature Crown Decisions</h4>
    ${decisionCards}
  </section>`;
}
