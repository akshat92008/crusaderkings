/**
 * Mobile-first Monthly Crown Dispatch: distills grand-strategy state into
 * 3-6 crisp actionable priority cards with direct tab/action links.
 */
import {successionPreview} from './dynastic-politics.js';
import {pendingVassalPetitions,petitionTerms} from './vassal-courts.js';
import {heldHooks,knownThreats,counterBlackmailThreats} from './intrigue-systems.js';
import {faithPoliticalImpact,holyWarCommandView} from './faith-institutions.js';
import {governmentSignatureActions} from './government-institutions.js';
import {currentEmergentEvent} from './emergent-content.js';
import {capitalDistrictStewards} from './hometown.js';
import {personalCreditorView} from './causal-economy.js';
import {commanderDevotionView} from './military-systems.js';
import {diplomaticThreatView} from './diplomacy-systems.js';
import {narrativeDramaView} from './narrative-drama.js';
import {playerHegemonProfile} from './hegemon-rival-ai.js';
const num = n => (Number.isFinite(n) ? n : 0);

export function buildMonthlyDispatch(g, world, opts = {}) {
 if (!g || !g.factions?.[g.player]) return [];
 const realm = g.player;
 const f = g.factions[realm];
 const pol = g.politics?.realms?.[realm];
 const people = g.politics?.people || {};
 const ruler = pol ? people[pol.ruler] : null;
 const cards = [];

 // 1. Incoming invasions or active wars
 const threats = g.kingdom?.threats || [];
 if (threats.length) {
  const t = threats.find(x => x.status === 'ready') || threats[0];
  const opp = g.factions[t.by]?.name || t.by;
  const multiPrefix = threats.length > 1 ? `${threats.length} Simultaneous Fronts · ` : '';
  cards.push({
   id: 'dispatch-invasion',
   level: 'urgent',
   category: threats.length > 1 ? 'MULTI-FRONT INVASION' : 'WAR & BORDER',
   title: `${multiPrefix}${opp} approaches ${t.province}`,
   detail: t.status === 'ready' ? 'Enemy host at the border — deploy or auto-resolve now.' : `${t.eta} month(s) until enemy reaches your district.`,
   tab: 'military',
   cta: 'Review Forces'
  });
 }
 const hegemon = playerHegemonProfile(g, world, realm);
 if (hegemon && hegemon.difficulty !== 'peaceful') {
  if (hegemon.punitiveReadiness >= 55 && hegemon.coalitionCount >= 2) {
   cards.push({
    id: 'dispatch-coalition-punitive',
    level: hegemon.punitiveReadiness >= 70 ? 'urgent' : 'high',
    category: 'COALITION WAR RISK',
    title: `${hegemon.coalitionCount}-Realm Coalition Mobilizing (${hegemon.punitiveReadiness}%)`,
    detail: `Anti-Hegemon rivals prepare a coordinated multi-front strike — bribe a rival or mobilize frontier garrisons.`,
    tab: 'strategy',
    cta: 'Open War Room'
   });
  }
  const recentSubversion = (hegemon.operationsLog || []).find(e =>
   ['fund_faction', 'war_subsidy', 'incite_frontier', 'betrayal'].includes(e.kind) && ((g.turn || 0) - (e.turn || 0)) <= 6
  );
  if (recentSubversion) {
   cards.push({
    id: 'dispatch-covert-subversion',
    level: recentSubversion.kind === 'betrayal' ? 'urgent' : 'high',
    category: recentSubversion.kind === 'betrayal' ? 'REALPOLITIK BETRAYAL' : 'COVERT SUBVERSION',
    title: recentSubversion.actorName ? `${recentSubversion.actorName} Struck Against Your Realm` : 'Foreign Covert Operation Detected',
    detail: recentSubversion.headline || 'Hostile sovereigns are funding domestic dissidents or bankrolling your enemies.',
    tab: 'strategy',
    cta: 'Counter-Intel'
   });
  }
 }
 const activeWars = Object.values(g.conflict?.wars || {}).filter(w => w.status === 'active' && [w.attacker, w.defender].includes(realm));
 if (activeWars.length) {
  const w = activeWars[0];
  const other = w.attacker === realm ? w.defender : w.attacker;
  cards.push({
   id: 'dispatch-war-' + w.id,
   level: 'high',
   category: 'CAMPAIGN',
   title: `Active War vs ${g.factions[other]?.name || other}`,
   detail: `War score ${Math.round(num(w.score))} · Monitor armies, war exhaustion, and peace terms.`,
   tab: 'political',
   cta: 'War Desk'
  });
 }

 // 2. Pending Events, Bespoke Multi-Act Court Sagas, or Active Emergent Storylines
 const pendingEvents = num(opts.pendingEvents);
 const dramaView = narrativeDramaView(g, world, realm);
 const activeDrama = dramaView?.active;
 const activeEmergent = currentEmergentEvent(g, realm);
 if (activeDrama) {
  cards.push({
   id: 'dispatch-narrative-drama-' + activeDrama.id,
   level: 'urgent',
   category: activeDrama.totalActs > 1 ? `COURT SAGA · ACT ${activeDrama.act}/${activeDrama.totalActs}` : 'COURT DRAMA',
   title: activeDrama.title,
   detail: `${activeDrama.cast.actorName} (${activeDrama.cast.actorRole}) awaits your sovereign judgment.`,
   tab: 'stories',
   cta: 'Open Drama Chamber'
  });
 } else if (pendingEvents > 0) {
  cards.push({
   id: 'dispatch-events',
   level: 'urgent',
   category: 'COURT AUDIENCE',
   title: `${pendingEvents} Urgent Court Matter${pendingEvents > 1 ? 's' : ''}`,
   detail: 'Envoys, lords, and advisors await your sovereign ruling.',
   tab: 'stories',
   cta: 'Answer Now'
  });
 } else if (activeEmergent) {
  cards.push({
   id: 'dispatch-emergent-' + activeEmergent.id,
   level: 'high',
   category: activeEmergent.act ? `STORY · ACT ${activeEmergent.act}` : 'CHRONICLE STORY',
   title: activeEmergent.title,
   detail: activeEmergent.castSummary || 'A multi-act court storyline awaits your sovereign choice.',
   tab: 'stories',
   cta: 'Answer Story'
  });
 }
 if (dramaView?.stress?.value >= 100) {
  cards.push({
   id: 'dispatch-sovereign-stress',
   level: dramaView.stress.value >= 150 ? 'urgent' : 'high',
   category: 'SOVEREIGN STRESS',
   title: `${dramaView.rulerName} Is ${dramaView.stress.label} (${dramaView.stress.value}/300)`,
   detail: 'Acting against your ruler’s nature risks a Mental Break — ease stress or align decisions with traits.',
   tab: 'stories',
   cta: 'Royal Drama Hall'
  });
 }

 // 3. Succession, Marriage & Claimants
 const resolvedHeir = pol?.heir === null ? null : (pol?.heir && g.politics?.people?.[pol.heir]?.alive) ? g.politics.people[pol.heir] : successionPreview(g, realm);
 if (pol && !resolvedHeir) {
  cards.push({
   id: 'dispatch-heir',
   level: 'urgent',
   category: 'LINEAGE',
   title: 'Succession Vulnerable — No Designated Heir',
   detail: 'Arrange a royal marriage or designate an eligible successor.',
   tab: 'dynasty',
   cta: 'Open Dynasty'
  });
 }
 if (pol?.claimantCrisis?.active) {
  cards.push({
   id: 'dispatch-claimant',
   level: 'urgent',
   category: 'SUCCESSION CRISIS',
   title: 'Claimant Contests the Throne',
   detail: 'Rival kin are rallying dissatisfied lords; secure loyalty or detain plotters.',
   tab: 'vassals',
   cta: 'Manage Vassals'
  });
 } else if (ruler && !ruler.spouse && ruler.age >= 18) {
  cards.push({
   id: 'dispatch-marriage',
   level: 'medium',
   category: 'ALLIANCES',
   title: `${ruler.name} Is Unwed`,
   detail: 'Forge a dynastic marriage to gain allies and secure your line.',
   tab: 'diplomacy',
   cta: 'Seek Match'
  });
 }

 // 4. Treasury, Food & Epidemics
 if (f.food < 20) {
  cards.push({
   id: 'dispatch-famine',
   level: 'urgent',
   category: 'GRANARY',
   title: 'Granary Reserves Critically Low',
   detail: `Food stock at ${Math.round(f.food)} — import grain or upgrade farms to avoid unrest.`,
   tab: 'economy',
   cta: 'Open Treasury'
  });
 } else if (f.treasury >= 350 && !g.dlcSystems?.focuses?.[ruler?.id]) {
  cards.push({
   id: 'dispatch-focus',
   level: 'low',
   category: 'RULER DISCIPLINE',
   title: 'Select a Sovereign Discipline',
   detail: 'Direct your ruler toward War, Commerce, Intrigue, Scholarship, or Statecraft.',
   tab: 'society',
   cta: 'Choose Focus'
  });
 }

 // 5. Epidemics in Realm
 const ownPlagues = Object.values(g.economy?.crises || {}).filter(c => c?.kind === 'epidemic' && g.provinces[c.province]?.owner === realm);
 if (ownPlagues.length) {
  cards.push({
   id: 'dispatch-plague',
   level: 'high',
   category: 'PESTILENCE',
   title: `Outbreak in ${ownPlagues.length} District${ownPlagues.length > 1 ? 's' : ''}`,
   detail: 'Summon a Court Physician or isolate the court to protect your dynasty.',
   tab: 'society',
   cta: 'Health & Court'
  });
 }

 // 6. P1 Actionable Priorities: Vassal Petitions, Private Vassal Wars, Intrigue Threats/Blackmail/Hooks, Great Holy Wars & Faith Crises
 const petitions = pendingVassalPetitions(g, realm);
 if (petitions.length) {
  const top = petitions[0];
  const terms = petitionTerms(g, top);
  const petitioner = people[top.person]?.name || top.person;
  cards.push({
   id: 'dispatch-petition-' + top.id,
   level: 'high',
   category: 'VASSAL PETITION',
   title: `${petitioner} Demands ${terms.demand}`,
   detail: `${Math.max(0, (top.deadline || g.turn) - g.turn)}m left${petitions.length > 1 ? ` · +${petitions.length - 1} other petition(s)` : ''} — answer or spend a hook.`,
   tab: 'vassals',
   cta: 'Answer Petition'
  });
 }

 const vassalWars = Object.values(g.estateConflicts?.claims || {}).filter(c => c.realm === realm && ['petition', 'feud'].includes(c.status));
 if (vassalWars.length) {
  const vw = vassalWars[0];
  const cName = people[vw.claimant]?.name || 'A vassal lord';
  const dName = people[vw.defender]?.name || 'a rival estate';
  cards.push({
   id: 'dispatch-vassal-war-' + vw.id,
   level: vw.status === 'feud' ? 'high' : 'medium',
   category: 'VASSAL FEUD',
   title: `${cName} vs ${dName} (${vw.target})`,
   detail: vw.status === 'feud'
    ? 'Private vassal border war active — enforce realm peace, back a side, or tax war spoils.'
    : 'Vassal estate dispute awaiting royal mediation or sanction.',
   tab: 'vassals',
   cta: 'Mediate Feud'
  });
 }

 const plotThreats = knownThreats(g, realm);
 const blackmailRisks = counterBlackmailThreats(g, realm);
 const activeHooks = heldHooks(g, realm);
 if (plotThreats.length) {
  cards.push({
   id: 'dispatch-plot-threat',
   level: 'urgent',
   category: 'CONSPIRACY ALERT',
   title: `${plotThreats.length} Foreign Plot${plotThreats.length > 1 ? 's' : ''} Uncovered`,
   detail: `Spymaster detected an active hostile scheme targeting your court — disrupt it now.`,
   tab: 'political',
   cta: 'Counter Plot'
  });
 } else if (blackmailRisks.length) {
  cards.push({
   id: 'dispatch-blackmail',
   level: 'high',
   category: 'BLACKMAIL RISK',
   title: `${blackmailRisks.length} Sovereign Secret${blackmailRisks.length > 1 ? 's' : ''} Known Abroad`,
   detail: `${blackmailRisks[0].name} is known to foreign courts — confess publicly to neutralize leverage.`,
   tab: 'political',
   cta: 'Defuse Blackmail'
  });
 } else if (activeHooks.length) {
  const strongCount = activeHooks.filter(h => h.tier === 'strong').length;
  cards.push({
   id: 'dispatch-hooks',
   level: 'medium',
   category: 'HOOK LEVERAGE',
   title: `${activeHooks.length} Active Hook${activeHooks.length > 1 ? 's' : ''} Held${strongCount ? ` (${strongCount} Strong)` : ''}`,
   detail: `Leverage over ${activeHooks[0].name}${activeHooks.length > 1 ? ` & ${activeHooks.length - 1} other(s)` : ''} — compel votes, contracts, or schemes.`,
   tab: 'political',
   cta: 'Cash Hooks'
  });
 }

 const holyWar = holyWarCommandView(g, realm);
 if (holyWar?.active) {
  cards.push({
   id: 'dispatch-holy-war',
   level: 'high',
   category: 'GREAT HOLY WAR',
   title: `${holyWar.kind} against ${holyWar.targetName}`,
   detail: holyWar.pledged
    ? `Pledged (War Chest ${holyWar.warChest}g · ${holyWar.endsIn}m left) — send supplies to raise your share.`
    : `War Chest ${holyWar.warChest}g (${holyWar.endsIn}m left) — pledge banners or inspect the crusade ledger.`,
   tab: 'identity',
   cta: 'Holy War Command'
  });
 }

 const faithImpact = faithPoliticalImpact(g, realm);
 if (faithImpact?.excommunicated) {
  cards.push({
   id: 'dispatch-excommunicated',
   level: 'urgent',
   category: 'EXCOMMUNICATED',
   title: 'Crown Under Papal Excommunication',
   detail: 'Legitimacy, clergy approval, taxes, and levies are draining — seek indulgence or reconciliation.',
   tab: 'identity',
   cta: 'Appease Rome'
  });
 } else if (faithImpact?.heresyCount > 0) {
  cards.push({
   id: 'dispatch-heresy',
   level: faithImpact.heresySharePct >= 30 ? 'urgent' : 'high',
   category: 'HERESY SPREAD',
   title: `Heterodox Movement in ${faithImpact.heresyCount} District${faithImpact.heresyCount > 1 ? 's' : ''}`,
   detail: `${faithImpact.heresySharePct}% of realm affected — reconcile, suppress, or convene a council.`,
   tab: 'identity',
   cta: 'Faith & Clergy'
  });
 }

 // 6B. P2 Priority Alerts: Credit Freeze, Uncompensated Capital Siege Loss, Slighted Commanders & Containment Coalitions
 const credView = personalCreditorView(g, realm);
 if (credView?.creditFrozen) {
  cards.push({
   id: 'dispatch-credit-freeze',
   level: 'urgent',
   category: 'CREDIT FREEZE',
   title: `${credView.creditorName} Froze Crown Credit`,
   detail: `${credView.freezeReason} (${credView.creditorHouse}) — appease the financier in Economy to reopen guild loans.`,
   tab: 'economy',
   cta: 'Open Treasury'
  });
 }

 const capView = g.hometown?.realms?.[realm] ? capitalDistrictStewards(g, world, realm) : null;
 if (capView?.uncompensatedLosses?.length) {
  const loss = capView.uncompensatedLosses[0];
  cards.push({
   id: 'dispatch-siege-loser-' + loss.districtKey,
   level: 'high',
   category: 'CAPITAL SIEGE LOSS',
   title: `${loss.patronName} Demands ${loss.label} Restitution`,
   detail: `Lost ${loss.wealthLost}g in the siege of ${loss.year} — compensate in Living Capital to restore bloc approval.`,
   tab: 'realm',
   cta: 'Capital Ledger'
  });
 }

 const riskyCmd = Object.values(g.armies || {})
  .filter(a => a && a.owner === realm)
  .map(a => commanderDevotionView(g, a.id))
  .find(d => d.loyaltyRisk === 'Slighted Risk' || d.loyaltyRisk === 'Ambitious');
 if (riskyCmd) {
  cards.push({
   id: 'dispatch-commander-' + riskyCmd.armyId,
   level: riskyCmd.loyaltyRisk === 'Slighted Risk' ? 'high' : 'medium',
   category: 'ARMY DEVOTION',
   title: `${riskyCmd.commanderName} Holds ${riskyCmd.devotion}/100 Devotion`,
   detail: `${riskyCmd.loyaltyRisk} — award a Grand Campaign Triumph (90g) to bind army devotion to the Crown.`,
   tab: 'military',
   cta: 'Military Command'
  });
 }

 const threatView = diplomaticThreatView(g, realm);
 if (threatView.members.length > 0 || threatView.threat >= 35) {
  cards.push({
   id: 'dispatch-coalition',
   level: threatView.members.length > 0 ? 'urgent' : 'high',
   category: 'CONTAINMENT THREAT',
   title: threatView.members.length
    ? `${threatView.members.length}-Realm Coalition Targets Crown`
    : `Expansionist Threat Reached ${threatView.threat}/100`,
   detail: threatView.members.length
    ? `${threatView.members.slice(0, 3).map(m => m.name).join(', ')} aligned against you — send a Detente Envoy (100g).`
    : 'Neighboring courts may form a defensive coalition — dispatch Detente Envoys to ease tensions.',
   tab: 'diplomacy',
   cta: 'Send Detente Envoy'
  });
 }

 const readySig = governmentSignatureActions(g, realm).find(a => a.ready);
 if (readySig && cards.length < 6) {
  cards.push({
   id: 'dispatch-gov-power',
   level: 'low',
   category: 'CROWN INSTITUTIONS',
   title: readySig.label.replace(/\s*\([^)]*\)\s*$/, ''),
   detail: `${readySig.desc} — ready to enact in your realm institutions.`,
   tab: 'society',
   cta: 'Institutions'
  });
 }

 // 7. Crossroads Eras & Reign Chapters
 const xrReady = (g.crossroads?.globalUnlocked || []).find(id => !(g.crossroads?.realms?.[realm]?.adopted || []).includes(id));
 if (xrReady && cards.length < 6) {
  cards.push({
   id: 'dispatch-crossroads',
   level: 'medium',
   category: 'CROSSROADS ERA',
   title: 'Global Innovation Ready to Charter',
   detail: 'Adopt new 1450–1600 era institutions in Society & Crossroads to reshape your realm.',
   tab: 'society',
   cta: 'Crossroads'
  });
 }

 // Fallback steady-state card so Dispatch is always useful
 if (!cards.length) {
  cards.push({
   id: 'dispatch-calm',
   level: 'low',
   category: 'REALM ORDER',
   title: `${f.name} Holds Steady`,
   detail: 'Inspect provinces, expand trade posts, arrange marriages, or advance the month.',
   tab: 'realm',
   cta: 'Realm Ledger'
  });
 }

 const rank={urgent:0,high:1,medium:2,low:3};
 return cards.sort((a,b)=>rank[a.level]-rank[b.level]).slice(0, 7);
}

export function renderCrownDispatch(g, world, esc, opts = {}) {
 const cards = buildMonthlyDispatch(g, world, opts);
 const sealLabel = { urgent: 'URGENT SEAL', high: 'PRIORITY', medium: 'COUNCIL', low: 'ORDER' };
 return '<div class="dispatch-deck" id="crown-dispatch">'
  + '<div class="dispatch-head"><span>✦ THE CROWN DISPATCH</span><small class="dispatch-count">' + cards.length + ' PRIORITIES</small></div>'
  + cards.map(c => '<div class="dispatch-card level-' + esc(c.level) + '">'
   + '<div class="dispatch-card-head"><span class="dispatch-cat">' + esc(c.category) + '</span><span class="dispatch-seal">' + esc(sealLabel[c.level] || 'DECREE') + '</span></div>'
   + '<b class="dispatch-title">' + esc(c.title) + '</b>'
   + '<p class="dispatch-detail">' + esc(c.detail) + '</p>'
   + '<button type="button" class="rowbtn dispatch-cta" data-priority-tab="' + esc(c.tab) + '"><span>' + esc(c.cta) + '</span><span class="dispatch-arrow" aria-hidden="true">›</span></button>'
   + '</div>').join('')
  + '</div>';
}
