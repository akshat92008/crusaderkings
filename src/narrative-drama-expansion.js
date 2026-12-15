// Reign 1450 — Streamer-Grade Narrative Expansion & Regional Drama Catalog
// 16 unforgettable three-act branching sagas (52 scenes) + 52 systemic & regional dilemmas = 104 bespoke scenes.
// Brings the total master catalog to 220 handcrafted scenes, 40 multi-act sagas, and 620+ personality-reactive choices.
// Includes permanent Dynasty Scars (`scar`) and contextual studio audio cues (`audioCue`).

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
  scar: opts.scar || null,       // { id, title, summary, tone, inheritedNote }
  audioCue: opts.audioCue || null,
  echo: opts.echo || null,
  next: opts.next || null
});

const scene = (id, arcId, act, totalActs, category, trigger, imgKey, castMode, title, body, choices, audioCue = null) => ({
  id, arcId, act, totalActs, category, trigger, imgKey, castMode, title, body, choices, audioCue
});

const oneShot = (id, category, trigger, imgKey, castMode, title, body, choices, audioCue = null) =>
  scene(id, `os_${id}`, 1, 1, category, trigger, imgKey, castMode, title, body, choices, audioCue);

// ============================================================================
// PART I: 16 NEW THREE-ACT STREAMER SAGAS (52 HANDCRAFTED BRANCHING SCENES)
// ============================================================================

export const EXPANSION_MULTI_ACT_SCENES = [
  // --------------------------------------------------------------------------
  // SAGA 25: THE RUINED PATRON'S VENDETTA (Siege Loss + Frozen Credit + Claimant!)
  // --------------------------------------------------------------------------
  scene(
    'nd_ruined_patron_1', 'ruined_patron_vendetta', 1, 3, 'Credit & Betrayal', 'ruined_patron_claimant', 'market', 'siege_loser',
    'Ashes in the Market Arcade',
    'Smoke still clings to {actor}\'s velvet sleeve as the ruined patron drops a scorched ledger onto your council table. "Your siege left my warehouses in cinders, {ruler}—and now my banking houses have locked every royal vault in {realm}. Worse, messengers from {rivalHouse} offered to buy my burned deeds before sunrise."',
    [
      opt('rebuilt_charter', 'Pledge Crown Gold to Rebuild {actor}\'s Arcade Brick by Brick', 'Absorb the merchant\'s ruin before despair turns into treason.', {
        cost: 95, axes: ['just', 'generous', 'honest'], effects: { legitimacy: 8, stability: 6, trade: 10 },
        opinion: 26, memoryTag: 'patron', audioCue: 'coin_clink',
        memoryText: 'Rebuilt {actor}\'s burned market arcade from the royal purse',
        next: 'nd_ruined_patron_2_accord'
      }),
      opt('seize_vaults', 'Send Halberdiers to Break the Vault Seals and Confiscate {actor}\'s Bullion', 'A sovereign does not beg credit from a ruined burgher.', {
        axes: ['cruel', 'wrathful', 'greedy', 'arbitrary'], effects: { gold: 160, stability: -8, unrest: 6 },
        opinion: -42, tyranny: 7, bond: 'blood_nemesis', audioCue: 'siege_drums',
        grievance: { target: 'actor', reason: 'Seized royal vaults after siege ruin', severity: 48 },
        memoryTag: 'betrayal', next: 'nd_ruined_patron_2_claimant'
      }),
      opt('audit_syndicate', 'Offer Secret Tax-Farming Rights in Exchange for {rivalHouse}\'s Letters', 'Turn a desperate patron into a double-agent inside the claimant camp.', {
        axes: ['deceitful', 'cautious', 'ambitious'], effects: { securityMonths: 14, prestige: 6 },
        opinion: 8, hook: true, audioCue: 'court_whisper', memoryTag: 'cunning',
        next: 'nd_ruined_patron_2_claimant'
      }),
      opt('patron_signature_bond', 'Draft a Sovereign Indemnity Bond Backed by Future Customs Duties', 'Stewardship turns scorched debt into a thriving royal bank.', {
        requiresSkill: { skill: 'stewardship', min: 4 },
        axes: ['diligent', 'just', 'patient'], effects: { gold: 60, legitimacy: 10, trade: 14, stress: -12 },
        opinion: 28, bond: 'sworn_ally', audioCue: 'wax_seal', memoryTag: 'patron',
        next: 'nd_ruined_patron_2_accord'
      })
    ], 'coin_clink'
  ),
  scene(
    'nd_ruined_patron_2_claimant', 'ruined_patron_vendetta', 2, 3, 'Credit & Betrayal', 'ruined_patron_claimant', 'intrigue', 'siege_loser',
    'The Claimant\'s Golden Ink',
    'Three fortnights after {priorChoice}, your night-watch intercepts a mule train bound for {province}. Hidden inside bales of dyed wool are minted badges bearing {rival}\'s sigil—paid for with {actor}\'s frozen credit lines.',
    [
      opt('night_raid', 'Arrest {actor}\'s Factors Tonight and Parade the Forged Badges in the Square', 'Expose the treason publicly before mercenaries cross the river.', {
        axes: ['brave', 'just', 'wrathful'], effects: { legitimacy: 8, stability: 4, securityMonths: 12 },
        opinion: -24, rivalOpinion: -30, audioCue: 'war_horn', memoryTag: 'iron',
        next: 'nd_ruined_patron_3'
      }),
      opt('poison_coins', 'Replace Half the Silver Chests With Clipped Lead and Let the Train Ride On', 'Watch {rival}\'s mercenaries mutiny the hour they bite their pay.', {
        axes: ['deceitful', 'cynical', 'cautious'], effects: { gold: 90, prestige: 10 },
        rivalOpinion: -20, hook: true, audioCue: 'coin_clink', memoryTag: 'cunning',
        next: 'nd_ruined_patron_3'
      }),
      opt('parley_bridge', 'Ride Alone to the Old Bridge and Meet {actor} Face to Face', 'Look the ruined creditor in the eye and ask what price buys peace.', {
        axes: ['brave', 'honest', 'kind'], effects: { prestige: 12, stress: -8 },
        opinion: 16, audioCue: 'parchment', memoryTag: 'valor',
        next: 'nd_ruined_patron_3'
      })
    ], 'court_whisper'
  ),
  scene(
    'nd_ruined_patron_2_accord', 'ruined_patron_vendetta', 2, 3, 'Credit & Betrayal', 'ruined_patron_claimant', 'market', 'siege_loser',
    'Timber, Mortar, and Whispers',
    'Scaffolding rises over the charred arches of {realm}\'s market following {priorChoice}. Yet {rival} sends armed provocateurs into the work-yards shouting that the Crown only feeds merchants while soldiers starve.',
    [
      opt('guard_yards', 'Post {warlord}\'s Veterans at the Market Gates and Pay Both Guild and Garrison', 'Steel and coin together silence factional agitators.', {
        cost: 60, axes: ['diligent', 'cautious', 'just'], effects: { stability: 10, morale: 6, trade: 8 },
        opinion: 18, rivalOpinion: -16, audioCue: 'siege_drums', memoryTag: 'lawgiver',
        next: 'nd_ruined_patron_3'
      }),
      opt('grand_opening', 'Declare a Free Market Fair and Share Bread With the Masons Yourself', 'Turn a siege scar into a triumph of royal generosity.', {
        cost: 45, axes: ['gregarious', 'generous', 'kind'], effects: { legitimacy: 10, stability: 8, stress: -14 },
        opinion: 22, audioCue: 'coronation_fanfare', memoryTag: 'patron',
        next: 'nd_ruined_patron_3'
      })
    ], 'coin_clink'
  ),
  scene(
    'nd_ruined_patron_3', 'ruined_patron_vendetta', 3, 3, 'Credit & Betrayal', 'ruined_patron_claimant', 'royal', 'siege_loser',
    'Reckoning at the Royal Mint',
    'The gilded doors of the Mint stand wide before the guilds and lords of {realm}. {actor} places the heavy bronze key upon the velvet cushion while {rival}\'s faction watches in taut silence to see whether the Crown governs by vengeance or enduring covenant.',
    [
      opt('charter_of_vaults', 'Seal the Perpetual Charter of the Mint — Guaranteeing Credit Against War Loss', 'Unfreeze crown credit forever and bind the merchant houses to your dynasty.', {
        axes: ['just', 'generous', 'diligent'], effects: { gold: 120, legitimacy: 12, stability: 10, trade: 18 },
        opinion: 30, bond: 'sworn_ally', audioCue: 'wax_seal', memoryTag: 'patron',
        scar: {
          id: 'scar_charter_mint',
          title: 'The Charter of the Unbroken Vault',
          summary: '{ruler} healed the siege-ruined market with {actor}, binding {realm}\'s banking houses to the Crown for generations.',
          tone: 'legend',
          inheritedNote: 'Merchants still touch the bronze seal of {ruler} before lending to the throne.'
        },
        echo: { delay: 10, title: 'The Mint\'s Silver Dividend', text: 'Rebuilt guild houses in {realm} deliver an unexpected customs surplus to honor the Charter.', kind: 'patron', effects: { gold: 140, trade: 10 } }
      }),
      opt('hang_ledger', 'Nail {actor}\'s Canceled Debts to the Pillory and Nationalize the Exchange', 'Break the financiers\' monopoly in a single terrifying stroke.', {
        axes: ['cruel', 'wrathful', 'proud', 'arbitrary'], effects: { gold: 240, prestige: 14, stability: -8 },
        opinion: -45, tyranny: 8, bond: 'blood_nemesis', audioCue: 'siege_drums', memoryTag: 'iron',
        scar: {
          id: 'scar_iron_mint',
          title: 'The Night the Ledgers Burned',
          summary: '{ruler} shattered the credit syndicates of {actor} and seized the Mint at halberd-point.',
          tone: 'scar',
          inheritedNote: 'Foreign lenders still whisper of the year {ruler} burned the promissory rolls.'
        }
      }),
      opt('banish_claimant_backers', 'Pardon the Merchants Alone — and Seize {rivalHouse}\'s Estates for Treason', 'Divide merchant from rebel noble and claim the spoils cleanly.', {
        axes: ['deceitful', 'ambitious', 'cautious'], effects: { gold: 140, legitimacy: 8, stability: 6 },
        opinion: 14, rivalOpinion: -40, audioCue: 'court_whisper', memoryTag: 'cunning',
        scar: {
          id: 'scar_mint_gambit',
          title: 'The Mint-Gate Gambit',
          summary: '{ruler} turned {actor}\'s credit crisis into a trap that broke {rivalHouse}.',
          tone: 'legend',
          inheritedNote: 'Courtiers still cite the Mint-Gate Gambit when warning rebels against trusting bankers.'
        }
      })
    ], 'wax_seal'
  ),

  // --------------------------------------------------------------------------
  // SAGA 26: DUEL OF THE RED FORD (CK2 Warrior Lodge Single-Combat Showcase!)
  // --------------------------------------------------------------------------
  scene(
    'nd_red_ford_1', 'duel_red_ford', 1, 3, 'Honor & Steel', 'commander_duel', 'battle', 'warlord',
    'The Gauntlet in the Mud',
    'Before three thousand watching pikemen at the Red Ford, {rival} hurls an iron gauntlet into the mud at {warlord}\'s boots, sneering that the victories of {realm} were bought by luck and cowardice. Every bannerman turns toward your saddle.',
    [
      opt('step_in_personally', 'Dismount and Pick Up the Gauntlet Yourself — "You Answer to the Crown"', 'Risk your own blood to electrify the entire army.', {
        axes: ['brave', 'proud', 'wrathful'], effects: { prestige: 18, morale: 12, stress: -10 },
        opinion: 26, rivalOpinion: -25, audioCue: 'duel_clash', memoryTag: 'valor',
        next: 'nd_red_ford_2_steel'
      }),
      opt('sanction_champion', 'Bless {warlord}\'s Blade and Clear a Circle of Shields', 'Let your devoted commander settle the feud before the ranks.', {
        axes: ['just', 'brave', 'traditionalist'], effects: { prestige: 10, morale: 8 },
        opinion: 20, devotion: 10, audioCue: 'war_horn', memoryTag: 'valor',
        next: 'nd_red_ford_2_steel'
      }),
      opt('forbid_duel', 'Order Both Men Back to Their Lines Under Pain of Cashiering', 'An army is not a tavern brawl for proud lords.', {
        axes: ['cautious', 'patient', 'diligent'], effects: { stability: 8, legitimacy: 6, morale: -4 },
        opinion: -12, rivalOpinion: 8, audioCue: 'wax_seal', memoryTag: 'lawgiver',
        next: 'nd_red_ford_2_steel'
      })
    ], 'war_horn'
  ),
  scene(
    'nd_red_ford_2_steel', 'duel_red_ford', 2, 3, 'Honor & Steel', 'commander_duel', 'battle', 'warlord',
    'Steel Ringing Over Water',
    'Following {priorChoice}, dawn mist rises off the shallows as steel meets steel. Sparks fly in the grey light; {rival} feints low with a wicked pommel-strike aimed for the visor-slit while soldiers roar along the riverbank.',
    [
      opt('bind_and_disarm', 'Parry High, Lock the Crossguard, and Wrench the Blade Clean Into the Mud', 'Masterful blade-work wins without senseless slaughter.', {
        axes: ['brave', 'just', 'patient'], effects: { prestige: 16, morale: 10, stress: -12 },
        opinion: 22, audioCue: 'duel_clash', memoryTag: 'valor',
        next: 'nd_red_ford_3'
      }),
      opt('ruthless_slash', 'Kick Sand Into {rival}\'s Eyes and Drive Home a Crippling Cut', 'Only fools fight fair when iron is drawn.', {
        axes: ['cruel', 'deceitful', 'wrathful'], effects: { prestige: 10, morale: 6 },
        rivalOpinion: -40, bond: 'blood_nemesis', audioCue: 'duel_clash', memoryTag: 'iron',
        next: 'nd_red_ford_3'
      }),
      opt('duelist_masterstroke', 'Execute the Half-Sword Riposte Taught Only to Master Duelists', 'A textbook martial feat sung by campfires across {realm}.', {
        requiresTrait: ['brave', 'duelist', 'battle-hardened', 'strong'],
        axes: ['brave', 'proud'], effects: { prestige: 26, morale: 16, stress: -18 },
        opinion: 30, traitGain: 'duelist', audioCue: 'duel_clash', memoryTag: 'valor',
        next: 'nd_red_ford_3'
      })
    ], 'duel_clash'
  ),
  scene(
    'nd_red_ford_3', 'duel_red_ford', 3, 3, 'Honor & Steel', 'commander_duel', 'battle', 'warlord',
    'The Point at the Throat',
    '{rival} kneels panting in the red shallows, helm split and sword three paces away. The river runs silent save for the rush of water and the creak of saddle leather. Your steel rests a hairsbreadth from {rival}\'s gorget.',
    [
      opt('raise_fallen_foe', 'Sheathe the Blade and Pull {rival} Upright by the Wrist', 'Magnanimity in victory turns a bitter enemy into an awed vassal.', {
        axes: ['kind', 'just', 'brave', 'humble'], effects: { legitimacy: 12, prestige: 18, morale: 10, stress: -14 },
        opinion: 20, rivalOpinion: 32, bond: 'sworn_ally', audioCue: 'coronation_fanfare', memoryTag: 'mercy',
        scar: {
          id: 'scar_mercy_red_ford',
          title: 'The Mercy of the Red Ford',
          summary: '{ruler} bested {rival} in single combat and raised the fallen lord upright before the host.',
          tone: 'legend',
          inheritedNote: 'Knights of {realm} still salute by clasping forearms in memory of the Red Ford.'
        }
      }),
      opt('take_blade_trophy', 'Snap {rival}\'s Sword Over Your Knee and Hang the Hilt in Your Throne Hall', 'Leave the house alive—but forever humbled beneath your shadow.', {
        axes: ['proud', 'wrathful', 'iron'], effects: { prestige: 22, morale: 12 },
        rivalOpinion: -38, bond: 'blood_nemesis', audioCue: 'duel_clash', memoryTag: 'valor',
        scar: {
          id: 'scar_broken_blade',
          title: 'The Broken Blade of the Red Ford',
          summary: '{ruler} snapped {rival}\'s steel over one knee in front of the army.',
          tone: 'scar',
          inheritedNote: 'The shattered hilt still hangs above the dais of {realm} as a warning.'
        }
      }),
      opt('ransom_for_warchest', 'Demand {rivalHouse}\'s Silver Chest and Three Hostages for the Fallen Life', 'Turn personal triumph into cold coin and iron leverage.', {
        axes: ['greedy', 'cautious', 'deceitful'], effects: { gold: 175, legitimacy: 6 },
        rivalOpinion: -26, hook: true, audioCue: 'coin_clink', memoryTag: 'cunning'
      })
    ], 'duel_clash'
  ),

  // --------------------------------------------------------------------------
  // SAGA 27: THE CREDITOR'S VAULT SHOWDOWN (Crown Debt Showdown!)
  // --------------------------------------------------------------------------
  scene(
    'nd_creditor_showdown_1', 'creditor_vault_showdown', 1, 3, 'Gold & Sovereignty', 'creditor_showdown', 'market', 'creditor',
    'The Chains Across the Treasury',
    'When your paymaster arrives to draw army wages, iron chains bar the guild-bank doors. {creditor} stands on the marble steps waving parchment stamped with your own signet before foreign envoys from {foreignRealm}. "Until {debt} gold is honored, {realm} has no credit from sea to sea!"',
    [
      opt('honorable_restructure', 'Offer Royal Timber and Salt Monopolies for Three Years to Restore Trust', 'Pay the hard price of fiscal honor.', {
        cost: 80, axes: ['honest', 'just', 'patient'], effects: { legitimacy: 10, trade: 14, stability: 6 },
        opinion: 26, audioCue: 'coin_clink', memoryTag: 'lawgiver',
        next: 'nd_creditor_showdown_2'
      }),
      opt('smash_chains', 'Strike the Chains With a War-Hammer and Declare Foreign Debt Usurious', 'Remind every lender who commands the steel in {realm}.', {
        axes: ['wrathful', 'brave', 'arbitrary'], effects: { gold: 130, morale: 8, stability: -8 },
        opinion: -38, tyranny: 6, audioCue: 'siege_drums', memoryTag: 'iron',
        next: 'nd_creditor_showdown_2'
      }),
      opt('expose_secret_books', 'Quietly Produce the Double-Entry Smuggling Books Your Spies Copied', 'Blackmail the banker into tearing up the interest clauses.', {
        axes: ['deceitful', 'cautious'], effects: { gold: 95, prestige: 8 },
        opinion: -14, hook: true, audioCue: 'court_whisper', memoryTag: 'cunning',
        next: 'nd_creditor_showdown_2'
      })
    ], 'coin_clink'
  ),
  scene(
    'nd_creditor_showdown_2', 'creditor_vault_showdown', 2, 3, 'Gold & Sovereignty', 'creditor_showdown', 'market', 'creditor',
    'The Foreign Envoy\'s Whisper',
    'Shaken by {priorChoice}, {creditor} retreats to the counting-house—only for {foreignRealm}\'s ambassador to slip through the rear garden offering to buy every crown note at half-value and hold {realm}\'s ports in pawn.',
    [
      opt('rally_domestic_guilds', 'Summon Every Native Merchant Guild and Launch a Patriotic Crown Loan', 'Let your own subjects own the crown\'s debt instead of foreign rivals.', {
        axes: ['gregarious', 'honest', 'proud'], effects: { gold: 120, legitimacy: 10, stability: 8 },
        opinion: 14, audioCue: 'wax_seal', memoryTag: 'patron',
        next: 'nd_creditor_showdown_3'
      }),
      opt('expel_envoy', 'Expel {foreignRealm}\'s Envoy Before Sunset and Freeze Foreign Ledgers', 'Meet financial encirclement with steel resolve.', {
        axes: ['brave', 'wrathful', 'paranoid'], effects: { prestige: 14, securityMonths: 12, stability: -4 },
        opinion: -10, audioCue: 'war_horn', memoryTag: 'iron',
        next: 'nd_creditor_showdown_3'
      })
    ], 'court_whisper'
  ),
  scene(
    'nd_creditor_showdown_3', 'creditor_vault_showdown', 3, 3, 'Gold & Sovereignty', 'creditor_showdown', 'royal', 'creditor',
    'The Sovereign Coinage',
    'New silver dies gleam on the velvet table of the Privy Council. How you close the ledger with {creditor} will define {realm}\'s reputation across every counting-house of the known world.',
    [
      opt('mint_pure_standard', 'Strike Pure-Silver Royal Crowns and Name {creditor} Master of the Mint', 'Turn adversary into the architect of unshakeable royal credit.', {
        axes: ['just', 'diligent', 'generous'], effects: { gold: 110, trade: 20, legitimacy: 12, stability: 8 },
        opinion: 30, bond: 'sworn_ally', audioCue: 'coin_clink', memoryTag: 'patron',
        scar: {
          id: 'scar_pure_silver',
          title: 'The Pure-Silver Standard of {year}',
          summary: '{ruler} mastered the debt crisis and struck the finest silver coinage in the world.',
          tone: 'legend',
          inheritedNote: 'Merchants still test coins by ringing them against the {year} Crown.'
        }
      }),
      opt('debase_and_march', 'Quietly Debase the Alloy by One-Fifth and Fund an Immediate War-Chest', 'Fill the coffers today—and let tomorrow\'s kings worry about inflation.', {
        axes: ['greedy', 'deceitful', 'ambitious'], effects: { gold: 260, trade: -10, stability: -6 },
        opinion: -24, audioCue: 'coin_clink', memoryTag: 'betrayal',
        echo: { delay: 12, title: 'The Clipped Silver Murmur', text: 'Bakers in {province} refuse the thinned royal crowns, forcing an emergency stabilization.', kind: 'betrayal', effects: { stability: -6, gold: -60 } }
      })
    ], 'coin_clink'
  ),

  // --------------------------------------------------------------------------
  // SAGA 28: THE IRON CRADLE REGENCY (Succession & Regency Intrigue!)
  // --------------------------------------------------------------------------
  scene(
    'nd_iron_cradle_1', 'iron_cradle_regency', 1, 3, 'Succession & Blood', 'succession_regency', 'royal', 'heir',
    'The Regent\'s Seal',
    'Whispers eddy through the nursery corridor as {rival} submits an urgent petition to the Estates: citing border dangers, {rivalHouse} demands to be named Guardian of {heir} and Keeper of the Great Seal whenever the sovereign rides to war.',
    [
      opt('entrust_consort_council', 'Place {heir} Under a Balanced Sworn Regency of Law-Lords and {spouse}', 'No single magnate shall ever hold both child and seal.', {
        axes: ['just', 'cautious', 'patient'], effects: { legitimacy: 10, stability: 8 },
        opinion: 16, rivalOpinion: -22, audioCue: 'wax_seal', memoryTag: 'lawgiver',
        next: 'nd_iron_cradle_2'
      }),
      opt('train_heir_saddle', 'Refuse All Regents — Put {heir} on a War-Pony Beside Your Own Stirrup', 'A royal heir learns rule in wind and steel, not behind velvet curtains.', {
        axes: ['brave', 'proud', 'honest'], effects: { prestige: 14, morale: 8, stress: -8 },
        opinion: 22, rivalOpinion: -18, audioCue: 'war_horn', memoryTag: 'valor',
        next: 'nd_iron_cradle_2'
      }),
      opt('grant_regency_with_hostages', 'Grant {rival} the Title—While Quietly Taking {rivalHouse}\'s Sons as Royal Pages', 'Smile, grant the honor, and hold the blade over their bloodline.', {
        axes: ['deceitful', 'cautious', 'ambitious'], effects: { stability: 6, securityMonths: 14 },
        rivalOpinion: 10, hook: true, audioCue: 'court_whisper', memoryTag: 'cunning',
        next: 'nd_iron_cradle_2'
      })
    ], 'wax_seal'
  ),
  scene(
    'nd_iron_cradle_2', 'iron_cradle_regency', 2, 3, 'Succession & Blood', 'succession_regency', 'intrigue', 'heir',
    'Footsteps Outside the Nursery',
    'Months after {priorChoice}, a loyal nursemaid catches a hooded courier bribing the gate-sergeant with foreign gold to leave the postern unbolted at midnight—just six paces from {heir}\'s bedchamber.',
    [
      opt('spring_royal_trap', 'Wait Inside the Darkened Chamber Yourself With Drawn Steel', 'Catch the conspirators red-handed at the threshold.', {
        axes: ['brave', 'wrathful', 'paranoid'], effects: { prestige: 14, securityMonths: 18, stress: 10 },
        rivalOpinion: -35, audioCue: 'duel_clash', memoryTag: 'valor',
        next: 'nd_iron_cradle_3'
      }),
      opt('double_guard_silent', 'Replace the Entire Watch Silently and Trace the Gold Back to Its Vault', 'Let cold patience net the master behind the servant.', {
        axes: ['cautious', 'patient', 'deceitful'], effects: { securityMonths: 20, legitimacy: 8 },
        hook: true, audioCue: 'court_whisper', memoryTag: 'cunning',
        next: 'nd_iron_cradle_3'
      })
    ], 'court_whisper'
  ),
  scene(
    'nd_iron_cradle_3', 'iron_cradle_regency', 3, 3, 'Succession & Blood', 'succession_regency', 'royal', 'heir',
    'The Oath of the Succession',
    'At high noon in the Great Hall, every magnate of {realm} files past the dais where {heir} stands beside your throne. One final decree seals the dynasty\'s future.',
    [
      opt('public_oath_fealty', 'Have Every House Swear Public Homage to {heir} Upon the Ancient Relics', 'Cement an unbreakable succession before the eyes of the kingdom.', {
        axes: ['just', 'zealous', 'honest'], effects: { legitimacy: 16, stability: 12, piety: 10 },
        opinion: 26, audioCue: 'coronation_fanfare', memoryTag: 'lawgiver',
        scar: {
          id: 'scar_oath_cradle',
          title: 'The Great Homage of {year}',
          summary: '{ruler} defeated the regency plot and bound every lord of {realm} by sacred oath to {heir}.',
          tone: 'legend',
          inheritedNote: 'Every heir of the house inherits the Great Homage parchment sewn in crimson silk.'
        }
      }),
      opt('attainder_plotters', 'Pronounce High Attainder Upon {rivalHouse} and Distribute Their Lands to Loyal Knights', 'Write the succession law in confiscated castles.', {
        axes: ['cruel', 'wrathful', 'iron'], effects: { gold: 160, morale: 10, stability: -4 },
        rivalOpinion: -50, tyranny: 7, bond: 'blood_nemesis', audioCue: 'siege_drums', memoryTag: 'iron'
      })
    ], 'coronation_fanfare'
  ),

  // --------------------------------------------------------------------------
  // SAGA 29: AMBUSH AT THE HUNTING LODGE (Blood Nemesis Showdown!)
  // --------------------------------------------------------------------------
  scene(
    'nd_nemesis_ambush_1', 'nemesis_hunting_ambush', 1, 3, 'Vengeance & Blood', 'blood_nemesis_ambush', 'riders', 'rival',
    'Crossbows in the Birchwood',
    'Your hounds suddenly bay in terror along the misty ridge above {province}. Three crossbow bolts hiss past your cloak, pinning your horse\'s saddle-cloth to a birch trunk—and out of the fog steps {actor}, smiling with naked hatred.',
    [
      opt('charge_the_fog', 'Spur Straight Into the Ambushers Before They Can Wind a Second Bolt', 'Audacity shatters a careful trap.', {
        axes: ['brave', 'wrathful'], effects: { prestige: 16, morale: 10, stress: -8 },
        opinion: -20, audioCue: 'duel_clash', memoryTag: 'valor',
        next: 'nd_nemesis_ambush_2'
      }),
      opt('blow_ivory_horn', 'Sound Your Royal Hunting Horn Three Long Blasts and Hold the Ridge', 'Rally your outriders with disciplined nerve.', {
        axes: ['cautious', 'patient', 'diligent'], effects: { stability: 6, securityMonths: 10 },
        audioCue: 'war_horn', memoryTag: 'lawgiver',
        next: 'nd_nemesis_ambush_2'
      }),
      opt('decoy_cloak', 'Hurl Your Ermine Cloak Over a Groom\'s Saddle and Flank Through the Ravine', 'Outfox the assassin on their own killing ground.', {
        requiresSkill: { skill: 'intrigue', min: 4 },
        axes: ['deceitful', 'cautious'], effects: { prestige: 18, securityMonths: 14, stress: -12 },
        hook: true, audioCue: 'court_whisper', memoryTag: 'cunning',
        next: 'nd_nemesis_ambush_2'
      })
    ], 'war_horn'
  ),
  scene(
    'nd_nemesis_ambush_2', 'nemesis_hunting_ambush', 2, 3, 'Vengeance & Blood', 'blood_nemesis_ambush', 'battle', 'rival',
    'Blood on the Snow',
    'After {priorChoice}, the birchwood rings with hooves and shouting. Your royal guardsmen drive the mercenaries back into a ruined mill where {actor} stands cornered behind overturned grain carts, dagger bare.',
    [
      opt('smoke_them_out', 'Ring the Mill With Archers and Demand Unconditional Surrender', 'Take the ringleader alive for royal justice.', {
        axes: ['just', 'patient', 'cautious'], effects: { legitimacy: 10, stability: 6 },
        audioCue: 'siege_drums', memoryTag: 'lawgiver',
        next: 'nd_nemesis_ambush_3'
      }),
      opt('torch_mill', 'Set Fire to the Thatch and Watch Who Crawls Out', 'Mercy died the second a bolt flew at the crown.', {
        axes: ['cruel', 'wrathful', 'iron'], effects: { prestige: 12, morale: 8, stability: -6 },
        opinion: -50, tyranny: 8, audioCue: 'siege_drums', memoryTag: 'iron',
        next: 'nd_nemesis_ambush_3'
      })
    ], 'duel_clash'
  ),
  scene(
    'nd_nemesis_ambush_3', 'nemesis_hunting_ambush', 3, 3, 'Vengeance & Blood', 'blood_nemesis_ambush', 'royal', 'rival',
    'The Assassin\'s Trial',
    'Soot-stained and bound in iron, {actor} kneels before the court of {realm}. Even the bishops hold their breath, recalling {scarMemory}.',
    [
      opt('execute_for_regicide', 'Pronounce the Ancient Doom of Regicide — Let No Hand Strike the Crown Twice', 'Restore dread and finality across every rebellious province.', {
        axes: ['just', 'wrathful', 'iron'], effects: { legitimacy: 14, stability: 10, securityMonths: 18 },
        opinion: -60, audioCue: 'siege_drums', memoryTag: 'iron',
        scar: {
          id: 'scar_birchwood_survival',
          title: 'The Birchwood Ambush',
          summary: '{ruler} survived {actor}\'s crossbow trap in {province} and shattered the conspiracy.',
          tone: 'legend',
          inheritedNote: 'Royal bodyguards still check birchwood ridges in memory of the day {ruler} defied the bolts.'
        }
      }),
      opt('spare_for_penance', 'Spare {actor}\'s Life — Exile the Plotter to a Bare Cloister Without Lands', 'Prove the Crown is too mighty to fear a broken rival.', {
        axes: ['kind', 'zealous', 'humble'], effects: { piety: 18, legitimacy: 12, stress: -14 },
        opinion: 10, audioCue: 'coronation_fanfare', memoryTag: 'mercy'
      })
    ], 'wax_seal'
  ),

  // --------------------------------------------------------------------------
  // SAGA 30: THE LEGATE'S PRICE FOR ANOINTING (Holy Fury-Beating Coronation!)
  // --------------------------------------------------------------------------
  scene(
    'nd_coronation_extort_1', 'coronation_extortion', 1, 3, 'Faith & Coronation', 'coronation_extortion', 'faith', 'bishop',
    'The Unlit Sanctuary Candles',
    'The grand cathedral is packed with foreign envoys and magnates, yet the altar candles remain unlit. {actor} steps out from the sacristy and whispers behind a jeweled crozier: "The sacred oil will not touch your brow today, {ruler}, unless the Crown returns the river-tolls of {province} to our temples."',
    [
      opt('snatch_the_crown', 'Stride to the Altar, Lift the Diadem Yourself, and Place It Upon Your Own Head', 'An unforgettable act of royal defiance whispered across continents.', {
        axes: ['proud', 'wrathful', 'arbitrary', 'cynical'], effects: { prestige: 26, legitimacy: 10, piety: -12, morale: 10 },
        opinion: -34, bond: 'blood_nemesis', audioCue: 'coronation_fanfare', memoryTag: 'valor',
        next: 'nd_coronation_extort_2_self'
      }),
      opt('concede_tolls', 'Sign the Temple Toll Charter Quietly So the Bells May Ring', 'Buy sacred legitimacy and avoid an open breach with the priesthood.', {
        cost: 85, axes: ['zealous', 'humble', 'patient'], effects: { piety: 20, legitimacy: 14, stability: 8 },
        opinion: 28, audioCue: 'coronation_fanfare', memoryTag: 'lawgiver',
        next: 'nd_coronation_extort_2_anointed'
      }),
      opt('negotiate_monument', 'Refuse the Tolls—Instead Vow to Build a Grand Hospitaller Shrine in Your Name', 'Turn extortion into enduring royal prestige.', {
        cost: 65, axes: ['just', 'generous', 'cultured'], effects: { piety: 14, prestige: 16, legitimacy: 12 },
        opinion: 16, audioCue: 'wax_seal', memoryTag: 'patron',
        next: 'nd_coronation_extort_2_anointed'
      })
    ], 'coronation_fanfare'
  ),
  scene(
    'nd_coronation_extort_2_self', 'coronation_extortion', 2, 3, 'Faith & Coronation', 'coronation_extortion', 'faith', 'bishop',
    'Thunder From the Pulpits',
    'Shocked by {priorChoice}, priests across {province} ring muffled mourning-bells while {warlord}\'s captains cheer your iron nerve in the taverns.',
    [
      opt('rally_reform_clerics', 'Promote Humble Parish Scholars Who Preach Direct Divine Mandate', 'Split the temple hierarchy from within.', {
        axes: ['deceitful', 'cynical', 'diligent'], effects: { research: 16, legitimacy: 10, stability: 4 },
        opinion: -16, audioCue: 'court_whisper', memoryTag: 'cunning',
        next: 'nd_coronation_extort_3'
      }),
      opt('ride_barefoot_shrine', 'Walk Barefoot to the Oldest Shrine Alone to Show Reverence Without Submission', 'Bow to Heaven, never to an extortionist prelate.', {
        axes: ['humble', 'zealous', 'brave'], effects: { piety: 18, legitimacy: 14, stress: -14 },
        opinion: 14, audioCue: 'coronation_fanfare', memoryTag: 'mercy',
        next: 'nd_coronation_extort_3'
      })
    ], 'court_whisper'
  ),
  scene(
    'nd_coronation_extort_2_anointed', 'coronation_extortion', 2, 3, 'Faith & Coronation', 'coronation_extortion', 'festival', 'bishop',
    'The Coronation Banquet',
    'Trumpets ring through the rafters following {priorChoice}. At the high banquet, three hundred goblets lift in unison—yet {rival} loudly asks whether the Crown still rules the sword or merely carries the temple\'s purse.',
    [
      opt('toast_harmony', 'Raise Your Chalice to Both Cross and Sword — "Together They Guard {realm}"', 'Turn a barbed toast into thunderous unity.', {
        axes: ['gregarious', 'just', 'patient'], effects: { legitimacy: 10, stability: 10, stress: -10 },
        opinion: 14, rivalOpinion: 10, audioCue: 'coronation_fanfare', memoryTag: 'lawgiver',
        next: 'nd_coronation_extort_3'
      }),
      opt('silence_barbed_lord', 'Set Your Dagger Beside {rival}\'s Plate With a Cold Smile', 'Remind every noble that piety is not weakness.', {
        axes: ['proud', 'wrathful', 'brave'], effects: { prestige: 14, morale: 6 },
        rivalOpinion: -22, audioCue: 'duel_clash', memoryTag: 'iron',
        next: 'nd_coronation_extort_3'
      })
    ], 'coronation_fanfare'
  ),
  scene(
    'nd_coronation_extort_3', 'coronation_extortion', 3, 3, 'Faith & Coronation', 'coronation_extortion', 'royal', 'bishop',
    'The Coronation Edict',
    'As the coronation week closes, chroniclers dip their quills to record the first great Edict of {ruler}\'s reign.',
    [
      opt('edict_sovereign_supremacy', 'Proclaim the Edict of Sovereign Crown — Neither Temple Nor Baron Stands Above the Throne', 'Carve an indelible constitutional precedent.', {
        axes: ['proud', 'ambitious', 'just'], effects: { legitimacy: 14, prestige: 18, stability: 6 },
        audioCue: 'coronation_fanfare', memoryTag: 'iron',
        scar: {
          id: 'scar_self_crowned',
          title: 'The Sovereign Diadem of {year}',
          summary: '{ruler} defied clerical extortion at the coronation and proclaimed the supremacy of the Crown.',
          tone: 'legend',
          inheritedNote: 'Chronicles still depict {ruler} lifting the crown with bare hands beneath unlit candles.'
        }
      }),
      opt('edict_sacred_peace', 'Proclaim the Truce of the Anointed — Forgiving Petty Debts Across {realm}', 'Begin the reign in radiant popular devotion.', {
        cost: 50, axes: ['kind', 'generous', 'zealous'], effects: { piety: 18, stability: 14, unrest: -10, stress: -16 },
        opinion: 24, audioCue: 'coronation_fanfare', memoryTag: 'mercy',
        scar: {
          id: 'scar_anointed_truce',
          title: 'The Jubilee of the Anointed',
          summary: '{ruler} sealed the coronation with a realm-wide jubilee of mercy and peace.',
          tone: 'legend',
          inheritedNote: 'Bells still toll the Jubilee chime on the anniversary of {ruler}\'s crowning.'
        }
      })
    ], 'coronation_fanfare'
  ),

  // --------------------------------------------------------------------------
  // SAGA 31: THE PLAGUE GATES (CK2 Reaper's Due Seclusion Thriller!)
  // --------------------------------------------------------------------------
  scene(
    'nd_plague_gates_1', 'plague_gates', 1, 3, 'Pestilence & Survival', 'plague_seclusion', 'plague', 'councillor',
    'The Pale Carts at the Causeway',
    'Vinegar-soaked masks line the walls of {province} as black-flagged carts creak past the gates. Your physicians plead with you to drop the iron portcullis and seal the royal citadel for the winter—leaving the townsfolk outside.',
    [
      opt('seal_citadel', 'Drop the Iron Portcullis and Lock the Court Inside With Full Granaries', 'Save the bloodline—even if the city curses your closed stone walls.', {
        axes: ['cautious', 'paranoid', 'reserved'], effects: { health: -15, stability: -8, legitimacy: -6, stress: 12 },
        opinion: 10, audioCue: 'siege_drums', memoryTag: 'haunted',
        next: 'nd_plague_gates_2_locked'
      }),
      opt('open_infirmaries', 'Keep the Gates Open, Fund Quarantine Houses, and Walk the Streets With Physicians', 'Risk contagion to earn immortal love from your people.', {
        cost: 90, axes: ['brave', 'kind', 'generous'], effects: { legitimacy: 16, stability: 12, piety: 14, health: 8, stress: -10 },
        opinion: 24, audioCue: 'wax_seal', memoryTag: 'mercy',
        next: 'nd_plague_gates_2_open'
      }),
      opt('quarantine_cordon', 'Enforce Strict River Cordons and Burn Infected Cargo — Compensating Every Merchant', 'Cold, disciplined statecraft stops pestilence at the ford.', {
        cost: 75, axes: ['diligent', 'just', 'cautious'], effects: { stability: 8, legitimacy: 10, research: 10 },
        audioCue: 'war_horn', memoryTag: 'lawgiver',
        next: 'nd_plague_gates_2_open'
      })
    ], 'court_whisper'
  ),
  scene(
    'nd_plague_gates_2_locked', 'plague_gates', 2, 3, 'Pestilence & Survival', 'plague_seclusion', 'plague', 'councillor',
    'A Cough Behind the Tapestry',
    'Six weeks into seclusion after {priorChoice}, pantry shelves grow thin and nerves fray. At midnight, a dry, rattling cough echoes behind the arras—and someone has been stealing smoked venison from the royal larder.',
    [
      opt('share_royal_rations', 'Unlock Your Private Larder and Share Every Crust Equally With Servants and Lords', 'Break the creeping madness of seclusion with fellowship.', {
        axes: ['kind', 'generous', 'humble'], effects: { food: -40, stress: -22, legitimacy: 8 },
        opinion: 24, audioCue: 'parchment', memoryTag: 'mercy',
        next: 'nd_plague_gates_3'
      }),
      opt('cast_out_suspect', 'Thrust the Coughing Courtier Beyond the Postern Gate Into the Fog', 'Ruthless survival spares the royal blood—at a terrible moral toll.', {
        axes: ['cruel', 'paranoid', 'cautious'], effects: { health: -12, stress: 16, stability: -4 },
        opinion: -28, tyranny: 5, audioCue: 'stress_crack', memoryTag: 'haunted',
        next: 'nd_plague_gates_3'
      })
    ], 'stress_crack'
  ),
  scene(
    'nd_plague_gates_2_open', 'plague_gates', 2, 3, 'Pestilence & Survival', 'plague_seclusion', 'plague', 'councillor',
    'The Physician\'s Distillation',
    'In the smoky courtyard infirmary following {priorChoice}, a foreign apothecary tests a clean-water and herbal-steam regimen that halves deaths in the lower ward—while frightened mobs blame the strange alembics for the sickness.',
    [
      opt('shield_physicians', 'Station Royal Halberdiers Around the Infirmary and Print the Regimen Across {realm}', 'Defend medicine against superstition.', {
        axes: ['diligent', 'brave', 'cultured'], effects: { research: 22, stability: 10, legitimacy: 10 },
        audioCue: 'wax_seal', memoryTag: 'lawgiver',
        next: 'nd_plague_gates_3'
      }),
      opt('procession_and_herbs', 'Pair the Herbal Baths With Public Prayers So Both Skeptic and Believer Trust the Cure', 'Wise leadership bridges fear and science.', {
        axes: ['patient', 'zealous', 'kind'], effects: { piety: 14, stability: 12, research: 12, stress: -12 },
        audioCue: 'coronation_fanfare', memoryTag: 'mercy',
        next: 'nd_plague_gates_3'
      })
    ], 'parchment'
  ),
  scene(
    'nd_plague_gates_3', 'plague_gates', 3, 3, 'Pestilence & Survival', 'plague_seclusion', 'festival', 'councillor',
    'Spring Beyond the Plague-Cross',
    'April rain washes the chalk crosses from the doorways of {province}. The pale carts roll no more, and survivors gather below the castle balcony to remember how {ruler} faced the dark season.',
    [
      opt('monument_of_survivors', 'Raise a Fountain of Clean Water in the Square Engraved With the Fallen\'s Names', 'Turn grief into civic renewal.', {
        cost: 60, axes: ['kind', 'architect', 'generous'], effects: { legitimacy: 14, stability: 14, prestige: 12, stress: -18 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron',
        scar: {
          id: 'scar_plague_fountain',
          title: 'The Spring After the Pale Carts',
          summary: '{ruler} brought {realm} through the pestilence and raised the Great Fountain of Renewal.',
          tone: 'legend',
          inheritedNote: 'Townsfolk still drink from {ruler}\'s stone fountain every spring equinox.'
        }
      }),
      opt('seize_heirless_estates', 'Quietly Claim Every Heirless Plague Estate for the Royal Demesne', 'Cold fiscal pragmatism fills the war-chest from tragedy.', {
        axes: ['greedy', 'cynical', 'ambitious'], effects: { gold: 220, stability: -6 },
        tyranny: 4, audioCue: 'coin_clink', memoryTag: 'betrayal'
      })
    ], 'coronation_fanfare'
  ),

  // --------------------------------------------------------------------------
  // SAGA 32: THE MYSTIC'S ELIXIR (CK2 Immortality Quest — Grounded & Electric!)
  // --------------------------------------------------------------------------
  scene(
    'nd_mystic_elixir_1', 'mystic_elixir', 1, 3, 'Wonder & Obsession', 'mystic_elixir', 'scholar', 'councillor',
    'The Pilgrim of the Seven Herbs',
    'As grey threads appear at your temples, a silver-eyed traveler arrives from beyond the high passes carrying a stoppered vial of liquid amber. "I have brewed the Sovereign Draught for three kings, {ruler}," the mystic murmurs. "One refused and grew old; one drank in fear and broke; one lived to see three generations bow."',
    [
      opt('fund_expedition', 'Commission the Mystic\'s Laboratory and Send Riders for Rare Mountain Herbs', 'Chase the greatest legend any monarch ever dared pursue.', {
        cost: 90, axes: ['ambitious', 'brave', 'cultured'], effects: { research: 16, prestige: 10, stress: -8 },
        audioCue: 'court_whisper', memoryTag: 'patron',
        next: 'nd_mystic_elixir_2'
      }),
      opt('expose_charlatan', 'Have Your Royal Apothecary Test the Amber Vial Before the Whole Court', 'Uncover fraud or miracle with cold scrutiny.', {
        axes: ['cynical', 'diligent', 'cautious'], effects: { research: 14, legitimacy: 8 },
        audioCue: 'parchment', memoryTag: 'lawgiver',
        next: 'nd_mystic_elixir_2'
      }),
      opt('dismiss_vanity', 'Pour the Vial Onto the Hearth — "A Monarch Lives Through Laws, Not Potions"', 'Reject superstition with serene dignity.', {
        axes: ['humble', 'zealous', 'patient'], effects: { piety: 14, legitimacy: 12, stress: -16 },
        audioCue: 'wax_seal', memoryTag: 'lawgiver'
      })
    ], 'court_whisper'
  ),
  scene(
    'nd_mystic_elixir_2', 'mystic_elixir', 2, 3, 'Wonder & Obsession', 'mystic_elixir', 'scholar', 'councillor',
    'The Crucible of Midnight',
    'After {priorChoice}, sweet cardamom and acrid sulfur fill the high tower. The mystic holds out a steaming crystal cup—while {actor} begs you to test it first on a condemned highwayman.',
    [
      opt('drink_unflinching', 'Drink the Cup Yourself Without Blinking', 'Fortune favors the sovereign who refuses to flinch.', {
        axes: ['brave', 'proud', 'trusting'], effects: { prestige: 20, health: -18, stress: -18 },
        audioCue: 'coronation_fanfare', memoryTag: 'valor',
        next: 'nd_mystic_elixir_3'
      }),
      opt('test_alembic_notes', 'Refuse the Cup—Seize the Mystic\'s Botanical Formula for Your Royal Physicians', 'Extract real medical knowledge without risking royal poison.', {
        axes: ['cautious', 'diligent', 'deceitful'], effects: { research: 24, health: -10 },
        audioCue: 'parchment', memoryTag: 'cunning',
        next: 'nd_mystic_elixir_3'
      })
    ], 'court_whisper'
  ),
  scene(
    'nd_mystic_elixir_3', 'mystic_elixir', 3, 3, 'Wonder & Obsession', 'mystic_elixir', 'royal', 'councillor',
    'The Morning After the Crucible',
    'Dawn light spills across the tower flagstones. Whether by rare alpine tonic or iron will, your pulse beats like a twenty-year-old\'s—and the court stares in breathless awe as you stride down the steps two at a time.',
    [
      opt('found_royal_college', 'Endow the Royal College of Medicine With the Mystic\'s Tonic Formula', 'Turn a midnight marvel into an enduring triumph of health and learning.', {
        cost: 60, axes: ['generous', 'diligent', 'cultured'], effects: { research: 28, prestige: 18, legitimacy: 12, health: -15 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron',
        scar: {
          id: 'scar_amber_draught',
          title: 'The Legend of the Amber Draught',
          summary: '{ruler} drank the Pilgrim\'s Draught and founded the Royal College of Medicine.',
          tone: 'legend',
          inheritedNote: 'Foreign envoys still whisper that the bloodline of {ruler} ages half as swiftly as mortal kings.'
        }
      }),
      opt('guard_secret_alone', 'Lock the Formula Inside Your Personal Signet Chest and Send the Mystic Away Rich', 'Keep the awe—and the mystery—solely for the Crown.', {
        cost: 40, axes: ['paranoid', 'ambitious', 'proud'], effects: { prestige: 24, health: -20, stress: -14 },
        audioCue: 'court_whisper', memoryTag: 'cunning'
      })
    ], 'coronation_fanfare'
  ),

  // --------------------------------------------------------------------------
  // SAGA 33: THE WARHORSE CHANCELLOR (High-Stress Streamer Legend — Our Glitterhoof!)
  // --------------------------------------------------------------------------
  scene(
    'nd_warhorse_chancellor_1', 'warhorse_chancellor', 1, 3, 'Madness & Satire', 'shattered_throne', 'royal', 'councillor',
    'The Only Honest Councillor in {realm}',
    'After three sleepless weeks of bickering magnates and forged petitions, your patience snaps. You throw open the double doors of the Privy Council leading your great grey warhorse by a velvet bridle. "Behold!" you announce to a petrified room. "He has never stolen a ducat, never leaked a cipher, and never lied to my face. Place the Chancellor\'s chain around his neck!"',
    [
      opt('swear_in_steed', 'Have the Herald Solemnly Read the Patent of Office Over the Warhorse', 'Give every chronicler in Europe and Asia a story they will retell for five centuries.', {
        axes: ['arbitrary', 'wrathful', 'proud', 'gregarious'], effects: { stress: -42, prestige: 16, stability: -6, legitimacy: -4 },
        opinion: -16, audioCue: 'coronation_fanfare', memoryTag: 'haunted',
        next: 'nd_warhorse_chancellor_2'
      }),
      opt('turn_into_satire', 'Burst Out Laughing — "Now That I Have Your Attention, Pass the Reform Bill"', 'Weaponize calculated theater to shock a deadlocked council into obedience.', {
        axes: ['deceitful', 'cynical', 'brave'], effects: { stress: -28, legitimacy: 10, stability: 8 },
        opinion: 10, audioCue: 'wax_seal', memoryTag: 'cunning',
        next: 'nd_warhorse_chancellor_2'
      }),
      opt('step_back_quietly', 'Dismiss the Room, Rest Your Forehead on the Horse\'s Warm Neck, and Breathe', 'Admit the crown is heavy before exhaustion breaks you.', {
        axes: ['humble', 'patient', 'honest'], effects: { stress: -36, stability: 4 },
        opinion: 14, audioCue: 'parchment', memoryTag: 'mercy'
      })
    ], 'stress_crack'
  ),
  scene(
    'nd_warhorse_chancellor_2', 'warhorse_chancellor', 2, 3, 'Madness & Satire', 'shattered_throne', 'royal', 'councillor',
    'The Oats Tax & The Ambassadors',
    'Word of {priorChoice} races down every road. Foreign ambassadors from {foreignRealm} arrive struggling to keep straight faces, presenting a silver bucket of sugared oats to "Lord Chancellor Hoof"—while your terrified barons suddenly pay three years of back-taxes overnight.',
    [
      opt('double_down_brilliantly', 'Accept the Silver Bucket Gravely and Have the Steed Stamp the Tax Receipts With a Bronze Shoe', 'Madness—or the sharpest political theater of the century.', {
        axes: ['proud', 'arbitrary', 'gregarious'], effects: { gold: 180, prestige: 18, stress: -20 },
        audioCue: 'coin_clink', memoryTag: 'cunning',
        next: 'nd_warhorse_chancellor_3'
      }),
      opt('restore_dignity', 'Retire the Warhorse to a Lush Meadow With a Golden Stall and Reclaim Normal Rule', 'End the jest at its peak while the treasury is full.', {
        axes: ['just', 'humble', 'cautious'], effects: { gold: 90, legitimacy: 12, stability: 10, stress: -18 },
        opinion: 18, audioCue: 'wax_seal', memoryTag: 'lawgiver',
        next: 'nd_warhorse_chancellor_3'
      })
    ], 'coin_clink'
  ),
  scene(
    'nd_warhorse_chancellor_3', 'warhorse_chancellor', 3, 3, 'Madness & Satire', 'shattered_throne', 'festival', 'councillor',
    'Ballad of the Iron-Shod Chancellor',
    'Street minstrels across {realm} sing of the day a warhorse shamed the greediest council in history. Even {actor} admits the tax rolls have never been cleaner.',
    [
      opt('commission_statue', 'Cast a Small Bronze Horseshoe Above the Chancery Door as a Reminder to Future Ministers', 'Immortalize the wildest court legend of the age.', {
        cost: 35, axes: ['gregarious', 'proud', 'cynical'], effects: { prestige: 22, legitimacy: 8, stress: -22 },
        audioCue: 'coronation_fanfare', memoryTag: 'cunning',
        scar: {
          id: 'scar_warhorse_chancellor',
          title: 'The Warhorse Chancellor of {year}',
          summary: '{ruler} led a warhorse into the Privy Council to shame corrupt ministers—and collected every ducat owed.',
          tone: 'legend',
          inheritedNote: 'A bronze horseshoe still hangs over the chancery door to keep councillors honest.'
        }
      }),
      opt('ban_ballads', 'Quietly Buy Out the Minstrels and Bury the Episode in the Archives', 'Restore solemn majesty to the chronicle.', {
        cost: 40, axes: ['reserved', 'cautious', 'humble'], effects: { legitimacy: 12, stability: 8 },
        audioCue: 'parchment', memoryTag: 'lawgiver'
      })
    ], 'coronation_fanfare'
  ),

  // --------------------------------------------------------------------------
  // SAGA 34: THE FORBIDDEN CODEX (Siege Metallurgy & Heresy!)
  // --------------------------------------------------------------------------
  scene(
    'nd_forbidden_codex_1', 'forbidden_codex', 1, 3, 'Knowledge & Heresy', 'scholar_codex', 'scholar', 'bishop',
    'The Lead-Bound Manuscript',
    'Smugglers from a fallen library bring a lead-bound codex to your study: half its pages contain dazzling bronze-casting ratios for super-heavy bombards, and the other half question sacred cosmology. {actor} demands it be fed to the brazier immediately.',
    [
      opt('copy_in_secret', 'Lock the Codex in the Royal Arsenal and Set Your Engineers to Work by Candlelight', 'Take the cannons of tomorrow—and risk the temple\'s wrath.', {
        cost: 55, axes: ['cynical', 'diligent', 'ambitious'], effects: { research: 28, morale: 8 },
        opinion: -22, audioCue: 'parchment', memoryTag: 'cunning',
        next: 'nd_forbidden_codex_2'
      }),
      opt('burn_heresy', 'Burn the Cosmology Leaves Publicly—While Quietly Keeping the Foundry Diagrams', 'Satisfy the zealots without surrendering the realm\'s edge.', {
        axes: ['deceitful', 'cautious', 'patient'], effects: { research: 16, piety: 10, stability: 6 },
        opinion: 12, audioCue: 'wax_seal', memoryTag: 'cunning',
        next: 'nd_forbidden_codex_2'
      }),
      opt('burn_entirely', 'Commit the Entire Codex to the Flames Before the Temple Steps', 'No bronze tube is worth splitting the soul of {realm}.', {
        axes: ['zealous', 'honest', 'traditionalist'], effects: { piety: 22, legitimacy: 10, stability: 8 },
        opinion: 26, audioCue: 'coronation_fanfare', memoryTag: 'lawgiver'
      })
    ], 'parchment'
  ),
  scene(
    'nd_forbidden_codex_2', 'forbidden_codex', 2, 3, 'Knowledge & Heresy', 'scholar_codex', 'siege', 'warlord',
    'Thunder in the Quarry',
    'Following {priorChoice}, your foundry masters haul a gleaming twelve-foot bombard onto the quarry ridge. One spark touches the vent—and the roar shatters slate roofs half a mile away, pulverizing a granite wall.',
    [
      opt('cast_royal_battery', 'Fund a Full Battery of Twin-Cast Bombards for the Army', 'No fortress wall in the region will stand long before {realm}.', {
        cost: 95, axes: ['ambitious', 'brave', 'diligent'], effects: { morale: 14, prestige: 18, research: 16 },
        opinion: 22, audioCue: 'siege_drums', memoryTag: 'valor',
        next: 'nd_forbidden_codex_3'
      }),
      opt('sell_older_culverins', 'Keep the Master Blueprint Secret and Sell Older Cannon Designs to Neutral Merchants', 'Turn technical supremacy into a river of gold.', {
        axes: ['greedy', 'cautious'], effects: { gold: 185, trade: 12, research: 10 },
        audioCue: 'coin_clink', memoryTag: 'patron',
        next: 'nd_forbidden_codex_3'
      })
    ], 'siege_drums'
  ),
  scene(
    'nd_forbidden_codex_3', 'forbidden_codex', 3, 3, 'Knowledge & Heresy', 'scholar_codex', 'siege', 'warlord',
    'The Voice of Bronze',
    'Envoys from {foreignRealm} stare pale-faced as your new royal bombard rolls through the capital avenue garlanded with oak leaves.',
    [
      opt('name_great_cannon', 'Engrave the Dynasty\'s Motto Along the Barrel — "The Final Argument of Kings"', 'Forge a terrifying martial legend.', {
        axes: ['proud', 'brave', 'iron'], effects: { prestige: 22, morale: 12, legitimacy: 8 },
        audioCue: 'siege_drums', memoryTag: 'valor',
        scar: {
          id: 'scar_final_argument',
          title: 'The Great Bombard of {year}',
          summary: '{ruler} unlocked the Forbidden Codex and cast the thunder-cannon that shook rival citadels.',
          tone: 'legend',
          inheritedNote: 'Enemy garrisons still tremble when the bronze siege-train of {realm} nears the walls.'
        }
      }),
      opt('charter_royal_academy', 'Open the Foundry to Peaceful Clockmakers and Bell-Casters as Well', 'Marry martial science with civic splendor.', {
        axes: ['cultured', 'diligent', 'generous'], effects: { research: 24, stability: 10, trade: 10 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron'
      })
    ], 'siege_drums'
  ),

  // --------------------------------------------------------------------------
  // SAGA 35: VOYAGE OF THE SPICE ARMADA (Transcontinental Trade & Exploration!)
  // --------------------------------------------------------------------------
  scene(
    'nd_spice_armada_1', 'spice_armada', 1, 3, 'Voyage & Fortune', 'trade_voyage', 'harbor', 'magnate',
    'Sails for the Cinnamon Horizon',
    'Navigators unroll sea-charts stained with indigo and salt. {actor} proposes outfitting three swift vessels laden with {realm}\'s finest metalwork to sail beyond the charted straits—promising tenfold returns in cloves, silk, and foreign wonder.',
    [
      opt('sponsor_royal_fleet', 'Underwrite All Three Ships Under the Royal Banner and Send {actor} as Envoy', 'Bet big on the open ocean.', {
        cost: 110, axes: ['ambitious', 'brave', 'generous'], effects: { trade: 14, prestige: 12 },
        opinion: 24, audioCue: 'war_horn', memoryTag: 'patron',
        next: 'nd_spice_armada_2'
      }),
      opt('joint_stock_charter', 'Sell Shares to {realm}\'s Merchant Guilds to Split Risk and Profit', 'Sound finance builds empires across the waves.', {
        cost: 55, axes: ['cautious', 'diligent', 'just'], effects: { trade: 16, stability: 6 },
        opinion: 14, audioCue: 'coin_clink', memoryTag: 'lawgiver',
        next: 'nd_spice_armada_2'
      }),
      opt('decline_voyage', 'Keep Ships on Coastal Patrol — Gold Spent on Dreams Sinks Easily', 'Guard home waters instead of chasing sea-tales.', {
        axes: ['cautious', 'reserved', 'traditionalist'], effects: { stability: 6, gold: 40 },
        opinion: -10, audioCue: 'parchment'
      }),
      opt('pressgang_merchants', 'Requisition Private Merchant Hulks by Decree and Claim Every Spice Chest for the Crown', 'Launch the armada without paying a single royal coin.', {
        axes: ['greedy', 'arbitrary', 'cruel'], effects: { gold: 90, trade: 10, stability: -6 },
        opinion: -26, tyranny: 5, audioCue: 'siege_drums', memoryTag: 'iron',
        next: 'nd_spice_armada_2'
      })
    ], 'war_horn'
  ),
  scene(
    'nd_spice_armada_2', 'spice_armada', 2, 3, 'Voyage & Fortune', 'trade_voyage', 'harbor', 'magnate',
    'Monsoon & Corsair Sail',
    'Ten months after {priorChoice}, a battered caravel limps into harbor ahead of the fleet bearing desperate news: corsairs have trapped {actor}\'s treasure hulls in a coral strait, demanding half the cargo—or a royal relief squadron.',
    [
      opt('dispatch_war_galleys', 'Dispatch War-Galleys Immediately to Smash the Corsair Blockade', 'Teach pirates what happens when they touch {realm}\'s flag.', {
        cost: 65, axes: ['brave', 'proud', 'wrathful'], effects: { prestige: 18, morale: 10 },
        opinion: 26, audioCue: 'siege_drums', memoryTag: 'valor',
        next: 'nd_spice_armada_3'
      }),
      opt('authorize_ransom_letter', 'Send a Sealed Credit Note to Buy Safe Passage and Map the Corsair Coves for Later', 'Save every sailor and ship first; collect the grudge later.', {
        cost: 45, axes: ['cautious', 'deceitful', 'patient'], effects: { trade: 12, stability: 4 },
        opinion: 12, audioCue: 'coin_clink', memoryTag: 'cunning',
        next: 'nd_spice_armada_3'
      })
    ], 'war_horn'
  ),
  scene(
    'nd_spice_armada_3', 'spice_armada', 3, 3, 'Voyage & Fortune', 'trade_voyage', 'harbor', 'magnate',
    'Return of the Spice Fleet',
    'Bells peal along the quays as salt-bleached hulls drop anchor fragrant with pepper, nutmeg, porcelain, and exotic songbirds. Crowds pack the docks cheering {ruler}\'s name.',
    [
      opt('open_grand_exchange', 'Establish a Permanent Royal Spice Exchange and Reward Every Surviving Sailor', 'Crown {realm} as an oceanic power.', {
        axes: ['generous', 'just', 'ambitious'], effects: { gold: 280, trade: 26, prestige: 22, legitimacy: 10 },
        opinion: 30, bond: 'sworn_ally', audioCue: 'coin_clink', memoryTag: 'patron',
        scar: {
          id: 'scar_spice_armada',
          title: 'The Great Spice Armada of {year}',
          summary: '{ruler} sent {actor} across uncharted waters and brought home a legendary fleet of cinnamon and silk.',
          tone: 'legend',
          inheritedNote: 'Navigators of {realm} still hang brass astrolabes blessed in memory of the {year} Armada.'
        }
      }),
      opt('royal_monopoly_coffers', 'Claim Three-Quarters of the Hold Straight Into the Crown Treasury', 'Seize the mountain of silver while the harbor is full.', {
        axes: ['greedy', 'proud'], effects: { gold: 380, trade: 10, prestige: 12 },
        opinion: -16, audioCue: 'coin_clink', memoryTag: 'iron'
      })
    ], 'coronation_fanfare'
  ),

  // --------------------------------------------------------------------------
  // SAGA 36: FORGE OF AN IMMORTAL BLOODLINE (CK2 Holy Fury Bloodline Forging!)
  // --------------------------------------------------------------------------
  scene(
    'nd_bloodline_1', 'immortal_bloodline', 1, 3, 'Dynastic Legend', 'bloodline_forge', 'royal', 'councillor',
    'What Will Survive the Dust?',
    'Standing upon the high terrace overlooking {realm} in {year}, {actor} asks a question few dare speak aloud: "Many sovereigns wear gold, {ruler}, yet only a handful carve a bloodline whose very name makes armies rally a hundred years after their tomb is sealed. What pillar shall carry your dynasty into eternity?"',
    [
      opt('path_conqueror', 'The Blood of the Lion — Forge a Martial Tradition of Unyielding Victory', 'Let heirs inherit a name that makes border foes hesitate.', {
        cost: 80, axes: ['brave', 'proud', 'wrathful', 'ambitious'], effects: { prestige: 20, morale: 12 },
        audioCue: 'war_horn', memoryTag: 'valor',
        next: 'nd_bloodline_2'
      }),
      opt('path_lawgiver', 'The Blood of the Scales — Codify the Great Code of {realm}', 'Bind judges, guilds, and provinces in enduring order.', {
        cost: 80, axes: ['just', 'diligent', 'patient'], effects: { legitimacy: 16, stability: 12, research: 14 },
        audioCue: 'wax_seal', memoryTag: 'lawgiver',
        next: 'nd_bloodline_2'
      }),
      opt('path_architect', 'The Blood of the Builders — Raise Grand Bridges, Canals, and Stone Colleges', 'Leave monuments that outlast every sword.', {
        cost: 100, axes: ['architect', 'generous', 'cultured'], effects: { prestige: 18, trade: 16, stability: 10 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron',
        next: 'nd_bloodline_2'
      })
    ], 'coronation_fanfare'
  ),
  scene(
    'nd_bloodline_2', 'immortal_bloodline', 2, 3, 'Dynastic Legend', 'bloodline_forge', 'festival', 'councillor',
    'The Critics of Ambition',
    'As work accelerates following {priorChoice}, jealous magnates led by {rival} mock the project as vainglory while foreign chroniclers watch closely to see whether {realm} can finish what it began.',
    [
      opt('lead_by_example', 'Work Beside Masons, Judges, and Soldiers Yourself Until the Task Shines', 'Silence mockery with undeniable excellence.', {
        axes: ['diligent', 'humble', 'brave'], effects: { prestige: 16, legitimacy: 12, stress: 8 },
        opinion: 20, rivalOpinion: -12, audioCue: 'parchment', memoryTag: 'valor',
        next: 'nd_bloodline_3'
      }),
      opt('invite_rival_patronage', 'Carve {rivalHouse}\'s Crest Beside Yours on the Outer Arch to Win Their Gold and Silence', 'Turn a skeptic into a co-signatory of your legend.', {
        axes: ['deceitful', 'gregarious', 'patient'], effects: { gold: 90, stability: 10, prestige: 10 },
        rivalOpinion: 24, audioCue: 'wax_seal', memoryTag: 'cunning',
        next: 'nd_bloodline_3'
      })
    ], 'parchment'
  ),
  scene(
    'nd_bloodline_3', 'immortal_bloodline', 3, 3, 'Dynastic Legend', 'bloodline_forge', 'royal', 'councillor',
    'The Bloodline Sealed in Stone',
    'Bells ring from border to border as {heir} lays the final keystone beside your hand. Chroniclers across the known world inscribe a new legendary bloodline into the annals of {year}.',
    [
      opt('seal_immortal_bloodline', 'Proclaim the Eternal Bloodline of {ruler} — Honored by Crown, Sword, and Hearth', 'Carve a permanent Dynasty Legend inherited by every future ruler.', {
        axes: ['proud', 'just', 'brave', 'ambitious'], effects: { prestige: 35, legitimacy: 18, stability: 14, morale: 12, stress: -24 },
        opinion: 25, audioCue: 'coronation_fanfare', memoryTag: 'valor',
        scar: {
          id: 'scar_forged_bloodline',
          title: 'The Immortal Bloodline of {ruler}',
          summary: '{ruler} forged an enduring dynastic bloodline in {year}, celebrated across every province of {realm}.',
          tone: 'legend',
          inheritedNote: 'Every descendant of {ruler} carries the aura of the {year} Bloodline into court and battle.'
        },
        echo: { delay: 14, title: 'Pilgrims of the Dynasty', text: 'Scholars and knights travel from afar to serve the renowned bloodline of {ruler}.', kind: 'patron', effects: { prestige: 20, legitimacy: 8 } }
      }),
      opt('humble_keystone', 'Dedicate the Keystone Not to Your Own Name, but to the Common People of {realm}', 'Quiet nobility earns deeper love than gilded statues.', {
        axes: ['humble', 'kind', 'just'], effects: { legitimacy: 22, stability: 18, piety: 14, stress: -26 },
        opinion: 20, audioCue: 'wax_seal', memoryTag: 'mercy',
        scar: {
          id: 'scar_peoples_bloodline',
          title: 'The Covenant of the Humble Crown',
          summary: '{ruler} dedicated the dynasty\'s greatest monument of {year} to the common folk of {realm}.',
          tone: 'legend',
          inheritedNote: 'Villagers still swear loyal oaths upon the stone dedication of {ruler}.'
        }
      })
    ], 'coronation_fanfare'
  ),

  // --------------------------------------------------------------------------
  // SAGA 37: THE BOY-PREACHER'S MARCH (Peasant Zealotry Crusade!)
  // --------------------------------------------------------------------------
  scene(
    'nd_boy_preacher_1', 'boy_preacher', 1, 3, 'Faith & Crowd', 'religious_schism', 'faith', 'bishop',
    'Ten Thousand Bare Feet',
    'A fourteen-year-old shepherd wearing sackcloth has gathered ten thousand weeping peasants along the highway of {province}, proclaiming a miraculous march against {foreignRealm}. {actor} warns the crowd will either spark a holy triumph or devour the harvest.',
    [
      opt('channel_march', 'Supply the March With Bread and Officers — Turning Raw Zeal Into Border Auxiliaries', 'Harness lightning rather than standing in its path.', {
        cost: 65, axes: ['zealous', 'brave', 'ambitious'], effects: { morale: 14, piety: 14, prestige: 12 },
        audioCue: 'war_horn', memoryTag: 'valor',
        next: 'nd_boy_preacher_2'
      }),
      opt('invite_boy_court', 'Invite the Boy-Preacher to Speak Inside the Cathedral and Gently Disperse the Crowds Home', 'Honor sincere faith while saving the autumn harvest.', {
        axes: ['kind', 'patient', 'just'], effects: { piety: 12, stability: 12, food: 45 },
        opinion: 16, audioCue: 'coronation_fanfare', memoryTag: 'mercy',
        next: 'nd_boy_preacher_2'
      }),
      opt('scatter_cavalry', 'Send Light Cavalry to Scatter the Encampment Before Fanatics Burn Tax-Houses', 'Keep order on the king\'s roads at any cost.', {
        axes: ['cautious', 'cruel', 'cynical'], effects: { stability: 6, unrest: 6, piety: -12 },
        tyranny: 4, audioCue: 'siege_drums', memoryTag: 'iron',
        next: 'nd_boy_preacher_2'
      })
    ], 'war_horn'
  ),
  scene(
    'nd_boy_preacher_2', 'boy_preacher', 2, 3, 'Faith & Crowd', 'religious_schism', 'faith', 'bishop',
    'The Miracle Question',
    'After {priorChoice}, the boy falls into a fevered trance on the chapel steps—and shouts out the hidden sin of a powerful magnate right in front of the crowd.',
    [
      opt('investigate_sin', 'Open an Honest Inquiry Into the Accused Lord\'s Extortions', 'Prove royal justice listens even to a barefoot child.', {
        axes: ['just', 'honest', 'humble'], effects: { legitimacy: 14, stability: 8, piety: 10 },
        audioCue: 'wax_seal', memoryTag: 'lawgiver',
        next: 'nd_boy_preacher_3'
      }),
      opt('quietly_silence_boy', 'Escort the Exhausted Youth Into a Quiet Monastery With Fine Food and Guards', 'Protect the court\'s stability without spilling innocent blood.', {
        axes: ['cautious', 'deceitful', 'patient'], effects: { stability: 10, securityMonths: 10 },
        audioCue: 'court_whisper', memoryTag: 'cunning',
        next: 'nd_boy_preacher_3'
      })
    ], 'court_whisper'
  ),
  scene(
    'nd_boy_preacher_3', 'boy_preacher', 3, 3, 'Faith & Crowd', 'religious_schism', 'festival', 'bishop',
    'The Shepherd\'s Legacy',
    'The highway lies peaceful once more, dotted with small wayside shrines carved by those who walked in {year}.',
    [
      opt('charter_wayside_hospices', 'Turn the Wayside Shrines Into Pilgrim Hospices Under Royal Protection', 'End the episode in lasting grace.', {
        cost: 40, axes: ['kind', 'zealous', 'generous'], effects: { piety: 18, stability: 12, legitimacy: 10, stress: -14 },
        audioCue: 'coronation_fanfare', memoryTag: 'mercy',
        scar: {
          id: 'scar_shepherd_march',
          title: 'The March of the Barefoot Shepherd',
          summary: '{ruler} guided the ten-thousand-strong peasant movement of {year} into peaceful royal hospices.',
          tone: 'legend',
          inheritedNote: 'Travelers across {province} still bless {ruler}\'s name at the wayside hospices.'
        }
      }),
      opt('dismantle_shrines', 'Quietly Clear the Roadside Shrines and Station Royal Bailiffs Along the Highway', 'Leave no gathering point for future fanatics.', {
        axes: ['cautious', 'cynical', 'iron'], effects: { securityMonths: 14, stability: 8 },
        audioCue: 'wax_seal', memoryTag: 'iron'
      })
    ], 'coronation_fanfare'
  ),

  // --------------------------------------------------------------------------
  // SAGA 38: THE TWIN HEIRS' MIDWIFE (Secret Birthright Shock!)
  // --------------------------------------------------------------------------
  scene(
    'nd_twin_midwife_1', 'twin_heirs_secret', 1, 3, 'Blood & Secrets', 'has_heir', 'intrigue', 'heir',
    'The Dying Midwife\'s Confession',
    'Summoned to a candlelit attic, an elderly royal midwife clasps your hand with trembling fingers. "Before I meet eternity, {ruler}, know that {rival} paid me forty gold pieces to hide a birth-register page regarding {heir}\'s precedence. Only one copy survives—sewn inside my pillow."',
    [
      opt('burn_secret_page', 'Drop the Page Into the Candle Flame — "{heir} Is My Chosen Heir, and No Paper Changes That"', 'Destroy blackmail forever—and carry the secret alone.', {
        axes: ['deceitful', 'proud', 'cautious'], effects: { legitimacy: 8, stability: 8, stress: 10 },
        opinion: 20, audioCue: 'court_whisper', memoryTag: 'cunning',
        next: 'nd_twin_midwife_2'
      }),
      opt('confront_rival_openly', 'Take the Sealed Register Straight Into the Throne Room and Expose {rival}\'s Bribe', 'Drag treachery into daylight before it can rot the succession.', {
        axes: ['honest', 'brave', 'just'], effects: { legitimacy: 14, prestige: 10 },
        rivalOpinion: -38, hook: true, audioCue: 'wax_seal', memoryTag: 'lawgiver',
        next: 'nd_twin_midwife_2'
      })
    ], 'court_whisper'
  ),
  scene(
    'nd_twin_midwife_2', 'twin_heirs_secret', 2, 3, 'Blood & Secrets', 'has_heir', 'royal', 'heir',
    'Whispers in the Gallery',
    'Following {priorChoice}, {heir} finds you alone in the portrait gallery, voice steady beyond their years: "If my right to the throne rests on a scrap of parchment, I do not want it. Let me earn {realm}\'s trust by my own deeds."',
    [
      opt('grant_province_command', 'Entrust {heir} With Governance of {province} to Prove Their Worth Publicly', 'Forging a proven heir ends every rumor forever.', {
        axes: ['just', 'trusting', 'brave'], effects: { legitimacy: 12, stability: 10, stress: -14 },
        opinion: 26, bond: 'sworn_ally', audioCue: 'coronation_fanfare', memoryTag: 'lawgiver',
        next: 'nd_twin_midwife_3'
      }),
      opt('keep_heir_close', 'Keep {heir} Beside You in the Chancery Learning Every Cipher and Ledger', 'Shield and sharpen your successor under your own eye.', {
        axes: ['cautious', 'diligent', 'patient'], effects: { research: 12, securityMonths: 12, stress: -8 },
        opinion: 16, audioCue: 'parchment', memoryTag: 'cunning',
        next: 'nd_twin_midwife_3'
      })
    ], 'parchment'
  ),
  scene(
    'nd_twin_midwife_3', 'twin_heirs_secret', 3, 3, 'Blood & Secrets', 'has_heir', 'royal', 'heir',
    'The Unquestioned Crown',
    'Before the assembled Estates, {heir} presents a flawless accounting of justice and coin. Not even {rivalHouse} dares murmur a syllable against the succession.',
    [
      opt('bestow_signet_ring', 'Place Your Ancestral Signet Upon {heir}\'s Finger Before the Realm', 'Close the secret forever in radiant dynastic unity.', {
        axes: ['proud', 'kind', 'just'], effects: { legitimacy: 16, prestige: 14, stability: 12, stress: -18 },
        opinion: 28, audioCue: 'coronation_fanfare', memoryTag: 'lawgiver',
        scar: {
          id: 'scar_unquestioned_heir',
          title: 'The Signet of Unbroken Blood',
          summary: '{ruler} defeated {rival}\'s birthright intrigue and publicly vested {heir} with the royal signet.',
          tone: 'legend',
          inheritedNote: 'The succession of {year} is cited whenever a rival tries to whisper against the dynasty.'
        }
      }),
      opt('keep_rival_hostage', 'Confirm {heir} Quietly — and Demand {rivalHouse}\'s Eldest Ward as Surety of Good Faith', 'Trust oaths, but hold iron leverage beside them.', {
        axes: ['cautious', 'paranoid', 'deceitful'], effects: { securityMonths: 18, legitimacy: 10 },
        rivalOpinion: -20, hook: true, audioCue: 'court_whisper', memoryTag: 'cunning'
      })
    ], 'coronation_fanfare'
  ),

  // --------------------------------------------------------------------------
  // SAGA 39: THE SIEGE-BREAKER'S RANSOM (Captured Enemy Prince!)
  // --------------------------------------------------------------------------
  scene(
    'nd_siege_ransom_1', 'siege_ransom', 1, 3, 'War & Intrigue', 'war', 'siege', 'warlord',
    'The Prisoner in the Silk Tent',
    'Your outriders drag a mud-spattered nobleman from {foreignRealm} into your command tent—the nephew of their marshal. Removing his dented gauntlets, the captive smiles coldly: "My uncle hates me and will not pay a copper. Give me sanctuary and a manor in {realm}, and I will hand you the water-gate key to their strongest fortress."',
    [
      opt('accept_turncoat_key', 'Swear Safe-Conduct and Use the Water-Gate Plan at Dawn', 'Win the siege with cunning instead of ten thousand dead.', {
        axes: ['deceitful', 'cautious', 'ambitious'], effects: { morale: 12, prestige: 12, stability: 4 },
        audioCue: 'court_whisper', memoryTag: 'cunning',
        next: 'nd_siege_ransom_2'
      }),
      opt('demand_honest_ransom', 'Refuse Treachery — Hold Him Honorably for a Fair Noble Ransom', 'Fight by the laws of chivalry and fill the war-chest cleanly.', {
        axes: ['honest', 'just', 'brave'], effects: { gold: 165, prestige: 14, legitimacy: 8 },
        opinion: 16, audioCue: 'coin_clink', memoryTag: 'valor',
        next: 'nd_siege_ransom_2'
      }),
      opt('storm_walls_now', 'Reject Both Bargains — Sound the Siege Horns and Take the Walls by Storm', 'Victory owes nothing to traitors.', {
        axes: ['brave', 'wrathful', 'proud'], effects: { morale: 14, prestige: 18 },
        opinion: 22, devotion: 8, audioCue: 'siege_drums', memoryTag: 'valor',
        next: 'nd_siege_ransom_2'
      })
    ], 'siege_drums'
  ),
  scene(
    'nd_siege_ransom_2', 'siege_ransom', 2, 3, 'War & Intrigue', 'war', 'battle', 'warlord',
    'Smoke Over the Ramparts',
    'After {priorChoice}, dawn breaks over battered walls. {warlord} reports the enemy garrison wavering, yet their civic magistrates emerge under a white banner begging to spare the granaries and shrines.',
    [
      opt('spare_city_quarter', 'Guarantee Strict Discipline — No Looting, Hang Any Marauder, Spare the Shrines', 'Conquer hearts alongside ramparts.', {
        axes: ['just', 'kind', 'diligent'], effects: { legitimacy: 14, stability: 10, piety: 12, morale: 6 },
        audioCue: 'coronation_fanfare', memoryTag: 'mercy',
        next: 'nd_siege_ransom_3'
      }),
      opt('grant_three_days_spoil', 'Allow Your Veterans Customary Plunder of the Enemy Arsenal and Treasury', 'Pay your bloodied regiments in captured silver.', {
        axes: ['cruel', 'greedy', 'wrathful'], effects: { gold: 210, morale: 12, stability: -6 },
        tyranny: 5, devotion: 10, audioCue: 'coin_clink', memoryTag: 'iron',
        next: 'nd_siege_ransom_3'
      })
    ], 'siege_drums'
  ),
  scene(
    'nd_siege_ransom_3', 'siege_ransom', 3, 3, 'War & Intrigue', 'war', 'battle', 'warlord',
    'The Keys on the Drumhead',
    'Iron fortress keys clatter onto a scarred war-drum as {warlord} salutes beneath snapping standards.',
    [
      opt('honor_fallen_soldiers', 'Inscribe the Names of Fallen Common Soldiers Alongside Nobles on the Victory Pillar', 'Earn fierce devotion from every regiment in {realm}.', {
        axes: ['humble', 'brave', 'just'], effects: { morale: 16, prestige: 18, legitimacy: 12, stress: -14 },
        opinion: 26, bond: 'sworn_ally', audioCue: 'war_horn', memoryTag: 'valor',
        scar: {
          id: 'scar_drumhead_keys',
          title: 'The Keys on the War-Drum',
          summary: '{ruler} and {warlord} broke {foreignRealm}\'s ramparts and honored common soldiers beside lords.',
          tone: 'legend',
          inheritedNote: 'Veterans still tap their shields three times whenever the royal standard rides past.'
        }
      }),
      opt('melt_keys_coinage', 'Melt the Captured Fortress Gates Into Commemorative Silver Victory Medals', 'Fund the next campaign with tangible symbols of conquest.', {
        axes: ['proud', 'greedy', 'ambitious'], effects: { gold: 145, prestige: 18, morale: 8 },
        audioCue: 'coin_clink', memoryTag: 'iron'
      })
    ], 'war_horn'
  ),

  // --------------------------------------------------------------------------
  // SAGA 40: THE BLOOD-BROTHER'S ULTIMATUM (Sworn Ally Loyalty Test!)
  // --------------------------------------------------------------------------
  scene(
    'nd_blood_brother_1', 'blood_brother_ultimatum', 1, 3, 'Oaths & Friendship', 'any', 'riders', 'ally',
    'Mud on the Throne Steps',
    'Breathless and splattered with border clay, your closest ally {actor} bursts past the ushers and drops to one knee. "Border riders from {foreignRealm} just burned my cousin\'s village and carried off the herds! Remember our oath, {ruler}—ride with me tonight, or tell me our bond was only fair-weather words!"',
    [
      opt('ride_for_ally', 'Buckle Your Sword-Belt Without Hesitation — "Sound the Trumpets, We Ride Before Dusk"', 'Prove that a sovereign\'s friendship is forged in steel.', {
        axes: ['brave', 'honest', 'kind'], effects: { prestige: 16, morale: 12, stability: -4, stress: -14 },
        opinion: 35, bond: 'sworn_ally', audioCue: 'war_horn', memoryTag: 'valor',
        next: 'nd_blood_brother_2'
      }),
      opt('diplomatic_ultimatum', 'Send an Iron-Sealed Demand for Triple Restitution Within Ten Days', 'Stand behind your friend without blundering into an unprepared war.', {
        axes: ['just', 'patient', 'cautious'], effects: { legitimacy: 12, prestige: 10 },
        opinion: 16, audioCue: 'wax_seal', memoryTag: 'lawgiver',
        next: 'nd_blood_brother_2'
      }),
      opt('refuse_personal_feud', 'Refuse Coldly — "I Will Not Bleed {realm} for {actorHouse}\'s Private Cattle"', 'Put cold reason of state above every human bond.', {
        axes: ['cautious', 'cynical', 'cruel'], effects: { stability: 8, stress: 14 },
        opinion: -36, bond: 'blood_nemesis', audioCue: 'stress_crack', memoryTag: 'betrayal',
        next: 'nd_blood_brother_2'
      })
    ], 'war_horn'
  ),
  scene(
    'nd_blood_brother_2', 'blood_brother_ultimatum', 2, 3, 'Oaths & Friendship', 'any', 'diplomacy', 'ally',
    'Smoke Along the Border Stone',
    'At the ancient boundary-stone following {priorChoice}, envoys from {foreignRealm} drive back two hundred head of cattle and a chest of blood-silver—asking whether {realm} seeks peace or escalation.',
    [
      opt('accept_blood_silver', 'Hand the Restitution Directly to the Burned Village and Sign a Border Truce', 'Honor restored, peasants made whole, and peace secured.', {
        axes: ['just', 'kind', 'honest'], effects: { legitimacy: 14, stability: 12, food: 50, stress: -12 },
        opinion: 24, audioCue: 'coin_clink', memoryTag: 'mercy',
        next: 'nd_blood_brother_3'
      }),
      opt('keep_border_watchtower', 'Claim the Disputed Ridge and Erect a Permanent Stone Watchtower', 'Turn a border insult into permanent strategic territory.', {
        cost: 55, axes: ['ambitious', 'brave', 'cautious'], effects: { prestige: 16, morale: 10, securityMonths: 14 },
        opinion: 18, audioCue: 'siege_drums', memoryTag: 'iron',
        next: 'nd_blood_brother_3'
      })
    ], 'wax_seal'
  ),
  scene(
    'nd_blood_brother_3', 'blood_brother_ultimatum', 3, 3, 'Oaths & Friendship', 'any', 'festival', 'ally',
    'Two Cups by the Campfire',
    'Under cold stars beside the boundary stone, {actor} pours dark wine into two tin cups. What passed between you this season will echo for the rest of your reign.',
    [
      opt('swear_blood_oath', 'Clasp Wrists and Swear Never to Let Shadow Come Between Your Houses', 'Seal an unbreakable brotherhood at the heart of {realm}.', {
        axes: ['honest', 'kind', 'brave'], effects: { legitimacy: 12, morale: 10, stress: -22 },
        opinion: 30, bond: 'sworn_ally', audioCue: 'coronation_fanfare', memoryTag: 'mercy',
        scar: {
          id: 'scar_border_oath',
          title: 'The Twin Cups of the Border Stone',
          summary: '{ruler} stood fast beside {actor} at the boundary stone, forging a brotherhood sung across {realm}.',
          tone: 'legend',
          inheritedNote: 'The houses of {ruler} and {actor} still exchange twin silver cups upon every coronation.'
        }
      }),
      opt('formal_charter_only', 'Raise Your Cup Politely, Yet Remind {actor} That Sovereign Law Always Comes First', 'Keep warm partnership without surrendering royal independence.', {
        axes: ['just', 'cautious', 'patient'], effects: { legitimacy: 14, stability: 10 },
        opinion: 12, audioCue: 'wax_seal', memoryTag: 'lawgiver'
      })
    ], 'coronation_fanfare'
  )
];

// ============================================================================
// PART II: 52 SYSTEMIC & REGIONAL REACTIVE DILEMMAS (REGIONAL SOUL + LIVE TRIGGERS)
// ============================================================================

export const EXPANSION_REACTIVE_SCENES = [
  // --- INDIA REGIONAL DRAMAS (4) ---
  oneShot('nd_reg_india_elephants', 'Regional Splendor', 'region_india', 'festival', 'bishop',
    'The Temple Elephant Procession',
    'Silk-caparisoned royal elephants trumpet along the granite boulevard of {realm} as garlanded priests await your offering before the great Mahanavami festival.',
    [
      opt('lead_golden_howdah', 'Ride in the Gilded Howdah and Shower Silver Coins Across the Crowds', 'Project radiant dharmic majesty across every province.', {
        cost: 70, axes: ['generous', 'proud', 'gregarious'], effects: { prestige: 20, legitimacy: 12, stability: 10, stress: -14 },
        opinion: 20, audioCue: 'coronation_fanfare', memoryTag: 'patron'
      }),
      opt('inspect_war_elephants', 'Turn the Festival Into a Live War-Elephant Drill for Visiting Envoys', 'Let every neighbor measure the thunder of your vanguard.', {
        axes: ['brave', 'ambitious', 'diligent'], effects: { morale: 14, prestige: 16 },
        audioCue: 'war_horn', memoryTag: 'valor'
      })
    ], 'coronation_fanfare'
  ),
  oneShot('nd_reg_india_tanks', 'Statecraft & Monsoon', 'region_india', 'harvest', 'councillor',
    'The Monsoon Tank Engineers',
    'Before the southwest clouds gather over {province}, master sluice-builders ask for corvée funds to dredge the great stone irrigation reservoir—promising double rice harvests.',
    [
      opt('build_stone_sluice', 'Fund the Great Stone Sluice and Name It After Your Dynasty', 'Turn monsoon waters into eternal prosperity.', {
        cost: 80, axes: ['architect', 'diligent', 'generous'], effects: { food: 120, stability: 12, legitimacy: 10, trade: 10 },
        audioCue: 'wax_seal', memoryTag: 'patron',
        scar: { id: 'scar_monsoon_tank', title: 'The Great Reservoir of {province}', summary: '{ruler} built the stone monsoon sluices that fed {province} through every drought.', tone: 'legend', inheritedNote: 'Farmers still lay marigolds along {ruler}\'s stone embankments.' }
      }),
      opt('tax_water_rights', 'Fund Half the Work and Auction Irrigation Tolls to {actorHouse}', 'Split the cost while keeping treasury coffers heavy.', {
        cost: 30, axes: ['greedy', 'cautious'], effects: { gold: 95, food: 45 },
        opinion: 14, audioCue: 'coin_clink', memoryTag: 'cunning'
      })
    ], 'parchment'
  ),
  oneShot('nd_reg_india_diamonds', 'Wealth & Trade', 'region_india', 'market', 'creditor',
    'The Golconda Diamond Merchants',
    'Turbaned lapidaries lay three uncut river-diamonds upon black velvet before your throne—stones capable of buying a mercenary company or dazzling every envoy from Cairo to Malacca.',
    [
      opt('set_in_crown', 'Set the Largest Stone Into the Royal Diadem of {realm}', 'Unmatched splendor elevates your court above all rivals.', {
        cost: 90, axes: ['proud', 'cultured', 'ambitious'], effects: { prestige: 26, legitimacy: 12, stress: -10 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron'
      }),
      opt('trade_for_warhorses', 'Trade the Diamonds to Maritime Horse-Dealers for Purebred Cavalry Chargers', 'Convert glittering stone into lethal horsemen.', {
        axes: ['brave', 'diligent', 'cautious'], effects: { morale: 14, trade: 14, prestige: 10 },
        audioCue: 'war_horn', memoryTag: 'valor'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_reg_india_bhakti', 'Soul & Song', 'region_india', 'faith', 'ally',
    'The Wandering Poet at the Gate',
    'A beloved vernacular poet-saint sits barefoot outside the palace steps singing devotional verses that draw weaver, soldier, and princess alike—though orthodox scholars frown at the plain tongue.',
    [
      opt('patronize_poet', 'Invite the Poet Into the Courtyard and Commission Copies in Every Provincial Tongue', 'Unite high court and humble hearth in shared devotion.', {
        cost: 35, axes: ['humble', 'cultured', 'kind'], effects: { piety: 16, stability: 12, stress: -18 },
        audioCue: 'coronation_fanfare', memoryTag: 'mercy'
      }),
      opt('debate_scholars', 'Host a Grand Philosophical Debate Between Poet and Temple Pandits', 'Sharpen the realm\'s intellect through peaceful contest.', {
        axes: ['diligent', 'just', 'patient'], effects: { research: 18, legitimacy: 10 },
        audioCue: 'parchment', memoryTag: 'lawgiver'
      })
    ], 'parchment'
  ),

  // --- EUROPE REGIONAL DRAMAS (4) ---
  oneShot('nd_reg_eur_joust', 'Chivalry & Honor', 'region_europe', 'festival', 'warlord',
    'The Grand Joust of the Swan',
    'Pavilion pennants snap across the tilt-yard as knights from six duchies gather in {province}. {warlord} grins beneath a plumed helm, daring you to enter the lists incognito in plain black armor.',
    [
      opt('ride_incognito', 'Lower Your Visor and Break Three Lances Against the Finest Champions', 'Earn roaring admiration from commoner and baron alike.', {
        axes: ['brave', 'proud', 'gregarious'], effects: { prestige: 22, morale: 12, stress: -16 },
        opinion: 22, audioCue: 'duel_clash', memoryTag: 'valor'
      }),
      opt('preside_royal_box', 'Preside From the Scarlet Gallery and Award a Jeweled Collar to the Victor', 'Display regal dignity and diplomatic poise.', {
        cost: 55, axes: ['cultured', 'generous', 'patient'], effects: { legitimacy: 12, stability: 8, prestige: 12 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron'
      })
    ], 'duel_clash'
  ),
  oneShot('nd_reg_eur_hanse', 'Maritime Trade', 'region_europe', 'harbor', 'creditor',
    'The Merchant Cog Seizure',
    'Three fat northern cogs laden with wool, salted herring, and Baltic timber ride at anchor after dodging royal harbor tariffs. Their guildmasters threaten a trade embargo if seized.',
    [
      opt('enforce_customs', 'Board the Cogs With Harbor Watch and Collect Double Customs Duty', 'No foreign league defies the king\'s river.', {
        axes: ['just', 'brave', 'proud'], effects: { gold: 145, legitimacy: 10, trade: -4 },
        audioCue: 'coin_clink', memoryTag: 'iron'
      }),
      opt('charter_staple_port', 'Offer Reduced Tolls If the League Makes {realm} Its Permanent Staple Port', 'Trade a small concession for decades of booming customs.', {
        axes: ['diligent', 'patient', 'generous'], effects: { trade: 22, gold: 65, stability: 6 },
        opinion: 18, audioCue: 'wax_seal', memoryTag: 'patron'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_reg_eur_bell', 'Faith & Craft', 'region_europe', 'faith', 'bishop',
    'The Great Cathedral Bell',
    'Master bell-founders prepare to pour six tons of molten bronze for {realm}\'s cathedral belfry. {actor} asks whether the crown will toss silver coins into the furnace for a sweeter tone.',
    [
      opt('cast_silver_bell', 'Cast a Purse of Pure Silver Into the Molten Bronze Before the Weeping Crowd', 'Every noon chime will proclaim your dynasty\'s grace.', {
        cost: 60, axes: ['zealous', 'generous', 'architect'], effects: { piety: 18, legitimacy: 12, stability: 10, stress: -12 },
        opinion: 22, audioCue: 'coronation_fanfare', memoryTag: 'patron'
      }),
      opt('cast_cannons_instead', 'Divert Half the Bronze to the Royal Artillery Yard — "Guns Guard Bells"', 'Hard necessity outweighs sweet chimes.', {
        axes: ['cynical', 'diligent', 'cautious'], effects: { morale: 12, prestige: 8, piety: -6 },
        opinion: -14, audioCue: 'siege_drums', memoryTag: 'iron'
      })
    ], 'coronation_fanfare'
  ),
  oneShot('nd_reg_eur_troubadour', 'Court & Satire', 'region_europe', 'diplomacy', 'rival',
    'The Troubadour\'s Razor Verse',
    'A sharp-tongued court poet sings a hilarious veiled ballad mocking {rival}\'s pomposity—and half the gallery glances sideways to see whether you laugh or frown.',
    [
      opt('reward_wit', 'Toss the Troubadour a Gold Ring and Laugh Openly', 'Wit keeps proud barons humble.', {
        cost: 20, axes: ['gregarious', 'cynical', 'proud'], effects: { prestige: 12, stress: -18 },
        rivalOpinion: -20, audioCue: 'coin_clink', memoryTag: 'cunning'
      }),
      opt('forbid_mockery', 'Raise One Hand for Silence — "We Do Not Humiliate Lords of Our Own Realm"', 'Protect court harmony and win quiet gratitude.', {
        axes: ['just', 'kind', 'patient'], effects: { stability: 10, legitimacy: 8 },
        rivalOpinion: 22, audioCue: 'parchment', memoryTag: 'mercy'
      })
    ], 'parchment'
  ),

  // --- ISLAMIC WORLD REGIONAL DRAMAS (4) ---
  oneShot('nd_reg_isl_caravanserai', 'Silk & Road', 'region_islamic', 'market', 'creditor',
    'The Stone Caravanserai Chain',
    'Camel trains carrying Damask steel and Persian silk suffer desert raiders along the road to {province}. Master builders propose fortified stone caravanserais spaced a single day\'s march apart.',
    [
      opt('fund_caravanserais', 'Endow Free Water, Stables, and Watchtowers Along the Entire Caravan Route', 'Make {realm} the beating heart of overland commerce.', {
        cost: 85, axes: ['architect', 'generous', 'diligent'], effects: { trade: 24, gold: 80, stability: 10, prestige: 14 },
        opinion: 22, audioCue: 'coin_clink', memoryTag: 'patron',
        scar: { id: 'scar_caravanserai', title: 'The White Caravanserais of {ruler}', summary: '{ruler} lined the caravan roads with fortified inns of free water and iron safety.', tone: 'legend', inheritedNote: 'Caravan-masters still invoke {ruler}\'s name at dusk gates.' }
      }),
      opt('sell_escort_monopoly', 'Auction Armed Caravan Escort Patents to Loyal Cavalry Commanders', 'Protect trade while keeping soldiers paid.', {
        axes: ['cautious', 'greedy'], effects: { gold: 120, morale: 8, trade: 10 },
        audioCue: 'war_horn', memoryTag: 'iron'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_reg_isl_stipend', 'Guard & Steel', 'region_islamic', 'battle', 'warlord',
    'The Overturned Cauldrons',
    'Elite household guardsmen in the capital barracks overturn their brass soup cauldrons—the traditional signal of protest—demanding an accession donative before the spring campaign.',
    [
      opt('pay_donative_drill', 'Pay the Silver Donative Personally and Lead Their Next Archery Drill', 'Turn muttering veterans into fanatical loyalists.', {
        cost: 85, axes: ['generous', 'brave', 'just'], effects: { morale: 16, stability: 10, prestige: 10 },
        opinion: 26, devotion: 12, audioCue: 'coin_clink', memoryTag: 'valor'
      }),
      opt('arrest_ringleaders', 'Surround the Barracks With Provincial Cavalry and Cashier the Ringleaders', 'Remind the elite corps who holds the imperial sword.', {
        axes: ['wrathful', 'iron', 'brave'], effects: { legitimacy: 12, morale: -4, securityMonths: 14 },
        opinion: -24, tyranny: 5, audioCue: 'siege_drums', memoryTag: 'iron'
      })
    ], 'siege_drums'
  ),
  oneShot('nd_reg_isl_astrolabe', 'Stars & Wisdom', 'region_islamic', 'scholar', 'councillor',
    'Observatory of the Brass Astrolabe',
    'Astronomers from Samarkand and Cairo offer to erect a grand marble quadrant in {realm} to correct navigation tables and calendar tables across the realm.',
    [
      opt('build_observatory', 'Endow the Great Observatory and Open Its Library to Scholars of Every Tongue', 'Make {realm} the beacon of science and wonder.', {
        cost: 75, axes: ['cultured', 'diligent', 'generous'], effects: { research: 30, prestige: 20, legitimacy: 10 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron'
      }),
      opt('commission_sea_charts', 'Focus Their Craft Strictly on Practical Siege Geometry and Naval Charts', 'Put genius straight to work for state power.', {
        cost: 45, axes: ['cautious', 'ambitious', 'diligent'], effects: { research: 18, trade: 14, morale: 8 },
        audioCue: 'parchment', memoryTag: 'lawgiver'
      })
    ], 'parchment'
  ),
  oneShot('nd_reg_isl_qadi', 'Law & Conscience', 'region_islamic', 'dispatch', 'bishop',
    'The Judge\'s Unpopular Verdict',
    'A fearless chief judge rules against your own cousin {rival} in a land dispute brought by a widowed orchard-keeper. {rivalHouse} demands you overturn the verdict immediately.',
    [
      opt('uphold_judge', 'Kiss the Judge\'s Charter and Enforce the Ruling Against Your Own Kin', 'Echo across the bazaars that no noble stands above sacred law.', {
        axes: ['just', 'honest', 'humble'], effects: { legitimacy: 18, piety: 14, stability: 12, stress: -12 },
        opinion: 28, rivalOpinion: -26, audioCue: 'wax_seal', memoryTag: 'lawgiver'
      }),
      opt('quiet_compensation', 'Pay the Widow Triple Value From Your Private Purse While Sparing {rival}\'s Face', 'Smooth justice with discreet royal gold.', {
        cost: 55, axes: ['patient', 'kind', 'cautious'], effects: { stability: 10, legitimacy: 6 },
        rivalOpinion: 16, audioCue: 'coin_clink', memoryTag: 'mercy'
      })
    ], 'wax_seal'
  ),

  // --- EAST ASIA REGIONAL DRAMAS (4) ---
  oneShot('nd_reg_ea_censor', 'Mandate & Rectitude', 'region_east_asia', 'dispatch', 'councillor',
    'The Censor\'s Red-Ink Memorial',
    'Kneeling ramrod-straight upon the marble steps, an imperial censor submits a blistering red-ink scroll accusing palace favourites—and your own court banquets—of exhausting the provinces.',
    [
      opt('praise_censor', 'Step Down From the Dais, Raise the Censor Up, and Trim Palace Luxury by Half', 'Prove that Heaven\'s Mandate welcomes fearless truth.', {
        axes: ['humble', 'just', 'honest', 'temperate'], effects: { legitimacy: 18, stability: 12, gold: 80, stress: -14 },
        opinion: 26, audioCue: 'wax_seal', memoryTag: 'lawgiver'
      }),
      opt('banish_censor', 'Transfer the Over-Zealous Censor to a Snowy Frontier Garrison', 'Teach busybodies the difference between counsel and insolence.', {
        axes: ['proud', 'wrathful', 'arbitrary'], effects: { prestige: 8, stability: -6 },
        opinion: -24, tyranny: 4, audioCue: 'court_whisper', memoryTag: 'iron'
      })
    ], 'parchment'
  ),
  oneShot('nd_reg_ea_canal', 'Water & Grain', 'region_east_asia', 'harvest', 'magnate',
    'The Grand Canal Lockkeepers',
    'Silt chokes the timber locks carrying tribute grain north. Barges sit bumper-to-bumper for ten miles while lockkeepers demand honest silver wages instead of paper tallies.',
    [
      opt('pay_silver_locks', 'Pay Pure Silver and Rebuild the Gates in Cut Granite', 'Unclog the lifeblood of the empire for a century.', {
        cost: 85, axes: ['diligent', 'architect', 'just'], effects: { food: 130, trade: 18, stability: 12 },
        audioCue: 'coin_clink', memoryTag: 'patron'
      }),
      opt('military_corvee', 'March Garrison Regiments to Dredge the Silt Under Drumbeat', 'Clear the canal before frost with martial discipline.', {
        axes: ['cautious', 'iron', 'wrathful'], effects: { food: 80, morale: -4, stability: 4 },
        audioCue: 'siege_drums', memoryTag: 'iron'
      })
    ], 'siege_drums'
  ),
  oneShot('nd_reg_ea_teahouse', 'Art & Strategy', 'region_east_asia', 'scholar', 'ally',
    'The Tea-House Strategist',
    'Over steaming green tea and a wooden board of black and white stones, a reclusive scholar from {province} reveals an astonishing flank-supply weakness along {foreignRealm}\'s frontier.',
    [
      opt('appoint_advisor', 'Recruit the Strategist Into Your Privy Council With Honors', 'Genius hides in quiet pavilions for rulers with eyes to see.', {
        cost: 45, axes: ['cultured', 'patient', 'diligent'], effects: { research: 22, morale: 10, prestige: 10 },
        opinion: 20, audioCue: 'parchment', memoryTag: 'cunning'
      }),
      opt('buy_treatise', 'Reward the Scholar With Silk and Keep the Military Treatise Strictly Secret', 'Turn quiet wisdom into a sudden battlefield advantage.', {
        cost: 30, axes: ['cautious', 'deceitful'], effects: { morale: 12, securityMonths: 10 },
        audioCue: 'court_whisper', memoryTag: 'cunning'
      })
    ], 'parchment'
  ),
  oneShot('nd_reg_ea_firelance', 'Blackpowder & Thunder', 'region_east_asia', 'siege', 'warlord',
    'The Fire-Lance Rocket Demonstration',
    'Artificers wheel wooden carts bristling with bamboo rocket-tubes onto the drill field. When lit, a hundred whistling fire-arrows streak across the river, frightening enemy horses a mile off.',
    [
      opt('mass_produce_rockets', 'Commission Royal Fire-Arrow Batteries for Every Frontier Army', 'Rain thunder upon charging cavalry.', {
        cost: 80, axes: ['ambitious', 'brave', 'diligent'], effects: { morale: 16, research: 16, prestige: 14 },
        opinion: 22, audioCue: 'siege_drums', memoryTag: 'valor'
      }),
      opt('fireworks_festival', 'Use the Rockets First to Dazzle Foreign Envoys at a Midnight River Banquet', 'Win diplomatic awe without firing a shot in anger.', {
        cost: 45, axes: ['gregarious', 'cultured', 'proud'], effects: { prestige: 22, stability: 10, stress: -14 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron'
      })
    ], 'siege_drums'
  ),

  // --- STEPPE REGIONAL DRAMAS (4) ---
  oneShot('nd_reg_stp_kurultai', 'Steppe & Saddle', 'region_steppe', 'riders', 'warlord',
    'The Kurultai Archery Trial',
    'At the great seasonal assembly of felt tents, three rival clan chieftains challenge you to hit a brass goblet at full gallop before they swear their summer horse-levies.',
    [
      opt('gallop_and_loose', 'Vault Into the Saddle Bareback and Split the Goblet at Full Speed', 'A rider-sovereign commands the steppe by deed, not parchment.', {
        axes: ['brave', 'proud', 'gregarious'], effects: { prestige: 24, morale: 16, legitimacy: 12, stress: -14 },
        opinion: 28, audioCue: 'war_horn', memoryTag: 'valor'
      }),
      opt('feast_and_gifts', 'Gift Purebred Stallions and Damask Robes to Every Clan Chief', 'Generosity binds proud riders tighter than boasts.', {
        cost: 70, axes: ['generous', 'patient', 'diplomatic'], effects: { stability: 12, morale: 10, legitimacy: 10 },
        opinion: 22, audioCue: 'coronation_fanfare', memoryTag: 'patron'
      })
    ], 'war_horn'
  ),
  oneShot('nd_reg_stp_silk', 'Caravan & Toll', 'region_steppe', 'market', 'creditor',
    'The Silk Caravan\'s Safe-Conduct',
    'A vast caravan of three hundred Bactrian camels arrives at the river crossing offering gilded tribute tablets in exchange for your iron seal of safe-conduct across the grassland.',
    [
      opt('honor_paiza', 'Issue the Golden Tablet of Safe-Conduct and Hang Any Bandit Who Touches Them', 'Build legendary wealth as guardian of the Silk Road.', {
        axes: ['just', 'honest', 'diligent'], effects: { gold: 135, trade: 24, legitimacy: 10 },
        audioCue: 'coin_clink', memoryTag: 'lawgiver'
      }),
      opt('heavy_tribute_toll', 'Double the Transit Toll in Silver and Silk Bolts', 'Extract maximum tribute while the pass is yours.', {
        axes: ['greedy', 'proud', 'wrathful'], effects: { gold: 220, trade: -6 },
        audioCue: 'coin_clink', memoryTag: 'iron'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_reg_stp_pasture', 'Clans & Winter', 'region_steppe', 'harvest', 'magnate',
    'The Winter Pasture Blood-Feud',
    'Early blizzards push two proud clans into the same sheltered river valley. Lances are already lowered as elders ride to your yurt demanding judgement.',
    [
      opt('divide_valley_fairly', 'Draw the Boundary With Your Own Spear and Share Reserve Hay Between Both Clans', 'Prevent civil war before snow turns crimson.', {
        axes: ['just', 'kind', 'patient'], effects: { stability: 14, legitimacy: 12, food: -25 },
        opinion: 22, audioCue: 'wax_seal', memoryTag: 'lawgiver'
      }),
      opt('wrestling_champion', 'Settle the Valley by One Bloodless Champion Wrestling Match Before the Campfire', 'Honor steppe custom and turn fury into roaring cheer.', {
        axes: ['brave', 'gregarious', 'traditionalist'], effects: { morale: 12, stability: 10, stress: -12 },
        audioCue: 'war_horn', memoryTag: 'valor'
      })
    ], 'war_horn'
  ),
  oneShot('nd_reg_stp_wolfbanner', 'Oath & Legend', 'region_steppe', 'battle', 'ally',
    'The Nine-Yak-Tail Standard',
    'Before a great ride, veteran horsemen bring forth the ancient horsetail war-banner stained by ten victories, asking you to pour mare\'s milk over the spearhead.',
    [
      opt('bless_war_banner', 'Pour the Offering Beneath the Open Sky and Swear Never to Abandon a Wounded Rider', 'Electrify every tumen beneath your command.', {
        axes: ['brave', 'honest', 'zealous'], effects: { morale: 18, prestige: 16, stress: -12 },
        opinion: 26, devotion: 10, audioCue: 'war_horn', memoryTag: 'valor'
      }),
      opt('renew_supply_horses', 'Praise Tradition — Then Inspect Every Spare Remount and Arrow Quiver Before Dawn', 'Logistics wins the steppe alongside spirit.', {
        axes: ['diligent', 'cautious', 'patient'], effects: { morale: 10, gold: 55, stability: 8 },
        audioCue: 'parchment', memoryTag: 'lawgiver'
      })
    ], 'war_horn'
  ),

  // --- AFRICA REGIONAL DRAMAS (4) ---
  oneShot('nd_reg_afr_gold_salt', 'Gold & Caravan', 'region_africa', 'market', 'creditor',
    'The Trans-Saharan Gold & Salt Convoy',
    'White salt slabs from the northern dunes meet river-washed gold dust in the buzzing markets of {province}. Caravan masters offer a royal contract to fix the exchange weight.',
    [
      opt('fair_royal_weights', 'Establish Stamped Brass Crown Weights Guaranteeing Honest Exchange', 'Turn {realm} into the most trusted gold market on earth.', {
        axes: ['just', 'honest', 'diligent'], effects: { gold: 150, trade: 26, legitimacy: 12 },
        opinion: 22, audioCue: 'coin_clink', memoryTag: 'lawgiver'
      }),
      opt('royal_nugget_monopoly', 'Reserve Every Raw Gold Nugget for the Crown While Merchants Trade Gold Dust', 'Fill the treasury with legendary royal reserves.', {
        axes: ['ambitious', 'greedy', 'proud'], effects: { gold: 245, prestige: 16, trade: 10 },
        audioCue: 'coin_clink', memoryTag: 'patron'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_reg_afr_griot', 'Memory & Song', 'region_africa', 'festival', 'ally',
    'The Master Griot\'s Living Chronicle',
    'Accompanied by the cascading strings of a kora, the realm\'s master griot sings your ancestors\' deeds before the court—and pauses to ask what verse shall be sung of {ruler}\'s reign.',
    [
      opt('sing_of_justice', 'Ask the Griot to Sing of Open Granaries and Honest Courts — And Live Up to Every Line', 'Bind yourself publicly to noble remembrance.', {
        axes: ['just', 'humble', 'kind'], effects: { legitimacy: 16, stability: 12, stress: -16 },
        audioCue: 'coronation_fanfare', memoryTag: 'lawgiver'
      }),
      opt('sing_of_conquest', 'Gift the Griot a Golden Bracelet to Sing of Unbroken Borders and Iron Will', 'Spread awe of {realm} along every trade path.', {
        cost: 40, axes: ['proud', 'brave', 'ambitious'], effects: { prestige: 22, morale: 10 },
        audioCue: 'war_horn', memoryTag: 'valor'
      })
    ], 'coronation_fanfare'
  ),
  oneShot('nd_reg_afr_manuscripts', 'Wisdom & Ink', 'region_africa', 'scholar', 'councillor',
    'The Ink & Parchment Caravan',
    'Book-merchants unpack leather satchels bursting with illuminated treatises on law, astronomy, and poetry—costing more by weight than gold, yet prized across the whole world.',
    [
      opt('endow_great_library', 'Purchase the Entire Collection and Endow Free Stipends for Copying Scholars', 'Turn {realm} into an unforgettable citadel of learning.', {
        cost: 80, axes: ['cultured', 'generous', 'diligent'], effects: { research: 30, prestige: 20, piety: 12 },
        audioCue: 'parchment', memoryTag: 'patron'
      }),
      opt('select_law_texts', 'Purchase Only the Legal and Fiscal Treatises to Sharpen Royal Administration', 'Practical governance over lavish display.', {
        cost: 35, axes: ['cautious', 'diligent', 'just'], effects: { research: 14, legitimacy: 10, gold: 45 },
        audioCue: 'wax_seal', memoryTag: 'lawgiver'
      })
    ], 'parchment'
  ),
  oneShot('nd_reg_afr_bronze', 'Craft & Majesty', 'region_africa', 'royal', 'magnate',
    'The Master Bronze-Casters',
    'Royal brass-smiths unveil gleaming lost-wax plaques depicting your court\'s triumphs, ready to line the pillars of the palace audience hall.',
    [
      opt('commission_gallery', 'Commission a Complete Pillar Gallery Honoring Loyal Houses and Craftsmen', 'Immortalize the dynasty in gleaming bronze.', {
        cost: 65, axes: ['architect', 'proud', 'cultured'], effects: { prestige: 22, legitimacy: 12, stability: 8 },
        opinion: 20, audioCue: 'coronation_fanfare', memoryTag: 'patron'
      }),
      opt('export_royal_bronzes', 'Gift Select Bronze Plaques to Foreign Courts to Open Lucrative Trade Routes', 'Turn sublime art into diplomatic gold.', {
        axes: ['generous', 'ambitious', 'gregarious'], effects: { trade: 18, gold: 85, prestige: 12 },
        audioCue: 'coin_clink', memoryTag: 'patron'
      })
    ], 'coronation_fanfare'
  ),

  // --- AMERICAS REGIONAL DRAMAS (4) ---
  oneShot('nd_reg_amr_chinampa', 'Water & Harvest', 'region_americas', 'harvest', 'councillor',
    'The Floating Garden Dikes',
    'Engineers inspect the willow-anchored lake gardens feeding {realm}\'s capital. Raising a new stone dike will shield the harvest from brackish floodwater and yield seven crops a year.',
    [
      opt('raise_great_dike', 'Mobilize Master Masons to Raise the Great Causeway Dike', 'Secure eternal abundance for the valley.', {
        cost: 80, axes: ['architect', 'diligent', 'generous'], effects: { food: 140, stability: 14, legitimacy: 12 },
        audioCue: 'wax_seal', memoryTag: 'patron'
      }),
      opt('expand_floating_plots', 'Grant New Floating Plots Directly to Veteran Soldiers\' Families', 'Bind food security and martial loyalty together.', {
        cost: 40, axes: ['just', 'brave', 'kind'], effects: { food: 85, morale: 12, stability: 8 },
        audioCue: 'coronation_fanfare', memoryTag: 'valor'
      })
    ], 'parchment'
  ),
  oneShot('nd_reg_amr_obsidian', 'Valor & Trial', 'region_americas', 'battle', 'warlord',
    'The Obsidian-Blade Champion Trial',
    'Feathered warrior orders assemble in the sunlit plaza as {warlord} presents a captured border champion demanding a ritual test of arms before the great stairs.',
    [
      opt('honor_warrior_duel', 'Preside Over a Fair Single-Combat Trial and Award Eagle Plumes to Courage', 'Fire the martial pride of every warrior society.', {
        axes: ['brave', 'proud', 'traditionalist'], effects: { morale: 16, prestige: 20, stress: -10 },
        opinion: 24, devotion: 10, audioCue: 'duel_clash', memoryTag: 'valor'
      }),
      opt('recruit_captive', 'Offer the Fearless Captive an Oath of Adoption Into Your Royal Guard', 'Turn an enemy\'s bravest sword into your shield.', {
        axes: ['kind', 'cunning', 'ambitious'], effects: { morale: 10, securityMonths: 14, legitimacy: 8 },
        audioCue: 'war_horn', memoryTag: 'mercy'
      })
    ], 'duel_clash'
  ),
  oneShot('nd_reg_amr_pochteca', 'Trade & Eyes', 'region_americas', 'intrigue', 'ally',
    'The Long-Distance Merchant Spies',
    'Disguised feather-and-cacao merchants return from {foreignRealm}\'s markets carrying both rare turquoise and accurate sketches of their rival garrison counts.',
    [
      opt('reward_merchant_network', 'Grant the Merchant Guild Tax Exemptions in Exchange for Permanent Intelligence', 'Weave trade and espionage into one seamless web.', {
        cost: 45, axes: ['deceitful', 'cautious', 'diligent'], effects: { trade: 18, securityMonths: 16, research: 10 },
        audioCue: 'court_whisper', memoryTag: 'cunning'
      }),
      opt('open_diplomatic_gifts', 'Send Cacao and Jade Gifts Back to {foreignRealm} to Show You Know Their Strength—and Fear Nothing', 'Subtle intimidation wrapped in royal courtesy.', {
        cost: 35, axes: ['proud', 'cultured', 'brave'], effects: { prestige: 18, trade: 12 },
        audioCue: 'wax_seal', memoryTag: 'patron'
      })
    ], 'court_whisper'
  ),
  oneShot('nd_reg_amr_solar', 'Heavens & Calendar', 'region_americas', 'faith', 'bishop',
    'Alignment of the Solar Temple',
    'Priests climb the limestone pyramid as the equinox sun splits the twin shrines cleanly—a rare omen interpreted by thousands waiting in the plaza below.',
    [
      opt('proclaim_golden_cycle', 'Proclaim a New Cycle of Abundance and Distribute Royal Maize Stores', 'Bind cosmic awe directly to your dynasty\'s legitimacy.', {
        cost: 50, axes: ['zealous', 'generous', 'proud'], effects: { piety: 18, legitimacy: 16, stability: 12, stress: -14 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron'
      }),
      opt('inscribe_calendar_stone', 'Commission Astronomer-Priests to Carve Corrected Solar Tables for Future Generations', 'Marry reverence with precision.', {
        cost: 35, axes: ['diligent', 'cultured', 'patient'], effects: { research: 20, legitimacy: 10, piety: 10 },
        audioCue: 'parchment', memoryTag: 'lawgiver'
      })
    ], 'coronation_fanfare'
  ),

  // --- 24 SHARP SYSTEMIC & STREAMER-MOMENT REACTIVE DILEMMAS ---
  oneShot('nd_sys_winter_famine', 'Famine & Mercy', 'famine_winter', 'harvest', 'councillor',
    'The Frozen Granary Locks',
    'Bitter frost cracks the river barges of {province}. Starving families hammer at the royal storehouse while grain-speculators offer you gold to look away as bread triples in price.',
    [
      opt('open_royal_granaries', 'Break the Seals on the Royal Granaries and Fix Honest Bread Prices by Decree', 'Save lives and earn fierce devotion from the commons.', {
        cost: 75, axes: ['kind', 'just', 'generous'], effects: { stability: 14, legitimacy: 14, unrest: -12, stress: -14 },
        audioCue: 'wax_seal', memoryTag: 'mercy',
        scar: { id: 'scar_open_granaries', title: 'The Winter of Open Granaries', summary: '{ruler} broke the royal seals to feed starving {province} during the hard frost.', tone: 'legend', inheritedNote: 'Bakers still set aside a loaf for the poor on the anniversary of the frost.' }
      }),
      opt('seize_hoarders', 'Raid the Speculators\' Cellars at Dawn and Distribute Their Hoard Free', 'Punish greed and feed the realm without draining the treasury.', {
        axes: ['wrathful', 'just', 'brave'], effects: { food: 90, stability: 10, prestige: 10 },
        opinion: -18, audioCue: 'siege_drums', memoryTag: 'iron'
      }),
      opt('sell_reserve_high', 'Quietly Sell Surplus Royal Grain at Peak Price to Fill the War-Chest', 'Cruel coin—bought at the cost of hollow eyes.', {
        axes: ['greedy', 'cruel', 'cynical'], effects: { gold: 210, stability: -12, unrest: 10 },
        tyranny: 6, audioCue: 'coin_clink', memoryTag: 'betrayal'
      })
    ], 'stress_crack'
  ),
  oneShot('nd_sys_coalition_encircle', 'Coalition & Nerve', 'coalition_encirclement', 'diplomacy', 'councillor',
    'The Ring of Banners',
    'Couriers lay four crimson wax seals side by side on your war map: envoys from {foreignRealm} are knitting a grand coalition against {realm}, calling your dynasty a menace to the balance of realms.',
    [
      opt('bribe_weakest_link', 'Slip Gold and Trade Concessions to the Coalition\'s Most Reluctant Partner Tonight', 'Shatter an alliance before its horns can sound.', {
        cost: 100, axes: ['deceitful', 'cautious', 'patient'], effects: { stability: 8, prestige: 10, securityMonths: 14 },
        audioCue: 'coin_clink', memoryTag: 'cunning'
      }),
      opt('defiant_manifesto', 'Issue a Ringing Royal Manifesto — "Let Them Come, Our Walls Are Iron"', 'Electrify every soldier and citizen in {realm}.', {
        axes: ['brave', 'proud', 'wrathful'], effects: { morale: 16, prestige: 20, legitimacy: 10 },
        audioCue: 'war_horn', memoryTag: 'valor'
      })
    ], 'war_horn'
  ),
  oneShot('nd_sys_ruined_patron_quick', 'Credit & Siege', 'ruined_patron_claimant', 'market', 'siege_loser',
    'The Scorched Promissory Note',
    'Outside the rebuilt gate, {actor} holds a charred royal bond up to the rain: "Half my guild backed {rival} out of sheer terror that the Crown would default after the siege. Give us one visible sign of faith today."',
    [
      opt('stamp_gold_guarantee', 'Stamp the Charred Paper With Your Personal Gold Signet on the Spot', 'Restore market confidence in a heartbeat.', {
        cost: 65, axes: ['honest', 'just', 'brave'], effects: { trade: 16, legitimacy: 10, stability: 8 },
        opinion: 24, audioCue: 'wax_seal', memoryTag: 'patron'
      }),
      opt('arrest_disloyal_guild', 'Seize the Rebel Guildmasters\' Warehouses for Funding {rival}', 'Answer financial treason with iron.', {
        axes: ['wrathful', 'cruel', 'iron'], effects: { gold: 150, stability: -6 },
        opinion: -28, tyranny: 5, audioCue: 'siege_drums', memoryTag: 'iron'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_sys_duel_challenge', 'Honor & Steel', 'commander_duel', 'battle', 'warlord',
    'Challenge Across the Campfire',
    'Two hot-blooded captains draw steel over who carried the breach first in {province}. {warlord} steps between them, looking to you for a decisive ruling.',
    [
      opt('award_twin_medals', 'Pin Twin Silver Clasps to Both Men\'s Cloaks — "Courage Needs No Jealousy"', 'Turn rivalry into unstoppable esprit de corps.', {
        cost: 30, axes: ['just', 'generous', 'gregarious'], effects: { morale: 14, prestige: 10, stress: -10 },
        opinion: 20, audioCue: 'coronation_fanfare', memoryTag: 'mercy'
      }),
      opt('wooden_swords_bout', 'Hand Them Blunted Ashwood Swords and Let Them Settle It Before the Cheering Camp', 'Channel martial fire without losing a single officer.', {
        axes: ['brave', 'patient', 'gregarious'], effects: { morale: 12, stability: 6, stress: -12 },
        opinion: 16, audioCue: 'duel_clash', memoryTag: 'valor'
      })
    ], 'duel_clash'
  ),
  oneShot('nd_sys_creditor_dinner', 'Debt & Pride', 'creditor_showdown', 'market', 'creditor',
    'The Financier\'s Silver Salt-Cellar',
    'At a state dinner, {creditor} pointedly places an empty silver salt-cellar before your seat—a biting court insult implying the royal treasury cannot even afford seasoning.',
    [
      opt('fill_with_gold_ring', 'Drop Your Own Rubied Signet Ring Into the Cellar With a Cold Smile', 'Outclass arrogance without raising your voice.', {
        cost: 50, axes: ['proud', 'generous', 'brave'], effects: { prestige: 22, legitimacy: 10, stress: -10 },
        opinion: 14, audioCue: 'coin_clink', memoryTag: 'patron'
      }),
      opt('laugh_and_audit', 'Smile Warmly — Then Order a Full Royal Customs Audit of {creditor}\'s Ships at Dawn', 'Never get angry when you can get even.', {
        axes: ['deceitful', 'patient', 'cynical'], effects: { gold: 125, prestige: 10 },
        opinion: -18, hook: true, audioCue: 'court_whisper', memoryTag: 'cunning'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_sys_mad_sleepless', 'Strain & Solitude', 'shattered_throne', 'royal', 'ally',
    'Three A.M. in the Map Room',
    'Wax drips over wooden army counters as {actor} gently takes the quill from your ink-stained fingers. "You have not slept in forty hours, {ruler}. Even iron cracks if never cooled."',
    [
      opt('walk_garden_dawn', 'Step Out Into the Cold Orchard Until Sunrise and Speak of Anything Except Crowns', 'Trade one night\'s paperwork for a clear mind.', {
        axes: ['humble', 'patient', 'kind'], effects: { stress: -36, health: -8 },
        opinion: 22, bond: 'sworn_ally', audioCue: 'parchment', memoryTag: 'mercy'
      }),
      opt('press_on_grimly', 'Wave {actor} Away and Finish Every Border Ledger Before Dawn', 'Sacrifice peace of mind for ruthless administrative mastery.', {
        axes: ['diligent', 'ambitious', 'reserved'], effects: { research: 16, gold: 80, stress: 14 },
        audioCue: 'wax_seal', memoryTag: 'haunted'
      })
    ], 'stress_crack'
  ),
  oneShot('nd_sys_nemesis_poison', 'Poison & Paranoia', 'blood_nemesis_ambush', 'intrigue', 'rival',
    'The Taster\'s Trembling Hand',
    'Your cupbearer freezes mid-pour, staring at a faint oily sheen atop the spiced wine sent as a "peace gift" from {actorHouse}. Every conversation in the hall dies instantly.',
    [
      opt('offer_cup_to_envoy', 'Hand the Goblet Back to {actor}\'s Messenger With a Polite Bow — "Drink First to Our Friendship"', 'Ice-cold theater reveals the truth in three seconds.', {
        axes: ['brave', 'deceitful', 'cynical'], effects: { prestige: 18, securityMonths: 16, stress: -10 },
        opinion: -30, hook: true, audioCue: 'court_whisper', memoryTag: 'cunning'
      }),
      opt('pour_on_stones', 'Tip the Goblet Onto the Flagstones and Double the Royal Watch', 'Stay alive and keep your wrath cold.', {
        axes: ['cautious', 'patient', 'paranoid'], effects: { securityMonths: 18, stability: 4 },
        audioCue: 'stress_crack', memoryTag: 'haunted'
      })
    ], 'court_whisper'
  ),
  oneShot('nd_sys_regency_tutor', 'Heir & Virtue', 'succession_regency', 'scholar', 'heir',
    'Who Shapes the Future Sovereign?',
    '{heir} sits cross-legged amid history scrolls and wooden swords, eager to know which mentor you will choose for their coming-of-age year.',
    [
      opt('martial_mentor', 'Assign {warlord} to Teach Horsemanship, Fortifications, and Battlefield Nerve', 'Raise a warrior-sovereign respected by every captain.', {
        axes: ['brave', 'proud'], effects: { morale: 10, prestige: 10, legitimacy: 8 },
        opinion: 18, audioCue: 'war_horn', memoryTag: 'valor'
      }),
      opt('chancery_mentor', 'Assign Master Jurists and Financiers to Teach Law, Trade, and Statecraft', 'Raise an architect of golden peace.', {
        axes: ['diligent', 'just', 'cultured'], effects: { research: 16, legitimacy: 12, trade: 10 },
        opinion: 16, audioCue: 'wax_seal', memoryTag: 'lawgiver'
      })
    ], 'parchment'
  ),
  oneShot('nd_sys_war_deserters', 'Discipline & Mercy', 'war', 'battle', 'warlord',
    'Six Boys Caught Behind the Baggage Train',
    'Provosts haul six shivering peasant levies before your tent—caught slipping homeward because autumn harvest waited ungathered on their families\' fields.',
    [
      opt('grant_harvest_furlough', 'Grant Controlled Harvest Rotation So Half the Village Reaps While Half Guards the Line', 'Humane logistics outlasts blind cruelty.', {
        axes: ['just', 'kind', 'diligent'], effects: { food: 65, morale: 10, stability: 10 },
        audioCue: 'wax_seal', memoryTag: 'mercy'
      }),
      opt('make_grim_example', 'Enforce Strict Articles of War Before the Regiments', 'Iron discipline holds the line when winter bites.', {
        axes: ['cruel', 'iron', 'wrathful'], effects: { morale: 8, stability: -6 },
        tyranny: 4, audioCue: 'siege_drums', memoryTag: 'iron'
      })
    ], 'siege_drums'
  ),
  oneShot('nd_sys_captured_standard', 'Glory & Spoils', 'war', 'battle', 'warlord',
    'The Captured Enemy Standard',
    '{warlord} rides in waving a tattered silk battle-banner wrested from {foreignRealm}\'s vanguard in hand-to-hand melee.',
    [
      opt('hang_in_sanctuary', 'Carry the Captured Banner in Procession to the Grand Sanctuary', 'Turn battlefield valor into realm-wide exaltation.', {
        axes: ['brave', 'zealous', 'proud'], effects: { prestige: 20, piety: 12, morale: 12, stress: -14 },
        opinion: 24, audioCue: 'coronation_fanfare', memoryTag: 'valor'
      }),
      opt('return_with_chivalry', 'Return the Standard After Peace in Honor of a Brave Fallen Enemy Captain', 'Win astonished respect across foreign courts.', {
        axes: ['kind', 'honest', 'humble'], effects: { legitimacy: 14, prestige: 16 },
        audioCue: 'parchment', memoryTag: 'mercy'
      })
    ], 'war_horn'
  ),
  oneShot('nd_sys_secret_tunnel', 'Fortress & Spycraft', 'any', 'siege', 'councillor',
    'The Forgotten Cistern Tunnel',
    'Stonemasons repairing the palace well uncover a dry brick conduit running clean beneath the outer moat into a tavern cellar—a fatal vulnerability or a priceless escape route.',
    [
      opt('brick_and_ward', 'Seal the Outer End With Granite and Install a Secret Iron Gate Known Only to You', 'Turn peril into a sovereign safeguard.', {
        cost: 40, axes: ['cautious', 'paranoid', 'architect'], effects: { securityMonths: 20, stability: 6 },
        audioCue: 'wax_seal', memoryTag: 'cunning'
      }),
      opt('bait_enemy_spies', 'Leave It Quietly Watched to Catch Any Foreign Agent Foolish Enough to Crawl Through', 'Use a weakness as a spider\'s web.', {
        axes: ['deceitful', 'brave'], effects: { securityMonths: 16, prestige: 10 },
        hook: true, audioCue: 'court_whisper', memoryTag: 'cunning'
      })
    ], 'court_whisper'
  ),
  oneShot('nd_sys_royal_menagerie', 'Wonder & Diplomacy', 'any', 'festival', 'magnate',
    'The Foreign Ambassador\'s Gift',
    'A caravan from distant seas delivers a living snow-white cheetah—or rare gilded songbird—in an inlaid cedar cage as a personal tribute to {ruler}.',
    [
      opt('open_royal_gardens', 'Open the Royal Menagerie One Day Every Month So Ordinary Citizens Can Marvel', 'Share wonder and watch popular devotion bloom.', {
        cost: 35, axes: ['gregarious', 'generous', 'kind'], effects: { stability: 12, prestige: 14, stress: -16 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron'
      }),
      opt('gift_to_spouse', 'Present the Rare Creature to {spouse} in a Lavish Garden Ceremony', 'Deepen dynastic warmth and courtly romance.', {
        axes: ['kind', 'cultured', 'generous'], effects: { prestige: 12, legitimacy: 8, stress: -18 },
        opinion: 18, audioCue: 'parchment', memoryTag: 'mercy'
      })
    ], 'coronation_fanfare'
  ),
  oneShot('nd_sys_corrupt_taxman', 'Justice & Coin', 'any', 'dispatch', 'magnate',
    'The Double-Weighted Scales',
    'Peasants from {province} lay a hollowed bronze tax-weight on your council table—proof that the royal collector appointed by {actorHouse} has been skimming one sheaf in five.',
    [
      opt('public_restitution', 'Strip the Collector of Office and Repay Every Village Twice Over From His Estate', 'Make royal justice thunder across every market square.', {
        axes: ['just', 'honest', 'wrathful'], effects: { legitimacy: 16, stability: 12, unrest: -10 },
        opinion: -18, audioCue: 'wax_seal', memoryTag: 'lawgiver'
      }),
      opt('quiet_fine', 'Fine the Collector Heavily Into the Crown Treasury and Replace Him Quietly', 'Collect the silver without humiliating {actorHouse}.', {
        axes: ['cautious', 'greedy', 'deceitful'], effects: { gold: 135, stability: 4 },
        opinion: 8, audioCue: 'coin_clink', memoryTag: 'cunning'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_sys_printing_pamphlet', 'Ink & Rumor', 'any', 'scholar', 'councillor',
    'The Midnight Broadsheets',
    'Freshly inked pamphlets ridiculing court taxes appear pasted onto every fountain pillar at dawn—printed with remarkable speed on a hidden wooden press.',
    [
      opt('answer_with_royal_gazette', 'Found an Official Royal Chronicle Publishing Clear Treasury Accounts and Reforms', 'Beat rumor with transparency and superior craft.', {
        cost: 45, axes: ['diligent', 'honest', 'cultured'], effects: { legitimacy: 14, research: 14, stability: 10 },
        audioCue: 'parchment', memoryTag: 'lawgiver'
      }),
      opt('smash_press', 'Send Bailiffs to Smash the Hidden Press and Arrest the Printers', 'Choke sedition before it finds a louder voice.', {
        axes: ['paranoid', 'wrathful', 'iron'], effects: { securityMonths: 12, stability: -4 },
        tyranny: 4, audioCue: 'siege_drums', memoryTag: 'iron'
      })
    ], 'parchment'
  ),
  oneShot('nd_sys_bridge_collapse', 'Crisis & Engineering', 'any', 'harvest', 'councillor',
    'The Broken River Bridge',
    'Spring floodwaters smash the central timber pier of {province}\'s main trade bridge, stranding wool wagons and border couriers on opposite banks.',
    [
      opt('build_stone_arch', 'Commission a Three-Arch Cut-Stone Bridge Built to Stand Five Hundred Years', 'Turn disaster into a permanent jewel of infrastructure.', {
        cost: 90, axes: ['architect', 'diligent', 'generous'], effects: { trade: 20, stability: 12, prestige: 14 },
        audioCue: 'wax_seal', memoryTag: 'patron',
        scar: { id: 'scar_stone_bridge', title: 'The Great Three-Arch Bridge', summary: '{ruler} replaced the flooded timber crossing of {province} with an immortal stone bridge.', tone: 'legend', inheritedNote: 'Merchants pay no toll on {ruler}\'s bridge on the first day of spring.' }
      }),
      opt('ferry_charter', 'Grant Immediate Ferry Charters to Local Boatmen Until Autumn', 'Cheap, swift, and practical.', {
        cost: 20, axes: ['cautious', 'patient'], effects: { trade: 8, stability: 6 },
        audioCue: 'parchment', memoryTag: 'lawgiver'
      })
    ], 'parchment'
  ),
  oneShot('nd_sys_foreign_mercenary', 'Steel & Gold', 'any', 'riders', 'warlord',
    'The Free Company\'s Banner',
    'Three hundred veteran armored crossbowmen—fresh from a distant war—camp outside {province}, offering their steel to whichever sovereign pays first: you or {foreignRealm}.',
    [
      opt('hire_free_company', 'Sign Their Captain Under Royal Articles Before {foreignRealm}\'s Envoys Arrive', 'Deny your enemy elite veterans and bolt them to your vanguard.', {
        cost: 95, axes: ['ambitious', 'brave', 'cautious'], effects: { morale: 16, prestige: 12, securityMonths: 10 },
        audioCue: 'war_horn', memoryTag: 'valor'
      }),
      opt('settle_as_colonists', 'Offer the Veterans Border Farms and Tax Freedom If They Swear Permanent Fealty', 'Turn wandering sellswords into loyal frontier defenders.', {
        cost: 55, axes: ['just', 'patient', 'diligent'], effects: { stability: 10, morale: 10, food: 40 },
        audioCue: 'wax_seal', memoryTag: 'lawgiver'
      })
    ], 'war_horn'
  ),
  oneShot('nd_sys_chess_match', 'Mind & Rivalry', 'any', 'diplomacy', 'rival',
    'Midnight Chess With a Rival',
    'Rain drums on the leaded panes as {rival} sets ebony and ivory pieces across a sandalwood board. "A friendly wager, {ruler}—winner names the next warden of {province}\'s tolls."',
    [
      opt('play_bold_gambit', 'Sacrifice Your Queen on Move Twelve for a Stunning Forced Mate', 'Leave {rival} staring in speechless respect.', {
        axes: ['brave', 'deceitful', 'proud'], effects: { prestige: 16, gold: 85, stress: -12 },
        rivalOpinion: 12, audioCue: 'parchment', memoryTag: 'cunning'
      }),
      opt('decline_wager_play_honor', 'Refuse to Gamble Royal Offices — Play Solely for a Flagons of Spiced Wine', 'Show principled dignity while keeping the evening warm.', {
        axes: ['just', 'honest', 'gregarious'], effects: { legitimacy: 10, stability: 6, stress: -16 },
        rivalOpinion: 18, audioCue: 'coronation_fanfare', memoryTag: 'lawgiver'
      })
    ], 'parchment'
  ),
  oneShot('nd_sys_comet_omen', 'Omens & Awe', 'any', 'scholar', 'bishop',
    'The Pale Comet Over the Citadel',
    'A blazing silver tail stretches across the midnight sky above {realm}. Terrified watchmen ring alarm bells while astrologers argue whether it foretells doom or immortal triumph.',
    [
      opt('claim_comet_blessing', 'Step Onto the Battlements and Proclaim It Heaven\'s Torch Lighting {realm}\'s Destiny', 'Turn superstition into roaring national confidence.', {
        axes: ['brave', 'proud', 'gregarious'], effects: { morale: 14, prestige: 16, stability: 8, stress: -10 },
        audioCue: 'coronation_fanfare', memoryTag: 'valor'
      }),
      opt('chart_the_comet', 'Summon Astronomers to Measure Its Arc Calmly — "Stars Are Geometry, Not Monsters"', 'Advance calm inquiry over panic.', {
        axes: ['cynical', 'diligent', 'cultured'], effects: { research: 22, legitimacy: 8 },
        audioCue: 'parchment', memoryTag: 'lawgiver'
      })
    ], 'coronation_fanfare'
  ),
  oneShot('nd_sys_orphan_knight', 'Mercy & Valor', 'any', 'battle', 'warlord',
    'The Fallen Captain\'s Daughter',
    'A sixteen-year-old girl wearing her slain father\'s dented breastplate kneels at the parade ground asking to inherit his cavalry banner and stipend rather than see it sold to {rivalHouse}.',
    [
      opt('confirm_her_banner', 'Touch Her Shoulder With Your Sword and Confirm Her Father\'s Command and Stipend', 'Win blazing devotion from every soldier who fears for their family.', {
        axes: ['just', 'brave', 'kind'], effects: { morale: 16, legitimacy: 12, prestige: 14, stress: -12 },
        opinion: 22, rivalOpinion: -14, audioCue: 'duel_clash', memoryTag: 'valor'
      }),
      opt('royal_pension', 'Grant Her Family a Generous Lifetime Pension While Naming a Seasoned Lieutenant to the Banner', 'Balance compassion with battlefield readiness.', {
        cost: 40, axes: ['cautious', 'kind', 'diligent'], effects: { stability: 10, morale: 8, legitimacy: 8 },
        audioCue: 'coin_clink', memoryTag: 'mercy'
      })
    ], 'war_horn'
  ),
  oneShot('nd_sys_silver_vein', 'Fortune & Mine', 'any', 'market', 'councillor',
    'The Deep Silver Seam',
    'Miners in the hills of {province} strike a gleaming vein of native silver thick as a horse\'s thigh. Both the Crown Mint and {actorHouse} claim rights under ambiguous old charters.',
    [
      opt('shared_mining_company', 'Charter a Joint Crown-Noble Mining Guild With Safe Timbering for Every Miner', 'Steady silver without provoking baronial feud.', {
        axes: ['just', 'diligent', 'generous'], effects: { gold: 160, trade: 14, stability: 10 },
        opinion: 24, audioCue: 'coin_clink', memoryTag: 'patron'
      }),
      opt('claim_royal_regalian', 'Invoke Ancient Regalian Right — Every Ounce Below the Plow Belongs to the Crown', 'Flood the royal treasury immediately.', {
        axes: ['ambitious', 'greedy', 'proud'], effects: { gold: 265, legitimacy: 6 },
        opinion: -22, audioCue: 'coin_clink', memoryTag: 'iron'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_sys_border_wedding', 'Love & Diplomacy', 'any', 'festival', 'ally',
    'Two Feuding Border Houses',
    'A young knight of {actorHouse} and a daughter of {rivalHouse} have eloped across the river, threatening to ignite a private border war unless the Crown intervenes before dawn.',
    [
      opt('officiate_royal_wedding', 'Host Their Wedding Inside Your Own Chapel and Toast the End of a Century-Old Feud', 'Turn a spark of civil war into a cherished legend.', {
        cost: 45, axes: ['kind', 'gregarious', 'just'], effects: { stability: 16, legitimacy: 12, stress: -18 },
        opinion: 22, rivalOpinion: 22, audioCue: 'coronation_fanfare', memoryTag: 'mercy'
      }),
      opt('annul_for_order', 'Return Both Runaways to Their Fathers Under Guard to Preserve Feudal Precedent', 'Strict law over romance.', {
        axes: ['cautious', 'traditionalist', 'reserved'], effects: { legitimacy: 8, stability: 6 },
        audioCue: 'wax_seal', memoryTag: 'lawgiver'
      })
    ], 'coronation_fanfare'
  ),
  oneShot('nd_sys_rebel_pardon', 'Tyranny & Mercy', 'high_tyranny', 'dispatch', 'magnate',
    'The Petition of the Silent Lords',
    'Twelve magnates arrive wearing plain grey wool without swords, submitting a respectful yet trembling scroll begging you to ease emergency decrees and remember {scarMemory}.',
    [
      opt('grant_general_amnesty', 'Tear Up the Emergency Warrants and Embrace {actor} Before the Assembled Court', 'Step back from dread and heal the realm\'s trust.', {
        axes: ['humble', 'kind', 'just'], effects: { stability: 16, legitimacy: 14, unrest: -14, stress: -20 },
        opinion: 30, tyranny: -8, audioCue: 'coronation_fanfare', memoryTag: 'mercy'
      }),
      opt('stand_unyielding', 'Fix Them With an Unblinking Gaze — "Order Has a Price, and None of You Will Forget It"', 'Rule by iron awe alone.', {
        axes: ['cruel', 'proud', 'iron'], effects: { prestige: 14, securityMonths: 14, stability: -4 },
        opinion: -20, tyranny: 4, audioCue: 'siege_drums', memoryTag: 'iron'
      })
    ], 'wax_seal'
  ),
  oneShot('nd_sys_harbor_lighthouse', 'Trade & Legacy', 'any', 'harbor', 'councillor',
    'The Reef of Broken Hulls',
    'Another spice-ship founders on the hidden shoals outside {realm}\'s harbor in autumn fog. Shipwrights beg for a stone beacon tower burning olive-oil and coal every night.',
    [
      opt('build_great_beacon', 'Raise the Great Stone Beacon Tower So Ships Sight {realm} Ten Leagues Out', 'Save sailors and double maritime commerce.', {
        cost: 75, axes: ['architect', 'generous', 'diligent'], effects: { trade: 22, prestige: 16, stability: 10 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron',
        scar: { id: 'scar_harbor_beacon', title: 'The Night-Beacon of {realm}', summary: '{ruler} raised the stone harbor lighthouse that ended the shipwrecks on the shoals.', tone: 'legend', inheritedNote: 'Sailors still dip their sails when sighting the flame of {ruler}\'s tower.' }
      }),
      opt('salvage_rights_tax', 'License Official Salvage Crews and Claim One-Third of Rescued Cargo', 'Modest cost, steady coin.', {
        axes: ['cautious', 'greedy'], effects: { gold: 95, trade: 6 },
        audioCue: 'coin_clink', memoryTag: 'cunning'
      })
    ], 'parchment'
  ),
  oneShot('nd_sys_old_chronicler', 'Memory & Dynasty', 'any', 'scholar', 'councillor',
    'The Chronicler\'s Golden Ink',
    'A white-bearded royal historian lays open the great vellum chronicle of {realm}, already bearing the line "{scarMemory}". "Your Majesty, what truth shall we bind into the next chapter?"',
    [
      opt('record_warts_and_all', 'Record Both Triumphs and Mistakes Honestly — Let Future Heirs Learn Wisdom, Not Flattery', 'True greatness fears no mirror.', {
        axes: ['honest', 'humble', 'just'], effects: { legitimacy: 16, research: 16, stress: -16 },
        audioCue: 'parchment', memoryTag: 'lawgiver'
      }),
      opt('illuminate_in_gold', 'Commission Master Illuminators to Gild Every Triumph of the Dynasty', 'Dazzle foreign courts with imperial splendor.', {
        cost: 55, axes: ['proud', 'cultured', 'ambitious'], effects: { prestige: 24, legitimacy: 10 },
        audioCue: 'coronation_fanfare', memoryTag: 'patron'
      })
    ], 'parchment'
  ),
  oneShot('nd_sys_royal_feast_brawl', 'Court & Temper', 'any', 'festival', 'magnate',
    'Wine Flung Across the High Table',
    'Halfway through the midsummer feast, {actor} hurls a silver goblet of spiced wine into {rival}\'s face over an ancient land boundary in {province}. Chairs scrape backward as twelve blades half-leave their scabbards.',
    [
      opt('slam_dagger_table', 'Drive Your Own Dagger Into the Oak Table — "Next Blade Drawn Forfeits Its Manor"', 'Command the room with sheer royal thunder.', {
        axes: ['brave', 'wrathful', 'proud'], effects: { prestige: 14, stability: 8 },
        opinion: -10, rivalOpinion: -10, audioCue: 'duel_clash', memoryTag: 'iron'
      }),
      opt('laugh_and_toast', 'Pour Yourself a Fresh Cup and Toast Both Houses\' Fiery Spirit Until the Hall Laughs', 'Disarm lethal pride with effortless charm.', {
        axes: ['gregarious', 'patient', 'kind'], effects: { stability: 12, stress: -16 },
        opinion: 14, rivalOpinion: 14, audioCue: 'coronation_fanfare', memoryTag: 'mercy'
      }),
      opt('fine_both_houses', 'Fine Both Houses Fifty Silver Marks Each Into the Orphanage Fund Before Dessert', 'Turn noble vanity into civic charity.', {
        axes: ['just', 'diligent', 'cynical'], effects: { gold: 100, legitimacy: 10, piety: 8 },
        opinion: -8, rivalOpinion: -8, audioCue: 'coin_clink', memoryTag: 'lawgiver'
      })
    ], 'duel_clash'
  ),
  oneShot('nd_sys_sunken_treasury', 'Sea & Fortune', 'any', 'harbor', 'creditor',
    'The Salvaged Treasure Hulk',
    'Divers off the coast of {province} haul up waterlogged cedar chests stamped with the crest of a lost merchant galley from {foreignRealm}—bursting with tarnished silver bars.',
    [
      opt('claim_royal_wreck', 'Invoke Admiralty Law of the Wreck and Sweep the Silver Straight Into the Mint', 'The sea gives to the sovereign who holds the shore.', {
        axes: ['greedy', 'proud', 'ambitious'], effects: { gold: 230, prestige: 10 },
        audioCue: 'coin_clink', memoryTag: 'iron'
      }),
      opt('return_for_treaty', 'Return Half the Bullion to {foreignRealm}\'s Merchants in Exchange for a Favorable Trade Charter', 'Buy lasting commercial leverage with ostentatious honor.', {
        axes: ['honest', 'just', 'generous'], effects: { gold: 105, trade: 20, legitimacy: 10 },
        audioCue: 'wax_seal', memoryTag: 'patron'
      }),
      opt('reward_divers_guild', 'Split the Salvage Fairly With the Brave Coastal Divers and Rebuild Their Sea-Wall', 'Earn coastal devotion and thriving ports.', {
        axes: ['kind', 'generous', 'just'], effects: { gold: 95, stability: 12, trade: 12 },
        audioCue: 'coin_clink', memoryTag: 'mercy'
      })
    ], 'coin_clink'
  ),
  oneShot('nd_sys_captured_spy_letter', 'Ciphers & Shadows', 'any', 'intrigue', 'councillor',
    'The Cipher Inside the Hollow Heel',
    'Gate-guards catch a limping shoemaker carrying a hollow-heeled boot stuffed with wax-sealed notes listing every grain depot and weak watchtower in {realm}.',
    [
      opt('feed_false_maps', 'Replace the Notes With Cleverly Falsified Garrison Counts and Let Him Slip Out', 'Lead {foreignRealm}\'s marshals straight into an ambush.', {
        axes: ['deceitful', 'cautious', 'patient'], effects: { securityMonths: 18, morale: 10, prestige: 12 },
        hook: true, audioCue: 'court_whisper', memoryTag: 'cunning'
      }),
      opt('hang_at_gate', 'Hang the Spy From the Main Archway as a Clear Warning to Foreign Networks', 'Terror deters casual treason.', {
        axes: ['cruel', 'wrathful', 'iron'], effects: { securityMonths: 14, stability: 4 },
        tyranny: 3, audioCue: 'siege_drums', memoryTag: 'iron'
      }),
      opt('turn_double_agent', 'Pay Twice {foreignRealm}\'s Wage to Turn the Shoemaker Into Your Own Informant', 'Gold buys eyes inside enemy councils.', {
        cost: 50, axes: ['deceitful', 'ambitious', 'cynical'], effects: { securityMonths: 20, research: 12 },
        audioCue: 'coin_clink', memoryTag: 'cunning'
      })
    ], 'court_whisper'
  ),
  oneShot('nd_sys_royal_wedding_dowry', 'Dynasty & Gold', 'any', 'royal', 'spouse',
    'The Jeweled Marriage Chest',
    'Foreign envoys present a fragrant sandalwood dowry chest overflowing with embroidered silk and ruby clasps—while privately hinting that {realm} should lower border tariffs in return.',
    [
      opt('accept_with_dignity', 'Accept the Gifts Graciously and Offer Equal Hospitality — Without Touching Crown Tariffs', 'Warm diplomacy without surrendering a single coin of sovereignty.', {
        axes: ['just', 'cultured', 'patient'], effects: { prestige: 16, legitimacy: 10, stress: -10 },
        opinion: 16, audioCue: 'coronation_fanfare', memoryTag: 'lawgiver'
      }),
      opt('grant_mutual_trade', 'Seal a Mutual Tariff Reduction That Enriches Both Realms\' Merchants', 'Bind royal kinship to booming commerce.', {
        axes: ['generous', 'gregarious', 'diligent'], effects: { trade: 22, gold: 80, stability: 8 },
        opinion: 22, audioCue: 'coin_clink', memoryTag: 'patron'
      }),
      opt('melt_jewels_for_war', 'Smile Politely, Lock the Rubies in the War-Chest, and Keep Every Tariff High', 'Take the splendor and keep the iron grip.', {
        axes: ['greedy', 'proud', 'cynical'], effects: { gold: 185, prestige: 8 },
        opinion: -10, audioCue: 'coin_clink', memoryTag: 'iron'
      })
    ], 'coronation_fanfare'
  ),
  oneShot('nd_sys_veteran_pension', 'Honor & Debt', 'any', 'battle', 'warlord',
    'One-Armed Veterans at the Palace Arch',
    'Thirty maimed veterans from {realm}\'s last campaign stand silently outside the palace arch wearing faded surcoats—asking for modest royal almshouses rather than begging in the mud.',
    [
      opt('found_veterans_hall', 'Found a Permanent Royal House of Veterans Funded by Customs Surplus', 'Every soldier alive will fight twice as hard knowing the Crown never forgets.', {
        cost: 70, axes: ['kind', 'just', 'generous'], effects: { morale: 18, legitimacy: 14, stability: 10, stress: -14 },
        opinion: 26, audioCue: 'coronation_fanfare', memoryTag: 'mercy',
        scar: { id: 'scar_veterans_hall', title: 'The Royal House of Veterans', summary: '{ruler} endowed a permanent sanctuary for wounded soldiers outside the palace arch.', tone: 'legend', inheritedNote: 'Recruits still touch the brass shield of the Veterans\' House before marching to war.' }
      }),
      opt('assign_gate_posts', 'Appoint Them Paid Watch-Sergeants and Castle Gatekeepers Across {province}', 'Honor their dignity with useful lifelong wages.', {
        cost: 35, axes: ['diligent', 'just', 'cautious'], effects: { morale: 12, securityMonths: 14, stability: 8 },
        opinion: 18, audioCue: 'wax_seal', memoryTag: 'lawgiver'
      }),
      opt('leave_to_parishes', 'Tell Them Local Lords and Temples Must Care for Their Own Levies', 'Save royal coin at the cost of bitter murmurs in the barracks.', {
        axes: ['greedy', 'cruel', 'cautious'], effects: { gold: 30, morale: -10, legitimacy: -6 },
        opinion: -20, audioCue: 'stress_crack', memoryTag: 'betrayal'
      })
    ], 'war_horn'
  ),
  oneShot('nd_sys_great_fire', 'Disaster & Courage', 'any', 'siege', 'councillor',
    'Embers in the Timber Quarter',
    'A dry autumn gale whips a tallow-maker\'s spark into a roaring orange wall racing toward {realm}\'s guildhalls and granaries. Bucket-lines falter in the heat.',
    [
      opt('join_bucket_line', 'Throw Off Your Velvet Mantle and Pull Fire-Hooks Beside the Citizens Until Dawn', 'A king smeared with soot earns immortal legend.', {
        axes: ['brave', 'humble', 'kind'], effects: { legitimacy: 18, stability: 14, prestige: 16, stress: -12 },
        opinion: 24, audioCue: 'siege_drums', memoryTag: 'valor'
      }),
      opt('order_firebreak', 'Order Engineers to Pull Down Twelve Timber Roofs to Cut a Clean Firebreak — Compensating Owners', 'Decisive leadership saves the entire capital.', {
        cost: 65, axes: ['diligent', 'cautious', 'just'], effects: { stability: 12, trade: 10, legitimacy: 12 },
        audioCue: 'wax_seal', memoryTag: 'lawgiver'
      }),
      opt('rebuild_in_stone', 'Let the Old Shanties Burn and Mandate Wide Stone Boulevards Upon the Ashes', 'Ruthless urban vision reshapes the capital forever.', {
        cost: 80, axes: ['architect', 'ambitious', 'cruel'], effects: { prestige: 22, trade: 18, stability: -6 },
        tyranny: 4, audioCue: 'siege_drums', memoryTag: 'patron'
      })
    ], 'siege_drums'
  )
];
