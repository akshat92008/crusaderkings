// Reign 1450 — Master Bespoke Narrative Event & Character Drama Catalog
// 56 three-act branching court sagas + 152 systemic, era, tour, feud & regional dilemmas = 335 handcrafted scenes.
// Every choice carries CK3-grade moral/personality axes, trait-unlocked signature paths, real cast consequences,
// permanent Dynasty Scars, memory tags for sovereign epithet forging, and Old World-style delayed echoes.

import { EXPANSION_MULTI_ACT_SCENES, EXPANSION_REACTIVE_SCENES } from './narrative-drama-expansion.js';
import { LONG_CAMPAIGN_MULTI_ACT_SCENES, LONG_CAMPAIGN_REACTIVE_SCENES } from './narrative-long-campaign.js';

const opt = (id, label, flavor, opts = {}) => ({
  id,
  label,
  flavor,
  cost: opts.cost || 0,
  axes: opts.axes || [],
  effects: opts.effects || {},
  opinion: opts.opinion || 0,
  rivalOpinion: opts.rivalOpinion || 0,
  bond: opts.bond || null,          // 'sworn_ally' | 'blood_nemesis'
  grievance: opts.grievance || null, // { target: 'actor'|'rival', reason, severity }
  traitGain: opts.traitGain || null,
  hook: opts.hook || false,
  tyranny: opts.tyranny || 0,
  devotion: opts.devotion || 0,
  requiresTrait: opts.requiresTrait || null,
  requiresSkill: opts.requiresSkill || null, // { skill: 'intrigue', min: 4 }
  memoryTag: opts.memoryTag || null,
  memoryText: opts.memoryText || null,
  echo: opts.echo || null,          // { delay, title, text, kind, effects, opinion, bond, grievance }
  next: opts.next || null
});

const scene = (id, arcId, act, totalActs, category, trigger, imgKey, castMode, title, body, choices) => ({
  id, arcId, act, totalActs, category, trigger, imgKey, castMode, title, body, choices
});

// ============================================================================
// PART I: 24 THREE-ACT BRANCHING COURT SAGAS (72 HANDCRAFTED SCENES)
// ============================================================================

const BASE_MULTI_ACT_SCENES = [
  // --------------------------------------------------------------------------
  // SAGA 1: THE CORONATION RECKONING (Opening Reign Identity Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_coronation_1', 'coronation_reckoning', 1, 3, 'Crown & Legacy', 'opening_reign', 'royal', 'magnate',
    'The Weight of the First Seal',
    'Torchlight pools across the throne hall of {realm}. Before the wax on your first charter has cooled, {actor} of {actorHouse} steps past the halberdiers holding an ancient roll of baronial exemptions. "Every sovereign of {year} begins with a choice, {ruler}," {actor} says so the entire court can hear. "Will you rule by parchment, by coin, or by the edge of the blade?"',
    [
      opt('charter_oath', 'Swear to Uphold the Ancient Charters', 'Place your palm upon the law-book and bind the Crown to visible justice.', {
        axes: ['just', 'honest', 'humble'],
        effects: { legitimacy: 8, stability: 5 },
        opinion: 16,
        memoryTag: 'lawgiver',
        memoryText: 'Swore the Coronation Charter before {actor} in {year}',
        next: 'nd_coronation_2_charter'
      }),
      opt('blade_warning', 'Strike the Roll Aside With Your Gauntlet', 'Let every house in {realm} learn on day one where the sword rests.', {
        axes: ['wrathful', 'proud', 'brave', 'cruel'],
        effects: { prestige: 12, stability: -4 },
        opinion: -18,
        tyranny: 4,
        grievance: { target: 'actor', reason: 'humiliated before the coronation court', severity: 28 },
        memoryTag: 'iron',
        memoryText: 'Defied the baronial charters at the coronation of {year}',
        next: 'nd_coronation_2_iron'
      }),
      opt('private_bargain', 'Summon {actor} Behind the Tapestry After Dusk', 'A throne is secured with quiet patronage, not noisy speeches.', {
        cost: 65,
        axes: ['deceitful', 'cautious', 'ambitious'],
        effects: { legitimacy: 4, prestige: 4 },
        opinion: 12,
        hook: true,
        memoryTag: 'cunning',
        memoryText: 'Bought {actor}\'s quiet compliance at the dawn of the reign',
        next: 'nd_coronation_2_charter'
      }),
      opt('sig_just_audit', 'Audit {actorHouse}\'s Own Unpaid Feudal Dues on the Spot', 'Turn their parchment weapon straight back at their own ledger.', {
        requiresTrait: ['just', 'diligent', 'scholar-king'],
        axes: ['just', 'diligent'],
        effects: { gold: 90, legitimacy: 10, prestige: 8 },
        opinion: -6,
        memoryTag: 'lawgiver',
        memoryText: 'Outmaneuvered {actor} with the Crown\'s own law rolls',
        next: 'nd_coronation_2_charter'
      })
    ]
  ),
  scene(
    'nd_coronation_2_charter', 'coronation_reckoning', 2, 3, 'Crown & Legacy', 'followup', 'dispatch', 'magnate',
    'The First Test of the Seal',
    'Scarcely a season after you chose "{priorChoice}", a border bailiff arrives mud-streaked from {province}. Armed retainers wearing the livery of {actorHouse} have seized a royal toll-bridge, claiming it falls under the very liberties debated at your accession. The council watches closely to see if your word is steel or wax.',
    [
      opt('ride_personally', 'Ride to {province} at the Head of the Guard', 'Let the realm witness a sovereign who enforces law in person.', {
        cost: 50,
        axes: ['brave', 'just', 'diligent'],
        effects: { prestige: 10, legitimacy: 8 },
        opinion: -8,
        memoryTag: 'valor',
        memoryText: 'Rode personally to reclaim the royal bridge at {province}',
        next: 'nd_coronation_3'
      }),
      opt('fine_and_pardon', 'Levy a Measured Fine and Confirm the Remaining Liberties', 'Punish the overreach without turning a great house into a sworn enemy.', {
        axes: ['patient', 'just', 'kind'],
        effects: { gold: 75, stability: 6 },
        opinion: 8,
        memoryTag: 'lawgiver',
        next: 'nd_coronation_3'
      }),
      opt('seize_hostage', 'Arrest the Bailiff-Slayers and Demand {actor}\'s Kin as Surety', 'Mercy in the first year breeds rebellion in the fifth.', {
        axes: ['cruel', 'paranoid', 'arbitrary'],
        effects: { stability: -3, legitimacy: 6 },
        opinion: -22,
        tyranny: 6,
        grievance: { target: 'actor', reason: 'seized retainers at the toll-bridge', severity: 32 },
        memoryTag: 'iron',
        next: 'nd_coronation_3'
      }),
      opt('sig_gregarious_feast', 'Turn the Bridge Dispute Into a Joint Royal Fair', 'Share the toll revenues for three winters and win {actorHouse} as a pillar of your reign.', {
        requiresTrait: ['gregarious', 'generous'],
        cost: 40,
        axes: ['gregarious', 'generous'],
        effects: { prestige: 10, stability: 8 },
        opinion: 22,
        bond: 'sworn_ally',
        memoryTag: 'patron',
        next: 'nd_coronation_3'
      })
    ]
  ),
  scene(
    'nd_coronation_2_iron', 'coronation_reckoning', 2, 3, 'Crown & Legacy', 'followup', 'war', 'magnate',
    'Whispered Oaths in the Antechamber',
    'Your harsh stance ("{priorChoice}") stunned the great houses into silence—yet silence at court is never peace. Your informants report that {actor} and {rival} have been exchanging ciphered letters in {province}, testing which lords fear your wrath enough to bend and which will conspire.',
    [
      opt('confront_publicly', 'Read Their Intercepted Letters Aloud Before the Council', 'Shatter the cabal with cold spectacle before it finds courage.', {
        axes: ['brave', 'proud', 'wrathful'],
        effects: { prestige: 12, legitimacy: 6, stability: -2 },
        opinion: -24,
        bond: 'blood_nemesis',
        memoryTag: 'iron',
        next: 'nd_coronation_3'
      }),
      opt('extend_olive_branch', 'Offer {actor} a Royal Commission to Heal the Breach', 'Even an iron sovereign knows when to let a proud lord save face.', {
        cost: 80,
        axes: ['patient', 'generous', 'kind'],
        effects: { stability: 8, prestige: -2 },
        opinion: 20,
        memoryTag: 'mercy',
        next: 'nd_coronation_3'
      }),
      opt('sig_deceit_wedge', 'Forge a Forged Letter Turning {actor} Against {rival}', 'Let the conspirators devour each other while the throne watches serenely.', {
        requiresTrait: ['deceitful', 'master-schemer', 'paranoid'],
        cost: 45,
        axes: ['deceitful'],
        effects: { stability: 8, legitimacy: 6 },
        rivalOpinion: -25,
        hook: true,
        memoryTag: 'cunning',
        next: 'nd_coronation_3'
      })
    ]
  ),
  scene(
    'nd_coronation_3', 'coronation_reckoning', 3, 3, 'Crown & Legacy', 'followup', 'royal', 'magnate',
    'The Chronicle\'s First Judgment',
    'A full turning of the seasons has passed since the coronation crisis began. Chroniclers in the royal chancery now sharpen their quills to record what manner of monarch sits upon the throne of {realm}, while {actor} watches from the gallery to see how the chapter closes.',
    [
      opt('seal_compact', 'Proclaim a Reign of Law and Sworn Peace', 'Inscribe your coronation pledge in gilded ink upon the cathedral doors.', {
        cost: 55,
        axes: ['just', 'kind', 'patient'],
        effects: { legitimacy: 12, stability: 8, prestige: 6 },
        opinion: 14,
        traitGain: 'just',
        memoryTag: 'lawgiver',
        memoryText: 'Crowned the opening chapter of the reign with a Charter of Peace',
        echo: {
          delay: 8,
          title: 'Echo of the Coronation Charter',
          text: 'Provincial judges across {realm} cite your Coronation Charter to settle a tax riot without bloodshed.',
          kind: 'mercy',
          effects: { stability: 6, legitimacy: 4 }
        }
      }),
      opt('seal_dread', 'Carve Your Crown\'s Supremacy Into Stone', 'No noble house shall forget that every privilege is lent—never owned.', {
        axes: ['ambitious', 'proud', 'cruel'],
        effects: { prestige: 16, legitimacy: 8, stability: -3 },
        opinion: -12,
        traitGain: 'proud',
        memoryTag: 'iron',
        memoryText: 'Proclaimed unyielding Crown Supremacy over the houses of {realm}',
        echo: {
          delay: 9,
          title: 'Echo of Crown Supremacy',
          text: 'Ambassadors abroad still whisper of the iron will with which {ruler} tamed the magnates of {realm}.',
          kind: 'iron',
          effects: { prestige: 10 }
        }
      }),
      opt('seal_patronage', 'Endow Granaries and Scholars Across {province}', 'Let commoners and merchants bless your name while rivals envy your wealth.', {
        cost: 90,
        axes: ['generous', 'diligent', 'cultured'],
        effects: { legitimacy: 10, stability: 10, prestige: 8 },
        opinion: 18,
        bond: 'sworn_ally',
        memoryTag: 'patron',
        memoryText: 'Marked the new reign with lavish civic endowments in {province}'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 2: THE RUINED PATRON'S ULTIMATUM (P2 Creditor + Living Capital Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_creditor_1', 'creditor_ultimatum', 1, 3, 'Finance & Betrayal', 'creditor_pressure', 'guilds', 'creditor',
    'The Financier\'s Midnight Knock',
    'Rain lashes the chancery shutters as {creditor} of {actorHouse}—chief financier to the Crown—places a brass-bound ledger across your desk. Crown debt stands at {debt}g, and whispered losses in the Market Quarter have rattled the guild halls. "Your treasury bleeds, {ruler}," {creditor} murmurs coldly. "Grant my house customs immunity before sunrise, or I lock every credit chest in {realm}."',
    [
      opt('grant_customs', 'Sign the Customs Charter to Keep Credit Flowing', 'Swallow royal pride to keep the banking houses open through the storm.', {
        cost: 60,
        axes: ['cautious', 'patient', 'generous'],
        effects: { stability: 5, legitimacy: -4 },
        opinion: 22,
        memoryTag: 'patron',
        memoryText: 'Granted customs concessions to {creditor} to avert a credit collapse',
        next: 'nd_creditor_2_concede'
      }),
      opt('refuse_and_audit', 'Refuse and Order Royal Auditors Into {creditor}\'s Vaults', 'No merchant—however gilded—dictates terms to a crowned head.', {
        axes: ['just', 'brave', 'proud'],
        effects: { legitimacy: 8, prestige: 6 },
        opinion: -26,
        grievance: { target: 'actor', reason: 'audited banking vaults and refused customs charter', severity: 36 },
        memoryTag: 'lawgiver',
        memoryText: 'Defied {creditor}\'s ultimatum and sent Crown auditors into the Market Quarter',
        next: 'nd_creditor_2_clash'
      }),
      opt('seize_ledgers', 'Confiscate the Ledgers and Detain {creditor}\'s Factors', 'Debt vanishes quickly when the Crown holds the ink and the iron.', {
        axes: ['cruel', 'greedy', 'arbitrary'],
        effects: { gold: 160, stability: -6, legitimacy: -6 },
        opinion: -40,
        tyranny: 10,
        bond: 'blood_nemesis',
        grievance: { target: 'actor', reason: 'seized guild ledgers at swordpoint', severity: 55 },
        memoryTag: 'betrayal',
        memoryText: 'Seized {creditor}\'s banking ledgers by force in {year}',
        next: 'nd_creditor_2_clash'
      }),
      opt('sig_greedy_syndicate', 'Offer {creditor} a Secret Crown Syndicate Share', 'Make your financier too rich from your survival to ever back a rival.', {
        requiresTrait: ['greedy', 'deceitful', 'architect'],
        cost: 40,
        axes: ['greedy', 'deceitful'],
        effects: { gold: 120, prestige: 4 },
        opinion: 18,
        hook: true,
        memoryTag: 'cunning',
        memoryText: 'Bound {creditor} into a secret Crown revenue syndicate',
        next: 'nd_creditor_2_concede'
      })
    ]
  ),
  scene(
    'nd_creditor_2_clash', 'creditor_ultimatum', 2, 3, 'Finance & Betrayal', 'followup', 'dispatch', 'creditor',
    'Ledgers in the Dark',
    'After you chose "{priorChoice}", the guildhalls turned glacial. Worse: a frightened clerk brings word that {creditor} met secretly at midnight with {rival} of {rivalHouse}, offering chests of minted silver to bankroll a whispering campaign against your throne.',
    [
      opt('arrest_conspirators', 'Storm the Counting-House and Seize the Silver Chests', 'Crush the treasonous money-trail before it buys mercenaries.', {
        axes: ['wrathful', 'brave', 'cruel'],
        effects: { gold: 140, stability: -4, prestige: 8 },
        opinion: -30,
        rivalOpinion: -20,
        tyranny: 6,
        memoryTag: 'iron',
        next: 'nd_creditor_3'
      }),
      opt('blackmail_return', 'Intercept the Silver Quietly and Hold the Proof Over {creditor}', 'A cornered banker is far more useful alive and terrified than dead.', {
        cost: 45,
        axes: ['deceitful', 'cautious', 'patient'],
        effects: { legitimacy: 6, stability: 4 },
        hook: true,
        opinion: -10,
        memoryTag: 'cunning',
        next: 'nd_creditor_3'
      }),
      opt('sig_just_tribunal', 'Convene an Open Guild Tribunal Before Every Estate', 'Let the burghers themselves judge treason funded with stolen grain-coin.', {
        requiresTrait: ['just', 'honest'],
        axes: ['just', 'honest'],
        effects: { legitimacy: 12, stability: 8, gold: 80 },
        opinion: -18,
        memoryTag: 'lawgiver',
        next: 'nd_creditor_3'
      })
    ]
  ),
  scene(
    'nd_creditor_2_concede', 'creditor_ultimatum', 2, 3, 'Finance & Betrayal', 'followup', 'guilds', 'creditor',
    'The Price of Silver Friends',
    'Your concession ("{priorChoice}") calmed the vaults, yet noble landlords grumble that {creditor} now strides through the palace like a co-monarch. Today {rival} confronts you in the council hall: "Will you govern {realm} for the swords who bleed for it, or the money-lenders who count it?"',
    [
      opt('defend_financier', 'Stand Firm Behind {creditor} and Modernize Crown Credit', 'Coin feeds armies faster than proud speeches ever did.', {
        axes: ['diligent', 'patient', 'greedy'],
        effects: { gold: 110, stability: 2 },
        opinion: 20,
        rivalOpinion: -16,
        bond: 'sworn_ally',
        memoryTag: 'patron',
        next: 'nd_creditor_3'
      }),
      opt('curb_financier', 'Quietly Trim {creditor}\'s Privileges to Soothe the Magnates', 'Keep both estates hungry for your favor and neither strong enough to rule.', {
        axes: ['cautious', 'deceitful', 'just'],
        effects: { legitimacy: 6, stability: 6 },
        opinion: -12,
        rivalOpinion: 14,
        memoryTag: 'cunning',
        next: 'nd_creditor_3'
      })
    ]
  ),
  scene(
    'nd_creditor_3', 'creditor_ultimatum', 3, 3, 'Finance & Betrayal', 'followup', 'guilds', 'creditor',
    'The Reckoning of the Vaults',
    'The long struggle between Crown and Counting-House reaches its final hour. Every merchant syndicate from {province} to the capital awaits the decree that will either forge a lasting Royal Bank or shatter the old financiers forever.',
    [
      opt('charter_royal_bank', 'Charter a Permanent Crown Mint With {creditor} Bound by Oath', 'Turn yesterday\'s crisis into the financial backbone of your dynasty.', {
        cost: 90,
        axes: ['diligent', 'just', 'patient'],
        effects: { legitimacy: 10, stability: 8, gold: 60 },
        opinion: 22,
        memoryTag: 'patron',
        memoryText: 'Founded the Royal Mint accord with {creditor}',
        echo: {
          delay: 10,
          title: 'Dividends of the Royal Mint',
          text: 'Foreign traders flock to {realm}\'s stable coinage, pouring unexpected customs surplus into your treasury.',
          kind: 'patronage',
          effects: { gold: 150, prestige: 8 }
        }
      }),
      opt('break_monopoly', 'Break the Guild Monopoly and Distribute Confiscated Charters', 'Let smaller houses rise on the ashes of {actorHouse}\'s pride.', {
        axes: ['ambitious', 'cruel', 'wrathful'],
        effects: { gold: 175, prestige: 10, stability: -5 },
        opinion: -30,
        tyranny: 5,
        memoryTag: 'iron',
        memoryText: 'Shattered {actorHouse}\'s financial monopoly in {year}',
        echo: {
          delay: 9,
          title: 'A Banker\'s Long Memory',
          text: 'Exiled factors of {actorHouse} whisper in foreign capitals, raising borrowing friction against {ruler}.',
          kind: 'betrayal',
          effects: { prestige: -5, stability: -3 }
        }
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 3: THE SIEGE WIDOW'S CHARTER (Living Capital Siege Loss Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_siege_loser_1', 'siege_restitution', 1, 3, 'Capital & Grief', 'siege_loss', 'war', 'siege_loser',
    'Ashes in the Capital Ward',
    'Smoke still clings to the hem of {actor}\'s cloak as they kneel upon the cold flagstones of the hall, laying a half-melted guild seal at your feet. "My family\'s warehouses burned defending your walls, {ruler}," {actor} says, voice trembling between grief and fury. "Will the Crown share the ruin, or leave loyal patrons to beg in the ashes?"',
    [
      opt('rebuild_crown_coin', 'Open the Crown Treasury to Rebuild {actorHouse}\'s Ward', 'A king who abandons those who bled for the walls forfeits the soul of the capital.', {
        cost: 95,
        axes: ['generous', 'just', 'kind'],
        effects: { legitimacy: 10, stability: 8 },
        opinion: 28,
        bond: 'sworn_ally',
        memoryTag: 'mercy',
        memoryText: 'Rebuilt {actorHouse}\'s shattered capital ward from the Crown purse',
        next: 'nd_siege_loser_2'
      }),
      opt('tax_exemption', 'Grant a Five-Year Tax Remission Instead of Direct Coin', 'Preserve immediate gold for the armies while honoring their sacrifice.', {
        cost: 30,
        axes: ['cautious', 'patient', 'diligent'],
        effects: { stability: 4, legitimacy: 4 },
        opinion: 10,
        memoryTag: 'lawgiver',
        next: 'nd_siege_loser_2'
      }),
      opt('refuse_war_sacrifice', 'Remind {actor} That Every Subject Owes Blood to the Realm', 'War breaks stone and fortune alike; the treasury belongs to survival, not sentiment.', {
        axes: ['cruel', 'greedy', 'proud'],
        effects: { prestige: 4, stability: -5 },
        opinion: -28,
        grievance: { target: 'actor', reason: 'refused restitution after capital siege ruin', severity: 40 },
        memoryTag: 'iron',
        memoryText: 'Denied war restitution to the ruined patrons of {actorHouse}',
        next: 'nd_siege_loser_2'
      }),
      opt('sig_architect_plan', 'Redesign the Burned Quarter Into a Grand Stone Plaza', 'Turn enemy fire into the proudest civic monument of your dynasty.', {
        requiresTrait: ['architect', 'diligent', 'inspired'],
        cost: 80,
        axes: ['diligent', 'generous'],
        effects: { prestige: 16, legitimacy: 10, stability: 10 },
        opinion: 30,
        memoryTag: 'patron',
        next: 'nd_siege_loser_2'
      })
    ]
  ),
  scene(
    'nd_siege_loser_2', 'siege_restitution', 2, 3, 'Capital & Grief', 'followup', 'guilds', 'siege_loser',
    'The Stonecutters\' Reckoning',
    'Following your decree ("{priorChoice}"), timber scaffolding rises across the scarred ward. Yet during the night, street criers discover rival posters nailed to the archway blaming {rival} of {rivalHouse} for failing to reinforce the breach when the enemy rams struck.',
    [
      opt('defend_unity', 'Tear Down the Posters and Order Joint Mourning', 'A capital divided by finger-pointing invites the next siege.', {
        cost: 35,
        axes: ['patient', 'just', 'kind'],
        effects: { stability: 8, legitimacy: 6 },
        opinion: 8,
        rivalOpinion: 14,
        memoryTag: 'mercy',
        next: 'nd_siege_loser_3'
      }),
      opt('scapegoat_rival', 'Use {rival} as the Scapegoat to Absorb the Ward\'s Rage', 'Better one magnate\'s humiliation than riots at the palace gate.', {
        axes: ['deceitful', 'cruel', 'arbitrary'],
        effects: { stability: 6, prestige: -4 },
        opinion: 14,
        rivalOpinion: -32,
        grievance: { target: 'rival', reason: 'scapegoated for the capital siege breach', severity: 45 },
        memoryTag: 'betrayal',
        next: 'nd_siege_loser_3'
      })
    ]
  ),
  scene(
    'nd_siege_loser_3', 'siege_restitution', 3, 3, 'Capital & Grief', 'followup', 'royal', 'siege_loser',
    'Bells Over the Restored Wall',
    'The final keystone is lowered into the repaired curtain wall. Citizens gather beneath your balcony as {actor} lifts a banner bearing both the royal crest and the mark of the rebuilt ward.',
    [
      opt('honor_defenders', 'Inscribe the Names of the Fallen on the Gatehouse', 'Memory binds a capital tighter than mortar.', {
        cost: 40,
        axes: ['kind', 'humble', 'just'],
        effects: { legitimacy: 10, stability: 8, prestige: 8 },
        opinion: 18,
        memoryTag: 'mercy',
        memoryText: 'Carved the names of the siege dead into the capital gatehouse'
      }),
      opt('levy_wall_tax', 'Proclaim a Victory Levy to Fund Stronger Bastions', 'Gratitude fades; thick masonry endures.', {
        axes: ['greedy', 'cautious', 'diligent'],
        effects: { gold: 130, stability: -3 },
        opinion: -10,
        memoryTag: 'iron'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 4: THE BANNER ABOVE THE CROWN (P2.3 Devoted Warlord Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_warlord_1', 'banner_above_crown', 1, 3, 'Warlords & Loyalty', 'devoted_warlord', 'war', 'warlord',
    'The Banner Above the Crown',
    'Cheers shake the parade ground as {warlord} rides in from campaign, armor dented and cloak crimson with dust. Their veterans chant {warlord}\'s name louder than yours—army devotion now stands at {devotion}/100. At the edge of the dais, your chancellor leans in: "When soldiers swear to a general\'s face rather than the crown\'s seal, {ruler}, dynasties rarely survive the winter."',
    [
      opt('grant_triumph', 'Award {warlord} a Public Triumph and Clasp Them as Brother-in-Arms', 'Bind a lion with honor and shared glory rather than petty suspicion.', {
        cost: 90,
        axes: ['generous', 'brave', 'trusting'],
        effects: { prestige: 12, morale: 8 },
        opinion: 26,
        devotion: 6,
        bond: 'sworn_ally',
        memoryTag: 'valor',
        memoryText: 'Honored {warlord} with a Grand Triumph before the veterans',
        next: 'nd_warlord_2_trusted'
      }),
      opt('rotate_officers', 'Quietly Rotate {warlord}\'s Sub-Commanders to Distant Garrisons', 'Trim the roots of personal loyalty without triggering open mutiny.', {
        cost: 45,
        axes: ['cautious', 'paranoid', 'deceitful'],
        effects: { legitimacy: 6, morale: -4 },
        opinion: -18,
        devotion: -14,
        grievance: { target: 'actor', reason: 'dispersed loyal veteran officers', severity: 30 },
        memoryTag: 'cunning',
        memoryText: 'Broke up {warlord}\'s veteran clique across distant forts',
        next: 'nd_warlord_2_slighted'
      }),
      opt('strip_command', 'Summon {warlord} Unarmed and Demand Their Baton Before the Court', 'There is only one commander-in-chief in {realm}.', {
        axes: ['wrathful', 'proud', 'arbitrary'],
        effects: { legitimacy: 8, stability: -6, morale: -8 },
        opinion: -36,
        devotion: -22,
        tyranny: 8,
        bond: 'blood_nemesis',
        grievance: { target: 'actor', reason: 'stripped of command in public disgrace', severity: 55 },
        memoryTag: 'iron',
        memoryText: 'Humbled {warlord} before the assembled court',
        next: 'nd_warlord_2_slighted'
      }),
      opt('sig_brave_spar', 'Step Into the Lists and Cross Blunted Steel With {warlord} Yourself', 'Prove to every cheering veteran that their sovereign is the fiercest warrior in the field.', {
        requiresTrait: ['brave', 'duelist', 'battle-hardened', 'strong'],
        axes: ['brave', 'proud'],
        effects: { prestige: 20, legitimacy: 12, morale: 10 },
        opinion: 24,
        bond: 'sworn_ally',
        memoryTag: 'valor',
        memoryText: 'Matched blades with {warlord} in the courtyard to thunderous acclaim',
        next: 'nd_warlord_2_trusted'
      })
    ]
  ),
  scene(
    'nd_warlord_2_trusted', 'banner_above_crown', 2, 3, 'Warlords & Loyalty', 'followup', 'riders', 'warlord',
    'The Torchlit Camp',
    'After you chose "{priorChoice}", {warlord} rides at your side with fierce pride. Yet late one evening in camp, drunken captains toast {warlord} as "the true shield of {realm}" and mock court bureaucrats. {warlord} glances across the fire to see whether you laugh or reach for your hilt.',
    [
      opt('raise_cup', 'Laugh Loudly and Raise Your Cup to the Soldiers Who Bleed', 'A sovereign who shares camp smoke never fears a tavern toast.', {
        axes: ['gregarious', 'brave', 'generous'],
        effects: { morale: 10, prestige: 8 },
        opinion: 18,
        memoryTag: 'valor',
        next: 'nd_warlord_3'
      }),
      opt('cold_reminder', 'Rise Quietly and Remind the Captains Who Signs Their Pay-Chests', 'Warmth has limits; discipline keeps crowns upon heads.', {
        axes: ['just', 'cautious', 'proud'],
        effects: { legitimacy: 8, morale: -3 },
        opinion: -10,
        memoryTag: 'lawgiver',
        next: 'nd_warlord_3'
      })
    ]
  ),
  scene(
    'nd_warlord_2_slighted', 'banner_above_crown', 2, 3, 'Warlords & Loyalty', 'followup', 'war', 'warlord',
    'Crossing the River',
    'Your warning ("{priorChoice}") struck deep. Scouts now report that {warlord}\'s bannermen have halted two leagues outside {province}, refusing to disperse until the Crown guarantees their back-pay and their general\'s honor. One spark could turn veterans into rebels.',
    [
      opt('pay_and_reconcile', 'Ride Out With Silver Wagons and Restore {warlord}\'s Honor', 'Buy peace with open hands before steel tastes royal blood.', {
        cost: 110,
        axes: ['patient', 'generous', 'kind'],
        effects: { stability: 8, morale: 6 },
        opinion: 24,
        memoryTag: 'mercy',
        next: 'nd_warlord_3'
      }),
      opt('arrest_ringleaders', 'Spring an Ambush on the Mutinous Captains at Dawn', 'Crush Caesar before he reaches the capital gates.', {
        cost: 40,
        axes: ['cruel', 'brave', 'paranoid'],
        effects: { legitimacy: 10, stability: -5, morale: -6 },
        opinion: -28,
        tyranny: 6,
        memoryTag: 'iron',
        next: 'nd_warlord_3'
      }),
      opt('sig_intrigue_bribe', 'Quietly Buy Out {warlord}\'s Quartermaster Overnight', 'An army cannot march on loyalty when its supply wagons vanish by morning.', {
        requiresTrait: ['deceitful', 'greedy', 'master-schemer'],
        cost: 65,
        axes: ['deceitful'],
        effects: { stability: 6, legitimacy: 8 },
        hook: true,
        memoryTag: 'cunning',
        next: 'nd_warlord_3'
      })
    ]
  ),
  scene(
    'nd_warlord_3', 'banner_above_crown', 3, 3, 'Warlords & Loyalty', 'followup', 'royal', 'warlord',
    'The Oath of the Steel Standard',
    'Under a high winter sky, the regimental standards dip before the throne. The long silent duel of wills between {ruler} and {warlord} reaches its closing vow.',
    [
      opt('swear_blood_oath', 'Bind {warlord} as Marshal-Protector by Solemn Oath', 'Forge a legendary partnership remembered in ballad and chronicle.', {
        cost: 50,
        axes: ['honest', 'brave', 'generous'],
        effects: { prestige: 14, morale: 10, legitimacy: 8 },
        opinion: 22,
        bond: 'sworn_ally',
        memoryTag: 'valor',
        memoryText: 'Forged the Oath of the Steel Standard with {warlord}',
        echo: {
          delay: 10,
          title: 'Ballads of the Sworn Marshal',
          text: 'Recruits across {realm} enlist eagerly under the famed partnership of {ruler} and {warlord}.',
          kind: 'valor',
          effects: { morale: 8, prestige: 8 }
        }
      }),
      opt('codify_crown_command', 'Enact the Statute of Royal Commissions', 'From this day on, every captain swears solely to the Crown—never to a single general.', {
        axes: ['just', 'diligent', 'cautious'],
        effects: { legitimacy: 12, stability: 8 },
        devotion: -10,
        memoryTag: 'lawgiver',
        memoryText: 'Subordinated the army permanently to the Statute of Royal Commissions'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 5: THE BLOOD-OATH CHALLENGE (Court & Battlefield Duel Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_duel_1', 'blood_oath_duel', 1, 3, 'Honor & Steel', 'rival_or_court', 'war', 'rival',
    'A Gauntlet Upon the Marble',
    'A steel gauntlet rings across the mosaic floor of the throne hall. {actor} of {actorHouse} stands pale with fury, pointing a gloved finger at {rival} of {rivalHouse}. "He named my house oath-breakers before the garrison of {province}," {actor} snarls. "Grant us the lists at dawn, {ruler}, or prove there is no honor left in {realm}."',
    [
      opt('permit_lists', 'Sanction the Trial by Combat Under the Royal Canopy', 'Let cold steel settle what soft clerks cannot.', {
        axes: ['brave', 'wrathful', 'proud'],
        effects: { prestige: 10, stability: -4 },
        opinion: 14,
        rivalOpinion: -10,
        memoryTag: 'valor',
        memoryText: 'Sanctioned a blood-duel between {actor} and {rival}',
        next: 'nd_duel_2_lists'
      }),
      opt('forbid_and_judge', 'Forbid Bloodshed and Hear Their Grievances in Royal Court', 'Nobles bleed for the Crown against foreign foes—never for wounded vanity.', {
        axes: ['just', 'patient', 'kind'],
        effects: { legitimacy: 8, stability: 6 },
        opinion: -10,
        rivalOpinion: 10,
        memoryTag: 'lawgiver',
        next: 'nd_duel_2_court'
      }),
      opt('sig_duelist_champion', 'Step Forward and Offer to Test {actor}\'s Blade Yourself', 'A warrior-monarch answers challenge with steel and wins eternal awe.', {
        requiresTrait: ['brave', 'duelist', 'wrathful'],
        axes: ['brave', 'proud'],
        effects: { prestige: 18, legitimacy: 10 },
        opinion: 16,
        traitGain: 'duelist',
        memoryTag: 'valor',
        next: 'nd_duel_2_lists'
      })
    ]
  ),
  scene(
    'nd_duel_2_lists', 'blood_oath_duel', 2, 3, 'Honor & Steel', 'followup', 'war', 'rival',
    'Steel Before the Court',
    'Frost glints along the sanded courtyard after you chose "{priorChoice}". Three passes of lances shatter; dismounted, {actor} beats {rival} to one knee and looks up to your dais, blade trembling an inch above {rival}\'s throat. The entire court holds its breath for your hand.',
    [
      opt('spare_fallen', 'Drop the White Kerchief — Spare {rival}\'s Life', 'Honor has been satisfied without carving a generational blood feud.', {
        axes: ['kind', 'just', 'patient'],
        effects: { legitimacy: 8, stability: 5 },
        opinion: -6,
        rivalOpinion: 24,
        memoryTag: 'mercy',
        next: 'nd_duel_3'
      }),
      opt('let_blood_fall', 'Fold Your Arms and Let the Lists Run Their Bitter Course', 'Those who cry for iron justice must accept iron verdicts.', {
        axes: ['cruel', 'wrathful', 'proud'],
        effects: { prestige: 12, stability: -6 },
        opinion: 16,
        rivalOpinion: -35,
        bond: 'blood_nemesis',
        grievance: { target: 'rival', reason: 'denied mercy in the royal lists', severity: 50 },
        memoryTag: 'iron',
        next: 'nd_duel_3'
      })
    ]
  ),
  scene(
    'nd_duel_2_court', 'blood_oath_duel', 2, 3, 'Honor & Steel', 'followup', 'dispatch', 'rival',
    'The Cold Arbitration',
    'Having ruled "{priorChoice}", both houses now pack the gallery with armed kinsmen. {actor} demands a public apology and silver restitution; {rival} produces witnesses claiming {actorHouse} encroached first on pasture boundaries.',
    [
      opt('split_judgment', 'Award Compensation to {actor} While Confirming {rival}\'s Boundary', 'Leave neither side triumphant—and both bound to royal law.', {
        cost: 35,
        axes: ['just', 'patient'],
        effects: { legitimacy: 10, stability: 8 },
        opinion: 8,
        rivalOpinion: 8,
        memoryTag: 'lawgiver',
        next: 'nd_duel_3'
      }),
      opt('favor_stronger', 'Back {actor} Completely to Secure a Powerful House Ally', 'Justice is a luxury; loyal banners win wars.', {
        axes: ['arbitrary', 'ambitious', 'deceitful'],
        effects: { prestige: 4, stability: -4 },
        opinion: 24,
        rivalOpinion: -26,
        grievance: { target: 'rival', reason: 'biased royal verdict in boundary feud', severity: 35 },
        memoryTag: 'cunning',
        next: 'nd_duel_3'
      })
    ]
  ),
  scene(
    'nd_duel_3', 'blood_oath_duel', 3, 3, 'Honor & Steel', 'followup', 'festival', 'rival',
    'The Scarred Legacy',
    'Weeks later, the duel\'s memory still ripples through taverns and council rooms alike. Both {actorHouse} and {rivalHouse} wait to see the final seal you place upon the affair.',
    [
      opt('peace_banquet', 'Host a Reconciliation Feast Seating Both Houses Beside the Dais', 'Seal the wound with wine, music, and witness.', {
        cost: 60,
        axes: ['gregarious', 'kind', 'generous'],
        effects: { stability: 10, prestige: 8 },
        opinion: 14,
        rivalOpinion: 14,
        memoryTag: 'patron',
        memoryText: 'Reconciled {actorHouse} and {rivalHouse} at a royal banquet'
      }),
      opt('edict_against_duels', 'Proclaim the Edict Against Private Blood-Feuds', 'Any lord who draws unauthorized steel within the realm forfeits his lands.', {
        axes: ['just', 'diligent', 'iron'],
        effects: { legitimacy: 12, stability: 6 },
        memoryTag: 'lawgiver',
        memoryText: 'Outlawed private noble blood-duels across {realm}'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 6: THE WINTER MUTINY (War & Logistics Drama)
  // --------------------------------------------------------------------------
  scene(
    'nd_mutiny_1', 'winter_mutiny', 1, 3, 'War & Suffering', 'war_or_army', 'war', 'warlord',
    'Frost on the Pike-Shafts',
    'A shivering courier stumbles into your pavilion from {province}. Freezing rain has spoiled the supply wagons, pay is two months late, and three companies under {warlord} have grounded their standards—threatening to forage the loyal villages of {province} unless bread and silver arrive tonight.',
    [
      opt('send_silver_grain', 'Strip the Palace Pantry and Send Emergency Pay Wagons', 'A monarch eats last when the soldiers freeze.', {
        cost: 105,
        axes: ['generous', 'kind', 'just'],
        effects: { morale: 12, stability: 6 },
        opinion: 20,
        memoryTag: 'mercy',
        memoryText: 'Emptied royal stores to feed freezing soldiers at {province}',
        next: 'nd_mutiny_2'
      }),
      opt('decimate_mutineers', 'Order {warlord} to Hang One Ringleader From Every Banner', 'Discipline breaks once and never mends if you bribe mutineers.', {
        axes: ['cruel', 'wrathful', 'arbitrary'],
        effects: { morale: -6, stability: 2, prestige: 6 },
        opinion: -14,
        tyranny: 7,
        memoryTag: 'iron',
        memoryText: 'Suppressed the winter mutiny at {province} with the gallows',
        next: 'nd_mutiny_2'
      }),
      opt('permit_foraging', 'Turn a Blind Eye While the Troops Live Off {province}', 'Keep the treasury intact and let the countryside bear the winter\'s teeth.', {
        axes: ['greedy', 'cynical', 'cruel'],
        effects: { stability: -8, morale: 4 },
        opinion: 8,
        memoryTag: 'betrayal',
        next: 'nd_mutiny_2'
      })
    ]
  ),
  scene(
    'nd_mutiny_2', 'winter_mutiny', 2, 3, 'War & Suffering', 'followup', 'riders', 'warlord',
    'The Campfire Reckoning',
    'Word of your order ("{priorChoice}") spreads down the mud-choked baggage lines. Now a grizzled veteran sergeant kneels before your tent holding a tattered royal banner, asking whether the Crown remembers the common footman once treaties are signed.',
    [
      opt('promise_land_grants', 'Promise Frontier Homesteads to Every Surviving Veteran', 'Turn desperate mercenaries into landowners who will fight like lions.', {
        cost: 55,
        axes: ['generous', 'honest', 'just'],
        effects: { morale: 12, legitimacy: 8 },
        opinion: 14,
        memoryTag: 'patron',
        next: 'nd_mutiny_3'
      }),
      opt('march_to_glory', 'Sound the Horns — Answer Hunger With Victory and Plunder', 'Idle armies rot; marching armies win empires.', {
        axes: ['brave', 'ambitious', 'wrathful'],
        effects: { morale: 8, prestige: 10, stability: -2 },
        opinion: 8,
        memoryTag: 'valor',
        next: 'nd_mutiny_3'
      })
    ]
  ),
  scene(
    'nd_mutiny_3', 'winter_mutiny', 3, 3, 'War & Suffering', 'followup', 'war', 'warlord',
    'Thaw Along the March',
    'Spring melts the frozen ruts of {province}. The regiments that nearly shattered now form ranks before {warlord} and your royal standard.',
    [
      opt('veteran_guard', 'Elevate the Steadfast Companies Into the Royal Household Guard', 'Loyalty proven in frost is worth ten thousand fair-weather knights.', {
        cost: 50,
        axes: ['brave', 'generous'],
        effects: { morale: 12, prestige: 10 },
        opinion: 16,
        memoryTag: 'valor',
        memoryText: 'Raised the frost-tested veterans of {province} into the Royal Guard'
      }),
      opt('audit_commissariat', 'Execute the Corrupt Quartermasters Who Spoiled the Stores', 'Let the army see that Crown justice strikes silk coats as swiftly as common soldiers.', {
        axes: ['just', 'wrathful', 'diligent'],
        effects: { legitimacy: 10, gold: 70, stability: 4 },
        memoryTag: 'lawgiver'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 7: THE HEIR'S SHADOW COURT (Dynastic Succession & Family Betrayal)
  // --------------------------------------------------------------------------
  scene(
    'nd_heir_shadow_1', 'heir_shadow_court', 1, 3, 'Dynasty & Blood', 'has_heir', 'royal', 'heir',
    'The Heir\'s Shadow Court',
    'Your spymaster closes the heavy oak door behind him. For three months, discontented magnates have been riding not to your chancery, but to the hunting lodge of your heir, {heir}. There, amid cups of spiced wine, nobles toast "a younger, bolder morning for {realm}."',
    [
      opt('bring_into_council', 'Summon {heir} and Share Real Governing Authority Today', 'An heir kept idle becomes a rival; an heir burdened with statecraft learns sympathy for the throne.', {
        axes: ['patient', 'trusting', 'kind', 'just'],
        effects: { legitimacy: 8, stability: 6 },
        opinion: 26,
        memoryTag: 'mercy',
        memoryText: 'Shared the weight of rule with {heir} to heal a dynastic rift',
        next: 'nd_heir_shadow_2_bond'
      }),
      opt('disperse_clique', 'Banish the Flatterers Around {heir} and Restrict Their Household', 'Trim the vipers from your child\'s ear before they whisper patricide.', {
        cost: 40,
        axes: ['cautious', 'paranoid', 'proud'],
        effects: { stability: 4, legitimacy: 4 },
        opinion: -24,
        grievance: { target: 'actor', reason: 'purged household companions and restricted freedom', severity: 35 },
        memoryTag: 'iron',
        memoryText: 'Purged {heir}\'s hunting-lodge clique in {year}',
        next: 'nd_heir_shadow_2_rift'
      }),
      opt('humiliate_heir', 'Rebuke {heir} Before the Full Council as an Ungrateful Pretender', 'Remind your own blood that crowns are inherited only when God wills it.', {
        axes: ['wrathful', 'cruel', 'proud'],
        effects: { prestige: 6, stability: -6 },
        opinion: -40,
        bond: 'blood_nemesis',
        grievance: { target: 'actor', reason: 'publicly denounced before the council', severity: 55 },
        memoryTag: 'betrayal',
        next: 'nd_heir_shadow_2_rift'
      }),
      opt('sig_family_walk', 'Ride Alone to the Lodge Without Guards and Speak as Kin, Not Crown', 'Strip away titles for a single afternoon and look your successor in the eyes.', {
        requiresTrait: ['kind', 'honest', 'humble', 'gregarious'],
        axes: ['kind', 'honest'],
        effects: { legitimacy: 10, stability: 10 },
        opinion: 34,
        bond: 'sworn_ally',
        memoryTag: 'mercy',
        memoryText: 'Rode unguarded to {heir}\'s lodge and won back their heart',
        next: 'nd_heir_shadow_2_bond'
      })
    ]
  ),
  scene(
    'nd_heir_shadow_2_bond', 'heir_shadow_court', 2, 3, 'Dynasty & Blood', 'followup', 'dispatch', 'heir',
    'Two Hands Upon the Scepter',
    'Since you chose "{priorChoice}", {heir} now sits beside your throne reviewing provincial appeals. Yet when a harsh tax petition arrives from {province}, {heir} openly argues for leniency in front of the lords—testing how much voice you truly intend to grant.',
    [
      opt('endorse_heir', 'Endorse {heir}\'s Plea Publicly to Build Their Legitimacy', 'A beloved successor ensures the dynasty outlives every enemy.', {
        cost: 45,
        axes: ['generous', 'kind', 'patient'],
        effects: { legitimacy: 10, stability: 8 },
        opinion: 20,
        memoryTag: 'patron',
        next: 'nd_heir_shadow_3'
      }),
      opt('correct_gently', 'Overrule {heir} Privately After Audience, Explaining the Ledger', 'Teach them that mercy without coin leaves borders undefended.', {
        axes: ['just', 'diligent', 'cautious'],
        effects: { stability: 4, gold: 50 },
        opinion: 6,
        memoryTag: 'lawgiver',
        next: 'nd_heir_shadow_3'
      })
    ]
  ),
  scene(
    'nd_heir_shadow_2_rift', 'heir_shadow_court', 2, 3, 'Dynasty & Blood', 'followup', 'dispatch', 'heir',
    'The Stolen Signet',
    'Bitter over "{priorChoice}", {heir} has ceased attending royal feasts. Worse, a wax-sealed letter bearing a duplicate of your private signet has surfaced in {province}, promising tax relief to lords who pledge support to {heir}\'s faction.',
    [
      opt('forgive_and_burn', 'Burn the Forged Letter in {heir}\'s Presence and Offer Peace', 'Break the cycle of royal suspicion before blood stains the succession.', {
        axes: ['kind', 'patient', 'humble'],
        effects: { stability: 6, prestige: -4 },
        opinion: 26,
        memoryTag: 'mercy',
        next: 'nd_heir_shadow_3'
      }),
      opt('house_arrest', 'Place {heir} Under Velvet House Arrest Until Loyalty Is Proven', 'Better a caged prince than a civil war.', {
        axes: ['paranoid', 'cruel', 'arbitrary'],
        effects: { legitimacy: -6, stability: 4 },
        opinion: -30,
        tyranny: 8,
        memoryTag: 'iron',
        next: 'nd_heir_shadow_3'
      })
    ]
  ),
  scene(
    'nd_heir_shadow_3', 'heir_shadow_court', 3, 3, 'Dynasty & Blood', 'followup', 'royal', 'heir',
    'Blood and Succession',
    'The season of dynastic testing draws to its close. In the gallery of ancestral portraits, {ruler} and {heir} stand beneath the banners of {realm}, deciding what story the house will carry forward.',
    [
      opt('co_crown_vow', 'Solemnly Confirm {heir}\'s Succession Before the High Clergy', 'Show every neighbor and schemer that the dynasty stands unbroken.', {
        cost: 60,
        axes: ['just', 'honest', 'kind'],
        effects: { legitimacy: 14, stability: 10 },
        opinion: 22,
        bond: 'sworn_ally',
        memoryTag: 'lawgiver',
        memoryText: 'Sealed an unbreakable succession compact with {heir}'
      }),
      opt('keep_rival_guessing', 'Remind the Court That the Crown Alone Names Its Heir', 'Keep {heir} dutiful through deliberate uncertainty.', {
        axes: ['ambitious', 'deceitful', 'paranoid'],
        effects: { prestige: 8, legitimacy: -4, stability: -3 },
        opinion: -14,
        memoryTag: 'cunning',
        echo: {
          delay: 11,
          title: 'Whispers of an Unsettled Throne',
          text: 'Magnates quietly hedge their alliances, unsure whether {heir} truly holds {ruler}\'s trust.',
          kind: 'betrayal',
          effects: { legitimacy: -4 }
        }
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 8: THE POISONED CHALICE AT THE FEAST (Betrayal & Murder Mystery)
  // --------------------------------------------------------------------------
  scene(
    'nd_poison_feast_1', 'poisoned_chalice', 1, 3, 'Intrigue & Betrayal', 'court_intrigue', 'festival', 'rival',
    'Venom in the Golden Cup',
    'Laughter dies mid-note in the banquet hall of {realm}. Your cupbearer clutches his throat, collapses beside the high table, and spills spiced burgundy across the white linen—the silver rim blackened by arsenic. Across the hall, {rival} of {rivalHouse} stares motionless over an untouched goblet.',
    [
      opt('seal_doors', 'Bar the Hall Doors and Question Every Noble Present', 'No poisoner slips out into the night while your guards hold steel.', {
        axes: ['wrathful', 'paranoid', 'brave'],
        effects: { stability: -4, prestige: 6, securityMonths: 12 },
        opinion: -20,
        memoryTag: 'iron',
        memoryText: 'Locked down the royal banquet hall after an assassination attempt',
        next: 'nd_poison_feast_2'
      }),
      opt('quiet_investigation', 'Play Calmly Through the Panic and Let Your Spymaster Track the Vial', 'Frightened assassins hide; confident ones make mistakes.', {
        cost: 55,
        axes: ['patient', 'cautious', 'deceitful'],
        effects: { securityMonths: 15, stability: 4 },
        memoryTag: 'cunning',
        memoryText: 'Met an assassination attempt with icy composure to unmask the plotter',
        next: 'nd_poison_feast_2'
      }),
      opt('sig_drunkard_irony', 'Mock Death Aloud and Pour Fresh Wine for the Terrified Hall', 'Nothing breaks a conspirator\'s nerve faster than a monarch who laughs in poison\'s face.', {
        requiresTrait: ['brave', 'drunkard', 'proud'],
        axes: ['brave', 'proud'],
        effects: { prestige: 16, stability: 6 },
        memoryTag: 'valor',
        next: 'nd_poison_feast_2'
      })
    ]
  ),
  scene(
    'nd_poison_feast_2', 'poisoned_chalice', 2, 3, 'Intrigue & Betrayal', 'followup', 'dispatch', 'rival',
    'The Whispered Confession',
    'Days after you chose "{priorChoice}", a trembling apothecary confesses that a servant wearing the colors of {rivalHouse} purchased white arsenic—yet insists the pouch was paid for with foreign coins from {foreignRealm}.',
    [
      opt('accuse_rival', 'Drag {rival} Before the High Court on Charges of Regicide', 'Strike the snake inside your own walls first.', {
        axes: ['wrathful', 'just', 'cruel'],
        effects: { legitimacy: 8, stability: -4 },
        opinion: -38,
        bond: 'blood_nemesis',
        tyranny: 5,
        memoryTag: 'iron',
        next: 'nd_poison_feast_3'
      }),
      opt('turn_hook', 'Conceal the Evidence and Hold a Deadly Secret Over {rival}', 'An indebted traitor with a noose around his neck obeys every command.', {
        axes: ['deceitful', 'greedy', 'ambitious'],
        effects: { gold: 90, stability: 4 },
        hook: true,
        opinion: -12,
        memoryTag: 'cunning',
        next: 'nd_poison_feast_3'
      }),
      opt('blame_foreign', 'Blame {foreignRealm} Publicly to Rally the Realm in Fury', 'Unite quarreling lords against a common external enemy.', {
        axes: ['ambitious', 'gregarious', 'deceitful'],
        effects: { prestige: 10, stability: 8, morale: 6 },
        opinion: 12,
        memoryTag: 'cunning',
        next: 'nd_poison_feast_3'
      })
    ]
  ),
  scene(
    'nd_poison_feast_3', 'poisoned_chalice', 3, 3, 'Intrigue & Betrayal', 'followup', 'royal', 'rival',
    'Ashes of the Feast',
    'The dead cupbearer has been buried with silver coins on his eyes, and your court awaits the lasting lesson of the poisoned goblet.',
    [
      opt('pension_family', 'Endow the Cupbearer\'s Family and Reform Palace Security', 'Loyalty in humble service deserves royal remembrance.', {
        cost: 50,
        axes: ['kind', 'generous', 'just'],
        effects: { legitimacy: 10, stability: 8, securityMonths: 18 },
        memoryTag: 'mercy',
        memoryText: 'Honored the slain cupbearer who took a poisoned cup meant for {ruler}'
      }),
      opt('iron_paranoia', 'Double the Taste-Testers and Rule Behind Drawn Curtains', 'Trust no cup, no smile, and no kinsman.', {
        axes: ['paranoid', 'reserved', 'cruel'],
        effects: { securityMonths: 24, stability: -2 },
        traitGain: 'paranoid',
        memoryTag: 'haunted'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 9: THE BASTARD'S CORONATION CLAIM (Dynastic Rival Scion)
  // --------------------------------------------------------------------------
  scene(
    'nd_bastard_1', 'bastard_claim', 1, 3, 'Dynasty & Blood', 'dynasty_drama', 'royal', 'magnate',
    'The Natural Scion\'s Banner',
    'In the tavern squares of {province}, minstrels sing of a charismatic natural kinsman—bold, open-handed, and rumored to bear the unmistakable face of your royal house. Now {actor} warns that frontier towns are cheering the young bastard more loudly than the lawful line.',
    [
      opt('welcome_at_court', 'Bring the Natural Scion to Court and Educate Them Under Your Eye', 'Turn a dangerous shadow into a loyal shield of the dynasty.', {
        cost: 60,
        axes: ['kind', 'generous', 'patient'],
        effects: { prestige: 6, stability: 4 },
        opinion: 10,
        memoryTag: 'mercy',
        next: 'nd_bastard_2'
      }),
      opt('send_to_monastery', 'Dispatch Envoys to Vest the Youth in Quiet Monastic Vows', 'A shaved crown and sacred ink end succession wars before they begin.', {
        cost: 45,
        axes: ['cautious', 'zealous', 'just'],
        effects: { legitimacy: 8, piety: 6 },
        memoryTag: 'lawgiver',
        next: 'nd_bastard_2'
      }),
      opt('silence_rumors', 'Order Bailiffs to Arrest the Minstrels and Discredit the Youth', 'False blood should never be allowed to borrow royal dignity.', {
        axes: ['cruel', 'proud', 'paranoid'],
        effects: { legitimacy: 6, stability: -5 },
        tyranny: 5,
        memoryTag: 'iron',
        next: 'nd_bastard_2'
      })
    ]
  ),
  scene(
    'nd_bastard_2', 'bastard_claim', 2, 3, 'Dynasty & Blood', 'followup', 'dispatch', 'magnate',
    'The Ring of Recognition',
    'Following "{priorChoice}", the young scion kneels at your stirrup holding an heirloom signet ring passed down by a late royal kinsman. Tears shine in their eyes: "I ask not for your throne, {ruler}—only a name my children need not hide."',
    [
      opt('cadet_charter', 'Grant a Noble Cadet House and a Frontier Command', 'Reward courage and devotion while keeping the primary succession pure.', {
        cost: 75,
        axes: ['generous', 'just', 'brave'],
        effects: { prestige: 12, morale: 8, legitimacy: 4 },
        opinion: 16,
        bond: 'sworn_ally',
        memoryTag: 'patron',
        next: 'nd_bastard_3'
      }),
      opt('deny_name', 'Take Back the Ring — The Royal Name Is Not for Bartering', 'Dynastic law survives only when its boundaries remain razor-sharp.', {
        axes: ['proud', 'just', 'cruel'],
        effects: { legitimacy: 10, prestige: 4, stability: -3 },
        opinion: -14,
        memoryTag: 'iron',
        next: 'nd_bastard_3'
      })
    ]
  ),
  scene(
    'nd_bastard_3', 'bastard_claim', 3, 3, 'Dynasty & Blood', 'followup', 'royal', 'magnate',
    'The Bloodline Settled',
    'The ballads in {province} fade into chronicle as the realm absorbs the final settlement of the natural scion\'s place beside your house.',
    [
      opt('dynastic_harmony', 'Celebrate the Unity of the Greater House', 'Every branch bends toward one crown.', {
        cost: 40,
        axes: ['gregarious', 'kind'],
        effects: { stability: 8, legitimacy: 8 },
        memoryTag: 'mercy',
        memoryText: 'Resolved the natural scion\'s claim with grace and unity'
      }),
      opt('statute_of_blood', 'Codify Strict Legitimacy Laws for Future Generations', 'Let no future pretender exploit sentimental gossip.', {
        axes: ['diligent', 'just', 'cautious'],
        effects: { legitimacy: 12, stability: 4 },
        memoryTag: 'lawgiver'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 10: THE CIPHER IN THE CHANCELLOR'S SLEEVE (Shadow Intrigue Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_cipher_1', 'chancellor_cipher', 1, 3, 'Shadow & Treason', 'court_intrigue', 'dispatch', 'councillor',
    'The Cipher in the Sleeve',
    'A wax tablet dropped during council adjournment sits under your reading lamp. Its marginal numerals are no tax tally—they match the diplomatic cipher of {foreignRealm}, listing the exact garrison strength of {province}. The handwriting belongs to {actor}, sitting at your very council table.',
    [
      opt('feed_false_intel', 'Copy the Cipher and Feed {actor} Deceptive Troop Counts', 'Turn a traitor\'s quill into a trap for {foreignRealm}.', {
        cost: 50,
        axes: ['deceitful', 'patient', 'cautious'],
        effects: { securityMonths: 15, prestige: 8 },
        memoryTag: 'cunning',
        memoryText: 'Turned {actor}\'s secret foreign cipher into a counter-intelligence trap',
        next: 'nd_cipher_2_trap'
      }),
      opt('confront_alone', 'Lock the Study Door and Place the Tablet in Front of {actor}', 'Look into a trusted advisor\'s eyes and demand the truth before blood is spilled.', {
        axes: ['honest', 'brave', 'just'],
        effects: { legitimacy: 6 },
        opinion: -14,
        memoryTag: 'lawgiver',
        next: 'nd_cipher_2_confess'
      }),
      opt('seize_midnight', 'Send Halberdiers to {actor}\'s Chambers Before Midnight', 'Treason at the council table is answered with iron chains.', {
        axes: ['wrathful', 'cruel', 'paranoid'],
        effects: { stability: -4, legitimacy: 8, securityMonths: 12 },
        opinion: -40,
        bond: 'blood_nemesis',
        tyranny: 6,
        memoryTag: 'iron',
        next: 'nd_cipher_2_confess'
      }),
      opt('sig_intrigue_network', 'Trace the Courier Chain to Uncover Every Foreign Agent in the Capital', 'Why catch one mole when you can shatter an entire spy ring?', {
        requiresSkill: { skill: 'intrigue', min: 4 },
        cost: 40,
        axes: ['deceitful', 'diligent'],
        effects: { securityMonths: 24, prestige: 12, legitimacy: 8 },
        hook: true,
        memoryTag: 'cunning',
        next: 'nd_cipher_2_trap'
      })
    ]
  ),
  scene(
    'nd_cipher_2_trap', 'chancellor_cipher', 2, 3, 'Shadow & Treason', 'followup', 'embassy', 'councillor',
    'The Double-Agent\'s Gamble',
    'Because you chose "{priorChoice}", the foreign envoy from {foreignRealm} swallowed the bait whole—redploying scouts away from the true border. Now {actor} realizes the trap has closed and falls to one knee begging for quiet mercy in exchange for full betrayal of their foreign handlers.',
    [
      opt('spare_as_asset', 'Spare {actor} on a Razor\'s Edge — Now They Spy for You', 'Mercy with a noose attached buys the sharpest spy in Christendom.', {
        axes: ['deceitful', 'patient', 'ambitious'],
        effects: { securityMonths: 18, prestige: 6 },
        hook: true,
        opinion: 8,
        memoryTag: 'cunning',
        next: 'nd_cipher_3'
      }),
      opt('execute_example', 'Make {actor}\'s Treason Public and Seize Their Estates', 'Let every foreign ambassador see the price of buying your servants.', {
        axes: ['just', 'cruel', 'wrathful'],
        effects: { gold: 130, legitimacy: 10, stability: -3 },
        opinion: -45,
        tyranny: 4,
        memoryTag: 'iron',
        next: 'nd_cipher_3'
      })
    ]
  ),
  scene(
    'nd_cipher_2_confess', 'chancellor_cipher', 2, 3, 'Shadow & Treason', 'followup', 'dispatch', 'councillor',
    'The Broken Confessor',
    'After "{priorChoice}", {actor} breaks down—claiming agents of {foreignRealm} threatened to expose a ruinous family debt unless troop tallies were leaked. "I am no traitor in my heart, {ruler}—I was cornered!"',
    [
      opt('forgive_and_pay', 'Pay Off the Foreign Blackmailers and Reclaim {actor}\'s Soul', 'A rescued man often proves more fiercely loyal than one who never fell.', {
        cost: 80,
        axes: ['kind', 'generous', 'trusting'],
        effects: { stability: 6, legitimacy: 4 },
        opinion: 32,
        bond: 'sworn_ally',
        memoryTag: 'mercy',
        next: 'nd_cipher_3'
      }),
      opt('strip_office_exile', 'Strip {actor} of Seal and Office, Banishing Them From Court', 'Pity excuses weakness, never betrayal of the realm.', {
        axes: ['just', 'cautious', 'honest'],
        effects: { legitimacy: 10, stability: 4 },
        opinion: -24,
        memoryTag: 'lawgiver',
        next: 'nd_cipher_3'
      })
    ]
  ),
  scene(
    'nd_cipher_3', 'chancellor_cipher', 3, 3, 'Shadow & Treason', 'followup', 'royal', 'councillor',
    'The Mask Falls',
    'The cipher affair concludes with the royal archives sealed under new triple locks. Envoys from {foreignRealm} bow noticeably lower at your next audience.',
    [
      opt('crown_cipher_office', 'Found a Permanent Royal Cipher Bureau', 'Never again shall foreign silver read your secrets unchallenged.', {
        cost: 65,
        axes: ['diligent', 'cautious'],
        effects: { securityMonths: 24, prestige: 10, legitimacy: 6 },
        memoryTag: 'cunning',
        memoryText: 'Established the Royal Cipher Bureau after unmasking foreign spies'
      }),
      opt('open_diplomacy', 'Send the Intercepted Cipher Back to {foreignRealm} With a Wax Rose', 'Nothing humbles a rival court like knowing you read their secrets for months.', {
        axes: ['proud', 'gregarious', 'brave'],
        effects: { prestige: 16, legitimacy: 6 },
        memoryTag: 'valor',
        echo: {
          delay: 7,
          title: 'Echo of the Wax Rose',
          text: 'Diplomats across neighboring courts still recount how {ruler} mocked {foreignRealm}\'s spymasters with a single wax rose.',
          kind: 'valor',
          effects: { prestige: 8 }
        }
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 11: THE BLACKMAILER'S BARGAIN (Secrets & Hooks Drama)
  // --------------------------------------------------------------------------
  scene(
    'nd_blackmail_1', 'blackmailer_bargain', 1, 3, 'Shadow & Treason', 'court_intrigue', 'dispatch', 'magnate',
    'The Velvet Envelope',
    'Upon your pillow lies an unsealed parchment containing intimate proof of an old indiscretion within the royal household. A single line sits beneath it, written in the cramped hand of {actor} of {actorHouse}: "Confirm my wardship over {province}\'s revenues before Sunday vespers, and ashes shall eat this ink."',
    [
      opt('confess_openly', 'Read the Secret Yourself Before the Court — Strip the Knife of Its Edge', 'A ruler who owns their flaws cannot be owned by shadows.', {
        axes: ['honest', 'brave', 'humble'],
        effects: { prestige: -6, legitimacy: 10, stability: 4 },
        opinion: -20,
        memoryTag: 'lawgiver',
        memoryText: 'Defied {actor}\'s blackmail by speaking the truth openly before court',
        next: 'nd_blackmail_2'
      }),
      opt('pay_hush_gold', 'Pay {actor} Quietly to Buy Back the Parchment', 'Scandal kills dynasties faster than silver spent in silence.', {
        cost: 95,
        axes: ['cautious', 'reserved', 'coward'],
        effects: { stability: 4, prestige: -2 },
        opinion: 12,
        memoryTag: 'cunning',
        next: 'nd_blackmail_2'
      }),
      opt('counter_dirt', 'Unleash Your Informants to Dig Up {actorHouse}\'s Own Buried Sins', 'Fight parchment with deadlier parchment.', {
        cost: 55,
        axes: ['deceitful', 'wrathful', 'ambitious'],
        effects: { prestige: 6 },
        hook: true,
        opinion: -24,
        bond: 'blood_nemesis',
        memoryTag: 'cunning',
        next: 'nd_blackmail_2'
      })
    ]
  ),
  scene(
    'nd_blackmail_2', 'blackmailer_bargain', 2, 3, 'Shadow & Treason', 'followup', 'dispatch', 'magnate',
    'The Second Letter',
    'After you chose "{priorChoice}", court whisperers buzz like hornets in the galleries. {actor} requests a private audience by the cloister arches, eyes glittering with calculation.',
    [
      opt('crush_blackmailer', 'Seize {actor}\'s Signet and Strip Their Court Privileges', 'Let the nobles remember that threatening the throne is fatal.', {
        axes: ['wrathful', 'cruel', 'proud'],
        effects: { legitimacy: 8, stability: -4 },
        opinion: -30,
        tyranny: 5,
        memoryTag: 'iron',
        next: 'nd_blackmail_3'
      }),
      opt('truce_of_silence', 'Agree to Mutual Silence and Formal Reconciliation', 'Bury both knives beneath silk.', {
        axes: ['patient', 'cautious', 'deceitful'],
        effects: { stability: 8 },
        opinion: 10,
        memoryTag: 'cunning',
        next: 'nd_blackmail_3'
      })
    ]
  ),
  scene(
    'nd_blackmail_3', 'blackmailer_bargain', 3, 3, 'Shadow & Treason', 'followup', 'royal', 'magnate',
    'Quiet in the Galleries',
    'The gossip finally recedes from the banquet tables of {realm}. Only you and {actor} know how close the court came to open scandal.',
    [
      opt('strengthen_house_honor', 'Commission Royal Chroniclers to Celebrate Your Dynasty\'s Virtues', 'History remembers the songs you fund, not the whispers you outlasted.', {
        cost: 55,
        axes: ['proud', 'gregarious', 'generous'],
        effects: { prestige: 12, legitimacy: 8 },
        memoryTag: 'patron'
      }),
      opt('keep_ledger_of_sins', 'Keep a Locked Black Book of Every Noble\'s Weaknesses', 'Never again will you enter a shadow war unarmed.', {
        axes: ['paranoid', 'deceitful'],
        effects: { securityMonths: 18 },
        traitGain: 'master-schemer',
        memoryTag: 'cunning',
        memoryText: 'Compiled a secret royal black-book of court leverage'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 12: THE MIDNIGHT COUNCIL (Estate Revolt & Political Crisis)
  // --------------------------------------------------------------------------
  scene(
    'nd_midnight_council_1', 'midnight_council', 1, 3, 'Estates & Revolt', 'low_stability', 'dispatch', 'magnate',
    'Lanterns Behind Locked Doors',
    'At the third watch of the night, four hooded litters arrive at the townhouse of {actor}. Inside, magnates from {province} and disgruntled guild wardens are drafting a "Remonstrance of the Estates" demanding veto power over royal taxes and military levies.',
    [
      opt('walk_in_unannounced', 'Enter the Townhouse Yourself With Only Two Torchbearers', 'Look conspirators in the face while the ink is still wet.', {
        axes: ['brave', 'proud', 'honest'],
        effects: { prestige: 14, legitimacy: 10 },
        opinion: -6,
        memoryTag: 'valor',
        memoryText: 'Walked unannounced into the Midnight Council of rebellious magnates',
        next: 'nd_midnight_council_2'
      }),
      opt('invite_to_palace', 'Preempt Them by Summoning an Official Parliament of Estates Tomorrow', 'Steal their thunder by turning rebellion into royal procedure.', {
        cost: 50,
        axes: ['patient', 'just', 'gregarious'],
        effects: { stability: 10, legitimacy: 6 },
        opinion: 16,
        memoryTag: 'lawgiver',
        next: 'nd_midnight_council_2'
      }),
      opt('surround_house', 'Ring the Street With Pikemen and Seize the Draft Remonstrance', 'A remonstrance signed in secret is treason in fine handwriting.', {
        axes: ['cruel', 'wrathful', 'paranoid'],
        effects: { stability: -6, legitimacy: 6 },
        opinion: -28,
        tyranny: 8,
        grievance: { target: 'actor', reason: 'raided the estate remonstrance meeting', severity: 42 },
        memoryTag: 'iron',
        next: 'nd_midnight_council_2'
      })
    ]
  ),
  scene(
    'nd_midnight_council_2', 'midnight_council', 2, 3, 'Estates & Revolt', 'followup', 'royal', 'magnate',
    'The Articles of Grievance',
    'After you chose "{priorChoice}", the estates present three formal grievances: war-tax fatigue in {province}, unchecked royal patronage, and exclusion from foreign treaty counsel.',
    [
      opt('grant_fiscal_oversight', 'Grant Estates a Formal Voice on Extraordinary War Taxes', 'Trade a measure of autocracy for ironclad stability and richer voluntary subsidies.', {
        axes: ['just', 'humble', 'patient'],
        effects: { stability: 12, legitimacy: 8, gold: 80 },
        opinion: 22,
        memoryTag: 'lawgiver',
        next: 'nd_midnight_council_3'
      }),
      opt('divide_estates', 'Grant Burghers Trade Perks While Denying the Landed Lords', 'An estate coalition splinters the moment half of it gets paid.', {
        cost: 55,
        axes: ['deceitful', 'ambitious', 'greedy'],
        effects: { stability: 4, gold: 65 },
        opinion: -16,
        memoryTag: 'cunning',
        next: 'nd_midnight_council_3'
      })
    ]
  ),
  scene(
    'nd_midnight_council_3', 'midnight_council', 3, 3, 'Estates & Revolt', 'followup', 'royal', 'magnate',
    'Dawn Over the Chancery',
    'The Remonstrance crisis settles into the constitutional memory of {realm}. Both nobles and burghers look to your closing proclamation.',
    [
      opt('concord_of_estates', 'Sign the Concord of {year} Binding Crown and Estates', 'Peace at home frees your banners abroad.', {
        cost: 45,
        axes: ['just', 'generous', 'patient'],
        effects: { stability: 12, legitimacy: 10 },
        opinion: 16,
        bond: 'sworn_ally',
        memoryTag: 'lawgiver',
        memoryText: 'Forged the Concord of {year} with the assembled estates'
      }),
      opt('absolutist_seal', 'Dissolve the Assembly and Proclaim Sole Sovereign Prerogative', 'One monarch, one seal, one law.', {
        axes: ['proud', 'ambitious', 'arbitrary'],
        effects: { prestige: 14, legitimacy: 6, stability: -5 },
        opinion: -16,
        memoryTag: 'iron'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 13: THE PROPHET OF THE BURNT SQUARE (Faith & Heresy Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_prophet_1', 'burnt_square_prophet', 1, 3, 'Faith & Heresy', 'faith_drama', 'pilgrims', 'bishop',
    'The Prophet of the Burnt Square',
    'Crowds swell three-deep around a barefoot preacher in {province} who flings silver coins into the gutter, crying that gilded temples and royal taxes have hollowed out true faith. Your faith advisor {actor} arrives breathless: "Strike the heresy down today, {ruler}, or half the parishes will stop paying tithes by harvest!"',
    [
      opt('public_disputation', 'Summon the Preacher to an Open Theological Debate at the Palace', 'Meet burning conviction with learned reason rather than quick flames.', {
        cost: 45,
        axes: ['patient', 'just', 'cynical', 'humble'],
        effects: { piety: 8, stability: 4, research: 10 },
        opinion: -8,
        memoryTag: 'lawgiver',
        memoryText: 'Hosted a royal disputation with the Prophet of {province}',
        next: 'nd_prophet_2'
      }),
      opt('arrest_inquisition', 'Authorize {actor} to Arrest the Preacher and Disperse the Square', 'Orthodoxy is the mortar holding a fractured realm together.', {
        axes: ['zealous', 'cruel', 'arbitrary'],
        effects: { piety: 14, stability: -5, unrest: 4 },
        opinion: 22,
        memoryTag: 'iron',
        memoryText: 'Ordered the arrest of the reforming preacher in {province}',
        next: 'nd_prophet_2'
      }),
      opt('embrace_reform', 'Walk Barefoot to Hear the Sermon and Promise Clerical Reform', 'Harness popular devotion to humble corrupt prelates and win the commoners\' hearts.', {
        cost: 40,
        axes: ['humble', 'kind', 'generous'],
        effects: { legitimacy: 10, stability: 6, piety: 6 },
        opinion: -22,
        memoryTag: 'mercy',
        next: 'nd_prophet_2'
      }),
      opt('sig_scholar_scripture', 'Expose the Preacher\'s Doctrinal Contradictions Yourself in Classical Verse', 'Silence fanaticism with dazzling sovereign erudition.', {
        requiresTrait: ['scholar-king', 'diligent', 'cultured'],
        axes: ['diligent', 'proud'],
        effects: { prestige: 14, piety: 12, research: 15, stability: 8 },
        opinion: 16,
        memoryTag: 'lawgiver',
        next: 'nd_prophet_2'
      })
    ]
  ),
  scene(
    'nd_prophet_2', 'burnt_square_prophet', 2, 3, 'Faith & Heresy', 'followup', 'pilgrims', 'bishop',
    'The Trial of Fire',
    'After your choice ("{priorChoice}"), pamphlets flutter through the market alleys of {province}. Devout artisans beg for mercy, while {actor} insists that wavering now will invite foreign religious condemnation.',
    [
      opt('charitable_orders', 'Channel the Movement Into Crown-Chartered Hospitals and Alms', 'Turn fiery zeal into stone orphanages and grateful prayers.', {
        cost: 80,
        axes: ['kind', 'generous', 'patient'],
        effects: { piety: 14, stability: 10, legitimacy: 6 },
        opinion: 12,
        memoryTag: 'patron',
        next: 'nd_prophet_3'
      }),
      opt('iron_orthodoxy', 'Enforce Strict Confessions of Faith Across Every Guild', 'Better ten quiet malcontents than one burning province.', {
        axes: ['zealous', 'cruel', 'cautious'],
        effects: { piety: 16, stability: -3, legitimacy: 6 },
        opinion: 20,
        tyranny: 4,
        memoryTag: 'iron',
        next: 'nd_prophet_3'
      })
    ]
  ),
  scene(
    'nd_prophet_3', 'burnt_square_prophet', 3, 3, 'Faith & Heresy', 'followup', 'pilgrims', 'bishop',
    'The Bells of Reconciliation',
    'Incense drifts over the cathedral steps as the spiritual storm subsides. The chronicle awaits your closing stamp on the affair of {province}.',
    [
      opt('pillar_decree', 'Proclaim Yourself Guardian of Both Faith and Poor', 'Unite altar and commons beneath a single pious banner.', {
        cost: 45,
        axes: ['zealous', 'generous'],
        effects: { piety: 16, legitimacy: 10, stability: 6 },
        traitGain: 'devoted',
        memoryTag: 'patron',
        memoryText: 'Healed the spiritual schism of {province} through royal charity'
      }),
      opt('crown_over_altar', 'Assert That Crown Law Stands Above Street Preachers and Prelates Alike', 'God rules heaven; the sovereign rules earth.', {
        axes: ['cynical', 'proud', 'ambitious'],
        effects: { legitimacy: 12, prestige: 10, piety: -4 },
        memoryTag: 'iron'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 14: THE LEGATE'S ANATHEMA (Clerical Power Struggle)
  // --------------------------------------------------------------------------
  scene(
    'nd_legate_1', 'legates_anathema', 1, 3, 'Faith & Heresy', 'faith_drama', 'pilgrims', 'bishop',
    'The Legate\'s Ultimatum',
    'A stern religious legate enters without bowing, unrolling a parchment demanding full clerical tax exemption across {realm}. "Render unto sacred estates what is sacred, {ruler}," declares {actor}, "lest the altars fall silent across your kingdom."',
    [
      opt('tax_clergy_anyway', 'Refuse — Sacred Lands Protected by Royal Steel Must Pay Royal Coin', 'Defend the treasury even at the risk of thunder from the pulpits.', {
        axes: ['greedy', 'cynical', 'brave'],
        effects: { gold: 135, piety: -10, prestige: 8 },
        opinion: -24,
        memoryTag: 'iron',
        next: 'nd_legate_2'
      }),
      opt('concordat_compromise', 'Negotiate a Royal Concordat Sharing Tithes for Realm Defense', 'Split the silver and keep the bells ringing in your favor.', {
        cost: 45,
        axes: ['patient', 'just', 'cautious'],
        effects: { piety: 10, legitimacy: 8, stability: 6 },
        opinion: 16,
        memoryTag: 'lawgiver',
        next: 'nd_legate_2'
      }),
      opt('humble_submission', 'Kneel Before the Altar and Confirm Sacred Immunities', 'Win immense spiritual prestige and clergy loyalty at fiscal cost.', {
        cost: 80,
        axes: ['zealous', 'humble', 'generous'],
        effects: { piety: 22, legitimacy: 10 },
        opinion: 28,
        bond: 'sworn_ally',
        memoryTag: 'mercy',
        next: 'nd_legate_2'
      })
    ]
  ),
  scene(
    'nd_legate_2', 'legates_anathema', 2, 3, 'Faith & Heresy', 'followup', 'pilgrims', 'bishop',
    'Pulpits and Parishes',
    'After you chose "{priorChoice}", parish priests across {province} read pastoral letters commenting on your piety. {actor} asks whether the Crown will now sponsor a great pilgrimage shrine.',
    [
      opt('sponsor_shrine', 'Fund a Pilgrim Waystation and Endow Scholars', 'Turn tension into enduring moral authority.', {
        cost: 70,
        axes: ['generous', 'zealous'],
        effects: { piety: 15, prestige: 10, stability: 6 },
        opinion: 18,
        memoryTag: 'patron',
        next: 'nd_legate_3'
      }),
      opt('audit_abbeys', 'Audit Abbey Granaries to Ensure Charity Reaches the Poor', 'Hold the clergy to their own vows.', {
        axes: ['just', 'diligent', 'cynical'],
        effects: { gold: 80, legitimacy: 8 },
        opinion: -12,
        memoryTag: 'lawgiver',
        next: 'nd_legate_3'
      })
    ]
  ),
  scene(
    'nd_legate_3', 'legates_anathema', 3, 3, 'Faith & Heresy', 'followup', 'royal', 'bishop',
    'The Sacred Balance',
    'The legate prepares to depart {realm}, carrying word of your reign to spiritual authorities across the continent.',
    [
      opt('blessing_scroll', 'Receive the Legate\'s Formal Blessing Before the Assembled Court', 'Seal religious harmony across the realm.', {
        cost: 35,
        axes: ['zealous', 'gregarious'],
        effects: { piety: 12, legitimacy: 10 },
        opinion: 14,
        memoryTag: 'patron'
      }),
      opt('sovereign_independence', 'Send the Legate Home With Polite Gifts and Unbent Crown Law', 'Respect the temple; surrender nothing of the throne.', {
        axes: ['proud', 'just'],
        effects: { prestige: 12, legitimacy: 8 },
        memoryTag: 'lawgiver'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 15: THE WEEPING RELIC (Faith vs Skepticism Drama)
  // --------------------------------------------------------------------------
  scene(
    'nd_relic_1', 'weeping_relic', 1, 3, 'Faith & Wonder', 'faith_drama', 'pilgrims', 'bishop',
    'The Weeping Reliquary of {province}',
    'Thousands of pilgrims jam the roads to {province}, swearing an ancient carved reliquary weeps fragrant oil at dusk. Innkeepers grow rich overnight—yet your physician whispers that a clever tin tube hidden inside the plinth may be behind the miracle.',
    [
      opt('proclaim_miracle', 'Proclaim a True Miracle and Tax the Pilgrim Market Fair', 'Faith warms hearts and silver fills granaries—why spoil both?', {
        axes: ['greedy', 'deceitful', 'gregarious'],
        effects: { gold: 130, piety: 10, prestige: 6 },
        opinion: 14,
        memoryTag: 'cunning',
        next: 'nd_relic_2'
      }),
      opt('inspect_truth', 'Order a Quiet Scholarly Inspection of the Reliquary', 'True faith has no need of tin-smiths\' tricks.', {
        cost: 35,
        axes: ['honest', 'just', 'cynical', 'diligent'],
        effects: { research: 14, legitimacy: 6 },
        opinion: -10,
        memoryTag: 'lawgiver',
        next: 'nd_relic_2'
      }),
      opt('kneel_devoutly', 'Journey Bare-Headed to {province} and Pray Beside the Commoners', 'Whether miracle or mystery, a humble sovereign moves mountains.', {
        cost: 50,
        axes: ['zealous', 'humble', 'kind'],
        effects: { piety: 18, stability: 8, legitimacy: 8 },
        opinion: 20,
        memoryTag: 'mercy',
        next: 'nd_relic_2'
      })
    ]
  ),
  scene(
    'nd_relic_2', 'weeping_relic', 2, 3, 'Faith & Wonder', 'followup', 'scholar', 'bishop',
    'The Goldsmith\'s Secret',
    'After "{priorChoice}", a nervous local artisan confesses he repaired the plinth last winter—though he swears he placed no trickery inside, only sealed a crack with pine resin that warms in candlelight.',
    [
      opt('gentle_truth', 'Explain the Natural Cause Gently Without Shaming the Pilgrims', 'Honor honest devotion while respecting truth.', {
        axes: ['kind', 'honest', 'patient'],
        effects: { research: 10, stability: 6, legitimacy: 6 },
        memoryTag: 'lawgiver',
        next: 'nd_relic_3'
      }),
      opt('hush_artisan', 'Pay the Artisan to Keep Silent and Protect the Pilgrim Trade', 'Let {province} prosper in peace.', {
        cost: 40,
        axes: ['deceitful', 'greedy'],
        effects: { gold: 110, trade: 8 },
        memoryTag: 'cunning',
        next: 'nd_relic_3'
      })
    ]
  ),
  scene(
    'nd_relic_3', 'weeping_relic', 3, 3, 'Faith & Wonder', 'followup', 'pilgrims', 'bishop',
    'The Shrine\'s Enduring Name',
    'Autumn winds sweep the road to {province}, where the shrine still stands as a monument to the year the court tested faith and reason.',
    [
      opt('build_hospice', 'Turn the Shrine Proceeds Into a Pilgrim Hospital', 'Let every coin spent in wonder heal real suffering.', {
        cost: 55,
        axes: ['generous', 'kind'],
        effects: { piety: 12, stability: 10, legitimacy: 6 },
        memoryTag: 'patron',
        memoryText: 'Built the Pilgrim Hospital of {province} from the Weeping Relic offerings'
      }),
      opt('archive_inquiry', 'Publish the Royal Inquiry in the Palace Library', 'Scholars abroad applaud your court\'s fearless intellect.', {
        axes: ['diligent', 'cynical'],
        effects: { research: 18, prestige: 10 },
        traitGain: 'scholar-king',
        memoryTag: 'lawgiver'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 16: THE ENVOY'S INSULT (Diplomatic Brinkmanship & Coalitions)
  // --------------------------------------------------------------------------
  scene(
    'nd_envoy_1', 'envoys_insult', 1, 3, 'Diplomacy & Pride', 'foreign_tension', 'embassy', 'foreign',
    'The Envoy\'s Poisoned Compliment',
    'Before a packed throne room, the ambassador of {foreignRealm} bows half an inch too shallowly and presents a gilt cage holding a clipped hawk. "My master sends a bird suited to {realm}\'s borders," he smiles smoothly. "Content to perch where greater wings cast shadow." Every lord in the hall freezes, hand drifting toward his hilt.',
    [
      opt('open_cage', 'Snap Open the Cage Door and Send the Envoy Back With a Drawn Spur', 'Answer insolence with unmistakable royal steel.', {
        axes: ['brave', 'proud', 'wrathful'],
        effects: { prestige: 16, morale: 8 },
        opinion: 16,
        memoryTag: 'valor',
        memoryText: 'Answered {foreignRealm}\'s veiled insult with a royal spur before the court',
        next: 'nd_envoy_2_defy'
      }),
      opt('icy_wit', 'Thank the Envoy Smoothly and Gift Him a Mirror Framed in Iron', 'Mockery answered with colder elegance wounds deeper than shouting.', {
        axes: ['patient', 'gregarious', 'deceitful'],
        effects: { prestige: 12, legitimacy: 8 },
        opinion: 10,
        memoryTag: 'cunning',
        next: 'nd_envoy_2_wit'
      }),
      opt('peace_gesture', 'Smile Past the Slight and Invite the Envoy to Private Trade Talks', 'Pride never fed a starving winter province; peace buys time.', {
        cost: 40,
        axes: ['cautious', 'humble', 'patient'],
        effects: { stability: 8, prestige: -6, trade: 8 },
        memoryTag: 'mercy',
        next: 'nd_envoy_2_wit'
      }),
      opt('sig_polyglot_turn', 'Reply in {foreignRealm}\'s Own High Court Dialect, Quoting Their Ancestral Treaties', 'Leave the ambassador stammering before his own retinue.', {
        requiresTrait: ['polyglot', 'cultured', 'gregarious'],
        axes: ['gregarious', 'proud'],
        effects: { prestige: 20, legitimacy: 10, stability: 6 },
        opinion: 18,
        memoryTag: 'lawgiver',
        next: 'nd_envoy_2_wit'
      })
    ]
  ),
  scene(
    'nd_envoy_2_defy', 'envoys_insult', 2, 3, 'Diplomacy & Pride', 'followup', 'riders', 'foreign',
    'Skirmish at the Milestone',
    'Stung by your defiance ("{priorChoice}"), outriders from {foreignRealm} cross the boundary stones near {province} to rustle cattle and test your resolve.',
    [
      opt('counter_raid', 'Unleash Your Frontier Horsemen to Drive Them Back With Interest', 'Strike fast and make every neighbor respect your marches.', {
        cost: 55,
        axes: ['brave', 'wrathful'],
        effects: { prestige: 12, morale: 10, gold: 60 },
        memoryTag: 'valor',
        next: 'nd_envoy_3'
      }),
      opt('fortify_border', 'Fortify the Crossing and Demand Formal Reparations via Envoys', 'Hold the moral high ground while showing cold readiness.', {
        cost: 45,
        axes: ['cautious', 'just'],
        effects: { legitimacy: 10, stability: 6 },
        memoryTag: 'lawgiver',
        next: 'nd_envoy_3'
      })
    ]
  ),
  scene(
    'nd_envoy_2_wit', 'envoys_insult', 2, 3, 'Diplomacy & Pride', 'followup', 'embassy', 'foreign',
    'The Second Embassy',
    'After "{priorChoice}", a quieter, far more courteous envoy arrives from {foreignRealm}, bearing sealed trade proposals and an oblique apology from rival ministers.',
    [
      opt('sign_detente', 'Sign a Frontier Merchant Accord to Ease Coalition Tensions', 'Convert a rival\'s bluff into prosperous peace.', {
        cost: 35,
        axes: ['patient', 'generous', 'just'],
        effects: { trade: 12, stability: 8, legitimacy: 6 },
        memoryTag: 'patron',
        next: 'nd_envoy_3'
      }),
      opt('extract_concessions', 'Press the Advantage and Demand Preferential Tariffs', 'Let them pay silver for their earlier arrogance.', {
        axes: ['greedy', 'ambitious', 'proud'],
        effects: { gold: 120, prestige: 8 },
        memoryTag: 'cunning',
        next: 'nd_envoy_3'
      })
    ]
  ),
  scene(
    'nd_envoy_3', 'envoys_insult', 3, 3, 'Diplomacy & Pride', 'followup', 'royal', 'foreign',
    'Reputation Beyond the Borders',
    'Across foreign chanceries, the tale of the clipped hawk and your response now shapes how rival crowns judge {ruler}.',
    [
      opt('hawk_banner', 'Embroider an Unchained Falcon Upon Your Diplomatic Banners', 'Let every envoy who enters your hall remember the lesson.', {
        axes: ['proud', 'brave'],
        effects: { prestige: 14, legitimacy: 8 },
        memoryTag: 'valor',
        memoryText: 'Turned {foreignRealm}\'s clipped-hawk insult into a famed royal emblem'
      }),
      opt('grand_embassy', 'Endow a Permanent Foreign Chancery for Calm Statecraft', 'Great powers win as many provinces with ink as with cannon.', {
        cost: 55,
        axes: ['patient', 'diligent', 'gregarious'],
        effects: { legitimacy: 10, stability: 8, trade: 8 },
        memoryTag: 'lawgiver'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 17: THE COALITION'S SECRET OFFER (Diplomatic Wedge Drama)
  // --------------------------------------------------------------------------
  scene(
    'nd_coalition_1', 'coalition_wedge', 1, 3, 'Diplomacy & Intrigue', 'foreign_tension', 'embassy', 'foreign',
    'A Whisper From Inside the Coalition',
    'An unmarked merchant barge slips into the capital docks at midnight. Its passenger carries a ring from the privy council of {foreignRealm}: "Our neighbors grow shrill with fear of {realm}," the secret note reads. "Grant us a quiet frontier guarantee and modest gold, and we will sabotage their coalition councils from within."',
    [
      opt('fund_wedge', 'Accept the Secret Pact and Send Gold in Unmarked Barrels', 'A coalition fractured from within dies without a single pitched battle.', {
        cost: 95,
        axes: ['deceitful', 'ambitious', 'cautious'],
        effects: { prestige: 8, stability: 6 },
        memoryTag: 'cunning',
        memoryText: 'Secretly bought a wedge inside rival diplomatic councils',
        next: 'nd_coalition_2'
      }),
      opt('expose_doublecross', 'Forward Their Treacherous Letter to Their Own Allies', 'Sow wild mutual distrust among your rivals at zero cost in gold.', {
        axes: ['deceitful', 'wrathful', 'bold'],
        effects: { prestige: 12, legitimacy: 4 },
        memoryTag: 'cunning',
        next: 'nd_coalition_2'
      }),
      opt('refuse_honorably', 'Refuse Backroom Treachery — Offer Open Detente Talks Instead', 'Trust earned in daylight outlasts bought whispers.', {
        axes: ['honest', 'just', 'brave'],
        effects: { legitimacy: 10, prestige: 6 },
        memoryTag: 'lawgiver',
        next: 'nd_coalition_2'
      })
    ]
  ),
  scene(
    'nd_coalition_2', 'coalition_wedge', 2, 3, 'Diplomacy & Intrigue', 'followup', 'embassy', 'foreign',
    'Crack in the Alliance',
    'Word arrives that after "{priorChoice}", envoys of {foreignRealm} quarreled fiercely at their own summit. Your court chancellor {actor} asks how deeply to press the diplomatic opening.',
    [
      opt('marriage_feeler', 'Propose a Royal Betrothal and Border Trade Charter', 'Seal the crack with silk and shared profit.', {
        cost: 60,
        axes: ['gregarious', 'patient', 'generous'],
        effects: { legitimacy: 8, trade: 10, stability: 6 },
        memoryTag: 'patron',
        next: 'nd_coalition_3'
      }),
      opt('military_drill', 'Stage a Grand Military Review Along the Frontier', 'Remind hesitant neighbors what happens when coalitions break.', {
        cost: 40,
        axes: ['brave', 'proud', 'ambitious'],
        effects: { prestige: 12, morale: 8 },
        memoryTag: 'valor',
        next: 'nd_coalition_3'
      })
    ]
  ),
  scene(
    'nd_coalition_3', 'coalition_wedge', 3, 3, 'Diplomacy & Intrigue', 'followup', 'royal', 'foreign',
    'The Shifting Balance',
    'The diplomatic storm clears over the borderlands, leaving {realm} either respected for steel, admired for statesmanship, or feared for shadow craft.',
    [
      opt('codify_treaty', 'Inscribe the Border Understanding in the Great Seal Book', 'Peace on one flank secures victory on another.', {
        axes: ['just', 'patient'],
        effects: { stability: 10, legitimacy: 8 },
        memoryTag: 'lawgiver'
      }),
      opt('network_informants', 'Keep Permanent Diplomatic Listeners in {foreignRealm}', 'Never be surprised by a rival summit again.', {
        cost: 50,
        axes: ['deceitful', 'paranoid'],
        effects: { securityMonths: 18, prestige: 6 },
        memoryTag: 'cunning'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 18: THE HOSTAGE PRINCE'S PLEA (Mercy vs Iron Morality)
  // --------------------------------------------------------------------------
  scene(
    'nd_hostage_1', 'hostage_plea', 1, 3, 'Honor & Mercy', 'foreign_tension', 'royal', 'foreign',
    'The Ward Who Did Not Break the Truce',
    'A young noble hostage from {foreignRealm}, educated at your court for three years, kneels pale and trembling in the courtyard. Their father\'s raiders have violated a border truce in {province}. Your generals demand harsh retaliation under ancient law—yet your own children play chess with this ward every afternoon.',
    [
      opt('spare_and_adopt', 'Lift the Ward to Their Feet — The Innocent Do Not Pay for Fathers\' Lies', 'Shock both courts with unforgettable magnanimity.', {
        axes: ['kind', 'just', 'generous', 'humble'],
        effects: { legitimacy: 10, piety: 10, prestige: 6 },
        opinion: 16,
        memoryTag: 'mercy',
        memoryText: 'Spared a foreign royal ward despite a broken border truce',
        next: 'nd_hostage_2'
      }),
      opt('tower_confinement', 'Move the Ward to Strict Tower Confinement Until Reparations Arrive', 'Use the hostage as lawful diplomatic leverage without staining your hands with blood.', {
        axes: ['cautious', 'just', 'patient'],
        effects: { stability: 6, gold: 80 },
        memoryTag: 'lawgiver',
        next: 'nd_hostage_2'
      }),
      opt('harsh_example', 'Make a Ruthless Public Example to Terrify Every Oath-Breaker', 'Fear keeps truces better than soft tears.', {
        axes: ['cruel', 'wrathful', 'arbitrary'],
        effects: { prestige: 8, stability: -6, legitimacy: -8 },
        tyranny: 12,
        memoryTag: 'iron',
        memoryText: 'Punished a foreign ward harshly to avenge a broken truce',
        next: 'nd_hostage_2'
      })
    ]
  ),
  scene(
    'nd_hostage_2', 'hostage_plea', 2, 3, 'Honor & Mercy', 'followup', 'embassy', 'foreign',
    'Letters Across the Border',
    'Word of "{priorChoice}" flies across the frontier. Envoys from {foreignRealm} arrive in haste, visibly shaken by the moral weight of your decision.',
    [
      opt('demand_silver_peace', 'Secure Border Restitution and Confirm Renewed Peace', 'Turn moral leverage into real security for {province}.', {
        axes: ['just', 'diligent'],
        effects: { gold: 100, stability: 8, legitimacy: 6 },
        memoryTag: 'lawgiver',
        next: 'nd_hostage_3'
      }),
      opt('release_with_gifts', 'Send the Ward Home Laden With Books and Royal Gifts', 'Plant an admirer inside {foreignRealm}\'s future throne room.', {
        cost: 50,
        axes: ['generous', 'kind', 'gregarious'],
        effects: { prestige: 14, piety: 8 },
        memoryTag: 'mercy',
        echo: {
          delay: 12,
          title: 'The Grateful Prince of {foreignRealm}',
          text: 'The former ward speaks warmly of {ruler}\'s mercy in {foreignRealm}\'s court, softening hawks who urged war.',
          kind: 'mercy',
          effects: { prestige: 10, stability: 5 }
        },
        next: 'nd_hostage_3'
      })
    ]
  ),
  scene(
    'nd_hostage_3', 'hostage_plea', 3, 3, 'Honor & Mercy', 'followup', 'royal', 'foreign',
    'A Name Spoken in Foreign Halls',
    'Years from now, bards will measure {ruler}\'s soul by what happened in that courtyard.',
    [
      opt('chivalric_code', 'Proclaim a Royal Code of Honorable Captivity', 'Establish civilized rules of war remembered across the era.', {
        axes: ['just', 'kind', 'honest'],
        effects: { prestige: 12, legitimacy: 10, piety: 6 },
        memoryTag: 'mercy'
      }),
      opt('grim_realism', 'Keep the Lesson Quiet — Statecraft Is Not a Ballad', 'Let others argue over virtue while {realm} endures.', {
        axes: ['cynical', 'cautious'],
        effects: { stability: 8 },
        memoryTag: 'cunning'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 19: THE SLEEPLESS THRONE (CK3+ High-Stress Psychological Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_sleepless_1', 'sleepless_throne', 1, 3, 'Mind & Crown', 'high_stress', 'fever', 'ally',
    'The Sleepless Throne',
    'Three nights without sleep. Candle-wax pools like pale bone across the war maps of {realm}, and every rustle behind the tapestry sounds like a dagger being drawn. Your companion {actor} finds you still dressed in coronation robes at dawn. "You are tearing yourself apart, {ruler}," {actor} whispers. "Put down the quill before the crown breaks you."',
    [
      opt('confide_truth', 'Let the Mask Fall and Confide Your Fears to {actor}', 'No monarch was made of iron alone; shared grief loses half its weight.', {
        axes: ['honest', 'humble', 'trusting', 'gregarious'],
        effects: { stress: -28, stability: 4 },
        opinion: 24,
        bond: 'sworn_ally',
        memoryTag: 'mercy',
        memoryText: 'Confided the dark weight of kingship to {actor} at dawn',
        next: 'nd_sleepless_2_heal'
      }),
      opt('work_harder', 'Wave {actor} Away — Sleep Is for Those Without Realms to Hold', 'Pour cold water over your face and double-check every provincial ledger until your fingers cramp.', {
        axes: ['diligent', 'proud', 'reserved'],
        effects: { stress: 18, gold: 80, legitimacy: 6 },
        opinion: -10,
        memoryTag: 'iron',
        next: 'nd_sleepless_2_dark'
      }),
      opt('suspect_companion', 'Stare Coldly at {actor}: "Who Sent You to Measure My Weakness?"', 'Even an old friend\'s pity feels like a probe for treason.', {
        axes: ['paranoid', 'wrathful', 'cruel'],
        effects: { stress: 12, stability: -4 },
        opinion: -30,
        traitGain: 'paranoid',
        memoryTag: 'haunted',
        next: 'nd_sleepless_2_dark'
      }),
      opt('sig_poet_solace', 'Set Down the War Maps and Write Until the Storm Inside Turns to Verse', 'Master inner terror by giving it form and cadence.', {
        requiresTrait: ['poet', 'scholar-king', 'patient', 'cultured'],
        axes: ['patient', 'cultured'],
        effects: { stress: -36, prestige: 12, legitimacy: 6 },
        traitGain: 'inspired',
        memoryTag: 'patron',
        next: 'nd_sleepless_2_heal'
      })
    ]
  ),
  scene(
    'nd_sleepless_2_heal', 'sleepless_throne', 2, 3, 'Mind & Crown', 'followup', 'scholar', 'ally',
    'The Mirror of Kings',
    'Since that dawn ("{priorChoice}"), the crushing tightness in your chest has begun to loosen. Walking the palace gardens with {actor}, you pass a stone sundial carved with an ancient proverb: *He who conquers himself governs twice.*',
    [
      opt('delegate_wisely', 'Delegate Routine Audits to Trusted Stewards and Guard Your Clarity', 'A clear sovereign sees threats ten months sooner than an exhausted one.', {
        axes: ['patient', 'trusting', 'just'],
        effects: { stress: -22, stability: 8, legitimacy: 6 },
        opinion: 14,
        memoryTag: 'lawgiver',
        next: 'nd_sleepless_3'
      }),
      opt('royal_retreat', 'Spend a Quiet Week Hunting and Reading Outside the Capital Walls', 'Return to the throne room with steady hands.', {
        cost: 45,
        axes: ['temperate', 'humble', 'brave'],
        effects: { stress: -30, prestige: 6 },
        memoryTag: 'mercy',
        next: 'nd_sleepless_3'
      })
    ]
  ),
  scene(
    'nd_sleepless_2_dark', 'sleepless_throne', 2, 3, 'Mind & Crown', 'followup', 'fever', 'ally',
    'Shadows in the Tapestry',
    'After "{priorChoice}", courtiers speak in hushed tones whenever you pass. Your physician warns that sleeplessness and dread are etching dark lines across your temper—and {actor} begs one last time to step back from the precipice.',
    [
      opt('pull_back', 'Accept the Physician\'s Tonic and Ask {actor}\'s Forgiveness', 'It takes greater courage to step back from madness than to march into it.', {
        cost: 50,
        axes: ['humble', 'kind', 'patient'],
        effects: { stress: -32, stability: 6 },
        opinion: 22,
        memoryTag: 'mercy',
        next: 'nd_sleepless_3'
      }),
      opt('embrace_dread', 'Let Them Whisper — A Feared Monarch Never Sleeps Unprotected', 'Turn anguish into cold, merciless focus.', {
        axes: ['cruel', 'paranoid', 'ambitious'],
        effects: { stress: -15, prestige: 10, stability: -6 },
        tyranny: 6,
        memoryTag: 'haunted',
        next: 'nd_sleepless_3'
      })
    ]
  ),
  scene(
    'nd_sleepless_3', 'sleepless_throne', 3, 3, 'Mind & Crown', 'followup', 'royal', 'ally',
    'Dawn After the Vigil',
    'The crisis of the sleepless throne passes into your personal legend. Whether tempered into clarity or scarred into iron suspicion, {ruler} will never sit the throne quite the same way again.',
    [
      opt('philosopher_calm', 'Record Your Meditations on Rule for Your Successors', 'Leave wisdom forged from anguish to the next generation.', {
        axes: ['patient', 'diligent', 'just'],
        effects: { stress: -20, legitimacy: 12, research: 12 },
        traitGain: 'inspired',
        memoryTag: 'lawgiver',
        memoryText: 'Composed the Meditations on the Crown after mastering a season of sleepless strain'
      }),
      opt('iron_mask', 'Wear the Unreadable Mask of Absolute Majesty', 'No courtier will ever again guess what burns behind your eyes.', {
        axes: ['reserved', 'proud', 'cautious'],
        effects: { stress: -14, prestige: 12, securityMonths: 12 },
        memoryTag: 'haunted'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 20: THE OLD FRIEND'S WARNING (Sworn Ally vs Tyranny Drama)
  // --------------------------------------------------------------------------
  scene(
    'nd_friend_warn_1', 'old_friends_warning', 1, 3, 'Loyalty & Conscience', 'ally_drama', 'royal', 'ally',
    'The Candle Between Old Friends',
    'Long after the council disperses, {actor} lingers beside the hearth, turning an empty wine cup between scarred fingers. "Remember when we swore never to become the kind of rulers who treat subjects like firewood, {ruler}?" {actor} asks softly. "The lords are afraid to speak plainly to you now. Someone still has to."',
    [
      opt('thank_honesty', 'Clasp {actor}\'s Shoulder — Promise Never to Silence Honest Counsel', 'Every tyrant dies surrounded by flatterers; keep the one voice that tells the truth.', {
        axes: ['honest', 'humble', 'kind', 'just'],
        effects: { stress: -18, legitimacy: 8, stability: 6 },
        opinion: 26,
        bond: 'sworn_ally',
        memoryTag: 'mercy',
        memoryText: 'Honored {actor}\'s candid warning beside the royal hearth',
        next: 'nd_friend_warn_2'
      }),
      opt('explain_burden', 'Show {actor} the Brutal Border Reports — "Survival Leaves Few Saints"', 'Make your friend see the wolves pressing on every side of {realm}.', {
        axes: ['cautious', 'diligent', 'patient'],
        effects: { legitimacy: 6, prestige: 4 },
        opinion: 6,
        memoryTag: 'lawgiver',
        next: 'nd_friend_warn_2'
      }),
      opt('freeze_out', 'Remind {actor} Coldly Where Friendship Ends and Majesty Begins', 'A sovereign cannot afford equals at court.', {
        axes: ['proud', 'wrathful', 'arbitrary'],
        effects: { prestige: 6, stress: 10 },
        opinion: -30,
        grievance: { target: 'actor', reason: 'spurned candid friendship for royal pride', severity: 32 },
        memoryTag: 'betrayal',
        next: 'nd_friend_warn_2'
      })
    ]
  ),
  scene(
    'nd_friend_warn_2', 'old_friends_warning', 2, 3, 'Loyalty & Conscience', 'followup', 'dispatch', 'ally',
    'The Test of Candor',
    'Months after "{priorChoice}", a rival clique tries to pin a minor tax shortfall in {province} directly on {actor}, watching to see whether your bond still holds.',
    [
      opt('shield_friend', 'Stand Publicly Between {actor} and the Accusers', 'True allies are repaid in storms, not sunshine.', {
        cost: 40,
        axes: ['honest', 'generous', 'brave'],
        effects: { legitimacy: 6, stability: 4 },
        opinion: 28,
        bond: 'sworn_ally',
        memoryTag: 'valor',
        next: 'nd_friend_warn_3'
      }),
      opt('let_inquiry_run', 'Order an Impartial Audit Even Against Your Own Friend', 'If the law bends for favorites, no one trusts the throne.', {
        axes: ['just', 'honest'],
        effects: { legitimacy: 12, stability: 6 },
        opinion: -12,
        memoryTag: 'lawgiver',
        next: 'nd_friend_warn_3'
      })
    ]
  ),
  scene(
    'nd_friend_warn_3', 'old_friends_warning', 3, 3, 'Loyalty & Conscience', 'followup', 'royal', 'ally',
    'What Endures Beside the Throne',
    'The court intrigue fades, leaving a permanent mark upon the bond between {ruler} and {actor}.',
    [
      opt('ring_of_trust', 'Bestow a Silver Ring of Privy Counsel Upon {actor}', 'Anchor your reign with unshakeable personal devotion.', {
        cost: 35,
        axes: ['generous', 'trusting', 'gregarious'],
        effects: { stress: -15, stability: 8, legitimacy: 6 },
        opinion: 20,
        memoryTag: 'patron',
        memoryText: 'Named {actor} lifelong keeper of candid counsel'
      }),
      opt('solitary_crown', 'Keep Your Own Counsel — A Crown Is Worn Alone', 'Admire loyalty from a safe distance.', {
        axes: ['reserved', 'cautious'],
        effects: { prestige: 8, legitimacy: 4 },
        memoryTag: 'haunted'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 21: THE GHOST OF A BROKEN OATH (Past Sins Callback Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_ghost_oath_1', 'ghost_broken_oath', 1, 3, 'Memory & Guilt', 'has_memory_or_tyranny', 'fever', 'rival',
    'The Ghost of an Unkept Oath',
    'At vespers, an elderly petitioner dressed in widow\'s wool rises from the back pew holding a frayed charter bearing your seal. "Men forget quickly in {realm}, {ruler}," she says clearly enough to turn every lord\'s head, "yet God and {rivalHouse} still remember every oath you broke to keep that chair."',
    [
      opt('make_amends', 'Step Down From the Dais and Grant Public Restitution', 'A great sovereign heals old scars before they fester into civil war.', {
        cost: 85,
        axes: ['just', 'humble', 'kind', 'honest'],
        effects: { stress: -22, legitimacy: 10, piety: 10 },
        rivalOpinion: 24,
        tyranny: -5,
        memoryTag: 'mercy',
        memoryText: 'Granted public restitution to heal an old stain on the reign',
        next: 'nd_ghost_oath_2'
      }),
      opt('defend_necessity', 'Answer Calmly: "Hard Choices Kept {realm} Standing While Weak Kings Fell"', 'Own the weight of history without flinching or apologizing.', {
        axes: ['proud', 'brave', 'ambitious', 'cynical'],
        effects: { prestige: 10, legitimacy: 6 },
        memoryTag: 'iron',
        next: 'nd_ghost_oath_2'
      }),
      opt('escort_out', 'Have the Guards Quietly Remove the Disruptor From the Chapel', 'A throne room is no theater for ghosts.', {
        axes: ['cruel', 'reserved', 'arbitrary'],
        effects: { stability: -4, stress: 10 },
        tyranny: 4,
        rivalOpinion: -18,
        memoryTag: 'haunted',
        next: 'nd_ghost_oath_2'
      })
    ]
  ),
  scene(
    'nd_ghost_oath_2', 'ghost_broken_oath', 2, 3, 'Memory & Guilt', 'followup', 'dispatch', 'rival',
    'Echoes in the Courtyard',
    'After you chose "{priorChoice}", ballads about the chapel scene circulate through {province}. Even {rival} watches closely to see whether {ruler} has changed—or hardened.',
    [
      opt('charter_amnesty', 'Proclaim a Year of Royal Amnesty for Lesser Political Offenses', 'Turn old enemies into quiet taxpayers.', {
        cost: 50,
        axes: ['kind', 'generous', 'patient'],
        effects: { stability: 10, legitimacy: 8, stress: -15 },
        rivalOpinion: 18,
        memoryTag: 'mercy',
        next: 'nd_ghost_oath_3'
      }),
      opt('double_down', 'Let the Ballad-Singers Learn That Crown Memory Is Longer Than Theirs', 'Respect comes from resolve, never regret.', {
        axes: ['wrathful', 'proud', 'cruel'],
        effects: { prestige: 10, stability: -3 },
        memoryTag: 'iron',
        next: 'nd_ghost_oath_3'
      })
    ]
  ),
  scene(
    'nd_ghost_oath_3', 'ghost_broken_oath', 3, 3, 'Memory & Guilt', 'followup', 'royal', 'rival',
    'The Verdict of Conscience',
    'Quiet returns to the cathedral steps. Whatever your scribes write, you know the truth of the price paid for your crown.',
    [
      opt('endow_chapel', 'Endow a Quiet Chantry for All Who Fell in {realm}\'s Troubles', 'Lay old ghosts to rest with dignity.', {
        cost: 45,
        axes: ['piety', 'humble', 'kind'],
        effects: { piety: 14, stress: -18, legitimacy: 8 },
        memoryTag: 'mercy'
      }),
      opt('burn_old_petitions', 'Seal the Archive Chest and Look Only Forward', 'Empires are built by looking ahead, never backward.', {
        axes: ['ambitious', 'cynical'],
        effects: { prestige: 10, stability: 4 },
        memoryTag: 'iron'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 22: THE GUILDMASTERS' LOCKOUT (Living Capital Economy Drama)
  // --------------------------------------------------------------------------
  scene(
    'nd_lockout_1', 'guild_lockout', 1, 3, 'Capital & Trade', 'economy_drama', 'guilds', 'creditor',
    'Shutters Down Across the Market Quarter',
    'At dawn, the iron shutters of every weaver, smith, and grain-factor in the Market Quarter slam shut in unison. Guild banners hang upside down. {creditor} brings their demand: roll back extraordinary customs tolls and curb noble grain hoarding, or the capital\'s workshops stay silent.',
    [
      opt('negotiate_charter', 'Meet the Guild Wardens in the Square and Negotiate Fair Tolls', 'Prosperous workshops fill royal coffers far longer than broken locks.', {
        cost: 55,
        axes: ['just', 'patient', 'gregarious'],
        effects: { stability: 10, trade: 12 },
        opinion: 20,
        memoryTag: 'patron',
        memoryText: 'Negotiated the Market Quarter Charter directly with the guild wardens',
        next: 'nd_lockout_2'
      }),
      opt('break_shutters', 'Send Garrison Halberdiers to Pry Open the Workshops by Force', 'No guild holds the capital hostage.', {
        axes: ['wrathful', 'cruel', 'proud'],
        effects: { gold: 90, stability: -8, trade: -6 },
        opinion: -26,
        tyranny: 6,
        memoryTag: 'iron',
        next: 'nd_lockout_2'
      }),
      opt('import_foreign_artisans', 'Charter Rival Foreign Merchants to Undercut the Locked Guilds', 'Competition breaks stubborn monopolies faster than pikes.', {
        cost: 65,
        axes: ['deceitful', 'greedy', 'ambitious'],
        effects: { trade: 14, gold: 60, stability: -3 },
        opinion: -18,
        memoryTag: 'cunning',
        next: 'nd_lockout_2'
      })
    ]
  ),
  scene(
    'nd_lockout_2', 'guild_lockout', 2, 3, 'Capital & Trade', 'followup', 'guilds', 'creditor',
    'Barricades in the Ward',
    'Following "{priorChoice}", apprentices gather around braziers in the Market Quarter while landed nobles demand you protect rural grain prices.',
    [
      opt('open_granaries', 'Release Royal Grain Reserves to Stabilize Bread Prices', 'Full bellies dismantle barricades overnight.', {
        cost: 50,
        axes: ['generous', 'kind', 'just'],
        effects: { stability: 12, legitimacy: 8 },
        opinion: 16,
        memoryTag: 'mercy',
        next: 'nd_lockout_3'
      }),
      opt('fine_ringleaders', 'Levy Heavy Fines on Strike Organizers While Sparing Apprentices', 'Show surgical firmness.', {
        axes: ['just', 'cautious', 'greedy'],
        effects: { gold: 105, stability: 4 },
        opinion: -10,
        memoryTag: 'lawgiver',
        next: 'nd_lockout_3'
      })
    ]
  ),
  scene(
    'nd_lockout_3', 'guild_lockout', 3, 3, 'Capital & Trade', 'followup', 'festival', 'creditor',
    'Hammers Ring Again',
    'Smoke rises once more from the capital forges and dye-vats. The Market Quarter awaits your final charter.',
    [
      opt('grand_guild_hall', 'Endow a Joint Crown-Guild Exchange Hall', 'Turn urban industry into an engine of royal wealth.', {
        cost: 70,
        axes: ['diligent', 'generous', 'architect'],
        effects: { trade: 16, legitimacy: 8, stability: 8 },
        opinion: 18,
        memoryTag: 'patron',
        echo: {
          delay: 9,
          title: 'Boom of the Exchange Hall',
          text: 'Artisans across {realm} export fine cloth and metalwork through your Exchange Hall.',
          kind: 'patronage',
          effects: { gold: 140, trade: 8 }
        }
      }),
      opt('crown_ordinance', 'Enact the Iron Ordinance Banning Future Lockouts', 'Order first, bargaining second.', {
        axes: ['iron', 'proud', 'arbitrary'],
        effects: { legitimacy: 8, stability: 4, prestige: 6 },
        memoryTag: 'iron'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 23: THE MASTER ARCHITECT'S HUBRIS (Renaissance & Ambition Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_architect_1', 'architect_hubris', 1, 3, 'Culture & Ambition', 'cultural_drama', 'scholar', 'councillor',
    'The Dome That Would Touch Heaven',
    'An eccentric master builder unrolls six feet of vellum across the council table, revealing a breathtaking ribbed dome and astronomical gallery for {realm}\'s capital. "Kings are forgotten for their tax rolls, {ruler}," he declares with fevered eyes. "They are immortal for the stone they leave behind!" Your steward {actor} pales at the estimate.',
    [
      opt('fund_grand_vision', 'Approve the Full Masterwork — Spare Neither Marble Nor Gold', 'Build a wonder that foreign ambassadors will speak of in whispers for three centuries.', {
        cost: 140,
        axes: ['ambitious', 'proud', 'generous', 'cultured'],
        effects: { prestige: 22, legitimacy: 10, research: 12 },
        memoryTag: 'patron',
        memoryText: 'Commissioned the Great Astronomical Dome of {realm}',
        next: 'nd_architect_2'
      }),
      opt('practical_redesign', 'Trim the Gilded Spires and Focus on Aqueducts and Library Vaults', 'Marry elegance with utility that feeds and educates the realm.', {
        cost: 75,
        axes: ['diligent', 'temperate', 'just'],
        effects: { prestige: 10, stability: 8, research: 14 },
        opinion: 14,
        memoryTag: 'lawgiver',
        next: 'nd_architect_2'
      }),
      opt('dismiss_vanity', 'Dismiss the Visionary — Stone Dreams Do Not Hold Borders', 'Keep the silver in the war chest.', {
        axes: ['cautious', 'greedy', 'cynical'],
        effects: { gold: 40, prestige: -4 },
        opinion: 12,
        memoryTag: 'cunning',
        next: 'nd_architect_2'
      })
    ]
  ),
  scene(
    'nd_architect_2', 'architect_hubris', 2, 3, 'Culture & Ambition', 'followup', 'guilds', 'councillor',
    'Crack in the Scaffolding',
    'Months after "{priorChoice}", a winter gale tests the masonry yard. A rival faction mocks the project as royal extravagance, while scholars from abroad arrive eager to inspect your court\'s patronage.',
    [
      opt('host_scholars', 'Open the Works to Visiting Scholars and Master Masons', 'Turn criticism into international admiration.', {
        cost: 45,
        axes: ['gregarious', 'cultured', 'generous'],
        effects: { prestige: 12, research: 14 },
        memoryTag: 'patron',
        next: 'nd_architect_3'
      }),
      opt('inspect_personally', 'Climb the Scaffolding Yourself to Inspect the Keystones', 'Show craftsmen and skeptics alike your steady hand.', {
        axes: ['brave', 'diligent'],
        effects: { prestige: 10, legitimacy: 8 },
        traitGain: 'architect',
        memoryTag: 'valor',
        next: 'nd_architect_3'
      })
    ]
  ),
  scene(
    'nd_architect_3', 'architect_hubris', 3, 3, 'Culture & Ambition', 'followup', 'festival', 'councillor',
    'Unveiling Under Clear Skies',
    'Banners drop away to reveal gleaming dressed stone catching the morning sun. Crowds cheer across the capital.',
    [
      opt('dedicate_realm', 'Dedicate the Monument to the Artisans and People of {realm}', 'Shared glory lifts the entire kingdom.', {
        axes: ['humble', 'generous', 'kind'],
        effects: { stability: 10, legitimacy: 12, prestige: 10 },
        memoryTag: 'patron'
      }),
      opt('carve_royal_name', 'Carve Your Royal Title Six Feet High Across the Architrave', 'Let unborn centuries read who ruled here.', {
        axes: ['proud', 'ambitious'],
        effects: { prestige: 18, legitimacy: 6 },
        memoryTag: 'valor'
      })
    ]
  ),

  // --------------------------------------------------------------------------
  // SAGA 24: THE VELVET DEFAULT (Predatory Foreign Bankers Saga)
  // --------------------------------------------------------------------------
  scene(
    'nd_velvet_1', 'velvet_default', 1, 3, 'Finance & Sovereignty', 'economy_drama', 'guilds', 'creditor',
    'The Foreign Banking Syndicate',
    'Silk-clad envoys from an overseas banking syndicate offer an irresistible bargain: 250 gold in immediate bullion to fill {realm}\'s war chest—in exchange for ten years of customs brokerage in {province}. Your domestic financier {creditor} warns darkly: "Take their velvet gold today, {ruler}, and tomorrow they own your harbor keys."',
    [
      opt('accept_foreign_gold', 'Accept the Foreign Bullion and Grant Harbor Brokerage', 'Win immediate treasury strength and worry about the merchants later.', {
        axes: ['greedy', 'ambitious', 'arbitrary'],
        effects: { gold: 220, legitimacy: -6, trade: -4 },
        opinion: -20,
        memoryTag: 'cunning',
        memoryText: 'Accepted foreign syndicate gold in exchange for harbor rights',
        next: 'nd_velvet_2'
      }),
      opt('back_domestic_guilds', 'Refuse Foreign Control and Raise a Domestic Bond With {creditor}', 'Keep {realm}\'s harbors sovereign in native hands.', {
        cost: 30,
        axes: ['proud', 'just', 'cautious'],
        effects: { gold: 90, legitimacy: 10, trade: 6 },
        opinion: 24,
        bond: 'sworn_ally',
        memoryTag: 'lawgiver',
        next: 'nd_velvet_2'
      }),
      opt('play_both_sides', 'Pit the Foreign Syndicate Against {creditor} in an Open Bidding Auction', 'Let rival bankers fight each other to serve your crown.', {
        axes: ['deceitful', 'greedy', 'diligent'],
        effects: { gold: 150, prestige: 8 },
        opinion: -8,
        memoryTag: 'cunning',
        next: 'nd_velvet_2'
      })
    ]
  ),
  scene(
    'nd_velvet_2', 'velvet_default', 2, 3, 'Finance & Sovereignty', 'followup', 'guilds', 'creditor',
    'The Customs House Clash',
    'After you chose "{priorChoice}", harbor clerks report furious arguments over silver weights and maritime tariffs along the quays of {province}.',
    [
      opt('royal_weights', 'Establish Uniform Royal Weights and Measures Across Every Port', 'Fair standards outlast both domestic and foreign greed.', {
        cost: 45,
        axes: ['just', 'diligent'],
        effects: { trade: 12, stability: 8, legitimacy: 6 },
        memoryTag: 'lawgiver',
        next: 'nd_velvet_3'
      }),
      opt('tariff_surcharge', 'Impose a Surprise Sovereign Wharfage Surcharge', 'Every hull that anchors here pays tribute to the throne.', {
        axes: ['greedy', 'wrathful'],
        effects: { gold: 125, stability: -4 },
        opinion: -12,
        memoryTag: 'iron',
        next: 'nd_velvet_3'
      })
    ]
  ),
  scene(
    'nd_velvet_3', 'velvet_default', 3, 3, 'Finance & Sovereignty', 'followup', 'guilds', 'creditor',
    'Keys of the Harbor',
    'Ships tack into port beneath the flags of {realm}, closing the harbor-banking dispute for the decade.',
    [
      opt('maritime_charter', 'Proclaim the Free Maritime Charter Under Crown Protection', 'Commerce swells as merchants trust your harbor peace.', {
        axes: ['generous', 'gregarious'],
        effects: { trade: 14, prestige: 10, stability: 6 },
        memoryTag: 'patron'
      }),
      opt('harbor_chain', 'Forge Great Iron Harbor Chains and Royal Customs Towers', 'Control the sea-gate and you control the realm\'s pulse.', {
        cost: 40,
        axes: ['cautious', 'proud'],
        effects: { legitimacy: 10, prestige: 8, stability: 6 },
        memoryTag: 'iron'
      })
    ]
  )
];

// ============================================================================
// PART II: 36 BESPOKE REACTIVE SINGLE-SHOT COURT DILEMMAS (CK2+ / OLD WORLD DEPTH)
// ============================================================================

const oneShot = (id, category, trigger, imgKey, castMode, title, body, choices) =>
  scene(id, id, 1, 1, category, trigger, imgKey, castMode, title, body, choices);

const BASE_REACTIVE_DILEMMA_SCENES = [
  oneShot('nd_os_chess_stranger', 'Mystery & Fate', 'any', 'scholar', 'ally',
    'A Hooded Stranger Requests a Game of Chess',
    'A gaunt traveler in charcoal wool enters your tent during a howling storm, setting an ivory-and-ebony board upon the table. "Every king plays with men, {ruler}," the stranger murmurs. "Play me three moves with your own wit, and keep what you win."',
    [
      opt('play_bold', 'Sacrifice Your Queen for a Daring Mate in Three', 'Fortune favors audacity on boards and battlefields alike.', {
        axes: ['brave', 'ambitious'], effects: { prestige: 12, stress: -10 }, traitGain: 'strategist', memoryTag: 'valor'
      }),
      opt('play_patient', 'Build an Iron Pawn Wall and Outlast the Stranger', 'Patience wins crowns while gamblers lose them.', {
        axes: ['patient', 'cautious', 'diligent'], effects: { legitimacy: 8, research: 10, stress: -8 }, memoryTag: 'lawgiver'
      }),
      opt('sweep_board', 'Sweep the Pieces Away — No Shadow Tests a Sovereign', 'Trust steel and guards, never riddles.', {
        axes: ['paranoid', 'wrathful', 'proud'], effects: { prestige: 4, stress: 6 }, memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_white_stag', 'Royal Hunt', 'any', 'riders', 'ally',
    'The White Stag of {province}',
    'Deep in the mist-veiled woods of {province}, your hounds fall silent before an impossibly pale stag standing calm in a shaft of gold sunlight. {actor} lowers their bow, glancing to you for the royal shot.',
    [
      opt('loose_arrow', 'Draw Your Bow and Claim the Legendary Trophy', 'A monarch hunts what lesser men only whisper about.', {
        axes: ['brave', 'proud', 'ambitious'], effects: { prestige: 15, stress: -12 }, memoryTag: 'valor',
        memoryText: 'Brought down the fabled White Stag in the forests of {province}'
      }),
      opt('spare_stag', 'Lower Your Bow and Watch the Creature Vanish Into Mist', 'Some wonders belong to legend, not the banquet platter.', {
        axes: ['kind', 'humble', 'patient', 'zealous'], effects: { piety: 12, stress: -18 }, opinion: 14, memoryTag: 'mercy'
      }),
      opt('gift_shot', 'Step Back and Grant the Shot to {actor}', 'Generosity in the woods wins loyalty in the council hall.', {
        axes: ['generous', 'gregarious'], effects: { stress: -10 }, opinion: 24, bond: 'sworn_ally', memoryTag: 'patron'
      })
    ]
  ),
  oneShot('nd_os_court_jester', 'Court & Pride', 'any', 'festival', 'magnate',
    'The Fool Who Spoke Too Truly',
    'At the midwinter feast, a sharp-tongued jester mimics your recent decrees so accurately that half the hall—including {actor}—bursts into helpless laughter before freezing in sudden terror.',
    [
      opt('laugh_loudest', 'Laugh Louder Than Anyone and Toss the Fool a Gold Coin', 'A sovereign secure in majesty turns mockery into admiration.', {
        cost: 20, axes: ['gregarious', 'humble', 'generous', 'patient'], effects: { stress: -16, prestige: 8, stability: 6 }, opinion: 14, memoryTag: 'mercy'
      }),
      opt('whip_fool', 'Have the Fool Whipped From the Gates to Restore Reverence', 'Laughter at the Crown today becomes defiance tomorrow.', {
        axes: ['proud', 'wrathful', 'cruel'], effects: { prestige: 4, stability: -4 }, opinion: -14, tyranny: 4, memoryTag: 'iron'
      }),
      opt('hire_informant', 'Summon the Fool Privately — Anyone Who Sees That Clearly Makes a Fine Spy', 'Recruit sharp eyes wherever you find them.', {
        cost: 30, axes: ['deceitful', 'cynical'], effects: { securityMonths: 12, stress: -6 }, memoryTag: 'cunning'
      })
    ]
  ),
  oneShot('nd_os_spouse_counsel', 'Household & Love', 'has_spouse', 'royal', 'spouse',
    'Midnight Counsel From {spouse}',
    'When the chancery empties, {spouse} lays a warm hand over the trembling maps on your table. "You listen to marshals who want glory and treasurers who want coin," {spouse} says softly. "Listen to the one soul who shares your pillow: {province} needs mercy before winter, not another levy."',
    [
      opt('heed_spouse', 'Heed {spouse}\'s Wisdom and Ease Burdens in {province}', 'A wise consort is the quiet second crown of a dynasty.', {
        cost: 45, axes: ['kind', 'trusting', 'humble'], effects: { stability: 10, stress: -16, legitimacy: 6 }, opinion: 26, memoryTag: 'mercy'
      }),
      opt('stand_firm', 'Kiss {spouse}\'s Hand Gently — Yet Hold Course for the Realm\'s Strength', 'Love does not alter hard strategic necessity.', {
        axes: ['diligent', 'cautious', 'just'], effects: { legitimacy: 6, gold: 40 }, opinion: -4, memoryTag: 'lawgiver'
      }),
      opt('dismiss_coldly', 'Remind {spouse} That Statecraft Belongs Solely to the Throne', 'Keep heart and crown strictly apart.', {
        axes: ['proud', 'reserved', 'arbitrary'], effects: { prestige: 4, stress: 8 }, opinion: -22, memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_heir_lesson', 'Dynasty & Mentorship', 'has_heir', 'scholar', 'heir',
    'A Defining Lesson for {heir}',
    'You find {heir} standing over a trembling stable-boy who dropped a prized ceremonial bridle. Your heir looks to you, awaiting cue on how royalty answers failure.',
    [
      opt('teach_mercy', 'Teach {heir} That True Majesty Protects the Helpless', 'Shape a compassionate ruler who will be loved across {realm}.', {
        axes: ['kind', 'just', 'humble'], effects: { legitimacy: 6, stress: -8 }, opinion: 16, memoryTag: 'mercy'
      }),
      opt('teach_discipline', 'Teach {heir} Measured Accountability — Neither Cruelty Nor Laxity', 'Forge a clear-eyed administrator.', {
        axes: ['just', 'diligent', 'patient'], effects: { legitimacy: 8, stability: 4 }, opinion: 8, memoryTag: 'lawgiver'
      }),
      opt('teach_fear', 'Tell {heir} That Servants Obey Only When They Tremble', 'Harden your successor for a ruthless world.', {
        axes: ['cruel', 'wrathful', 'proud'], effects: { prestige: 6, stability: -3 }, opinion: -8, memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_plague_gates', 'Pestilence & Courage', 'any', 'fever', 'bishop',
    'Fever at the South Gate',
    'Carts bearing sick refugees from a fever-stricken hamlet halt outside the south gate of the capital. Terrified burghers shout to slam the portcullis; {actor} begs for Christian/sacred mercy.',
    [
      opt('build_lazaretto', 'Establish Guarded Field Hospitals Beyond the Walls', 'Save lives with discipline without inviting plague into the palace.', {
        cost: 70, axes: ['kind', 'diligent', 'just'], effects: { piety: 12, stability: 8, legitimacy: 8 }, opinion: 18, memoryTag: 'patron'
      }),
      opt('seal_gates', 'Seal the Iron Gates Immediately — Survival First', 'Cold quarantine spares the capital at terrible human cost.', {
        axes: ['cautious', 'cruel', 'paranoid'], effects: { stability: -4, legitimacy: 4 }, opinion: -18, memoryTag: 'iron'
      }),
      opt('open_sanctuaries', 'Open Every Temple and Palace Cloister to the Sick', 'Risk everything for radiant moral devotion.', {
        cost: 40, axes: ['zealous', 'generous', 'brave'], effects: { piety: 20, legitimacy: 12, stress: -10 }, opinion: 24, memoryTag: 'mercy'
      })
    ]
  ),
  oneShot('nd_os_merchant_smuggler', 'Economy & Law', 'any', 'guilds', 'creditor',
    'Moonlight Barges in the Creek',
    'Customs watchmen catch three unlit barges slipping silk and pepper past the toll chain—and the manifest bears the private mark of {creditor}\'s junior nephew.',
    [
      opt('seize_cargo', 'Confiscate Every Bale for the Crown and Fine the Family', 'The law does not blink for rich nephews.', {
        axes: ['just', 'honest', 'greedy'], effects: { gold: 115, legitimacy: 8 }, opinion: -16, memoryTag: 'lawgiver'
      }),
      opt('quiet_favor', 'Return the Silk Quietly in Exchange for a Binding Favor From {creditor}', 'Silver is spent in a month; leverage lasts a decade.', {
        axes: ['deceitful', 'cautious'], effects: { trade: 6 }, hook: true, opinion: 12, memoryTag: 'cunning'
      }),
      opt('pardon_youth', 'Warn the Youth Sternly and Release the Cargo With Standard Duty', 'Win gratitude without breaking the law.', {
        axes: ['kind', 'patient'], effects: { gold: 45, stability: 4 }, opinion: 16, memoryTag: 'mercy'
      })
    ]
  ),
  oneShot('nd_os_poet_satire', 'Culture & Reputation', 'any', 'scholar', 'councillor',
    'The Anonymous Satire Sheet',
    'A razor-sharp poem mocking royal ministers—and winking at your own famous quirks—is being read aloud in every coffeehouse and tavern of {realm}.',
    [
      opt('patronize_poet', 'Track Down the Brilliant Rascal and Appoint Them Court Laureate', 'Buy the sharpest pen in the kingdom so it aims outward, not inward.', {
        cost: 45, axes: ['gregarious', 'generous', 'cultured'], effects: { prestige: 12, stress: -10, stability: 4 }, traitGain: 'poet', memoryTag: 'patron'
      }),
      opt('burn_sheets', 'Send Bailiffs to Smash the Pamphlet Stalls', 'Mockery erodes majesty if left unchecked.', {
        axes: ['proud', 'wrathful', 'paranoid'], effects: { stability: -4, prestige: -2 }, tyranny: 3, memoryTag: 'iron'
      }),
      opt('ignore_dignified', 'Smile Indifferently — Lions Do Not Argue With Sparrows', 'Let the joke die of boredom.', {
        axes: ['patient', 'humble', 'cynical'], effects: { legitimacy: 6, stress: -6 }, memoryTag: 'lawgiver'
      })
    ]
  ),
  oneShot('nd_os_veteran_beggar', 'War & Honor', 'any', 'war', 'warlord',
    'The One-Armed Bannerman',
    'Exiting the cathedral, you pass a scarred veteran wearing your house\'s faded battle colors, begging beside the steps. {warlord} stiffens with visible shame: "He held the bridge at our last campaign, {ruler}."',
    [
      opt('endow_veterans', 'Establish a Royal Pension House for Wounded Soldiers', 'Men fight twice as fiercely when they know the Crown never forgets their scars.', {
        cost: 75, axes: ['generous', 'kind', 'just'], effects: { morale: 12, legitimacy: 10, prestige: 8 }, opinion: 22, memoryTag: 'patron'
      }),
      opt('personal_purse', 'Press Your Own Purse Into His Hand and Name Him Gate-Keeper', 'A swift, personal act of grace.', {
        cost: 25, axes: ['kind', 'humble'], effects: { prestige: 6, stress: -10 }, opinion: 12, memoryTag: 'mercy'
      }),
      opt('pass_silently', 'Walk Past — Charity Belongs to the Parishes, Not the War Chest', 'Keep your mind on strategy, not single stories.', {
        axes: ['greedy', 'cruel', 'reserved'], effects: { morale: -4 }, opinion: -14, memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_border_bride', 'Diplomacy & Love', 'foreign_tension', 'embassy', 'foreign',
    'Runaway Nobles From {foreignRealm}',
    'A pair of breathless young nobles from {foreignRealm} ride onto your border estate begging sanctuary—fleeing a forced political marriage arranged by a hostile duke.',
    [
      opt('grant_asylum', 'Grant Sanctuary Under the Law of Hospitality', 'Win romantic fame across courts even if {foreignRealm} fumes.', {
        cost: 35, axes: ['kind', 'brave', 'generous'], effects: { prestige: 12, piety: 6, stress: -8 }, memoryTag: 'mercy'
      }),
      opt('return_for_treaty', 'Escort Them Back Politely in Exchange for Border Goodwill', 'Statecraft outweighs young hearts.', {
        axes: ['cautious', 'just', 'cynical'], effects: { gold: 65, stability: 6 }, memoryTag: 'lawgiver'
      })
    ]
  ),
  oneShot('nd_os_tax_widow', 'Justice & Tax', 'any', 'drought', 'magnate',
    'The Empty Grain-Sack',
    'During a dry harvest in {province}, a village elder lays a sack filled only with dry chaff before your travelling litter, accusing {actor}\'s bailiffs of seizing seed-corn to meet royal quotas.',
    [
      opt('rebuke_bailiffs', 'Return the Seed-Corn Immediately and Fine {actor}\'s Bailiffs', 'A king who eats seed-corn starves next year.', {
        cost: 40, axes: ['just', 'kind', 'diligent'], effects: { stability: 10, legitimacy: 10, food: 40 }, opinion: -14, memoryTag: 'lawgiver'
      }),
      opt('split_burden', 'Share Crown Granary Relief Without Humiliating {actor}', 'Keep both lord and peasant alive through winter.', {
        cost: 65, axes: ['generous', 'patient'], effects: { stability: 8, food: 25 }, opinion: 10, memoryTag: 'patron'
      }),
      opt('enforce_quota', 'Uphold {actor}\'s Collection — Armies Cannot March on Pity', 'Order over sympathy.', {
        axes: ['greedy', 'cruel', 'arbitrary'], effects: { gold: 80, stability: -6, unrest: 4 }, opinion: 14, memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_secret_library', 'Learning & Faith', 'any', 'scholar', 'bishop',
    'Forbidden Manuscripts in the Cellar',
    'Masons repairing an old palace vault break through into a sealed chamber packed with pre-schism astronomical charts and heterodox philosophical treatises. {actor} urges the torch; scholars whisper in awe.',
    [
      opt('study_secretly', 'Lock the Vault Under Your Own Key for Royal Scholars', 'Knowledge is power regardless of who penned it.', {
        cost: 35, axes: ['cynical', 'diligent', 'ambitious'], effects: { research: 22, prestige: 6 }, opinion: -10, memoryTag: 'cunning'
      }),
      opt('open_academy', 'Translate the Charts Openly for Your Royal Academy', 'Dare orthodox critics in the name of enlightenment.', {
        cost: 60, axes: ['brave', 'cultured', 'honest'], effects: { research: 28, prestige: 12, piety: -6 }, opinion: -18, memoryTag: 'patron'
      }),
      opt('burn_heresy', 'Consign the Heterodox Scrolls to Sacred Flame Before Witnesses', 'Guard the realm\'s spiritual purity above idle curiosity.', {
        axes: ['zealous', 'humble'], effects: { piety: 18, stability: 6 }, opinion: 22, memoryTag: 'lawgiver'
      })
    ]
  ),
  oneShot('nd_os_drunken_lord', 'Court Scandal', 'any', 'festival', 'magnate',
    'Swords Drawn at the Royal Table',
    'Flushed with strong wine, {actor} overturns a silver trencher and hurls an insult at your marshals in front of visiting envoys.',
    [
      opt('escort_quietly', 'Signal Your Guards to Escort {actor} to Bed Without Spectacle', 'Spare a loyal house from morning ruin.', {
        axes: ['patient', 'kind', 'gregarious'], effects: { stability: 4 }, opinion: 16, memoryTag: 'mercy'
      }),
      opt('public_fine', 'Fine {actor} 80 Silver Marks for Breaching the King\'s Peace', 'Even drunk lords remember the taste of royal fines.', {
        axes: ['just', 'greedy'], effects: { gold: 80, legitimacy: 6 }, opinion: -12, memoryTag: 'lawgiver'
      }),
      opt('dungeon_night', 'Let {actor} Sober Up in the Cold Stone Cells Until Noon', 'Teach manners with iron bars.', {
        axes: ['wrathful', 'proud', 'cruel'], effects: { prestige: 8, stability: -3 }, opinion: -24, tyranny: 3, memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_rival_gift', 'Rivalry & Poison', 'any', 'embassy', 'rival',
    'A Suspiciously Lavish Gift From {rival}',
    'A lacquered chest arrives from {rival} of {rivalHouse} containing rare eastern spices and an ornate hunting dagger—with a polite note wishing you "long and watchful nights."',
    [
      opt('regift_publicly', 'Thank {rival} Warmly and Display the Dagger Upon Your Belt', 'Show fearless composure that unsettles your enemy.', {
        axes: ['brave', 'proud', 'gregarious'], effects: { prestige: 10, stress: -6 }, rivalOpinion: 8, memoryTag: 'valor'
      }),
      opt('test_for_poison', 'Have Your Physician Test Every Grain of Spice in Secret', 'Caution keeps monarchs breathing.', {
        cost: 20, axes: ['cautious', 'paranoid'], effects: { securityMonths: 10 }, memoryTag: 'cunning'
      }),
      opt('send_sharper_gift', 'Return a Heavy Iron Shackles-Key With Your Own Smiling Note', 'Escalate the psychological duel.', {
        axes: ['wrathful', 'cruel', 'deceitful'], effects: { prestige: 8 }, rivalOpinion: -18, bond: 'blood_nemesis', memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_siege_engineer', 'Warfare & Innovation', 'any', 'war', 'warlord',
    'The Powder-Master\'s Gamble',
    'A soot-stained foundryman demonstrates a newly cast bronze culverin that cracks a stone block at two hundred paces—though his assistant lost three fingers perfecting the mixture.',
    [
      opt('fund_foundry', 'Charter a Royal Gun-Foundry Under {warlord}\'s Oversight', 'The future of sieges belongs to bronze and saltpeter.', {
        cost: 95, axes: ['ambitious', 'brave', 'diligent'], effects: { morale: 10, research: 16, prestige: 10 }, opinion: 16, memoryTag: 'valor'
      }),
      opt('safety_first', 'Fund Careful Controlled Trials Before Casting Heavy Guns', 'Steady innovation without blowing up your own gunners.', {
        cost: 50, axes: ['cautious', 'patient'], effects: { research: 12, stability: 4 }, memoryTag: 'lawgiver'
      }),
      opt('ban_devil_powder', 'Dismiss the Smokey Toy — Steel and Courage Win Battles', 'Keep the coin for proven infantry and horse.', {
        axes: ['traditionalist', 'greedy', 'proud'], effects: { gold: 40, prestige: 4 }, memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_tax_collector_bribe', 'Corruption & Justice', 'any', 'guilds', 'councillor',
    'The Heavy Purse Under the Ledger',
    'Inspecting provincial returns from {province}, you notice three villages curiously omitted from the rolls—and a silk purse of 120 gold left "by mistake" beneath your blotter by a grinning tax-farmer.',
    [
      opt('hang_corrupt', 'Seize the Purse as Evidence and Strip the Tax-Farmer in Public', 'Clean hands build realms that last a hundred years.', {
        axes: ['just', 'honest', 'diligent'], effects: { legitimacy: 12, stability: 8, gold: 60 }, memoryTag: 'lawgiver'
      }),
      opt('pocket_gold', 'Pocket the Purse Quietly and Look Away This Season', 'Gold spends just as brightly when no one writes it down.', {
        axes: ['greedy', 'deceitful', 'arbitrary'], effects: { gold: 135, legitimacy: -6 }, memoryTag: 'cunning'
      }),
      opt('turn_informant', 'Spare the Tax-Farmer in Return for Naming Every Corrupt Bailiff in {province}', 'Use one rat to clear the whole granary.', {
        axes: ['deceitful', 'patient'], effects: { gold: 90, stability: 6, legitimacy: 4 }, hook: true, memoryTag: 'cunning'
      })
    ]
  ),
  oneShot('nd_os_star_omen', 'Wonder & Superstition', 'any', 'scholar', 'bishop',
    'The Blood-Red Eclipse Over {realm}',
    'At midday, the sun narrows to a burning ring of copper. Market crowds fall to their knees weeping that Heaven is judging your reign.',
    [
      opt('calm_with_science', 'Step Onto the Balcony With Court Astronomers to Explain the Shadow of the Moon', 'Replace terror with calm royal authority.', {
        axes: ['diligent', 'cynical', 'brave'], effects: { research: 16, stability: 8, prestige: 8 }, memoryTag: 'lawgiver'
      }),
      opt('lead_prayer', 'Kneel Openly Beside Your People and Lead a Solemn Prayer', 'Shared awe knits sovereign and commoner together.', {
        axes: ['zealous', 'humble', 'kind'], effects: { piety: 16, stability: 10, legitimacy: 8 }, memoryTag: 'mercy'
      }),
      opt('claim_prophecy', 'Proclaim the Eclipse a Sign of Your Enemies\' Impending Fall', 'Turn superstition into fierce martial fervor.', {
        axes: ['ambitious', 'proud', 'deceitful'], effects: { morale: 10, prestige: 12 }, memoryTag: 'valor'
      })
    ]
  ),
  oneShot('nd_os_orphan_heir_friend', 'Court & Humanity', 'any', 'festival', 'ally',
    'The Watchmaker\'s Clock',
    'A craftsman gifts you a ticking brass water-clock that chimes every hour with tiny mechanical knights. Your court gathers enchanted—until the spring snaps and strikes {actor}\'s cheek.',
    [
      opt('laugh_and_reward', 'Patch {actor}\'s Scratch Yourself and Fund the Craftsman\'s Workshop', 'Invention always breaks before it shines.', {
        cost: 40, axes: ['kind', 'generous', 'cultured'], effects: { research: 14, stress: -12 }, opinion: 14, memoryTag: 'patron'
      }),
      opt('study_gears', 'Take the Brass Gears Into Your Own Study to Understand the Mechanism', 'A curious mind relaxes through craft.', {
        axes: ['diligent', 'patient'], effects: { research: 12, stress: -14 }, memoryTag: 'lawgiver'
      })
    ]
  ),
  oneShot('nd_os_horse_gift', 'Chivalry & Pride', 'any', 'riders', 'warlord',
    'The Untamed Warhorse',
    'Horse-breeders from the frontier bring a towering black stallion that has thrown three knights before breakfast. {warlord} grins: "Only a fearless seat breaks a beast like that, {ruler}."',
    [
      opt('mount_stallion', 'Vault Into the Saddle Yourself Without Spurs', 'Master the beast before cheering guards—or bruise your ribs trying.', {
        axes: ['brave', 'proud'], effects: { prestige: 14, morale: 8, stress: -10 }, opinion: 18, memoryTag: 'valor'
      }),
      opt('gift_to_warlord', 'Present the Stallion to {warlord} as a Mark of Royal Favor', 'A commander mounted on a royal charger rides to the ends of the earth for you.', {
        axes: ['generous', 'cautious', 'gregarious'], effects: { morale: 6 }, opinion: 24, devotion: 6, bond: 'sworn_ally', memoryTag: 'patron'
      }),
      opt('train_patiently', 'Order Your Master of Horse to Break Him Gently Over Six Weeks', 'Patience saves both bones and horses.', {
        cost: 20, axes: ['patient', 'cautious', 'temperate'], effects: { prestige: 6, stability: 4 }, memoryTag: 'lawgiver'
      })
    ]
  ),
  oneShot('nd_os_mint_debasement', 'Finance & Temptation', 'any', 'guilds', 'creditor',
    'The Temptation of Thin Silver',
    'Your mint-master quietly demonstrates that mixing ten percent copper into new coins would instantly yield 180 gold for the treasury—and vows no merchant outside {creditor}\'s guild will notice until autumn.',
    [
      opt('keep_pure_coin', 'Shatter the Copper Die — A Sovereign\'s Coin Must Equal Their Word', 'Protect long-term trade credibility and royal honor.', {
        axes: ['honest', 'just', 'proud'], effects: { legitimacy: 10, trade: 10, prestige: 6 }, opinion: 18, memoryTag: 'lawgiver'
      }),
      opt('debase_secretly', 'Strike the Alloy Quietly to Fill the War Chest Today', 'Spend the windfall now and weather the inflation later.', {
        axes: ['greedy', 'deceitful', 'arbitrary'], effects: { gold: 180, trade: -8, legitimacy: -6 }, opinion: -18, memoryTag: 'cunning',
        echo: {
          delay: 6,
          title: 'Echo of Clipped Silver',
          text: 'Merchants begin weighing {realm}\'s coins with suspicious scales after noticing the hidden copper alloy.',
          kind: 'betrayal',
          effects: { trade: -6, stability: -3 }
        }
      })
    ]
  ),
  oneShot('nd_os_bridge_toll', 'Estates & Commerce', 'any', 'guilds', 'magnate',
    'The Baron\'s Chain Across the River',
    'River merchants complain that {actor} has strung an iron chain across the navigable river in {province}, charging triple tolls without royal sanction.',
    [
      opt('cut_chain', 'Order Royal Engineers to Cut the Chain at Sunrise', 'Trade arteries belong to the Crown, never private greed.', {
        axes: ['just', 'brave', 'diligent'], effects: { trade: 12, legitimacy: 8 }, opinion: -16, memoryTag: 'lawgiver'
      }),
      opt('split_toll', 'Legalize the Toll Provided Half Flows Directly to the Royal Treasury', 'Turn an illegal chain into shared revenue.', {
        axes: ['greedy', 'deceitful'], effects: { gold: 110, trade: -4 }, opinion: 14, memoryTag: 'cunning'
      }),
      opt('buy_out_bridge', 'Purchase the Crossing Outright and Build a Stone Arch', 'Solve the dispute permanently with civic greatness.', {
        cost: 80, axes: ['generous', 'architect', 'patient'], effects: { trade: 16, stability: 8, prestige: 8 }, opinion: 18, memoryTag: 'patron'
      })
    ]
  ),
  oneShot('nd_os_spymaster_shadow', 'Intrigue & Paranoia', 'any', 'dispatch', 'councillor',
    'Who Watches the Watchman?',
    'You discover your own confidential correspondence has been steamed open and neatly resealed—not by a foreign agent, but by {actor}, who insists it was "purely to verify no loyal minister is being blackmailed."',
    [
      opt('praise_vigilance', 'Laugh Coldly: "Good—Now Keep Those Eyes Aimed at My Enemies"', 'Reward ruthless competence while letting them know you noticed.', {
        axes: ['deceitful', 'ambitious', 'cynical'], effects: { securityMonths: 14 }, opinion: 14, memoryTag: 'cunning'
      }),
      opt('rebuke_boundaries', 'Confiscate Their Seal Keys and Set Strict Limits on Court Surveillance', 'A monarch who cannot trust their own desk is already half-deposed.', {
        axes: ['just', 'honest', 'proud'], effects: { legitimacy: 8, stability: 4 }, opinion: -16, memoryTag: 'lawgiver'
      }),
      opt('feed_bait', 'Say Nothing—And Leave a False Decree on Your Desk Tomorrow Night', 'Test whether {actor} serves you or another.', {
        axes: ['paranoid', 'patient', 'deceitful'], effects: { securityMonths: 12 }, hook: true, memoryTag: 'cunning'
      })
    ]
  ),
  oneShot('nd_os_foreign_musician', 'Culture & Diplomacy', 'any', 'festival', 'ally',
    'The Virtuoso From Afar',
    'A renowned lute-master fleeing a sacked foreign city plays a haunting elegy in your gallery that brings tears to hardened knights and calms the restless court.',
    [
      opt('retain_court', 'Offer a Royal Stipend to Fill the Palace With Music', 'Beauty heals weary hearts and raises your court\'s renown.', {
        cost: 45, axes: ['generous', 'cultured', 'kind'], effects: { prestige: 12, stress: -18, stability: 6 }, memoryTag: 'patron'
      }),
      opt('host_one_night', 'Reward the Artist Handsomely for One Unforgettable Evening', 'Savor the grace without straining the budget.', {
        cost: 15, axes: ['temperate', 'gregarious'], effects: { prestige: 5, stress: -10 }, memoryTag: 'mercy'
      })
    ]
  ),
  oneShot('nd_os_blood_feud_marriage', 'Dynasty & Reconciliation', 'any', 'royal', 'rival',
    'An Olive Branch From {rivalHouse}',
    'Surprisingly, a senior matron of {rivalHouse} proposes a minor marriage tie between cousins to bury years of cold glances between your houses.',
    [
      opt('accept_match', 'Welcome the Match With Open Arms and Shared Wine', 'Turning an enemy house into kin is the cleanest conquest of all.', {
        cost: 45, axes: ['kind', 'gregarious', 'patient'], effects: { stability: 10, legitimacy: 6 }, rivalOpinion: 28, bond: 'sworn_ally', memoryTag: 'mercy'
      }),
      opt('refuse_proudly', 'Refuse — Blood Grudges Are Not Washed Away by Cheap Weddings', 'Keep old scores sharp.', {
        axes: ['proud', 'wrathful', 'paranoid'], effects: { prestige: 6 }, rivalOpinion: -16, memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_border_monastery', 'Faith & Defense', 'any', 'pilgrims', 'bishop',
    'The Fortified Abbey on the Ridge',
    'An ancient abbey overlooks the only mountain pass into {province}. Your marshals want to garrison its bell-tower; {actor} protests that boots on sacred flagstones profane the sanctuary.',
    [
      opt('garrison_pass', 'Station Pickets in the Outer Gatehouse Only — Keep the Nave Sacred', 'Respect heaven without surrendering the high ground.', {
        cost: 30, axes: ['just', 'cautious', 'patient'], effects: { morale: 6, piety: 4, stability: 6 }, opinion: 8, memoryTag: 'lawgiver'
      }),
      opt('fortify_fully', 'Turn the Entire Ridge Into a Crown Bastion', 'Prayers do not stop enemy siege trains.', {
        axes: ['cynical', 'brave', 'arbitrary'], effects: { morale: 10, piety: -8 }, opinion: -18, memoryTag: 'iron'
      }),
      opt('honor_sanctuary', 'Forbid Arms Inside the Abbey and Build a Watchtower Below', 'Preserve sacred immunity at greater cost.', {
        cost: 70, axes: ['zealous', 'generous', 'humble'], effects: { piety: 16, legitimacy: 8 }, opinion: 22, memoryTag: 'patron'
      })
    ]
  ),
  oneShot('nd_os_heir_tournament', 'Dynasty & Valor', 'has_heir', 'riders', 'heir',
    '{heir} Enters the Lists in Disguise',
    'Word leaks just before the final tilt: the masked "Silver Knight" who has unhorsed two veteran champions today is none other than your own heir, {heir}!',
    [
      opt('cheer_proudly', 'Stand and Cheer as {heir} Rides the Final Tilt', 'Bold blood makes memorable sovereigns.', {
        axes: ['brave', 'proud', 'gregarious'], effects: { prestige: 14, morale: 8, stress: -10 }, opinion: 24, memoryTag: 'valor'
      }),
      opt('halt_joust', 'Halt the Match Immediately — A Dynasty Cannot Risk Its Heir on a Splintered Lance', 'Prudence over spectacle.', {
        axes: ['cautious', 'paranoid', 'patient'], effects: { stability: 6, prestige: -4 }, opinion: -14, memoryTag: 'lawgiver'
      })
    ]
  ),
  oneShot('nd_os_court_physician_wager', 'Health & Wisdom', 'any', 'fever', 'councillor',
    'Two Physicians, Opposite Cures',
    'A lingering chest cough troubles your mornings. Your royal physician prescribes bitter herbal steam and three weeks of rest; a bold foreign surgeon offers a drastic tincture promising cure by tomorrow.',
    [
      opt('rest_and_herbs', 'Follow the Measured Regimen and Let the Council Carry Routine Papers', 'Patience preserves a long reign.', {
        cost: 30, axes: ['patient', 'cautious', 'temperate'], effects: { health: -12, stress: -14 }, memoryTag: 'lawgiver'
      }),
      opt('bold_tincture', 'Drink the Foreign Tincture in One Draft — Kings Do Not Hide in Bed', 'Gambler\'s courage meets mortal flesh.', {
        cost: 45, axes: ['brave', 'impatient', 'proud'], effects: { health: -18, prestige: 8, stress: -6 }, memoryTag: 'valor'
      })
    ]
  ),
  oneShot('nd_os_granary_fire', 'Capital & Crisis', 'any', 'drought', 'creditor',
    'Flames in the Royal Granary',
    'At midnight, orange flames leap from the roof of the central grain warehouse. Bucket brigades form in the streets while {creditor} warns that speculators are already tripling flour prices before dawn.',
    [
      opt('join_bucket_line', 'Throw Off Your Mantle and Pass Water Buckets Beside the Townsfolk', 'A monarch with soot on their face wins devotion no gold can purchase.', {
        axes: ['brave', 'humble', 'kind'], effects: { legitimacy: 14, stability: 10, prestige: 10, stress: -8 }, memoryTag: 'valor',
        memoryText: 'Fought the midnight granary fire shoulder-to-shoulder with common citizens'
      }),
      opt('hang_speculators', 'Cap Bread Prices by Decree and Arrest Hoarding Speculators', 'Protect the poor with firm royal law.', {
        axes: ['just', 'wrathful'], effects: { stability: 10, food: 35 }, opinion: -12, memoryTag: 'lawgiver'
      }),
      opt('buy_emergency_grain', 'Pay {creditor} Double Rate for Immediate Emergency Grain Imports', 'Solve the shortage with swift silver.', {
        cost: 90, axes: ['generous', 'cautious'], effects: { food: 90, stability: 8 }, opinion: 16, memoryTag: 'patron'
      })
    ]
  ),
  oneShot('nd_os_mapmaker_dream', 'Exploration & Vision', 'any', 'scholar', 'councillor',
    'The Cartographer\'s Impossible Sea',
    'A weathered navigator spreads salt-stained portolan charts showing uncharted currents beyond the known spice lanes, begging for two caravels and your royal banner.',
    [
      opt('sponsor_voyage', 'Fund the Expedition — Let {realm}\'s Flag Reach Unknown Horizons', 'Greatness belongs to crowns that look beyond familiar shores.', {
        cost: 85, axes: ['ambitious', 'brave', 'generous'], effects: { prestige: 16, research: 16, trade: 10 }, memoryTag: 'patron',
        echo: {
          delay: 10,
          title: 'Return of the Spice Caravels',
          text: 'Your sponsored navigators return battered yet triumphant, unloading rare pepper, indigo, and coastal charts.',
          kind: 'patronage',
          effects: { gold: 160, prestige: 12, trade: 8 }
        }
      }),
      opt('buy_charts_only', 'Purchase Only His Coastal Charts for Your Navy', 'Harvest the knowledge without risking hulls.', {
        cost: 30, axes: ['cautious', 'diligent'], effects: { research: 10, trade: 4 }, memoryTag: 'lawgiver'
      })
    ]
  ),
  oneShot('nd_os_dueling_scholars', 'Culture & Wit', 'any', 'scholar', 'bishop',
    'Ink Spilled in the Royal Academy',
    'Two celebrated court scholars nearly come to blows over whether ancient law derives from divine covenant or human consent—and both demand your royal judgment.',
    [
      opt('rule_harmony', 'Declare That Divine Wisdom Speaks Through Just Human Law', 'Unite both camps in dignified synthesis.', {
        axes: ['patient', 'just', 'gregarious'], effects: { research: 12, piety: 6, legitimacy: 8 }, memoryTag: 'lawgiver'
      }),
      opt('back_reason', 'Award the Golden Quill to the Champion of Civic Consent', 'Bold patronage thrills progressive thinkers and ruffles prelates.', {
        axes: ['cynical', 'diligent', 'cultured'], effects: { research: 20, prestige: 8, piety: -4 }, opinion: -10, memoryTag: 'patron'
      }),
      opt('back_divine', 'Confirm Sacred Covenant as the Bedrock of the Throne', 'Strengthen traditional legitimacy and clergy favor.', {
        axes: ['zealous', 'proud'], effects: { piety: 14, legitimacy: 10 }, opinion: 16, memoryTag: 'lawgiver'
      })
    ]
  ),
  oneShot('nd_os_prisoner_ransom', 'War & Mercy', 'any', 'war', 'warlord',
    'The Captured Enemy Knight',
    'Following a border clash, {warlord} presents a wounded foreign banneret captured with his family\'s ancestral sword. His kin offer 120 gold for his safe release—yet {warlord} remembers the men this knight cut down.',
    [
      opt('accept_ransom', 'Return Both Knight and Ancestral Sword for Honorable Ransom', 'Chivalry enriches the treasury and earns respect abroad.', {
        axes: ['generous', 'just', 'greedy'], effects: { gold: 120, prestige: 10 }, opinion: -6, memoryTag: 'mercy'
      }),
      opt('release_free', 'Release Him Without Ransom on His Sworn Word Never to Fight {realm} Again', 'A breathtaking gesture talked about in every camp.', {
        axes: ['kind', 'honest', 'humble', 'brave'], effects: { prestige: 18, piety: 8, legitimacy: 6 }, memoryTag: 'mercy'
      }),
      opt('keep_captive', 'Keep Him in Iron Chains as a Warning to Border Raiders', 'Show your soldiers that their blood is not cheap.', {
        axes: ['wrathful', 'cruel', 'cautious'], effects: { morale: 8, stability: 2 }, opinion: 14, memoryTag: 'iron'
      })
    ]
  ),
  oneShot('nd_os_night_market', 'Capital & People', 'any', 'festival', 'ally',
    'Walking the Capital Incognito',
    'Wrapped in a woolen cloak beside {actor}, you slip out a postern gate to hear what taverns really say about {ruler}. An old baker curses royal taxes—then lifts his mug anyway to bless the peace on the roads.',
    [
      opt('buy_round', 'Pay for the Entire Tavern\'s Ale Under a False Name and Slip Out Smiling', 'Sometimes a king needs to remember the taste of ordinary warmth.', {
        cost: 20, axes: ['gregarious', 'kind', 'humble'], effects: { stress: -22, stability: 6 }, opinion: 14, memoryTag: 'mercy'
      }),
      opt('note_grievances', 'Memorize Every Complaint and Fix the Corrupt Toll-Gate Tomorrow', 'Turn secret listening into better governance.', {
        axes: ['diligent', 'just'], effects: { legitimacy: 10, stability: 8, stress: -10 }, memoryTag: 'lawgiver'
      }),
      opt('arrest_seditious', 'Note the Baker\'s Face for Your Bailiffs Tomorrow', 'Loose tongues breed unrest.', {
        axes: ['paranoid', 'cruel', 'wrathful'], effects: { stability: -4 }, tyranny: 3, memoryTag: 'haunted'
      })
    ]
  ),
  oneShot('nd_os_dynasty_portrait', 'Legacy & Vanity', 'any', 'royal', 'councillor',
    'The Master Painter\'s Question',
    'A famous portraitist mixes ultramarine and gold leaf for your official state portrait. "Shall I paint you in gilded armor triumphant over foes, {ruler}, or seated humbly with law-books and bread for the realm?"',
    [
      opt('paint_conqueror', 'Paint Me in Steel — Let Future Ages See Strength', 'Project martial majesty across every hall.', {
        cost: 40, axes: ['brave', 'proud', 'ambitious'], effects: { prestige: 14, morale: 6 }, memoryTag: 'valor'
      }),
      opt('paint_lawgiver', 'Paint Me Holding the Scales and Charter of {realm}', 'Endure as the sovereign of order and wisdom.', {
        cost: 40, axes: ['just', 'humble', 'diligent'], effects: { legitimacy: 12, stability: 6 }, memoryTag: 'lawgiver'
      }),
      opt('paint_honest', 'Paint Every Scar and Wrinkle Honestly — No Flattery', 'True greatness hides nothing.', {
        cost: 30, axes: ['honest', 'humble'], effects: { legitimacy: 10, stress: -10, prestige: 8 }, memoryTag: 'mercy'
      })
    ]
  ),
  oneShot('nd_os_feuding_brothers', 'Justice & Family', 'any', 'dispatch', 'magnate',
    'Two Brothers, One Manor',
    'Two tearful brothers from a minor gentry family in {province} kneel before your traveling court, contesting a late father\'s conflicting wills—one naming the eldest warrior, the other the diligent younger steward.',
    [
      opt('split_estate', 'Divide the Manor Fairly — Fortified Tower to the Eldest, Mill and Orchards to the Younger', 'Solomon\'s balance calms {province}.', {
        axes: ['just', 'patient', 'kind'], effects: { legitimacy: 10, stability: 8 }, memoryTag: 'lawgiver'
      }),
      opt('uphold_primogeniture', 'Uphold Strict Primogeniture — Divided Estates Weaken the Realm\'s Levies', 'Preserve strong feudal knights over sentimental fairness.', {
        axes: ['cautious', 'traditionalist', 'diligent'], effects: { morale: 6, legitimacy: 6 }, opinion: 10, memoryTag: 'iron'
      }),
      opt('take_crown_escheat', 'Declare Both Wills Defective and Seize the Disputed Manor for the Crown', 'Ruthless legalism enriches the treasury.', {
        axes: ['greedy', 'arbitrary', 'cruel'], effects: { gold: 115, stability: -5 }, tyranny: 5, memoryTag: 'betrayal'
      })
    ]
  ),
  oneShot('nd_os_midnight_wolf', 'Courage & Legend', 'any', 'riders', 'warlord',
    'Wolves Around the Royal Camp',
    'During a bitter winter progress, a pack of gaunt wolves circles the baggage mules just beyond the firelight while frightened grooms scatter.',
    [
      opt('drive_wolves', 'Grab a Burning Brand and Ride Straight Into the Pack Beside {warlord}', 'Earn a campfire story your soldiers will tell for twenty years.', {
        axes: ['brave', 'wrathful'], effects: { prestige: 12, morale: 8, stress: -10 }, opinion: 16, bond: 'sworn_ally', memoryTag: 'valor'
      }),
      opt('volley_order', 'Form a Calm Ring of Archers and Fire One Disciplined Volley', 'Cool command saves every mule without reckless heroics.', {
        axes: ['cautious', 'patient', 'diligent'], effects: { morale: 6, stability: 4 }, memoryTag: 'lawgiver'
      })
    ]
  ),
  oneShot('nd_os_aged_tutor', 'Memory & Gratitude', 'any', 'scholar', 'ally',
    'The Dying Tutor\'s Last Gift',
    'Your childhood tutor—now silver-haired and frail—sends a worn leather notebook filled with the grammar lessons you struggled through as a child, with a trembling postscript: "Remember who you wished to be before the crown grew heavy."',
    [
      opt('visit_bedside', 'Cancel Council Audience and Sit at Your Old Tutor\'s Bedside', 'Remind the entire realm—and yourself—that a human heart still beats beneath the gold.', {
        axes: ['kind', 'humble', 'honest'], effects: { stress: -28, piety: 10, legitimacy: 8 }, memoryTag: 'mercy',
        memoryText: 'Set aside royal audiences to sit beside a dying childhood tutor'
      }),
      opt('endow_school', 'Found a Free Royal School in Your Tutor\'s Name', 'Honor gratitude with an enduring gift to {realm}\'s youth.', {
        cost: 65, axes: ['generous', 'diligent', 'cultured'], effects: { research: 18, legitimacy: 10, stress: -16 }, memoryTag: 'patron'
      })
    ]
  )
];

export const MULTI_ACT_SCENES = Object.freeze([
  ...BASE_MULTI_ACT_SCENES,
  ...EXPANSION_MULTI_ACT_SCENES,
  ...LONG_CAMPAIGN_MULTI_ACT_SCENES
]);
export const REACTIVE_DILEMMA_SCENES = Object.freeze([
  ...BASE_REACTIVE_DILEMMA_SCENES,
  ...EXPANSION_REACTIVE_SCENES,
  ...LONG_CAMPAIGN_REACTIVE_SCENES
]);
export const ALL_NARRATIVE_SCENES = Object.freeze([...MULTI_ACT_SCENES, ...REACTIVE_DILEMMA_SCENES]);
export const NARRATIVE_SCENE_BY_ID = Object.freeze(Object.fromEntries(ALL_NARRATIVE_SCENES.map(s => [s.id, s])));
export const ROOT_MULTI_ACT_SCENES = Object.freeze(MULTI_ACT_SCENES.filter(s => s.act === 1));
