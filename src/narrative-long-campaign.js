// Reign 1450 — Long-Campaign Expansion Catalog (1450–1700+):
// 16 Three-Act Era, Succession, Grand Tour, House Feud & Anti-Snowball Imperial Reckoning Sagas (52 scenes)
// + 58 Era-Locked, Generational, Travel, Feud & Late-Game Reactive Dilemmas = 110 New Bespoke Scenes!
// Brings total handcrafted catalog to 335 bespoke scenes across 56 multi-act sagas & 152 reactive dilemmas.

const opt = (id, label, flavor, opts = {}) => ({
  id,
  label,
  flavor,
  cost: opts.cost || 0,
  axes: opts.axes || [],
  effects: opts.effects || {},
  opinion: opts.opinion || 0,
  rivalOpinion: opts.rivalOpinion || 0,
  bond: opts.bond || null,
  grievance: opts.grievance || null,
  traitGain: opts.traitGain || null,
  hook: opts.hook || false,
  tyranny: opts.tyranny || 0,
  devotion: opts.devotion || 0,
  requiresTrait: opts.requiresTrait || null,
  requiresSkill: opts.requiresSkill || null,
  memoryTag: opts.memoryTag || null,
  memoryText: opts.memoryText || null,
  scar: opts.scar || null,
  feud: opts.feud || null,       // { action: 'start'|'escalate'|'truce', reason }
  eraShift: opts.eraShift || 0,
  audioCue: opts.audioCue || null,
  echo: opts.echo || null,
  next: opts.next || null
});

const scene = (id, arcId, act, totalActs, category, trigger, imgKey, castMode, title, body, choices, meta = {}) => ({
  id,
  arcId,
  act,
  totalActs,
  category,
  trigger,
  imgKey,
  castMode,
  title,
  body,
  choices,
  audioCue: meta.audioCue || null,
  minEra: meta.minEra ?? 0,
  maxEra: meta.maxEra ?? 5
});

const oneShot = (id, category, trigger, imgKey, castMode, title, body, choices, meta = {}) =>
  scene(id, `os_${id}`, 1, 1, category, trigger, imgKey, castMode, title, body, choices, meta);

// ============================================================================
// PART I: 16 THREE-ACT LONG-CAMPAIGN SAGAS (52 HANDCRAFTED SCENES)
// Covering: Era II Gunpowder/Print, Era III Reformation/Schism, Era IV Absolutism/Banks,
// Era V Anti-Snowball Imperial Reckoning, Era VI Twilight/Constitutional Legacy,
// Generational Succession Reckonings, Multi-Generation House Feuds & CK3 Grand Tours!
// ============================================================================
export const LONG_CAMPAIGN_MULTI_ACT_SCENES = [
  // 1. SUCCESSION RECKONING: THE COLD CROWN (Fires on Generational Transition)
  scene(
    'nd_lc_succession_1', 'cold_crown_succession', 1, 3, 'Succession & Dynasty', 'succession_handoff', 'royal', 'magnate',
    'The Cold Crown of {prevRuler}',
    'The funeral bells for {prevRuler} have barely stilled in {realm}, and the velvet lining of the crown still holds another monarch\'s warmth. Before the mourning candles burn down, {actor} of {actorHouse} arrives with sealed scrolls referencing {scarMemory}: "Your predecessor\'s debts and promises did not enter the tomb, {ruler}. Tell us whether you inherit the throne—or merely its shadow."',
    [
      opt('honor_predecessor', 'Swear to Uphold {prevRuler}\'s Deeds and Unfinished Oaths', 'Bind your reign to dynastic continuity and solemn reverence.', {
        axes: ['honest', 'just', 'traditionalist'],
        effects: { legitimacy: 12, stability: 6 },
        opinion: 16,
        memoryTag: 'lawgiver',
        memoryText: 'Honored the mantle of {prevRuler} upon ascending in {year}',
        next: 'nd_lc_succession_2'
      }),
      opt('clean_slate_decree', 'Burn the Old Faction Ledgers and Proclaim a Fresh Reign', 'No living monarch should wear a dead ruler\'s chains.', {
        axes: ['ambitious', 'brave', 'arbitrary'],
        effects: { prestige: 14, stability: -5, stress: -10 },
        opinion: -14,
        tyranny: 3,
        memoryTag: 'iron',
        next: 'nd_lc_succession_2'
      }),
      opt('buy_coronation_peace', 'Distribute Coronation Largesse Across the Great Houses', 'Gold settles more succession quarrels than sermons ever did.', {
        cost: 95,
        axes: ['generous', 'cautious'],
        effects: { legitimacy: 10, stability: 10 },
        opinion: 22,
        memoryTag: 'patron',
        next: 'nd_lc_succession_2'
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),
  scene(
    'nd_lc_succession_2', 'cold_crown_succession', 2, 3, 'Succession & Dynasty', 'followup', 'court', 'rival',
    'The Whispered Codicil',
    'After "{priorChoice}", {rival} of {rivalHouse} produces a half-charred codicil allegedly signed in {prevRuler}\'s final fever, granting {province} autonomy and stripping royal stewards of collection rights. Half the privy hall leans forward to see if the new monarch flinches.',
    [
      opt('public_tribunal', 'Convene Royal Archivists to Test the Wax and Ink in Open Hall', 'Expose forgery through unassailable procedure.', {
        axes: ['just', 'diligent', 'patient'],
        effects: { legitimacy: 10, prestige: 8 },
        rivalOpinion: -16,
        hook: true,
        next: 'nd_lc_succession_3'
      }),
      opt('seize_codicil_blade', 'Pin the Parchment to the Council Table With Your Dagger', 'Let every house see that a new hand grips {realm}.', {
        axes: ['wrathful', 'brave', 'cruel'],
        effects: { prestige: 14, morale: 8, stability: -4 },
        rivalOpinion: -26,
        tyranny: 4,
        feud: { action: 'start', reason: 'Pinned a disputed succession codicil to the council table' },
        next: 'nd_lc_succession_3'
      }),
      opt('quiet_barter', 'Confirm Partial Privileges in Exchange for a Sworn Oath of Fealty', 'Buy ten peaceful years with measured statecraft.', {
        axes: ['cautious', 'deceitful', 'patient'],
        effects: { stability: 10, gold: -40 },
        rivalOpinion: 14,
        next: 'nd_lc_succession_3'
      })
    ],
    { audioCue: 'court_whisper' }
  ),
  scene(
    'nd_lc_succession_3', 'cold_crown_succession', 3, 3, 'Succession & Dynasty', 'followup', 'royal', 'magnate',
    'The Second Dawn of the Dynasty',
    'The first winter of your reign closes with banners hanging quiet over {province}. Chroniclers sharpen fresh quills to record how {ruler} stepped out from beneath {prevRuler}\'s shadow.',
    [
      opt('carve_new_charter', 'Inscribe Your Own Coronation Pillar Beside Your Ancestor\'s Tomb', 'Honor the past while announcing a new age.', {
        cost: 70,
        axes: ['proud', 'diligent', 'architect'],
        effects: { legitimacy: 14, prestige: 14, stability: 6 },
        memoryTag: 'patron',
        scar: {
          id: 'scar_dynastic_pillar',
          title: 'The Coronation Pillar of {year}',
          summary: '{ruler} stepped beyond {prevRuler}\'s shadow and carved a lasting dynastic covenant.',
          tone: 'legend',
          inheritedNote: 'Future heirs touch the Coronation Pillar of {year} before taking their first oath.'
        }
      }),
      opt('iron_succession_law', 'Decree Unconditional Fealty From Every House Within Thirty Days', 'Fear is a firmer mortar than sentiment.', {
        axes: ['iron', 'cruel', 'wrathful'],
        effects: { legitimacy: 10, morale: 10, stability: -4 },
        tyranny: 4,
        memoryTag: 'iron',
        scar: {
          id: 'scar_iron_accession',
          title: 'The Iron Accession of {year}',
          summary: '{ruler} broke succession murmurs within a single winter.',
          tone: 'scar',
          inheritedNote: 'Nobles of {realm} still lower their eyes when recalling the Iron Accession of {year}.'
        }
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),

  // 2. ERA II (1480+): THE BROADSHEET REBELLION (Printing Press & Pamphlet Wars)
  scene(
    'nd_lc_print_1', 'broadsheet_rebellion', 1, 3, 'Era II · Ink & Thunder', 'era_gunpowder', 'scholar', 'councillor',
    'The Iron Screw Press in the Alley',
    'In the back lanes of {province}, a mechanical screw press is stamping out four hundred broadsheets a night—mocking royal taxes, printing woodcuts of {actor}, and quoting {scarMemory} to demand guild representation. Never before in {realm} have seditious words multiplied faster than horsemen.',
    [
      opt('royal_press_guild', 'Charter a Royal Printing House and Out-Publish the Dissidents', 'Turn the new engine of ink into the crown\'s loudest trumpet.', {
        cost: 85,
        axes: ['diligent', 'cultured', 'ambitious'],
        effects: { research: 22, prestige: 12, legitimacy: 6 },
        memoryTag: 'patron',
        next: 'nd_lc_print_2'
      }),
      opt('smash_the_types', 'Send Halberdiers to Melt the Lead Type Into Musket Balls', 'Silence unlicensed tongues before ink becomes wildfire.', {
        axes: ['paranoid', 'cruel', 'traditionalist'],
        effects: { stability: 6, research: -8, morale: 6 },
        tyranny: 4,
        memoryTag: 'iron',
        next: 'nd_lc_print_2'
      }),
      opt('protect_satirists', 'Permit Open Broadsheets Under Signed Names — Let Truth Compete', 'A confident crown does not fear woodcuts.', {
        axes: ['honest', 'just', 'brave'],
        effects: { research: 16, stability: -3, legitimacy: 8, stress: -10 },
        opinion: -10,
        memoryTag: 'lawgiver',
        next: 'nd_lc_print_2'
      })
    ],
    { minEra: 1, audioCue: 'parchment' }
  ),
  scene(
    'nd_lc_print_2', 'broadsheet_rebellion', 2, 3, 'Era II · Ink & Thunder', 'followup', 'dispatch', 'rival',
    'The Secret Pamphleteer Unmasked',
    'Following "{priorChoice}", royal catchpoles corner the anonymous author whose sharp epigrams have set tavern tables roaring across {realm}. Behind the ink-stained cloak stands a younger kinsman of {rivalHouse}, clutching drafts that expose corrupt tax-farmers in {province}.',
    [
      opt('recruit_pamphleteer', 'Recruit the Writer as Royal Chronicler and Purge the Tax-Farmers', 'Co-opt sharp minds and turn scandal into reform.', {
        axes: ['cunning', 'just', 'cultured'],
        effects: { research: 18, legitimacy: 10, gold: 45 },
        rivalOpinion: 12,
        memoryTag: 'cunning',
        next: 'nd_lc_print_3'
      }),
      opt('public_stocks', 'Clap the Pamphleteer in Iron Stocks and Fine {rivalHouse}', 'Make an example that every printer remembers.', {
        axes: ['wrathful', 'proud', 'cruel'],
        effects: { gold: 90, stability: 4, research: -6 },
        rivalOpinion: -24,
        tyranny: 5,
        feud: { action: 'start', reason: 'Imprisoned a kinsman pamphleteer in public stocks' },
        next: 'nd_lc_print_3'
      })
    ],
    { minEra: 1, audioCue: 'court_whisper' }
  ),
  scene(
    'nd_lc_print_3', 'broadsheet_rebellion', 3, 3, 'Era II · Ink & Thunder', 'followup', 'scholar', 'councillor',
    'The Age of Ink Dawns',
    'Printed almanacs, military manuals, and translated histories now circulate through every market town of {realm}. Your ruling on the press shapes how future centuries will remember {ruler}.',
    [
      opt('grand_almanac', 'Publish the Royal Almanac of {realm} in Every Vernacular Tongue', 'Bind distant provinces with shared law and learning.', {
        cost: 80,
        axes: ['cultured', 'generous', 'diligent'],
        effects: { research: 28, legitimacy: 12, stability: 8 },
        memoryTag: 'patron',
        scar: {
          id: 'scar_vernacular_press',
          title: 'The Vernacular Press of {year}',
          summary: '{ruler} harnessed the printing press to unite {realm} in common law and learning.',
          tone: 'legend',
          inheritedNote: 'Every provincial archive preserves a first-folio copy of the {year} Royal Almanac.'
        }
      }),
      opt('index_of_seals', 'Establish the Office of the Royal Seal to Censor Every Printed Page', 'Knowledge marches only under the crown\'s banner.', {
        axes: ['paranoid', 'cautious', 'iron'],
        effects: { stability: 12, securityMonths: 24, research: -4 },
        memoryTag: 'iron',
        scar: {
          id: 'scar_censorship_seal',
          title: 'The Censor\'s Seal of {year}',
          summary: '{ruler} placed every press in {realm} under strict chancery licensing.',
          tone: 'scar',
          inheritedNote: 'Printers still check the wax censor\'s stamp instituted in {year}.'
        }
      })
    ],
    { minEra: 1, audioCue: 'wax_seal' }
  ),

  // 3. ERA II (1480+): THE BRONZE FOUNDRY & BASTION REVOLUTION
  scene(
    'nd_lc_bastion_1', 'bronze_bastion_revolution', 1, 3, 'Era II · Ink & Thunder', 'era_gunpowder', 'siege', 'warlord',
    'The Shattering of High Stone',
    'At dawn outside {province}, {warlord} fires a new cast-bronze culverin against an old medieval watchtower—and reduces three centuries of proud stonework to chalk dust in four salvos. Traditional knights stare in grim silence while foundry masters beg for copper mines and royal monopolies.',
    [
      opt('star_fort_program', 'Commission Low Star-Bastions and a Royal Artillery Corps', 'Embrace the gunpowder revolution before {foreignRealm} does.', {
        cost: 130,
        axes: ['diligent', 'architect', 'ambitious'],
        effects: { research: 24, morale: 14, prestige: 10 },
        opinion: 18,
        devotion: 10,
        memoryTag: 'patron',
        next: 'nd_lc_bastion_2'
      }),
      opt('chivalric_balance', 'Restrict Heavy Guns to Royal Arsenals — Keep Noble Cavalry Supreme', 'Protect feudal military hierarchy from common gunners.', {
        axes: ['traditionalist', 'proud', 'cautious'],
        effects: { legitimacy: 10, stability: 6, morale: 4 },
        opinion: -10,
        memoryTag: 'lawgiver',
        next: 'nd_lc_bastion_2'
      })
    ],
    { minEra: 1, audioCue: 'siege_drums' }
  ),
  scene(
    'nd_lc_bastion_2', 'bronze_bastion_revolution', 2, 3, 'Era II · Ink & Thunder', 'followup', 'siege', 'warlord',
    'The Meltdown of Temple & Cathedral Bells',
    'Following "{priorChoice}", bronze prices soar as {foreignRealm} buys up every ingot on the trade roads. {warlord} suggests requisitioning cracked civic bells from {province} to cast twelve heavy siege cannons before spring.',
    [
      opt('cast_bells_cannon', 'Melt the Old Bells Into the "Twelve Voices of {realm}"', 'Let bronze that called prayers now thunder against invaders.', {
        axes: ['wrathful', 'cynical', 'bold'],
        effects: { morale: 16, prestige: 12, piety: -12, stability: -5 },
        devotion: 14,
        memoryTag: 'valor',
        next: 'nd_lc_bastion_3'
      }),
      opt('buy_foreign_copper', 'Pay Double Tariff for Imported Copper and Spare Every Bell', 'Keep faith unbroken while arming the frontier.', {
        cost: 110,
        axes: ['zealous', 'just', 'generous'],
        effects: { morale: 10, piety: 12, stability: 8 },
        memoryTag: 'lawgiver',
        next: 'nd_lc_bastion_3'
      })
    ],
    { minEra: 1, audioCue: 'war_horn' }
  ),
  scene(
    'nd_lc_bastion_3', 'bronze_bastion_revolution', 3, 3, 'Era II · Ink & Thunder', 'followup', 'battle', 'warlord',
    'The Thunder of the New Age',
    'Smoke clears across the proving grounds of {province}. Envoys from {foreignRealm} scribble urgent dispatches describing the artillery doctrine forged under {ruler}.',
    [
      opt('arsenal_charter', 'Inscribe "Ultima Ratio Regum" Upon the Royal Foundry Gates', 'Make artillery the permanent backbone of the realm\'s deterrence.', {
        axes: ['proud', 'diligent', 'brave'],
        effects: { prestige: 18, morale: 12, research: 16 },
        memoryTag: 'valor',
        scar: {
          id: 'scar_royal_foundry',
          title: 'The Great Bronze Foundry of {year}',
          summary: '{ruler} modernized {realm}\'s armies with cast-bronze artillery and star-fort doctrine.',
          tone: 'legend',
          inheritedNote: 'Gunners of {realm} still cast cannon inscribed with {ruler}\'s motto from {year}.'
        }
      }),
      opt('fortress_shield', 'Dedicate the Corps to Unbreakable Frontier Fortifications', 'Turn {realm} into an impregnable bastion.', {
        axes: ['cautious', 'patient', 'architect'],
        effects: { stability: 12, legitimacy: 10, morale: 8 },
        memoryTag: 'lawgiver'
      })
    ],
    { minEra: 1, audioCue: 'siege_drums' }
  ),

  // 4. ERA III (1515+): THE GREAT SCHISM OF THE PULPITS (Reformation & Faith Wars)
  scene(
    'nd_lc_schism_1', 'great_pulpit_schism', 1, 3, 'Era III · Schism & Conscience', 'era_reformation', 'faith', 'bishop',
    'Ninety-Five Grievances on the Temple Gate',
    'At sunrise in {province}, crowds gather before a fiery reformist treatise nailed to the sacred bronze doors. Reformers denounce wealthy prelates, tax-exempt shrines, and court corruption—while {actor} warns that heresy will tear {realm} into rival religious leagues within a year.',
    [
      opt('embrace_reform', 'Protect the Reformers and Audit the Prelates\' Estates', 'Channel popular fervor into a purified national faith.', {
        axes: ['brave', 'cynical', 'ambitious'],
        effects: { gold: 130, research: 18, piety: -8, stability: -7 },
        opinion: -22,
        memoryTag: 'iron',
        next: 'nd_lc_schism_2'
      }),
      opt('defend_orthodoxy', 'Uphold Ancient Orthodoxy and Arrest the Firebrand Preachers', 'One faith, one crown, one law across every province.', {
        axes: ['zealous', 'traditionalist', 'just'],
        effects: { piety: 18, legitimacy: 10, stability: -4 },
        opinion: 20,
        memoryTag: 'lawgiver',
        next: 'nd_lc_schism_2'
      }),
      opt('edict_of_conscience', 'Summon Both Sides to a Royal Colloquy of Toleration', 'Seek civic peace where zealots demand bonfires.', {
        cost: 65,
        axes: ['kind', 'patient', 'cultured'],
        effects: { stability: 10, research: 12, piety: -4 },
        opinion: -6,
        memoryTag: 'mercy',
        next: 'nd_lc_schism_2'
      })
    ],
    { minEra: 2, audioCue: 'coronation_fanfare' }
  ),
  scene(
    'nd_lc_schism_2', 'great_pulpit_schism', 2, 3, 'Era III · Schism & Conscience', 'followup', 'crisis', 'bishop',
    'The Iconoclast Torch in {province}',
    'Following "{priorChoice}", zealots clash in the marketplace of {province} over gilded relics and tithe-barns. Rival nobles from {rivalHouse} arrive under armed escort, demanding the Crown pick a side with steel rather than ink.',
    [
      opt('royals_keep_peace', 'March Royal Guards Between Both Crowds — Arrest Rioters of Every Creed', 'Sovereign law stands above sectarian mobs.', {
        axes: ['just', 'brave', 'diligent'],
        effects: { stability: 12, legitimacy: 10, morale: 6 },
        memoryTag: 'lawgiver',
        next: 'nd_lc_schism_3'
      }),
      opt('confiscate_shrines', 'Seize Disputed Abbey & Temple Lands to Fund the Royal Treasury', 'Let religious turmoil finance the state.', {
        axes: ['greedy', 'cynical', 'cruel'],
        effects: { gold: 210, piety: -18, stability: -8 },
        tyranny: 6,
        memoryTag: 'betrayal',
        next: 'nd_lc_schism_3'
      })
    ],
    { minEra: 2, audioCue: 'siege_drums' }
  ),
  scene(
    'nd_lc_schism_3', 'great_pulpit_schism', 3, 3, 'Era III · Schism & Conscience', 'followup', 'faith', 'bishop',
    'The Peace of Faiths',
    'After seasons of heated sermons and trembling peace, the estates of {realm} gather for a final religious settlement that will define the dynasty\'s conscience for a century.',
    [
      opt('charter_of_toleration', 'Proclaim the Great Edict of Civic Peace', 'A realm that survives schism without civil war outlasts empires.', {
        axes: ['kind', 'patient', 'cultured'],
        effects: { stability: 16, research: 18, legitimacy: 12 },
        memoryTag: 'mercy',
        scar: {
          id: 'scar_edict_toleration',
          title: 'The Edict of Conscience ({year})',
          summary: '{ruler} spared {realm} from religious civil war through civic toleration.',
          tone: 'legend',
          inheritedNote: 'Scholars and merchants from across the seas settle in {realm} citing the {year} Edict.'
        }
      }),
      opt('sacred_supremacy', 'Crown the Sovereign Supreme Protector of the One True Rite', 'Unite throne and altar in absolute authority.', {
        axes: ['zealous', 'proud', 'iron'],
        effects: { piety: 22, legitimacy: 16, morale: 10 },
        memoryTag: 'iron',
        scar: {
          id: 'scar_sacred_supremacy',
          title: 'The Act of Sacred Supremacy ({year})',
          summary: '{ruler} bound altar and throne into a single unyielding creed.',
          tone: 'scar',
          inheritedNote: 'Every coronation oath since {year} swears defense of the Supreme Rite.'
        }
      })
    ],
    { minEra: 2, audioCue: 'coronation_fanfare' }
  ),

  // 5. ERA IV (1555+): THE SOVEREIGN EXCHANGE & CENTRAL BANK CRISIS
  scene(
    'nd_lc_bank_1', 'sovereign_exchange_crisis', 1, 3, 'Era IV · Absolutism & Finance', 'era_absolutism', 'market', 'creditor',
    'The Paper-Note Bubble of {year}',
    'Merchant houses in {province} have begun trading printed bearer-notes backed by overseas voyages and crown annuities. Now {creditor} warns that a wild speculative fever has inflated prices threefold—if the Exchange crashes, both guild fortunes and royal tax receipts could evaporate overnight.',
    [
      opt('charter_central_bank', 'Found the Royal Bank of {realm} and Back Notes With Crown Bullion', 'Forge modern sovereign credit that can outspend rival empires.', {
        cost: 140,
        axes: ['diligent', 'ambitious', 'architect'],
        effects: { trade: 28, prestige: 14, research: 16 },
        opinion: 20,
        memoryTag: 'patron',
        next: 'nd_lc_bank_2'
      }),
      opt('pop_bubble_audit', 'Freeze Speculative Margins and Audit Every Broker\'s Vault', 'Short pain now prevents catastrophic ruin later.', {
        axes: ['cautious', 'just', 'temperate'],
        effects: { stability: 10, trade: 8, gold: -35 },
        opinion: -12,
        memoryTag: 'lawgiver',
        next: 'nd_lc_bank_2'
      }),
      opt('secret_short_sell', 'Quietly Sell Crown Bonds at the Peak Before the Crash Hits', 'Harvest a king\'s ransom from gamblers\' greed.', {
        axes: ['greedy', 'deceitful', 'cynical'],
        effects: { gold: 240, legitimacy: -10, stability: -8 },
        tyranny: 5,
        memoryTag: 'betrayal',
        next: 'nd_lc_bank_2'
      })
    ],
    { minEra: 3, audioCue: 'coin_clink' }
  ),
  scene(
    'nd_lc_bank_2', 'sovereign_exchange_crisis', 2, 3, 'Era IV · Absolutism & Finance', 'followup', 'market', 'creditor',
    'The Run on the Mint Doors',
    'Following "{priorChoice}", a panicked rumor that {foreignRealm} has seized a silver fleet triggers a midnight crowd hammering at the mint doors of {province}. {creditor} begs for emergency authority to suspend coin redemption for thirty days.',
    [
      opt('open_royal_vaults', 'Cart Royal Silver Into the Square and Redeem Every Note in Daylight', 'Visible iron nerve kills panic dead.', {
        cost: 120,
        axes: ['brave', 'honest', 'generous'],
        effects: { trade: 24, legitimacy: 14, stability: 12 },
        opinion: 24,
        next: 'nd_lc_bank_3'
      }),
      opt('declare_holiday', 'Close the Exchange Doors Under Halberd Guard for Thirty Days', 'Contain the hemorrhage by royal decree.', {
        axes: ['cautious', 'iron', 'arbitrary'],
        effects: { stability: -4, gold: 40, trade: -6 },
        tyranny: 3,
        next: 'nd_lc_bank_3'
      })
    ],
    { minEra: 3, audioCue: 'coin_clink' }
  ),
  scene(
    'nd_lc_bank_3', 'sovereign_exchange_crisis', 3, 3, 'Era IV · Absolutism & Finance', 'followup', 'royal', 'creditor',
    'The Credit of Kings',
    'When the ledger books close at year\'s end, foreign embassies from across the map recalculate the financial might of {realm}.',
    [
      opt('golden_bourse', 'Establish the Grand Bourse as the Financial Heart of the Continent', 'Wealth flows to thrones that keep their word.', {
        axes: ['diligent', 'patron', 'honest'],
        effects: { trade: 30, prestige: 18, gold: 120 },
        memoryTag: 'patron',
        scar: {
          id: 'scar_grand_bourse',
          title: 'The Grand Bourse of {year}',
          summary: '{ruler} mastered sovereign finance and turned {realm} into a continental credit powerhouse.',
          tone: 'legend',
          inheritedNote: 'Foreign kings still borrow at rates set in the Grand Bourse founded in {year}.'
        }
      }),
      opt('crown_monopoly_ledger', 'Fold the Bourse Under Direct Royal Treasury Inspectors', 'Never again let private brokers gamble with state survival.', {
        axes: ['paranoid', 'just', 'iron'],
        effects: { stability: 12, gold: 90, legitimacy: 8 },
        memoryTag: 'lawgiver'
      })
    ],
    { minEra: 3, audioCue: 'wax_seal' }
  ),

  // 6. ERA IV (1555+): THE PALACE OF MIRRORS (Versailles / Absolutist Court)
  scene(
    'nd_lc_mirrors_1', 'palace_of_mirrors', 1, 3, 'Era IV · Absolutism & Finance', 'era_absolutism', 'royal', 'magnate',
    'The Gilded Cage of the Nobility',
    'Provincial castles across {realm} remain armed fortresses where great lords plot far from your sight. Your chief architect proposes erecting a breathtaking grand palace outside the capital—and requiring every magnate, including {actor}, to reside at court under your watchful gaze.',
    [
      opt('build_grand_palace', 'Break Ground on the Palace of Splendor — Bring Every Great Lord to Court', 'Drown feudal rebellion in silk, etiquette, and royal favor.', {
        cost: 160,
        axes: ['proud', 'ambitious', 'architect'],
        effects: { prestige: 24, legitimacy: 12, stability: 6 },
        opinion: -8,
        memoryTag: 'patron',
        next: 'nd_lc_mirrors_2'
      }),
      opt('provincial_intendants', 'Skip the Marble — Dispatch Salaried Royal Intendants Directly to the Provinces', 'Quiet bureaucracy breaks feudal autonomy cheaper than gold leaf.', {
        cost: 90,
        axes: ['diligent', 'temperate', 'just'],
        effects: { stability: 10, legitimacy: 10, research: 12 },
        opinion: -14,
        memoryTag: 'lawgiver',
        next: 'nd_lc_mirrors_2'
      })
    ],
    { minEra: 3, audioCue: 'coronation_fanfare' }
  ),
  scene(
    'nd_lc_mirrors_2', 'palace_of_mirrors', 2, 3, 'Era IV · Absolutism & Finance', 'followup', 'court', 'magnate',
    'The Etiquette Duel',
    'Following "{priorChoice}", {actor} refuses to hold the royal washbasin at the morning levee, calling the ritual "a leash fit for spaniels, not peers of {realm}." A hundred courtiers freeze, waiting to see if the Sun King blinks.',
    [
      opt('graceful_honor', 'Smile and Seat {actor} at Your Right Hand as Keeper of the Sword', 'Bind pride with theater instead of humiliation.', {
        axes: ['gregarious', 'cunning', 'patient'],
        effects: { prestige: 10, stability: 8 },
        opinion: 24,
        next: 'nd_lc_mirrors_3'
      }),
      opt('exile_to_estates', 'Banish {actor} From Court and Strip Their Royal Pensions', 'Show every peer that warmth exists only within your orbit.', {
        axes: ['proud', 'wrathful', 'iron'],
        effects: { legitimacy: 12, prestige: 12, stability: -4 },
        opinion: -28,
        tyranny: 4,
        next: 'nd_lc_mirrors_3'
      })
    ],
    { minEra: 3, audioCue: 'court_whisper' }
  ),
  scene(
    'nd_lc_mirrors_3', 'palace_of_mirrors', 3, 3, 'Era IV · Absolutism & Finance', 'followup', 'royal', 'magnate',
    'L\'État, C\'est Moi',
    'Lanterns shimmer across the reflecting pools as foreign ambassadors bow low. The balance between crown and magnate in {realm} is sealed for generations.',
    [
      opt('crown_absolute', 'Proclaim the Absolute Sovereignty of the Crown', 'One center of gravity, one law, one radiant court.', {
        axes: ['proud', 'ambitious', 'iron'],
        effects: { prestige: 22, legitimacy: 16, stability: 6 },
        memoryTag: 'patron',
        scar: {
          id: 'scar_palace_splendor',
          title: 'The Radiant Court of {year}',
          summary: '{ruler} tamed feudal magnates into an absolutist court admired across continents.',
          tone: 'legend',
          inheritedNote: 'Envoys still imitate the court ceremonial invented by {ruler} in {year}.'
        }
      }),
      opt('constitutional_compact', 'Balance Royal Splendor With a Permanent Assembly of Estates', 'Share the burden of empire so the throne never breaks alone.', {
        axes: ['just', 'humble', 'patient'],
        effects: { stability: 18, legitimacy: 14, stress: -14 },
        memoryTag: 'lawgiver'
      })
    ],
    { minEra: 3, audioCue: 'coronation_fanfare' }
  ),

  // 7. ANTI-SNOWBALL CRISIS SAGA 1: THE VICEROY SECESSION PACT (Fires for Large Empires!)
  scene(
    'nd_lc_viceroy_1', 'viceroy_secession_pact', 1, 3, 'Imperial Reckoning · Crisis', 'imperial_overstretch', 'crisis', 'magnate',
    'The League of Distant Viceroys',
    'Your empire has grown vast—so vast that orders from the capital take weeks to reach {province}. Now intercepted letters reveal that {actor} and three frontier governors have signed a secret "Compact of Autonomy," withholding half their tax bullion and citing {scarMemory} as proof that the center has grown deaf to the marches.',
    [
      opt('ride_frontier_lightning', 'March Straight to {province} at the Head of the Household Guard', 'A visible monarch shatters rebellions before they finish signing their oaths.', {
        axes: ['brave', 'wrathful', 'bold'],
        effects: { morale: 12, prestige: 16, stability: -4 },
        opinion: -18,
        memoryTag: 'valor',
        next: 'nd_lc_viceroy_2'
      }),
      opt('divide_the_league', 'Offer {actor} Full Hereditary Viceroyalty If They Betray the Other Governors', 'Split the conspiracy with whispered parchment.', {
        axes: ['deceitful', 'cunning', 'patient'],
        effects: { stability: 6, gold: -70 },
        opinion: 16,
        hook: true,
        memoryTag: 'cunning',
        next: 'nd_lc_viceroy_2'
      }),
      opt('imperial_diet', 'Convene an Imperial Diet to Grant Provincial Assemblies Formal Voice', 'Trade raw autocracy for durable imperial federation.', {
        cost: 110,
        axes: ['just', 'humble', 'patient'],
        effects: { stability: 14, legitimacy: 10, prestige: -6 },
        opinion: 20,
        memoryTag: 'lawgiver',
        next: 'nd_lc_viceroy_2'
      })
    ],
    { audioCue: 'war_horn' }
  ),
  scene(
    'nd_lc_viceroy_2', 'viceroy_secession_pact', 2, 3, 'Imperial Reckoning · Crisis', 'followup', 'battle', 'warlord',
    'The Banner on the Ridge',
    'Following "{priorChoice}", rebel tax-collectors barricade the stone bridges of {province}. {warlord} reports that provincial levies hesitate to fire on fellow subjects—one decisive gesture will decide whether the empire holds together or cracks into civil war.',
    [
      opt('challenge_rebel_chief', 'Ride Forward Alone With Herald Trumpets and Demand Personal Parley', 'Win soldiers\' hearts by showing royal courage.', {
        axes: ['brave', 'honest', 'proud'],
        effects: { legitimacy: 14, morale: 14, stress: 10 },
        devotion: 12,
        next: 'nd_lc_viceroy_3'
      }),
      opt('artillery_break', 'Shell the Barricades at Dawn and Make {province} a Stark Warning', 'An empire survives only when defiance is unthinkable.', {
        axes: ['cruel', 'iron', 'wrathful'],
        effects: { morale: 10, stability: 4, unrest: 8 },
        tyranny: 7,
        feud: { action: 'escalate', reason: 'Shelled the rebel barricades of a proud frontier house' },
        next: 'nd_lc_viceroy_3'
      })
    ],
    { audioCue: 'siege_drums' }
  ),
  scene(
    'nd_lc_viceroy_3', 'viceroy_secession_pact', 3, 3, 'Imperial Reckoning · Crisis', 'followup', 'royal', 'magnate',
    'The Reckoning of Empire',
    'Smoke fades from the frontier roads. Every province from the heartland to {province} waits for the imperial settlement that will define whether {realm} endures as a colossus or fractures.',
    [
      opt('imperial_roads_charter', 'Build Royal Post-Roads and Rotating Governors Across Every March', 'Solve overstretch with permanent imperial infrastructure.', {
        cost: 150,
        axes: ['diligent', 'architect', 'just'],
        effects: { stability: 16, legitimacy: 14, trade: 18 },
        memoryTag: 'lawgiver',
        scar: {
          id: 'scar_imperial_post_roads',
          title: 'The Imperial Post-Roads of {year}',
          summary: '{ruler} overcame imperial overstretch and bound distant provinces into one enduring realm.',
          tone: 'legend',
          inheritedNote: 'Couriers still ride the paved Imperial Post-Roads chartered in {year}.'
        }
      }),
      opt('iron_citadels', 'Garrison Every Provincial Capital With Loyal Household Citadels', 'Hold the empire with stone walls and steel.', {
        cost: 110,
        axes: ['iron', 'paranoid', 'cruel'],
        effects: { morale: 14, stability: 10, securityMonths: 36 },
        tyranny: 4,
        memoryTag: 'iron',
        scar: {
          id: 'scar_iron_citadels',
          title: 'The Garrison Citadels of {year}',
          summary: '{ruler} crushed viceroy separatism with permanent royal fortresses.',
          tone: 'scar',
          inheritedNote: 'Frontier lords still resent the royal citadels raised over their towns in {year}.'
        }
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),

  // 8. ANTI-SNOWBALL CRISIS SAGA 2: THE GRAND CONTINENTAL COALITION OF KINGS
  scene(
    'nd_lc_coalition_crisis_1', 'grand_continental_league', 1, 3, 'Imperial Reckoning · Crisis', 'imperial_overstretch', 'dispatch', 'councillor',
    'The Secret Congress Against {realm}',
    'Envoys from {foreignRealm} and three anxious crowns have met behind locked monastery doors to declare {realm} "a universal menace to the balance of princes." Your spies bring back the draft alliance treaty—along with a list of border lords being offered gold to open their gates.',
    [
      opt('preemptive_embassy', 'Send Gold-Laden Secret Envoys to Break the Weakest Coalition Partner', 'Shatter the league with diplomacy before a single drum beats.', {
        cost: 140,
        axes: ['cunning', 'deceitful', 'patient'],
        effects: { prestige: 12, stability: 8 },
        memoryTag: 'cunning',
        next: 'nd_lc_coalition_crisis_2'
      }),
      opt('defiant_mobilization', 'Sound the Great War Horns Across Every Province — Let Them Come', 'Meet encirclement with iron majesty.', {
        axes: ['brave', 'proud', 'wrathful'],
        effects: { morale: 18, prestige: 18, stability: -4 },
        memoryTag: 'valor',
        next: 'nd_lc_coalition_crisis_2'
      }),
      opt('treaty_of_restraint', 'Propose a Public Charter of Fixed Borders to Calm Neighboring Courts', 'Preserve hard-won conquests by lowering the continent\'s fever.', {
        axes: ['cautious', 'just', 'humble'],
        effects: { stability: 14, trade: 14, prestige: -8 },
        memoryTag: 'lawgiver',
        next: 'nd_lc_coalition_crisis_2'
      })
    ],
    { audioCue: 'war_horn' }
  ),
  scene(
    'nd_lc_coalition_crisis_2', 'grand_continental_league', 2, 3, 'Imperial Reckoning · Crisis', 'followup', 'court', 'rival',
    'The Traitor\'s Gold Chest',
    'Following "{priorChoice}", border guards seize a mule train carrying foreign florins addressed directly to {rival} of {rivalHouse}. The entire court turns toward {rival}, whose hand hovers near a jewelled hilt.',
    [
      opt('arrest_foreign_agent', 'Put {rival} on Public Trial for Treason and Confiscate the Foreign Gold', 'Turn a foreign plot into royal revenue and righteous unity.', {
        axes: ['just', 'iron', 'brave'],
        effects: { gold: 180, legitimacy: 12, stability: 6 },
        rivalOpinion: -35,
        feud: { action: 'start', reason: 'Tried a rival house publicly for taking foreign coalition gold' },
        next: 'nd_lc_coalition_crisis_3'
      }),
      opt('double_agent_flip', 'Keep the Capture Secret — Force {rival} to Feed False Plans to {foreignRealm}', 'Turn betrayal into a dagger aimed back at your enemies.', {
        axes: ['deceitful', 'cunning', 'paranoid'],
        effects: { morale: 12, securityMonths: 24, prestige: 10 },
        hook: true,
        next: 'nd_lc_coalition_crisis_3'
      })
    ],
    { audioCue: 'court_whisper' }
  ),
  scene(
    'nd_lc_coalition_crisis_3', 'grand_continental_league', 3, 3, 'Imperial Reckoning · Crisis', 'followup', 'royal', 'councillor',
    'The Balance of Princes',
    'The foreign congress disperses in disarray—or hardens into wary respect. Either way, {realm} has survived the supreme diplomatic test of {year}.',
    [
      opt('hegemon_seal', 'Strike Commemorative Medallions: "Against All Comers, Unbroken"', 'Crown your reign with legendary defiance.', {
        axes: ['proud', 'brave'],
        effects: { prestige: 24, legitimacy: 12, morale: 10 },
        memoryTag: 'valor',
        scar: {
          id: 'scar_unbroken_league',
          title: 'The Defiance of the League ({year})',
          summary: '{ruler} outmaneuvered a grand foreign coalition determined to dismember {realm}.',
          tone: 'legend',
          inheritedNote: 'Every diplomatic treaty signed since {year} recalls how {realm} stood unbroken.'
        }
      }),
      opt('concert_of_crowns', 'Establish Permanent Embassies to Keep Rival Courts Talking', 'Turn fear into respected leadership.', {
        cost: 80,
        axes: ['patient', 'cultured', 'just'],
        effects: { stability: 14, trade: 20, legitimacy: 10 },
        memoryTag: 'lawgiver'
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),

  // 9. MULTI-GENERATIONAL HOUSE FEUD SAGA: THE VENDETTA OF ASH & SILVER
  scene(
    'nd_lc_feud_1', 'house_vendetta_ash', 1, 3, 'Blood & Vendetta', 'house_feud', 'intrigue', 'rival',
    'The Black Glove on the Banquet Table',
    'Old blood never dries in {realm}. At a winter feast in {province}, a masked rider drops a scorched black gauntlet beside your silver cup—bearing the crest of {rivalHouse} and a scrap of parchment naming {scarMemory}. Across the hall, {rival} lifts a goblet with a cold, unmistakable smile.',
    [
      opt('accept_blood_challenge', 'Raise Your Goblet Back — Announce Open Vengeance Against {rivalHouse}', 'Meet generational hatred with steel and fire.', {
        axes: ['wrathful', 'brave', 'proud'],
        effects: { prestige: 14, morale: 10, stress: -8 },
        rivalOpinion: -30,
        bond: 'blood_nemesis',
        feud: { action: 'escalate', reason: 'Answered the black gauntlet with open dynastic vengeance' },
        memoryTag: 'valor',
        next: 'nd_lc_feud_2'
      }),
      opt('shadow_counterstrike', 'Smile Warmly Tonight — Then Seize {rivalHouse}\'s Debts and Secret Letters at Dawn', 'Cold ink destroys houses faster than hot steel.', {
        axes: ['deceitful', 'cunning', 'patient'],
        effects: { gold: 85, prestige: 8 },
        rivalOpinion: -20,
        hook: true,
        feud: { action: 'escalate', reason: 'Answered the gauntlet with secret financial ruin' },
        memoryTag: 'cunning',
        next: 'nd_lc_feud_2'
      }),
      opt('propose_blood_marriage', 'Step Down From the Dais and Offer a Binding Truce to End the Feud', 'Only a courageous sovereign can stop a century of graves.', {
        cost: 80,
        axes: ['kind', 'humble', 'just'],
        effects: { stability: 10, legitimacy: 8, stress: 10 },
        rivalOpinion: 22,
        memoryTag: 'mercy',
        next: 'nd_lc_feud_2'
      })
    ],
    { audioCue: 'duel_clash' }
  ),
  scene(
    'nd_lc_feud_2', 'house_vendetta_ash', 2, 3, 'Blood & Vendetta', 'followup', 'duel', 'rival',
    'Ambush at the Stone Bridge',
    'Following "{priorChoice}", lanterns flare out of the river fog outside {province}. Retainers wearing {rivalHouse}\'s colors block both ends of the bridge—and {rival} steps forward bare-headed in the rain: "Settle this here, {ruler}, between our houses alone!"',
    [
      opt('duel_on_bridge', 'Draw Steel and Meet {rival} Blade-to-Blade on the Wet Stones', 'Risk royal blood to end the feud in legend.', {
        axes: ['brave', 'wrathful', 'proud'],
        effects: { prestige: 22, morale: 14, stress: -14 },
        rivalOpinion: -20,
        memoryTag: 'valor',
        next: 'nd_lc_feud_3'
      }),
      opt('guards_encircle', 'Signal Your Hidden Crossbowmen on the Bank to Disarm Them Alive', 'A monarch does not gamble a kingdom on a duel.', {
        axes: ['cautious', 'cunning', 'diligent'],
        effects: { stability: 8, legitimacy: 8, securityMonths: 18 },
        rivalOpinion: -28,
        memoryTag: 'cunning',
        next: 'nd_lc_feud_3'
      })
    ],
    { audioCue: 'duel_clash' }
  ),
  scene(
    'nd_lc_feud_3', 'house_vendetta_ash', 3, 3, 'Blood & Vendetta', 'followup', 'royal', 'rival',
    'Ashes or Olive Branch',
    'Morning mist rises over the bridge of {province}. The chroniclers of {realm} await your final judgment over {rivalHouse}—whether this vendetta ends today or echoes into your grandchildren\'s reign.',
    [
      opt('salt_their_banners', 'Shatter {rivalHouse}\'s Banners in the Public Square and Seize Their Manors', 'Leave a grim monument to the cost of defying the Crown.', {
        axes: ['cruel', 'iron', 'wrathful'],
        effects: { gold: 175, prestige: 16, stability: -4 },
        tyranny: 6,
        feud: { action: 'escalate', reason: 'Shattered their banners in the square' },
        memoryTag: 'iron',
        scar: {
          id: 'scar_broken_banners',
          title: 'The Shattered Banners of {rivalHouse} ({year})',
          summary: '{ruler} crushed a bitter house vendetta in a single unforgettable winter.',
          tone: 'scar',
          inheritedNote: 'Surviving cousins of {rivalHouse} still whisper oaths of remembrance from {year}.'
        }
      }),
      opt('sworn_peace_cup', 'Drink From a Shared Silver Cup With {rival} Before the Whole Court', 'Turn generational enemies into sworn defenders of the realm.', {
        axes: ['kind', 'just', 'generous'],
        effects: { stability: 16, legitimacy: 14, stress: -18 },
        rivalOpinion: 36,
        bond: 'sworn_ally',
        feud: { action: 'truce', reason: 'Shared the peace cup before the realm' },
        memoryTag: 'mercy',
        scar: {
          id: 'scar_peace_cup',
          title: 'The Silver Peace Cup of {year}',
          summary: '{ruler} ended the blood feud with {rivalHouse} through astonishing magnanimity.',
          tone: 'legend',
          inheritedNote: 'Both houses still toast from the Silver Peace Cup on royal anniversaries.'
        }
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),

  // 10. CK3 GRAND TOUR SAGA: THE ROYAL PROGRESS OF PAVILIONS
  scene(
    'nd_lc_tour_1', 'grand_royal_progress', 1, 3, 'Royal Progress · Tour', 'royal_progress', 'feast', 'magnate',
    'The Crimson Pavilions Enter {province}',
    'Trumpets echo down the valley as your royal baggage train unfurls crimson silk pavilions outside {province}. Peasants line the ditches to glimpse a living monarch, while {actor} rides out with bread, salt, and anxious eyes—knowing a royal visit exposes both hidden wealth and hidden disloyalty.',
    [
      opt('feast_with_vassal', 'Dine at {actor}\'s High Table and Praise Their Stewardship Publicly', 'Warm hospitality turns lukewarm vassals into devoted pillars.', {
        cost: 55,
        axes: ['gregarious', 'generous', 'kind'],
        effects: { stability: 8, legitimacy: 8, stress: -18 },
        opinion: 24,
        memoryTag: 'patron',
        next: 'nd_lc_tour_2'
      }),
      opt('inspect_granaries_books', 'Skip the Wine — Audit the Tax Rolls and Fortification Walls Before Sunset', 'A sovereign on progress sees what distant reports conceal.', {
        axes: ['diligent', 'just', 'cautious'],
        effects: { gold: 95, stability: 6, legitimacy: 6 },
        opinion: -8,
        memoryTag: 'lawgiver',
        next: 'nd_lc_tour_2'
      }),
      opt('demand_hospitality_tax', 'Exact Traditional Royal Purveyance — Let {province} Feed the Whole Retinue', 'Remind provincial lords what sovereignty costs.', {
        axes: ['greedy', 'proud', 'arbitrary'],
        effects: { gold: 135, food: 40, stability: -4 },
        opinion: -20,
        tyranny: 3,
        memoryTag: 'iron',
        next: 'nd_lc_tour_2'
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),
  scene(
    'nd_lc_tour_2', 'grand_royal_progress', 2, 3, 'Royal Progress · Tour', 'followup', 'riders', 'ally',
    'The Roadside Petitioner in the Rain',
    'Departing {province} after "{priorChoice}", an old weaver throws herself into the mud before your horse, holding up a forged bailiff\'s toll-receipt. Your retinue halts as local riders exchange nervous glances.',
    [
      opt('roadside_justice', 'Dismount in the Mud, Hear the Case on the Spot, and Hang the Corrupt Toll-Keeper\'s Sign', 'Stories of a monarch who hears the poor travel faster than armies.', {
        axes: ['just', 'kind', 'humble'],
        effects: { legitimacy: 14, stability: 10, stress: -12 },
        opinion: 10,
        memoryTag: 'lawgiver',
        next: 'nd_lc_tour_3'
      }),
      opt('refer_to_local_lord', 'Hand the Petition Back to {actor} — Order Must Flow Through Proper Hierarchy', 'Protect noble authority over theatrical populism.', {
        axes: ['traditionalist', 'cautious', 'proud'],
        effects: { stability: 4, prestige: 6 },
        opinion: 14,
        next: 'nd_lc_tour_3'
      })
    ],
    { audioCue: 'parchment' }
  ),
  scene(
    'nd_lc_tour_3', 'grand_royal_progress', 3, 3, 'Royal Progress · Tour', 'followup', 'feast', 'magnate',
    'Homecoming Under Lanterns',
    'Dust-stained but invigorated, the Royal Progress returns to the capital with maps corrected, oaths renewed, and songs of {ruler}\'s journey echoing from {province} to the sea.',
    [
      opt('triumphal_entry', 'Enter the Capital Gates With Provincial Banners Marching Together', 'Turn a royal journey into an unforgettable symbol of unity.', {
        axes: ['gregarious', 'proud', 'generous'],
        effects: { prestige: 18, legitimacy: 12, stability: 10, stress: -16 },
        memoryTag: 'patron',
        scar: {
          id: 'scar_grand_progress',
          title: 'The Grand Progress of {year}',
          summary: '{ruler} rode personally across {realm}, uniting court and countryside in living loyalty.',
          tone: 'legend',
          inheritedNote: 'Milestones along the roads of {province} still mark where {ruler} held roadside court in {year}.'
        }
      }),
      opt('quiet_ledger_reform', 'Turn Your Travel Notes Into Permanent Provincial Tax & Road Reforms', 'Let sweat and ink outlast pageantry.', {
        axes: ['diligent', 'temperate', 'architect'],
        effects: { trade: 18, gold: 80, research: 14 },
        memoryTag: 'lawgiver'
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),

  // 11. CK3 GRAND TOURNAMENT SAGA: THE LISTS OF GOLD & STEEL
  scene(
    'nd_lc_tourney_1', 'grand_tournament_lists', 1, 3, 'Royal Progress · Tournament', 'royal_progress', 'duel', 'warlord',
    'The Pavilion of the Hundred Lances',
    'Pennants snap in the wind above the grand lists of {province}. Champions from across {realm}—and even a mysterious dark-armored knight from {foreignRealm}—have come to compete for the Golden Laurel. {warlord} grins beside the weapon rack: "Will {ruler} watch from the velvet box, or ride in the lists?"',
    [
      opt('enter_the_lists', 'Buckle on Your Harness and Enter the Melee Yourself', 'Earn electric legend among soldiers and chroniclers alike.', {
        axes: ['brave', 'proud', 'bold'],
        effects: { prestige: 20, morale: 16, stress: -18 },
        opinion: 20,
        devotion: 12,
        memoryTag: 'valor',
        next: 'nd_lc_tourney_2'
      }),
      opt('preside_in_splendor', 'Preside From the Royal Pavilion and Scout the Fiercest Young Captains', 'A wise sovereign turns sport into military recruitment.', {
        cost: 70,
        axes: ['cautious', 'diligent', 'gregarious'],
        effects: { morale: 12, legitimacy: 10, prestige: 12, stress: -10 },
        opinion: 14,
        memoryTag: 'patron',
        next: 'nd_lc_tourney_2'
      })
    ],
    { audioCue: 'duel_clash' }
  ),
  scene(
    'nd_lc_tourney_2', 'grand_tournament_lists', 2, 3, 'Royal Progress · Tournament', 'followup', 'duel', 'rival',
    'The Unblunted Lance',
    'Amid cheers after "{priorChoice}", a squire whispers that the dark-armored champion\'s lance tip has been filed razor-sharp—and the next tilt pits them directly against {warlord}!',
    [
      opt('halt_and_expose', 'Sound the Horn, Inspect the Steel Before the Crowd, and Arrest the Saboteur', 'Protect your loyal commander and expose foul play.', {
        axes: ['just', 'honest', 'diligent'],
        effects: { legitimacy: 12, securityMonths: 18 },
        opinion: 24,
        bond: 'sworn_ally',
        next: 'nd_lc_tourney_3'
      }),
      opt('swap_lances_secretly', 'Quietly Swap the Sabotaged Lance Into Your Rival\'s Own Rack', 'Meet treachery with cold, poetic irony.', {
        axes: ['deceitful', 'cunning', 'cruel'],
        effects: { prestige: 14, morale: 10 },
        rivalOpinion: -22,
        next: 'nd_lc_tourney_3'
      })
    ],
    { audioCue: 'duel_clash' }
  ),
  scene(
    'nd_lc_tourney_3', 'grand_tournament_lists', 3, 3, 'Royal Progress · Tournament', 'followup', 'feast', 'warlord',
    'The Crowning of the Champion',
    'Rose petals and dust settle over the lists of {province} as the final trumpet sounds across the field.',
    [
      opt('award_golden_laurel', 'Award the Golden Laurel and Found an Annual Order of Champions', 'Keep martial pride and camaraderie burning for generations.', {
        cost: 80,
        axes: ['generous', 'brave', 'gregarious'],
        effects: { prestige: 20, morale: 16, stability: 8 },
        memoryTag: 'valor',
        scar: {
          id: 'scar_golden_lists',
          title: 'The Grand Lists of {year}',
          summary: '{ruler} hosted a legendary tournament in {province} that forged an undying martial ethos.',
          tone: 'legend',
          inheritedNote: 'Young captains still train every spring hoping to win the Laurel of {year}.'
        }
      }),
      opt('drills_not_games', 'Close the Feast With Live Field Maneuvers for the Whole Host', 'Turn celebration straight into combat readiness.', {
        axes: ['diligent', 'temperate', 'cautious'],
        effects: { morale: 18, research: 10 },
        memoryTag: 'lawgiver'
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),

  // 12. ERA V–VI (1605+): THE CONSTITUTIONAL THRESHOLD (Twilight & Eternal Legacy)
  scene(
    'nd_lc_charter_1', 'twilight_constitutional_dawn', 1, 3, 'Era VI · Eternal Legacy', 'era_twilight', 'royal', 'councillor',
    'The Great Charter of the New Century',
    'Generations of wars, voyages, and {scarMemory} have transformed {realm} beyond anything the old lords of 1450 imagined. Now burghers, jurists, and younger nobles present a sweeping Great Charter—asking {ruler} to define whether the monarchy of the coming century rests on written law or unchecked divine right.',
    [
      opt('sign_great_charter', 'Affix the Royal Seal to the Great Charter of Rights and Taxes', 'Anchor your dynasty in consent so it survives the storms of modernity.', {
        axes: ['just', 'humble', 'cultured'],
        effects: { stability: 18, legitimacy: 16, research: 24 },
        opinion: 22,
        memoryTag: 'lawgiver',
        next: 'nd_lc_charter_2'
      }),
      opt('enlightened_autocrat', 'Reform the Laws Yourself — By Sovereign Decree Alone, Never by Demand', 'Give the realm efficiency without surrendering an inch of the crown.', {
        axes: ['diligent', 'proud', 'ambitious'],
        effects: { prestige: 18, research: 20, stability: 6 },
        memoryTag: 'patron',
        next: 'nd_lc_charter_2'
      }),
      opt('reject_charter_iron', 'Tear the Petition Before the Hall — Thrones Are Not Negotiated', 'Preserve pure royal majesty against the rising tide.', {
        axes: ['iron', 'traditionalist', 'wrathful'],
        effects: { prestige: 16, morale: 12, stability: -10 },
        tyranny: 6,
        memoryTag: 'iron',
        next: 'nd_lc_charter_2'
      })
    ],
    { minEra: 4, audioCue: 'parchment' }
  ),
  scene(
    'nd_lc_charter_2', 'twilight_constitutional_dawn', 2, 3, 'Era VI · Eternal Legacy', 'followup', 'court', 'magnate',
    'The Hall of Petitions',
    'Following "{priorChoice}", delegates from every province—including merchants from {province} and veteran officers—fill the grand hall. One question hangs over all: who holds the power to declare war and levy emergency taxes?',
    [
      opt('shared_purse', 'Grant the Assembly the Purse While the Crown Retains Sword and Diplomacy', 'A durable balance that unlocks boundless public credit.', {
        axes: ['patient', 'just', 'diligent'],
        effects: { trade: 26, stability: 14, legitimacy: 12 },
        next: 'nd_lc_charter_3'
      }),
      opt('crown_keeps_all', 'Keep Both Purse and Sword Firmly Inside the Privy Chamber', 'Speed of command beats endless speeches.', {
        axes: ['proud', 'iron', 'bold'],
        effects: { morale: 14, gold: 120, stability: -6 },
        next: 'nd_lc_charter_3'
      })
    ],
    { minEra: 4, audioCue: 'wax_seal' }
  ),
  scene(
    'nd_lc_charter_3', 'twilight_constitutional_dawn', 3, 3, 'Era VI · Eternal Legacy', 'followup', 'royal', 'councillor',
    'The Monument of Centuries',
    'As bells ring across {realm}, historians set down the final chapter of the Great Settlement of {year}. Your house\'s name will outlive stone.',
    [
      opt('immortal_constitution', 'Enshrine the Compact in Gold Letters in the Hall of Records', 'Leave an empire built to endure three hundred more years.', {
        axes: ['just', 'cultured', 'generous'],
        effects: { legitimacy: 20, stability: 18, prestige: 22 },
        memoryTag: 'lawgiver',
        scar: {
          id: 'scar_eternal_compact',
          title: 'The Great Compact of {year}',
          summary: '{ruler} carried {realm} triumphantly into the modern age under enduring law.',
          tone: 'legend',
          inheritedNote: 'Future generations revere the Great Compact of {year} as the bedrock of {realm}.'
        }
      }),
      opt('eternal_imperium', 'Proclaim the Eternal Imperium — One Throne Above Time', 'Let every nation remember the splendor of your reign.', {
        axes: ['proud', 'ambitious', 'iron'],
        effects: { prestige: 28, morale: 16, legitimacy: 14 },
        memoryTag: 'patron',
        scar: {
          id: 'scar_eternal_imperium',
          title: 'The Eternal Imperium ({year})',
          summary: '{ruler} forged an unyielding imperial legacy admired and feared across the world.',
          tone: 'legend',
          inheritedNote: 'Banners of the Eternal Imperium still fly over every frontier gate.'
        }
      })
    ],
    { minEra: 4, audioCue: 'coronation_fanfare' }
  ),

  // 13. SACRED PILGRIMAGE SAGA (CK3 Travel + Faith + Stress Relief)
  scene(
    'nd_lc_pilgrim_1', 'sacred_pilgrimage_road', 1, 3, 'Royal Progress · Pilgrimage', 'royal_progress', 'faith', 'bishop',
    'The Barefoot Mile',
    'Leaving crown robes behind in {province}, you walk the mountain pilgrimage road beside humble travelers while {actor} carries the royal alms-chest. At a stone fork, bandits wearing ragged deserter coats block the narrow pass.',
    [
      opt('pay_ransom_mercy', 'Feed the Deserters From the Alms-Chest and Offer Them Honest Garrison Pay', 'Turn desperate outlaws into grateful defenders.', {
        cost: 60,
        axes: ['kind', 'generous', 'zealous'],
        effects: { piety: 16, morale: 8, stress: -16 },
        memoryTag: 'mercy',
        next: 'nd_lc_pilgrim_2'
      }),
      opt('draw_pilgrim_staff', 'Lead Your Escort Forward and Clear the Sacred Road With Steel', 'Pilgrims must walk safely under your peace.', {
        axes: ['brave', 'just', 'wrathful'],
        effects: { prestige: 14, legitimacy: 8, stress: -10 },
        memoryTag: 'valor',
        next: 'nd_lc_pilgrim_2'
      })
    ],
    { audioCue: 'parchment' }
  ),
  scene(
    'nd_lc_pilgrim_2', 'sacred_pilgrimage_road', 2, 3, 'Royal Progress · Pilgrimage', 'followup', 'faith', 'bishop',
    'Vigil Beneath the Ancient Dome',
    'After "{priorChoice}", you kneel alone through the night inside the candlelit shrine while incense drifts over centuries-old inscriptions. In the hush before dawn, a quiet clarity washes over the burdens of the throne.',
    [
      opt('humble_vow', 'Swear a Secret Vow of Restraint and Charity', 'Wash away sovereign stress in quiet grace.', {
        axes: ['humble', 'zealous', 'temperate'],
        effects: { stress: -38, piety: 18, legitimacy: 10 },
        memoryTag: 'mercy',
        next: 'nd_lc_pilgrim_3'
      }),
      opt('grand_endowment', 'Endow a Hospice and Library Beside the Shrine in Your Dynasty\'s Name', 'Unite piety with immortal memory.', {
        cost: 90,
        axes: ['generous', 'cultured', 'architect'],
        effects: { piety: 16, research: 16, prestige: 16, stress: -22 },
        memoryTag: 'patron',
        next: 'nd_lc_pilgrim_3'
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),
  scene(
    'nd_lc_pilgrim_3', 'sacred_pilgrimage_road', 3, 3, 'Royal Progress · Pilgrimage', 'followup', 'royal', 'bishop',
    'The Pilgrim Sovereign Returns',
    'Crowds scatter blossoms before your sandals as you re-enter the capital bearing the pilgrim\'s token.',
    [
      opt('blessed_reign', 'Proclaim a Year of Jubilee and Debt-Mercy for Poor Tenants', 'Let the whole realm share in your spiritual renewal.', {
        cost: 50,
        axes: ['kind', 'generous', 'humble'],
        effects: { stability: 14, piety: 14, legitimacy: 12 },
        scar: {
          id: 'scar_pilgrim_jubilee',
          title: 'The Pilgrim\'s Jubilee ({year})',
          summary: '{ruler} walked the sacred road and returned to proclaim a year of mercy across {realm}.',
          tone: 'legend',
          inheritedNote: 'Shrines across {realm} still light a taper in honor of the {year} Pilgrim Sovereign.'
        }
      }),
      opt('zealous_crusade_spirit', 'Channel the Pilgrimage\'s Fire Into Unshakable Martial Resolve', 'Faith and steel sharpen one another.', {
        axes: ['zealous', 'brave', 'proud'],
        effects: { morale: 16, piety: 14, prestige: 12 },
        memoryTag: 'valor'
      })
    ],
    { audioCue: 'coronation_fanfare' }
  ),

  // 14. LANDLESS EXILE / WANDERING PRETENDER SAGA (CK3 Roads to Power Vibe!)
  scene(
    'nd_lc_pretender_1', 'wandering_pretender_host', 1, 3, 'Adventurers & Pretenders', 'any', 'riders', 'rival',
    'The Landless Prince\'s Mercenary Company',
    'A charismatic landless noble—dispossessed during an earlier war—has wandered three kingdoms gathering hardened sell-swords, mapmakers, and exiled knights. Now this wandering company camps across the river from {province}, offering either to swear service to {ruler} or sell their swords to {foreignRealm}.',
    [
      opt('hire_free_company', 'Grant the Wandering Prince a Border Estate and Royal Commission', 'Turn dangerous adventurers into your sharpest frontier vanguard.', {
        cost: 100,
        axes: ['generous', 'brave', 'ambitious'],
        effects: { morale: 16, prestige: 12, stability: -3 },
        opinion: 20,
        bond: 'sworn_ally',
        memoryTag: 'patron',
        next: 'nd_lc_pretender_2'
      }),
      opt('ambush_camp', 'Send Cavalry Across the Ford at Midnight to Scatter the Free Company', 'Armed wanderers inside royal borders are rebels in waiting.', {
        axes: ['paranoid', 'cruel', 'cautious'],
        effects: { securityMonths: 18, gold: 80, morale: 6 },
        tyranny: 3,
        memoryTag: 'iron',
        next: 'nd_lc_pretender_2'
      })
    ],
    { audioCue: 'war_horn' }
  ),
  scene(
    'nd_lc_pretender_2', 'wandering_pretender_host', 2, 3, 'Adventurers & Pretenders', 'followup', 'dispatch', 'warlord',
    'The Free Company\'s Secret Map',
    'Following "{priorChoice}", the company\'s quartermaster reveals stolen charts of {foreignRealm}\'s unguarded supply depots and mountain passes—demanding a royal charter of legitimization in return.',
    [
      opt('grant_charter_maps', 'Seal Their Noble Charter and Copy Every Pass Into Royal War Maps', 'Intelligence wins campaigns before steel ever meets.', {
        axes: ['cunning', 'diligent', 'generous'],
        effects: { research: 16, morale: 14, prestige: 10 },
        memoryTag: 'cunning',
        next: 'nd_lc_pretender_3'
      }),
      opt('seize_maps_imprison', 'Take the Charts by Force and Clap the Quartermaster in Chains', 'Never pay blackmail to stateless wanderers.', {
        axes: ['cruel', 'greedy', 'iron'],
        effects: { morale: 10, gold: 60, stability: -4 },
        tyranny: 4,
        memoryTag: 'betrayal',
        next: 'nd_lc_pretender_3'
      })
    ],
    { audioCue: 'parchment' }
  ),
  scene(
    'nd_lc_pretender_3', 'wandering_pretender_host', 3, 3, 'Adventurers & Pretenders', 'followup', 'royal', 'warlord',
    'From Wanderers to Bannermen',
    'Whether absorbed into your border guards or driven over the hills, the tale of the Free Company becomes a favorite campfire ballad from {province} to the sea.',
    [
      opt('border_wardens', 'Establish the Company as Hereditary Frontier Wardens', 'Reward bold blood with lasting duty.', {
        axes: ['brave', 'generous'],
        effects: { morale: 14, stability: 8, prestige: 12 },
        scar: {
          id: 'scar_free_company',
          title: 'The Frontier Wardens of {year}',
          summary: '{ruler} transformed a feared band of landless exiles into loyal border guardians.',
          tone: 'legend',
          inheritedNote: 'The Frontier Wardens still carry their ragged wanderer pennant beside the royal standard.'
        }
      }),
      opt('strict_border_edict', 'Outlaw Unchartered Mercenary Bands Throughout {realm}', 'Only the Crown raises swords within these borders.', {
        axes: ['just', 'cautious', 'diligent'],
        effects: { legitimacy: 12, stability: 12 },
        memoryTag: 'lawgiver'
      })
    ],
    { audioCue: 'wax_seal' }
  ),

  // 15. DYNASTIC ACADEMY & GREAT OBSERVATORY SAGA (Mid-Late Era Scientific Wonder)
  scene(
    'nd_lc_observatory_1', 'great_observatory_sky', 1, 3, 'Wonder & Discovery', 'era_reformation', 'scholar', 'councillor',
    'The Brass Astrolabe of New Heavens',
    'An eccentric astronomer in {province} has ground twin lenses that reveal moons circling distant planets—upending ancient cosmology. While conservative prelates mutter of impiety, naval captains realize the calculations could halve ocean navigation errors.',
    [
      opt('build_observatory', 'Fund the Royal Brass Observatory on the Highest Citadel Hill', 'Let {realm} claim the stars and the sea-lanes together.', {
        cost: 120,
        axes: ['cultured', 'ambitious', 'diligent'],
        effects: { research: 28, trade: 18, prestige: 16, piety: -5 },
        memoryTag: 'patron',
        next: 'nd_lc_observatory_2'
      }),
      opt('quiet_patronage', 'Keep the Lenses Inside the Palace Vaults as a State Naval Secret', 'Harvest every practical advantage without provoking pulpits.', {
        cost: 70,
        axes: ['cautious', 'cunning', 'patient'],
        effects: { research: 18, trade: 16, stability: 6 },
        memoryTag: 'cunning',
        next: 'nd_lc_observatory_2'
      })
    ],
    { minEra: 2, audioCue: 'parchment' }
  ),
  scene(
    'nd_lc_observatory_2', 'great_observatory_sky', 2, 3, 'Wonder & Discovery', 'followup', 'scholar', 'bishop',
    'The Comet of {year}',
    'Following "{priorChoice}", a blazing tail of silver light streaks across the night sky above {realm}! Peasants pray in the streets while {actor} urges you to interpret the omen before rivals claim Heaven has abandoned your throne.',
    [
      opt('publish_star_tables', 'Post Printed Star-Tables Predicting the Comet\'s Exact Path', 'Replace superstitious panic with awe at royal wisdom.', {
        axes: ['cultured', 'honest', 'diligent'],
        effects: { research: 22, stability: 12, prestige: 14 },
        next: 'nd_lc_observatory_3'
      }),
      opt('proclaim_divine_banner', 'Declare the Comet Heaven\'s Torch Lighting {realm}\'s Destiny', 'Turn celestial fire into roaring popular morale.', {
        axes: ['zealous', 'proud', 'bold'],
        effects: { morale: 16, legitimacy: 12, piety: 10 },
        next: 'nd_lc_observatory_3'
      })
    ],
    { minEra: 2, audioCue: 'coronation_fanfare' }
  ),
  scene(
    'nd_lc_observatory_3', 'great_observatory_sky', 3, 3, 'Wonder & Discovery', 'followup', 'royal', 'councillor',
    'The Star-Charts of {realm}',
    'Foreign captains now buy navigation almanacs bearing your dynasty\'s crest, and scholars speak of {year} as the awakening of a new mind.',
    [
      opt('royal_academy_sciences', 'Charter the Royal Academy of Stars, Maps, and Natural Law', 'Cement scientific supremacy for centuries.', {
        cost: 90,
        axes: ['cultured', 'generous', 'architect'],
        effects: { research: 32, prestige: 20, trade: 16 },
        scar: {
          id: 'scar_royal_observatory',
          title: 'The Royal Observatory of {year}',
          summary: '{ruler} championed astronomy and navigation, illuminating {realm} for generations.',
          tone: 'legend',
          inheritedNote: 'Sea captains still calibrate their brass quadrants to the meridian set in {year}.'
        }
      }),
      opt('military_engineering_school', 'Direct the Academy\'s Mathematicians Into Siege Geometry and Ballistics', 'Let geometry win every future war.', {
        axes: ['diligent', 'brave', 'iron'],
        effects: { morale: 16, research: 20, prestige: 12 },
        memoryTag: 'valor'
      })
    ],
    { minEra: 2, audioCue: 'wax_seal' }
  ),

  // 16. FRONTIER INSPECTION PROGRESS SAGA (Military + Logistics + Warlord Loyalty)
  scene(
    'nd_lc_frontier_1', 'frontier_inspection_march', 1, 3, 'Royal Progress · Frontier', 'royal_progress', 'battle', 'warlord',
    'The Half-Built Curtain Wall of {province}',
    'Riding unannounced into the border fortress of {province}, you find half the garrison missing on private farm-work while contractors pocketed lime and timber funds. {warlord} reddens with fury and points toward the mist-shrouded border of {foreignRealm}.',
    [
      opt('drill_through_night', 'Pay the Loyal Watchmen Double and Personally Oversee Repairs for Ten Days', 'Shared mud and sweat weld an army to its monarch.', {
        cost: 70,
        axes: ['diligent', 'brave', 'just'],
        effects: { morale: 16, stability: 8, stress: -10 },
        opinion: 22,
        devotion: 14,
        memoryTag: 'valor',
        next: 'nd_lc_frontier_2'
      }),
      opt('hang_corrupt_contractor', 'Seize the Embezzled Estates to Rebuild the Wall Twice as Thick', 'Swift justice fills both moat and treasury.', {
        axes: ['iron', 'just', 'wrathful'],
        effects: { gold: 90, morale: 12, legitimacy: 8 },
        tyranny: 3,
        memoryTag: 'iron',
        next: 'nd_lc_frontier_2'
      })
    ],
    { audioCue: 'war_horn' }
  ),
  scene(
    'nd_lc_frontier_2', 'frontier_inspection_march', 2, 3, 'Royal Progress · Frontier', 'followup', 'riders', 'warlord',
    'Scouts Across the Border River',
    'Following "{priorChoice}", dawn patrols capture a foreign engineer from {foreignRealm} sketching the river shallows outside {province}.',
    [
      opt('exchange_for_truce', 'Send the Engineer Back With a Polite Letter Showing Your Newly Repaired Walls', 'Quiet deterrence speaks louder than bluster.', {
        axes: ['cautious', 'proud', 'cunning'],
        effects: { prestige: 14, stability: 10 },
        next: 'nd_lc_frontier_3'
      }),
      opt('interrogate_scout', 'Question the Scout Thoroughly to Uncover Foreign Invasion Routes', 'Knowledge protects the frontier when peace fails.', {
        axes: ['paranoid', 'diligent', 'cruel'],
        effects: { securityMonths: 24, morale: 10, research: 8 },
        next: 'nd_lc_frontier_3'
      })
    ],
    { audioCue: 'court_whisper' }
  ),
  scene(
    'nd_lc_frontier_3', 'frontier_inspection_march', 3, 3, 'Royal Progress · Frontier', 'followup', 'battle', 'warlord',
    'The Iron Watch of the Marches',
    'Watchfires burn bright from tower to tower as you ride home from {province}.',
    [
      opt('veteran_land_grants', 'Grant Retired Frontier Veterans Tax-Free Farms Along the Border', 'Every plowman on the march is a soldier ready at the horn.', {
        cost: 65,
        axes: ['generous', 'diligent', 'just'],
        effects: { morale: 14, food: 60, stability: 10 },
        scar: {
          id: 'scar_march_watch',
          title: 'The Iron Watch of {province} ({year})',
          summary: '{ruler} personally rebuilt the frontier marches and settled loyal veterans along the border.',
          tone: 'legend',
          inheritedNote: 'Border families of {province} still keep a royal pike above the hearth since {year}.'
        }
      }),
      opt('standing_garrison', 'Maintain Permanent Rotating Household Battalions on the Border', 'Keep discipline razor-sharp all year round.', {
        axes: ['cautious', 'iron'],
        effects: { morale: 16, securityMonths: 24, prestige: 10 }
      })
    ],
    { audioCue: 'war_horn' }
  )
];

// ============================================================================
// PART II: 58 ERA-SPECIFIC, GENERATIONAL, TRAVEL, FEUD & LATE-GAME DILEMMAS
// ============================================================================
const eraOneShot = (id, cat, trig, img, cast, title, body, c1, c2, c3 = null, meta = {}) =>
  oneShot(id, cat, trig, img, cast, title, body, c3 ? [c1, c2, c3] : [c1, c2], meta);

export const LONG_CAMPAIGN_REACTIVE_SCENES = [
  // --- ERA I–II EARLY CONSOLIDATION & OCEANIC VOYAGES ---
  eraOneShot('nd_lc_d01', 'Era I · Consolidation', 'any', 'court', 'magnate',
    'The Unmapped River Toll',
    '{actor} has erected an unchartered chain across the navigable river of {province}, taxing salt barges without royal license.',
    opt('cut_chain', 'Send Royal Bargemen to Cut the Chain at Dawn', 'Keep internal commerce flowing free.', { axes: ['just', 'brave'], effects: { trade: 14, legitimacy: 8 }, opinion: -14 }),
    opt('license_toll', 'Split the River Toll 50-50 With {actorHouse}', 'Turn feudal cheek into quick crown silver.', { axes: ['greedy', 'cunning'], effects: { gold: 105, trade: -4 }, opinion: 14 })
  ),
  eraOneShot('nd_lc_d02', 'Era I · Consolidation', 'any', 'market', 'creditor',
    'The Counterfeit Silver Clippers',
    'Merchants in {province} complain that royal silver coins are being shaved at the edges, shrinking trade confidence.',
    opt('milled_edges', 'Strike Thick Milled-Edge Coins and Hang Convicted Clippers', 'Sound money is the lifeblood of sovereignty.', { cost: 60, axes: ['diligent', 'just'], effects: { trade: 18, stability: 8 } }),
    opt('quiet_debasement', 'Quietly Mix Extra Copper Into the Mint Yourself to Pay Army Wages', 'Buy immediate liquidity at the price of whispers.', { axes: ['greedy', 'deceitful'], effects: { gold: 150, trade: -10, legitimacy: -6 } })
  ),
  eraOneShot('nd_lc_d03', 'Era II · Voyages', 'era_gunpowder', 'trade', 'magnate',
    'The Mutinous Caravel Captain',
    'A navigator returning from uncharted eastern islands anchors in {province} with rare nutmeg, exotic birds, and an accusation of mutiny against {actor}\'s cousin.',
    opt('pardon_navigator', 'Pardon the Navigator in Exchange for Their Secret Sea-Charts', 'Maps of new oceans outweigh wounded noble pride.', { axes: ['ambitious', 'cunning'], effects: { trade: 22, research: 14 }, opinion: -14 }),
    opt('uphold_admiralty', 'Try the Captain for Mutiny Under Admiralty Law', 'Discipline keeps fleets loyal across ten thousand leagues.', { axes: ['just', 'traditionalist'], effects: { legitimacy: 10, morale: 8 }, opinion: 14 }),
    null, { minEra: 1, audioCue: 'coin_clink' }
  ),
  eraOneShot('nd_lc_d04', 'Era II · Voyages', 'era_gunpowder', 'trade', 'councillor',
    'The Foreign Clockwork Automaton',
    'Envoys from {foreignRealm} present a brass mechanical peacock that beats its wings on the hour—a diplomatic gift meant to awe your court.',
    opt('disassemble_study', 'Praise the Gift Publicly, Then Let Royal Smiths Study Its Gears', 'Turn foreign vanity into domestic craft.', { axes: ['diligent', 'cultured', 'cunning'], effects: { research: 18, prestige: 8 } }),
    opt('commission_greater', 'Gift Back an Even Finer Jeweled Astrolabe From {realm}\'s Workshops', 'Never let a rival court outshine your splendor.', { cost: 85, axes: ['proud', 'generous'], effects: { prestige: 18, legitimacy: 8 } }),
    null, { minEra: 1 }
  ),
  eraOneShot('nd_lc_d05', 'Era II · Voyages', 'era_gunpowder', 'siege', 'warlord',
    'The Saltpeter Monopoly',
    'Gunpowder shortages threaten spring maneuvers. {warlord} asks for royal license to dig saltpeter earth from provincial stables and cellars across {province}.',
    opt('grant_saltpeter', 'Authorize the Saltpeter Diggers — Arsenal Readiness Comes First', 'Keep the powder magazines overflowing.', { axes: ['iron', 'diligent'], effects: { morale: 14, stability: -4 }, devotion: 8 }),
    opt('import_saltpeter', 'Buy Saltpeter Through Maritime Guilds Instead of Digging Under Homes', 'Protect subjects\' roofs with silver.', { cost: 80, axes: ['kind', 'just'], effects: { morale: 10, stability: 6 } }),
    null, { minEra: 1, audioCue: 'siege_drums' }
  ),
  eraOneShot('nd_lc_d06', 'Era II · Voyages', 'era_gunpowder', 'market', 'creditor',
    'The Silver Price Revolution',
    'Floods of oceanic silver are driving up grain prices in {province}, squeezing fixed-rent nobles while enriching nimble merchants.',
    opt('index_taxes_silver', 'Commute Old Feudal Dues Into Modern Commercial Excises', 'Capture the new mercantile wealth for the Crown.', { axes: ['diligent', 'ambitious'], effects: { gold: 120, trade: 16, stability: -4 } }),
    opt('cap_bread_prices', 'Fix Granary Bread Prices to Protect Artisans and Watchmen', 'Calm streets outweigh merchant margins.', { cost: 50, axes: ['kind', 'just'], effects: { stability: 12, food: 35 } }),
    null, { minEra: 1 }
  ),
  eraOneShot('nd_lc_d07', 'Era II · Voyages', 'era_gunpowder', 'dispatch', 'councillor',
    'The Embossed World Atlas',
    'A Flemish-trained cartographer offers to engrave a magnificent copperplate atlas placing {realm} at the golden center of the known world.',
    opt('fund_atlas', 'Commission the Copperplate Atlas for Every Embassy and School', 'Geography is soft power carved in copper.', { cost: 75, axes: ['cultured', 'proud'], effects: { prestige: 16, research: 14 } }),
    opt('military_surveys', 'Redirect the Cartographer to Secretly Map Border Passes and Fords', 'Practical war-maps beat parlor ornaments.', { cost: 50, axes: ['cautious', 'diligent'], effects: { morale: 10, research: 12 } }),
    null, { minEra: 1 }
  ),
  eraOneShot('nd_lc_d08', 'Era II · Voyages', 'era_gunpowder', 'court', 'ally',
    'The Coffeehouse Whispers',
    'Roasted beans imported via eastern caravans have spawned lively coffeehouses in {province}—where clerks, officers, and poets debate royal policy until midnight.',
    opt('plant_informants', 'Keep the Coffeehouses Open and Place Quiet Listeners at Every Corner Table', 'Let citizens talk freely so you hear every plot early.', { axes: ['cunning', 'paranoid'], effects: { securityMonths: 18, trade: 10 } }),
    opt('visit_incognito', 'Slip Inside in a Wool Cloak Beside {actor} to Hear Unfiltered Truth', 'A wise ruler listens beyond flattery.', { axes: ['humble', 'brave', 'gregarious'], effects: { stress: -14, legitimacy: 8, stability: 6 } }),
    null, { minEra: 1 }
  ),

  // --- ERA III SCHISM, HUMANISM & CULTURAL FERMENT ---
  eraOneShot('nd_lc_d09', 'Era III · Conscience', 'era_reformation', 'faith', 'bishop',
    'The Translated Scripture',
    'Scholars in {province} have printed sacred texts in the common marketplace tongue. {actor} warns that unguided reading breeds rival sects.',
    opt('approve_vernacular', 'Authorize the Vernacular Translation Under Royal Scholars', 'Literacy strengthens both faith and governance.', { axes: ['cultured', 'just'], effects: { research: 18, stability: 6, piety: 4 } }),
    opt('restrict_clergy', 'Reserve Sacred Texts to Ordained Seminaries Alone', 'Preserve doctrinal unity across the realm.', { axes: ['traditionalist', 'zealous'], effects: { piety: 14, legitimacy: 8, research: -4 } }),
    null, { minEra: 2 }
  ),
  eraOneShot('nd_lc_d10', 'Era III · Conscience', 'era_reformation', 'scholar', 'councillor',
    'The Refuge of Exiled Artisans',
    'Three hundred master silk-weavers, lens-grinders, and gunsmiths fleeing religious persecution in {foreignRealm} beg asylum in {province}.',
    opt('welcome_exiles', 'Grant Tax-Free Workshops and Royal Protection to the Exiles', 'Welcome skill and watch rival kingdoms bleed talent.', { cost: 65, axes: ['kind', 'generous', 'ambitious'], effects: { trade: 24, research: 18, stability: -3 } }),
    opt('turn_away_exiles', 'Close the Gates — Foreign Dissidents Bring Foreign Strife', 'Keep domestic orthodoxy untouched.', { axes: ['paranoid', 'traditionalist', 'zealous'], effects: { piety: 10, stability: 8 } }),
    null, { minEra: 2 }
  ),
  eraOneShot('nd_lc_d11', 'Era III · Conscience', 'era_reformation', 'court', 'magnate',
    'The Witch-Hunter\'s Warrant',
    'After a hailstorm ruins vines in {province}, a zealous magistrate demands emergency powers to interrogate villagers accused of weather-sorcery.',
    opt('ban_hunts', 'Forbid Witch-Trials by Royal Decree — Hail Comes From Clouds, Not Old Women', 'Stand for reason and mercy over panic.', { axes: ['just', 'kind', 'cynical'], effects: { research: 14, legitimacy: 10, stability: 6, stress: -10 } }),
    opt('allow_inquest', 'Permit a Supervised Ecclesiastical Inquiry to Calm the Frightened Crowd', 'Yield to superstition to keep immediate peace.', { axes: ['cautious', 'zealous'], effects: { piety: 8, stability: 4, legitimacy: -6 } }),
    null, { minEra: 2 }
  ),
  eraOneShot('nd_lc_d12', 'Era III · Conscience', 'era_reformation', 'scholar', 'ally',
    'The Anatomy Theater',
    'Royal physicians beg permission to perform anatomical dissections on executed criminals to save wounded soldiers from gangrene.',
    opt('approve_medicine', 'Charter the Royal Surgical Theater — Save Living Soldiers Above All', 'Modern medicine preserves armies and dynasties alike.', { cost: 60, axes: ['diligent', 'cultured', 'kind'], effects: { research: 20, morale: 10, piety: -6 } }),
    opt('forbid_dissection', 'Forbid Desecration of the Dead Out of Sacred Reverence', 'Honor ancient rites over unsettling experiments.', { axes: ['zealous', 'traditionalist'], effects: { piety: 14, stability: 6 } }),
    null, { minEra: 2 }
  ),
  eraOneShot('nd_lc_d13', 'Era III · Conscience', 'era_reformation', 'court', 'rival',
    'The Satirical Stage Play',
    'A traveling troupe in {province} performs a wildly popular tragedy about a proud king undone by flattery—and half the audience whispers the villain resembles {ruler}.',
    opt('applaud_playwright', 'Attend the Play, Applaud Loudly, and Toss the Playwright a Gold Purse', 'Disarm mockery with unforgettable royal wit.', { cost: 35, axes: ['gregarious', 'humble', 'cultured'], effects: { prestige: 14, stability: 8, stress: -14 } }),
    opt('close_theater', 'Shut Down the Playhouse and Arrest the Troupe Leader', 'The Crown is not material for tavern jokes.', { axes: ['proud', 'wrathful', 'paranoid'], effects: { legitimacy: 6, stability: -5 }, tyranny: 3 }),
    null, { minEra: 2 }
  ),
  eraOneShot('nd_lc_d14', 'Era III · Conscience', 'era_reformation', 'diplomacy', 'councillor',
    'The Mixed-Faith Border Marriage',
    'A wealthy border lord in {province} seeks permission to wed a noblewoman of a rival creed from {foreignRealm}, uniting two feuding valleys.',
    opt('bless_match', 'Bless the Border Marriage as a Bridge of Peace', 'Blood ties calm frontiers cheaper than forts.', { axes: ['kind', 'patient', 'cultured'], effects: { stability: 10, trade: 10 } }),
    opt('forbid_match', 'Forbid Cross-Creed Inheritance on Strategic Frontier Estates', 'Never risk a border castle drifting to a foreign faith.', { axes: ['zealous', 'cautious'], effects: { piety: 10, securityMonths: 14 } }),
    null, { minEra: 2 }
  ),

  // --- ERA IV ABSOLUTISM, MERCANTILISM & COURT INTRIGUE ---
  eraOneShot('nd_lc_d15', 'Era IV · Absolutism', 'era_absolutism', 'market', 'creditor',
    'The Chartered East-West Monopoly',
    'Syndicate investors offer 180 gold upfront if you grant them an exclusive twenty-year monopoly over spice and silk imports into {realm}.',
    opt('grant_monopoly', 'Seal the Monopoly Charter and Fill the War Chest Today', 'Immediate gold with long-term trade concentration.', { axes: ['greedy', 'ambitious'], effects: { gold: 185, trade: 10, stability: -4 }, opinion: 16 }),
    opt('open_ports', 'Reject Monopolies — Let Every Port Compete Under Fair Crown Tariffs', 'Broad competition builds deeper prosperity.', { axes: ['just', 'diligent'], effects: { trade: 22, stability: 8 } }),
    null, { minEra: 3, audioCue: 'coin_clink' }
  ),
  eraOneShot('nd_lc_d16', 'Era IV · Absolutism', 'era_absolutism', 'court', 'magnate',
    'The Sale of Noble Offices',
    'The treasury clerk proposes selling hereditary judicial seats to wealthy burghers—raising instant bullion while diluting old aristocratic dominance.',
    opt('sell_offices', 'Create the Nobility of the Robe and Collect Their Fees', 'Elevate loyal administrators who owe everything to the Crown.', { axes: ['cunning', 'ambitious', 'greedy'], effects: { gold: 170, legitimacy: 6, stability: -4 }, opinion: -16 }),
    opt('merit_exams', 'Refuse Venal Offices — Appoint Royal Judges Strictly by Examination', 'Competence outlives purchased titles.', { cost: 55, axes: ['just', 'diligent', 'honest'], effects: { legitimacy: 14, research: 12, stability: 8 } }),
    null, { minEra: 3 }
  ),
  eraOneShot('nd_lc_d17', 'Era IV · Absolutism', 'era_absolutism', 'battle', 'warlord',
    'The Standardized Uniform & Drill Book',
    '{warlord} proposes replacing colorful noble heraldry with standardized royal uniforms, cadence drums, and bayonet drills across every regiment.',
    opt('adopt_royal_uniform', 'Outfit Every Soldier in the Crown\'s Colors — One King, One Army', 'Transform feudal retinues into a disciplined modern force.', { cost: 95, axes: ['diligent', 'iron', 'ambitious'], effects: { morale: 18, prestige: 12 }, devotion: 10 }),
    opt('keep_house_banners', 'Preserve Ancient House Banners Beside the Royal Standard', 'Let noble honor continue fueling battlefield courage.', { axes: ['traditionalist', 'proud'], effects: { legitimacy: 10, morale: 8 }, opinion: 14 }),
    null, { minEra: 3, audioCue: 'war_horn' }
  ),
  eraOneShot('nd_lc_d18', 'Era IV · Absolutism', 'era_absolutism', 'royal', 'councillor',
    'The Grand Canal Survey',
    'Engineers present plans to link two interior rivers across {province} with locks and stone barges, cutting grain transport costs in half.',
    opt('dig_grand_canal', 'Break Ground on the Royal Canal — Build for Five Generations', 'Infrastructure turns provinces into an integrated empire.', { cost: 135, axes: ['architect', 'diligent', 'generous'], effects: { trade: 26, food: 75, prestige: 14 } }),
    opt('repair_roads_only', 'Fund Modest Wagon-Road Repairs and Save Bullion for Defense', 'Prudence guards the treasury against sudden wars.', { cost: 45, axes: ['cautious', 'temperate'], effects: { trade: 10, stability: 6 } }),
    null, { minEra: 3 }
  ),
  eraOneShot('nd_lc_d19', 'Era IV · Absolutism', 'era_absolutism', 'intrigue', 'rival',
    'The Black Chamber of Ciphered Mail',
    'Your postmaster proposes secretly steaming open diplomatic pouches passing through {province} before resealing them with counterfeit wax.',
    opt('fund_black_chamber', 'Authorize the Black Chamber — Read Every Ambassador\'s Secrets', 'Information is the sharpest crown jewel.', { cost: 70, axes: ['deceitful', 'cunning', 'paranoid'], effects: { securityMonths: 28, research: 12 }, hook: true }),
    opt('forbid_mail_tampering', 'Forbid Mail Tampering — Royal Honor Must Mean Something', 'Integrity earns diplomatic trust across courts.', { axes: ['honest', 'just'], effects: { legitimacy: 12, prestige: 10 } }),
    null, { minEra: 3, audioCue: 'court_whisper' }
  ),
  eraOneShot('nd_lc_d20', 'Era IV · Absolutism', 'era_absolutism', 'feast', 'magnate',
    'The Masquerade of Foreign Envoys',
    'During a torchlit court masquerade, an uninvited envoy from {foreignRealm} slips a provocative trade ultimatum beneath your wine goblet.',
    opt('toast_publicly', 'Read the Note Aloud as a Comic Jest and Out-Charm the Room', 'Turn foreign arrogance into court laughter.', { axes: ['gregarious', 'brave', 'proud'], effects: { prestige: 16, stress: -10 } }),
    opt('cold_summons', 'Summon the Envoy at Dawn and Expel Their Attaches From {province}', 'Answer insolence with unmistakable iron.', { axes: ['wrathful', 'iron'], effects: { legitimacy: 10, morale: 8 } }),
    null, { minEra: 3 }
  ),

  // --- ERA V–VI IMPERIAL RECKONING, ANTI-SNOWBALL & ENLIGHTENMENT ---
  eraOneShot('nd_lc_d21', 'Imperial Reckoning', 'imperial_overstretch', 'crisis', 'magnate',
    'The Overstretched Tax Cadastre',
    'Your empire spans so many provinces that conflicting local weights, measures, and currencies are costing the treasury a third of its dues.',
    opt('unified_metric_law', 'Decree One Imperial Weight, Coin, and Measure Across Every Province', 'Painful transition now; monumental efficiency forever.', { cost: 90, axes: ['diligent', 'just', 'architect'], effects: { trade: 28, gold: 120, stability: -5 } }),
    opt('respect_local_customs', 'Preserve Local Guild Measures to Keep Distant Provinces Content', 'Gentle rule avoids sudden tax riots.', { axes: ['patient', 'kind', 'cautious'], effects: { stability: 12, legitimacy: 6 } }),
    null, { minEra: 3 }
  ),
  eraOneShot('nd_lc_d22', 'Imperial Reckoning', 'imperial_overstretch', 'crisis', 'warlord',
    'The Praetorian Donative Demand',
    'Elite household regiments who helped expand {realm} now hint through {warlord} that victory merits a permanent double-pay charter.',
    opt('pay_veterans_bonus', 'Grant a One-Time Triumph Donative — Never a Permanent Right', 'Reward valor while preserving civilian command.', { cost: 110, axes: ['just', 'cautious', 'generous'], effects: { morale: 14, legitimacy: 8 }, devotion: 8 }),
    opt('rotate_regiments', 'Break Up the Household Brigades and Post Them to Distant Frontiers', 'No guard regiment should ever hold a throne hostage.', { axes: ['iron', 'paranoid', 'brave'], effects: { stability: 10, morale: -6, securityMonths: 24 }, devotion: -12 }),
    null, { minEra: 3, audioCue: 'war_horn' }
  ),
  eraOneShot('nd_lc_d23', 'Imperial Reckoning', 'imperial_overstretch', 'dispatch', 'councillor',
    'The Smugglers\' Coast of {province}',
    'High imperial tariffs have turned half the fishing coves of {province} into brazen smuggling havens backed by foreign sloops.',
    opt('lower_tariffs_coastguard', 'Cut Tariffs Slightly and Fund Swift Royal Revenue Cutters', 'Make lawful trade more profitable than smuggling.', { cost: 70, axes: ['diligent', 'just'], effects: { trade: 22, gold: 80, stability: 6 } }),
    opt('burn_smuggler_wharves', 'Burn Every Unlicensed Wharf and Hang Captured Captains on the Point', 'Rule the coast by terror.', { axes: ['cruel', 'iron', 'wrathful'], effects: { gold: 95, stability: -6, unrest: 6 }, tyranny: 4 }),
    null, { minEra: 3 }
  ),
  eraOneShot('nd_lc_d24', 'Imperial Reckoning', 'imperial_overstretch', 'crisis', 'creditor',
    'The Sovereign Bond Panic',
    'After decades of expansion, imperial war debts alarm foreign houses. {creditor} warns interest rates could double unless you show fiscal discipline.',
    opt('austerity_sinking_fund', 'Cut Palace Splendor and Dedicate Port Customs to a Sinking Fund', 'Calm creditors and restore ironclad royal credit.', { axes: ['temperate', 'diligent', 'honest'], effects: { trade: 18, gold: 110, prestige: -6 } }),
    opt('forced_noble_loan', 'Compel the Great Houses to Subscribe to a Mandatory Patriotic Loan', 'Let the rich share the burden of empire.', { axes: ['iron', 'arbitrary', 'greedy'], effects: { gold: 210, stability: -6 }, opinion: -18, tyranny: 4 }),
    null, { minEra: 3, audioCue: 'coin_clink' }
  ),
  eraOneShot('nd_lc_d25', 'Era VI · Legacy', 'era_twilight', 'scholar', 'councillor',
    'The Encyclopedia of All Crafts',
    'Philosophers and master artisans in {province} seek royal patronage for a twenty-volume encyclopedia documenting every craft, farm tool, and forge in {realm}.',
    opt('sponsor_encyclopedia', 'Sponsor the Encyclopedia — Let Knowledge Be Our Dynasty\'s Crown', 'Enlightened patronage multiplies prosperity.', { cost: 110, axes: ['cultured', 'generous', 'diligent'], effects: { research: 34, prestige: 18, trade: 14 } }),
    opt('censor_political_articles', 'Approve the Craft Volumes but Excise All Essays on Royal Power', 'Welcome technology while guarding the throne.', { cost: 65, axes: ['cautious', 'paranoid'], effects: { research: 18, stability: 8 } }),
    null, { minEra: 4 }
  ),
  eraOneShot('nd_lc_d26', 'Era VI · Legacy', 'era_twilight', 'market', 'creditor',
    'The Water-Powered Looms of {province}',
    'A millwright has built water-driven textile looms that produce ten times the cloth of hand-weavers—sparking furious protests from traditional guild masters.',
    opt('charter_manufactories', 'Protect the Mechanized Mills and Retrain Displaced Artisans', 'Lead the dawn of industrial power.', { cost: 90, axes: ['ambitious', 'diligent', 'architect'], effects: { trade: 30, gold: 130, research: 18, stability: -4 } }),
    opt('protect_old_guilds', 'Cap Mechanical Looms to Preserve Guild Livelihoods and Civic Peace', 'Social harmony before frantic output.', { axes: ['traditionalist', 'kind', 'cautious'], effects: { stability: 14, legitimacy: 8 } }),
    null, { minEra: 4 }
  ),
  eraOneShot('nd_lc_d27', 'Era VI · Legacy', 'era_twilight', 'court', 'magnate',
    'The Abolition of Serf Dues',
    'Reformist ministers argue that freeing bound peasants in {province} to farm for wages will raise harvests and military volunteers—though landed nobles howl in outrage.',
    opt('emancipate_tenants', 'Proclaim the Emancipation of Bound Tenants Across Crown Lands', 'Free hands plow deeper and fight harder.', { cost: 80, axes: ['kind', 'just', 'brave'], effects: { food: 90, morale: 12, legitimacy: 14, stability: -5 }, opinion: -18 }),
    opt('gradual_buyout', 'Permit Peasants to Purchase Freedom Gradually With Fair Compensation to Lords', 'Reform without tearing the aristocracy apart.', { axes: ['patient', 'just', 'cautious'], effects: { stability: 10, trade: 12, gold: 45 }, opinion: 6 }),
    null, { minEra: 4 }
  ),
  eraOneShot('nd_lc_d28', 'Era VI · Legacy', 'era_twilight', 'royal', 'heir',
    'The Portrait Gallery of Ancestors',
    'Walking through the long gallery of past monarchs, {heir} pauses beneath the portrait commemorating {scarMemory} and asks what single lesson you wish remembered after your death.',
    opt('teach_justice', '"Never Trade the Trust of the People for One Season\'s Gold."', 'Plant steadfast virtue in the next generation.', { axes: ['just', 'honest', 'humble'], effects: { legitimacy: 12, stress: -14 }, opinion: 18 }),
    opt('teach_strength', '"An Empire Lives Only So Long as Its Rivals Fear to Test It."', 'Forge iron resolve in your successor.', { axes: ['brave', 'proud', 'iron'], effects: { morale: 12, prestige: 12 }, opinion: 14 }),
    null, { minEra: 2 }
  ),

  // --- GENERATIONAL, FAMILY, COURT & CHARACTER DEPTH (CK2 + CK3 SOUL) ---
  eraOneShot('nd_lc_d29', 'Dynasty & Blood', 'has_heir', 'court', 'heir',
    'The Heir\'s Forbidden Correspondence',
    'Palace guards intercept tender letters between {heir} and a spirited young cousin of {rivalHouse}—the very family nursing old grievances against your crown.',
    opt('bless_reconciliation', 'Allow the Courtship — Love Can Heal What Ten Treaties Could Not', 'Turn rival blood into dynastic unity.', { axes: ['kind', 'patient', 'trusting'], effects: { stability: 10, stress: -10 }, opinion: 20, rivalOpinion: 18 }),
    opt('forbid_letters', 'Burn the Letters and Assign {heir} to Frontier Command Immediately', 'Never let enemy houses whisper into the heir\'s ear.', { axes: ['paranoid', 'cautious', 'iron'], effects: { securityMonths: 14, legitimacy: 6 }, opinion: -16 })
  ),
  eraOneShot('nd_lc_d30', 'Dynasty & Blood', 'has_spouse', 'feast', 'spouse',
    'The Consort\'s Diplomatic Salon',
    '{spouse} has quietly charmed foreign envoys and restless magnates through evening music salons—drawing praise from merchants and jealous murmurs from conservative councillors.',
    opt('empower_consort', 'Grant {spouse} an Official Privy Purse to Expand Court Diplomacy', 'Two brilliant minds rule better than one.', { cost: 50, axes: ['trusting', 'gregarious', 'cultured'], effects: { prestige: 14, stability: 10, trade: 10 }, opinion: 22 }),
    opt('curb_salons', 'Politely Remind {spouse} That Statecraft Belongs Strictly in Council', 'Keep royal authority undivided.', { axes: ['proud', 'reserved', 'traditionalist'], effects: { legitimacy: 6 }, opinion: -16 })
  ),
  eraOneShot('nd_lc_d31', 'House Feud', 'house_feud', 'intrigue', 'rival',
    'The Poisoned Hunting Hound',
    'Your favorite hunting hound collapses during a chase near {province}, and grooms find a silver-tipped bait bearing the knot of {rivalHouse}.',
    opt('seize_hunting_forest', 'Confiscate {rivalHouse}\'s Hunting Rights and Fine Them Heavily', 'Answer petty malice with unmistakable royal law.', { axes: ['wrathful', 'just'], effects: { gold: 95, prestige: 8 }, rivalOpinion: -22, feud: { action: 'escalate', reason: 'Seized hunting forests after poisoned hound' } }),
    opt('investigate_quietly', 'Check Whether a Third Rival Planted the Knot to Provoke Bloodshed', 'Refuse to dance to an unseen schemer\'s tune.', { axes: ['patient', 'cunning', 'cautious'], effects: { securityMonths: 16, stress: -8 }, hook: true })
  ),
  eraOneShot('nd_lc_d32', 'House Feud', 'house_feud', 'court', 'rival',
    'The Dowager\'s Tearful Plea',
    'An elderly matriarch of {rivalHouse} comes barefoot to your gate, begging you to spare her youngest grandson from the spiral of blood between your families.',
    opt('grant_safe_conduct', 'Lift Her From the Stones and Issue a Royal Safe-Conduct for the Boy', 'Mercy in the midst of vendetta shames hatred itself.', { axes: ['kind', 'mercy', 'humble'], effects: { legitimacy: 12, piety: 10, stress: -14 }, rivalOpinion: 20, feud: { action: 'truce', reason: 'Spared the young scion of a rival house' } }),
    opt('take_boy_ward', 'Take the Boy Into Your Household as an Honored Ward — and Living Guarantee', 'Secure loyalty with velvet chains.', { axes: ['cunning', 'cautious', 'iron'], effects: { securityMonths: 20, stability: 8 }, hook: true })
  ),
  eraOneShot('nd_lc_d33', 'Royal Progress', 'royal_progress', 'feast', 'magnate',
    'The Village Bridge Collapse',
    'Spring floods sweep away the timber bridge ahead of your royal carriages in {province}, stranding travelers and grain carts on both banks.',
    opt('build_stone_bridge', 'Pay Royal Masons From Your Travel Chest to Build a Permanent Stone Arch', 'Leave living gratitude in every province you visit.', { cost: 75, axes: ['generous', 'architect', 'kind'], effects: { trade: 14, stability: 10, prestige: 10 } }),
    opt('ford_with_soldiers', 'Swim the Horses Across Beside Your Guard and Press On Schedule', 'Show rugged vigor that soldiers adore.', { axes: ['brave', 'impatient'], effects: { morale: 10, prestige: 8, stress: -8 } })
  ),
  eraOneShot('nd_lc_d34', 'Royal Progress', 'royal_progress', 'court', 'ally',
    'The Roadside Blind Harper',
    'At an inn crossroads, a blind harper sings a haunting ballad about {scarMemory}—without realizing the monarch of {realm} sits quietly by the hearth.',
    opt('drop_gold_ring', 'Drop a Royal Signet Coin Into the Harper\'s Cup and Listen Until Dawn', 'Remember why legends outlive taxes.', { cost: 20, axes: ['humble', 'cultured', 'kind'], effects: { stress: -22, prestige: 8 } }),
    opt('summon_to_palace', 'Reveal Yourself and Name the Harper Royal Balladeer of {realm}', 'Turn a roadside song into court splendor.', { cost: 45, axes: ['gregarious', 'generous', 'proud'], effects: { prestige: 16, legitimacy: 8, stress: -12 } })
  ),
  eraOneShot('nd_lc_d35', 'Royal Progress', 'royal_progress', 'riders', 'warlord',
    'The Boar of the Black Thicket',
    'During a royal hunt in {province}, a tusked giant boar charges straight through the beaters toward your unarmored retinue.',
    opt('stand_with_spear', 'Plant Your Boar-Spear and Hold the Charge Yourself', 'Risk a scar for immortal tales at every feast.', { axes: ['brave', 'proud', 'bold'], effects: { prestige: 18, morale: 10, stress: -14 }, opinion: 18 }),
    opt('let_huntsmen_ring', 'Order {warlord} and the Hounds to Flank the Beast Cleanly', 'Cool command saves lives and dignity.', { axes: ['cautious', 'patient'], effects: { stability: 6, stress: -8 } })
  ),
  eraOneShot('nd_lc_d36', 'Court & Character', 'any', 'scholar', 'councillor',
    'The Royal Chess Automaton Bet',
    'A visiting master challenges you to a public game of strategy for a wager of fifty gold—and a whispered secret about {foreignRealm}\'s military treasury.',
    opt('play_bold_gambit', 'Sacrifice Your Queen Early for a Blistering Checkmate Attempt', 'Dazzle the court with audacious nerve.', { cost: 50, axes: ['brave', 'ambitious', 'cunning'], effects: { prestige: 16, research: 12, gold: 95 } }),
    opt('play_iron_endgame', 'Grind Down Every Pawn With Patient Positional Mastery', 'Win slowly and unmistakably.', { axes: ['patient', 'diligent', 'cautious'], effects: { legitimacy: 10, research: 10, stress: -10 } })
  ),
  eraOneShot('nd_lc_d37', 'Court & Character', 'any', 'market', 'creditor',
    'The Sunken Spice Wreck',
    'Divers off the coast of {province} discover a storm-wrecked galley packed with sealed amphorae and silver bars claimed simultaneously by fishermen, salvage guilds, and {creditor}.',
    opt('split_salvage_fairly', 'Grant One-Third to the Divers, One-Third to the Crown, One-Third to Creditors', 'Fair admiralty law wins cheers along the whole coast.', { axes: ['just', 'generous'], effects: { gold: 90, trade: 12, stability: 8 }, opinion: 12 }),
    opt('claim_royal_wreck', 'Invoke Ancient Right of Wreck — Every Ingot Belongs to the Crown', 'Fill the treasury with ocean silver.', { axes: ['greedy', 'iron'], effects: { gold: 180, stability: -5 }, opinion: -14 })
  ),
  eraOneShot('nd_lc_d38', 'Court & Character', 'any', 'faith', 'bishop',
    'The Weeping Statue of {province}',
    'Thousands of pilgrims flood {province} claiming a carved temple statue weeps tears of oil—bringing roaring innkeeper profits and dangerous stampedes.',
    opt('honest_inquiry', 'Send Skeptical Scholars to Examine the Hidden Pipes Inside the Stone', 'Protect the faithful from fraud.', { axes: ['honest', 'cynical', 'diligent'], effects: { research: 14, legitimacy: 8, piety: -4 } }),
    opt('build_pilgrim_market', 'Build Safe Timber Walkways and Tax the Pilgrim Fair Gently', 'Let wonder enrich the province safely.', { cost: 40, axes: ['cunning', 'generous', 'zealous'], effects: { gold: 115, piety: 10, stability: 6 } })
  ),
  eraOneShot('nd_lc_d39', 'Court & Character', 'any', 'battle', 'warlord',
    'The Old Standard-Bearer\'s Retirement',
    'A scarred veteran who carried your dynasty\'s banner through three campaigns asks only for a small cottage and vineyard in {province}.',
    opt('pension_and_medal', 'Grant the Vineyard Tax-Free and Pin a Silver Star Upon His Coat', 'Soldiers fight twice as hard for a sovereign who remembers old blood.', { cost: 45, axes: ['kind', 'generous', 'just'], effects: { morale: 14, legitimacy: 10, stress: -10 }, devotion: 10 }),
    opt('make_drillmaster', 'Invite Him to Train Young Cadets at the Royal Garrison for Double Pay', 'Turn living experience into future victories.', { cost: 60, axes: ['diligent', 'brave'], effects: { morale: 16, research: 8 }, devotion: 8 })
  ),
  eraOneShot('nd_lc_d40', 'Court & Character', 'any', 'intrigue', 'councillor',
    'The Forged Royal Seal',
    'A clever silversmith in {province} has been selling counterfeit tax-exemption letters stamped with a nearly flawless replica of your signet.',
    opt('hire_mint_inspector', 'Spare the Forger\'s Hands and Hire Him to Design Unforgeable Royal Seals', 'Set a thief to catch every future thief.', { axes: ['cunning', 'cultured', 'mercy'], effects: { securityMonths: 20, trade: 12, research: 10 } }),
    opt('exemplary_punishment', 'Try and Punish the Forger Publicly to Guard the Majesty of the Seal', 'Royal ink must remain sacred.', { axes: ['just', 'iron'], effects: { legitimacy: 12, stability: 6 } })
  ),
  eraOneShot('nd_lc_d41', 'Court & Character', 'any', 'feast', 'magnate',
    'The Great Harvest Competition',
    'Two rival estates in {province} wager a cask of vintage wine on whose orchards and wheat fields yield the richest harvest for the crown granaries.',
    opt('match_wager_prize', 'Offer a Royal Silver Plow to the Winner — Watch Both Estates Double Output', 'Friendly rivalry feeds armies.', { cost: 45, axes: ['gregarious', 'generous', 'diligent'], effects: { food: 110, stability: 8, prestige: 8 } }),
    opt('tax_surplus', 'Quietly Raise the Harvest Tithe While Both Lords Are Boasting', 'Never waste a bumper crop.', { axes: ['greedy', 'cunning'], effects: { gold: 95, food: 40, stability: -4 } })
  ),
  eraOneShot('nd_lc_d42', 'Court & Character', 'any', 'diplomacy', 'councillor',
    'The Wandering Diplomatic Envoy',
    'A silver-tongued scholar who has served three foreign courts arrives in {realm} offering to rewrite your treaty protocols and cipher books.',
    opt('appoint_envoy', 'Engage the Scholar to Modernize Your Chancery Dispatches', 'Sharp diplomacy saves ten thousand soldiers.', { cost: 65, axes: ['cultured', 'diligent'], effects: { prestige: 12, research: 14, trade: 10 } }),
    opt('suspect_spy', 'Decline Politely and Have Guards Escort Them Past the Border', 'A wanderer who knows three courts may still report to one.', { axes: ['paranoid', 'cautious'], effects: { securityMonths: 14, stability: 4 } })
  ),
  eraOneShot('nd_lc_d43', 'Court & Character', 'any', 'royal', 'ally',
    'The Midnight Fire in the Archive',
    'Sparks from a brazier catch the dry vellum rolls in the east chancery wing! Smoke billows across the courtyard as clerks scramble with buckets.',
    opt('save_treaties_personally', 'Form a Bucket Chain Beside the Clerks to Save the Oldest Charters', 'A sovereign who shares peril wins fierce devotion.', { axes: ['brave', 'diligent', 'humble'], effects: { legitimacy: 12, stability: 10, stress: -8 }, opinion: 16 }),
    opt('save_gold_ledgers', 'Order Guards to Rescue Only the Tax Rolls and Bullion Chests First', 'History can be rewritten; gold cannot.', { axes: ['greedy', 'cautious'], effects: { gold: 70, research: -6 } })
  ),
  eraOneShot('nd_lc_d44', 'Court & Character', 'any', 'market', 'creditor',
    'The Silk-Road Caravan Snowbound',
    'An unseasonal blizzard traps a priceless merchant caravan in the high passes above {province}. Without royal pack-mules and guides, both men and cargo will freeze.',
    opt('send_rescue_column', 'Dispatch Mountain Guides and Warm Rations at Dawn', 'Save lives and win lifelong merchant gratitude.', { cost: 55, axes: ['kind', 'generous', 'brave'], effects: { trade: 20, prestige: 12, stability: 6 }, opinion: 18 }),
    opt('demand_half_cargo', 'Send Rescue Only on Signed Promise of Half the Silk Cargo', 'A cold winter yields hot profit.', { axes: ['greedy', 'cruel'], effects: { gold: 145, trade: -6, legitimacy: -6 }, opinion: -14 })
  ),
  eraOneShot('nd_lc_d45', 'Court & Character', 'any', 'battle', 'warlord',
    'The Duelling Young Officers',
    'Two brilliant young captains in {warlord}\'s host have drawn blades behind the stables over an insult to their home provinces.',
    opt('forbid_duels_send_patrol', 'Confiscate Their Swords and Assign Both Men to Share One Scout Tent', 'Force hotheads to rely on each other\'s backs.', { axes: ['just', 'patient', 'diligent'], effects: { morale: 12, stability: 6 } }),
    opt('sanction_blunted_bout', 'Let Them Settle Honor With Blunted Steel Under {warlord}\'s Eye', 'Channel martial fire without losing good officers.', { axes: ['brave', 'gregarious'], effects: { morale: 10, prestige: 8 } })
  ),
  eraOneShot('nd_lc_d46', 'Court & Character', 'any', 'faith', 'bishop',
    'The Orphans\' Winter Hospice',
    'Bitter frost fills the temple steps of {province} with war-orphans and hungry widows. The almoners\' chests stand empty.',
    opt('open_royal_granary', 'Open the Crown Granaries and Fund a Permanent Royal Orphanage', 'Mercy is the surest armor of legitimacy.', { cost: 70, axes: ['kind', 'generous', 'zealous'], effects: { piety: 14, legitimacy: 12, stability: 10, stress: -14 } }),
    opt('levy_noble_charity', 'Levy a Special Luxury Tax on Velvet and Wine to Feed the Poor', 'Let banquet tables pay for winter bread.', { axes: ['just', 'iron'], effects: { food: 40, stability: 8, gold: 40 }, opinion: -10 })
  ),
  eraOneShot('nd_lc_d47', 'Court & Character', 'any', 'scholar', 'councillor',
    'The Ancient Ruin Beneath the Vineyard',
    'Plowmen in {province} break through into a vaulted ancient chamber gleaming with bronze statues, carved tablets, and sealed jars.',
    opt('preserve_royal_museum', 'Preserve the Vault and Display Its Treasures in a Royal Gallery', 'Anchor your realm in deep, proud antiquity.', { cost: 50, axes: ['cultured', 'proud'], effects: { prestige: 18, research: 14 } }),
    opt('melt_bronze_coin', 'Melt the Statues Into Cannon Bronze and Coin', 'Living realms need metal more than dust.', { axes: ['greedy', 'cynical'], effects: { gold: 135, morale: 6, prestige: -6 } })
  ),
  eraOneShot('nd_lc_d48', 'Court & Character', 'any', 'intrigue', 'rival',
    'The Whispered Marriage Rumor',
    'Gossips in the palace gallery claim {rival} has been privately boasting that your dynasty will run out of strong heirs within twenty years.',
    opt('public_toast_irony', 'Toast {rival}\'s "Solicitude for the Royal Line" Before the Whole Banquet', 'Humiliate smugness with icy elegance.', { axes: ['proud', 'cunning', 'gregarious'], effects: { prestige: 12, legitimacy: 8 }, rivalOpinion: -12 }),
    opt('ignore_with_dignity', 'Ignore Tavern Gossip — Let Deeds Outlast Whispers', 'True monarchs do not swat gnats.', { axes: ['patient', 'humble', 'temperate'], effects: { stress: -12, stability: 6 } })
  ),
  eraOneShot('nd_lc_d49', 'Court & Character', 'any', 'market', 'magnate',
    'The Timber Shortage in the Shipyards',
    'Shipwrights and siege engineers compete fiercely for ancient oak groves in {province}, warning that clear-cutting will leave nothing for your grandchildren.',
    opt('royal_forestry_charter', 'Enact a Royal Forestry Charter — Plant Two Saplings for Every Felled Tree', 'Visionary stewardship secures the next century.', { cost: 55, axes: ['diligent', 'patient', 'architect'], effects: { trade: 14, stability: 8, research: 10 } }),
    opt('fell_for_immediate_fleet', 'Fell the Old Groves Now — Tomorrow Belongs to Those Who Win Today', 'Immediate timber for immediate power.', { axes: ['ambitious', 'impatient', 'greedy'], effects: { gold: 110, morale: 10, stability: -4 } })
  ),
  eraOneShot('nd_lc_d50', 'Court & Character', 'any', 'court', 'ally',
    'The Sleepless Night on the Battlements',
    'Unable to sleep after reviewing war maps and debt tallies, you walk the cold palace battlements where {actor} stands watching the lantern-lit city below.',
    opt('share_honest_doubts', 'Speak Openly With {actor} About the Weight of the Crown', 'True friendship steadies a sovereign\'s soul.', { axes: ['honest', 'trusting', 'humble'], effects: { stress: -26, stability: 6 }, opinion: 18, bond: 'sworn_ally' }),
    opt('hide_burden_steel', 'Keep Your Doubts Locked Behind a Mask of Iron Resolve', 'A monarch must never let anyone see cracks in the marble.', { axes: ['reserved', 'proud', 'paranoid'], effects: { legitimacy: 8, prestige: 8, stress: 8 } })
  ),
  eraOneShot('nd_lc_d51', 'War & Strategy', 'war', 'battle', 'warlord',
    'The Captured Enemy Courier',
    'Forward riders bring in a mud-spattered messenger carrying sealed dispatches from {foreignRealm}\'s camp—along with a lock of a child\'s hair tucked inside.',
    opt('read_and_spare', 'Copy the Battle Orders and Hold the Courier Honorably for Exchange', 'Win the intelligence war without needless cruelty.', { axes: ['just', 'kind', 'cunning'], effects: { morale: 12, prestige: 10 } }),
    opt('forge_false_orders', 'Replace the Dispatch With Cleverly Forged Retreat Orders and Release Him', 'Turn enemy discipline into chaos.', { axes: ['deceitful', 'cunning'], effects: { morale: 16, securityMonths: 14 } })
  ),
  eraOneShot('nd_lc_d52', 'War & Strategy', 'war', 'siege', 'warlord',
    'The Besieged Town\'s White Flag',
    'Starving elders of a contested border town send out bread-less children waving linen strips, begging for honorable surrender terms before the walls are stormed.',
    opt('honorable_terms', 'Grant Safe Passage to Citizens and Protect Markets From Looting', 'Merciful conquest turns new subjects loyal in half the time.', { axes: ['kind', 'just', 'honest'], effects: { legitimacy: 12, stability: 10, gold: 40 } }),
    opt('three_days_plunder', 'Reward Your Exhausted Soldiers With Traditional Spoils of Storm', 'Pay the army in plunder at the cost of bitter hatred.', { axes: ['cruel', 'greedy', 'wrathful'], effects: { gold: 165, morale: 14, stability: -6 }, tyranny: 5 })
  ),
  eraOneShot('nd_lc_d53', 'Dynasty & Blood', 'has_heir', 'royal', 'heir',
    'The Heir\'s First Council Speech',
    'At the quarterly council, {heir} surprises the gray-bearded magnates by challenging an outdated tax exemption with crisp arithmetic and calm poise.',
    opt('praise_heir_openly', 'Endorse {heir}\'s Motion Before the Whole Hall', 'Build your successor\'s authority early.', { axes: ['proud', 'generous', 'diligent'], effects: { legitimacy: 12, gold: 65, prestige: 8 }, opinion: 22 }),
    opt('temper_heir_privately', 'Applaud the Spirit, Then Privately Teach {heir} How to Win Votes Without Embarrassing Elders', 'Statecraft is half arithmetic, half grace.', { axes: ['patient', 'cautious', 'cunning'], effects: { stability: 10, research: 8 }, opinion: 14 })
  ),
  eraOneShot('nd_lc_d54', 'Dynasty & Blood', 'any', 'court', 'magnate',
    'The Forgotten Cadet Branch',
    'A modest rural cousin bearing an authentic branch of your royal arms rides into {province} after defending three villages from raiders with twenty farmhands.',
    opt('elevate_cousin', 'Knight Your Brave Cousin and Restore Their Branch to Court Honor', 'Fresh blood strengthens an aging dynasty.', { cost: 40, axes: ['generous', 'brave', 'kind'], effects: { morale: 10, legitimacy: 10, prestige: 10 } }),
    opt('send_purse_keep_distant', 'Send a Generous Purse of Silver — Yet Keep Cadet Claimants Far From the Throne', 'Gratitude without inviting succession rivals.', { cost: 35, axes: ['cautious', 'paranoid'], effects: { stability: 8, legitimacy: 6 } })
  ),
  eraOneShot('nd_lc_d55', 'Era V · Reckoning', 'imperial_overstretch', 'diplomacy', 'councillor',
    'The Rival Empire\'s Marriage Offer',
    'Startled by {realm}\'s growing shadow, {foreignRealm} sends a lavish embassy proposing a grand dynastic peace treaty sealed with mutual trade corridors.',
    opt('embrace_detente', 'Sign the Grand Trade & Peace Accord — Consolidate Your Gains', 'Smart empires digest conquests before biting again.', { axes: ['patient', 'cautious', 'cultured'], effects: { trade: 24, stability: 12, prestige: 10 } }),
    opt('demand_tribute_clause', 'Insist on Preferential Crown Tariffs — Let Rivals Pay for Your Peace', 'Press your imperial leverage to the hilt.', { axes: ['proud', 'ambitious', 'greedy'], effects: { gold: 150, prestige: 14, stability: -4 } }),
    null, { minEra: 3 }
  ),
  eraOneShot('nd_lc_d56', 'Era V · Reckoning', 'imperial_overstretch', 'crisis', 'bishop',
    'The Millennial Prophet of the Crossroads',
    'A charismatic wandering preacher draws ten thousand peasants to the hills of {province}, proclaiming that great empires grow rotten before Heaven humbles them.',
    opt('debate_publicly', 'Send Royal Scholars and Alms-Wagons to Win the Crowd Back Peacefully', 'Empty bellies make loud prophets; full granaries quiet them.', { cost: 65, axes: ['kind', 'patient', 'cultured'], effects: { stability: 14, piety: 10, legitimacy: 8 } }),
    opt('disperse_gathering', 'Disperse the Camp With Mounted Guards Before It Turns Into a Peasant Revolt', 'Nip mass unrest in the bud.', { axes: ['iron', 'cautious', 'wrathful'], effects: { stability: 8, securityMonths: 16, piety: -6 }, tyranny: 3 }),
    null, { minEra: 3 }
  ),
  eraOneShot('nd_lc_d57', 'Era VI · Legacy', 'era_twilight', 'royal', 'councillor',
    'The Royal Museum of the World',
    'Generations of voyages, treaties, and campaigns have filled palace storerooms with maps, crowns, banners, and manuscripts. Curators ask to open a public Grand Museum.',
    opt('open_grand_museum', 'Open the Royal Museum Free to Citizens and Foreign Scholars Alike', 'Turn dynastic history into living national pride.', { cost: 90, axes: ['cultured', 'generous', 'proud'], effects: { prestige: 24, legitimacy: 14, research: 18 } }),
    opt('keep_private_vault', 'Preserve the Relics Strictly for Crown Ceremonials and Foreign Envoys', 'Mystery heightens royal awe.', { axes: ['reserved', 'traditionalist'], effects: { legitimacy: 12, prestige: 10 } }),
    null, { minEra: 4 }
  ),
  eraOneShot('nd_lc_d58', 'Era VI · Legacy', 'era_twilight', 'feast', 'magnate',
    'The Century Jubilee of the Dynasty',
    'Fireworks and lantern boats illuminate the capital river as citizens celebrate the endurance of your house since 1450—remembering {scarMemory} in song and pageant.',
    opt('jubilee_for_all', 'Open Every Royal Park and Fountain With Wine and Bread for the People', 'Crown an unforgettable long campaign in joy.', { cost: 100, axes: ['gregarious', 'generous', 'kind'], effects: { stability: 18, legitimacy: 16, prestige: 20, stress: -24 } }),
    opt('solemn_military_review', 'Review Every Veteran Regiment Beneath the Historic Banners of {realm}', 'Honor the steel and sacrifice that built an empire.', { axes: ['brave', 'proud', 'traditionalist'], effects: { morale: 18, prestige: 20, legitimacy: 12 } }),
    null, { minEra: 4, audioCue: 'coronation_fanfare' }
  )
];
