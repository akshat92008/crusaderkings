const rulerStyle=profile=>({martial:'Conqueror',zealous:'Conqueror',diplomatic:'Diplomat',just:'Diplomat',greedy:'Merchant',cautious:'Defender'})[profile]||'Opportunist';
import {empireStats} from './simulation.js';
import {regimentCardIcon} from './banner-renderer.js';
import {provinceArt, provinceFlag, realmEmblem} from './ui/asset-registry.js';
import {renderLineage} from './ui/lineage.js';
import {getRealmCoA, renderCoASvg, renderCoAStudio} from './ui/coat-of-arms.js';
import {renderPowerBlocsPanel, renderWarForecastCard, renderLastBattleReportCard} from './ui/grand-strategy-panels.js';
import {humanControlsCharacter} from './player-career.js';
import {renderSubholdings} from './subholdings.js';
import {renderPersonalUnions} from './personal-unions.js';
import {ROLEPLAY_BRANCHES,COPING,roleplayView} from './roleplay-systems.js';
import {ESTATE_LAWS,estateCharterTerms,estateLaw,estateSuccession} from './estate-succession.js';
import {effectiveCharacterSkill,traitModifiers,characterInfluence,characterAgenda,characterLifeView,personalDilemmas,PERSONAL_GOALS,traitDefinition,characterAgeStage,geneticAppearance} from './character-agency.js';
import {explainCharacter} from './character-explain.js';
import {narrativeDramaView,sovereignEpithet} from './narrative-drama.js';
import {AI_DIFFICULTY_PROFILES,playerHegemonProfile} from './hegemon-rival-ai.js';
import {regionalSoundscapeProfile} from './field-audio.js';
import {evaluateCharacterProfile} from './character-decisions.js';
import {needsRegency,regencyView,regentCandidates} from './regency-systems.js';
import {successionCandidates,electionView,crownExclusionTerms,crownExcluded,crownPolicy,GENDER_LAWS,FAITH_LAWS,SUCCESSION_LAWS,titleSuccessionLaw,governmentSuccessionProfile,successionLineView} from './succession-systems.js';
import {dlcView,WAY_OF_LIFE_FOCUSES,REFORMATION_NATURES,REFORMATION_DOCTRINES,JADE_DRAGON_ACTIONS,DHARMIC_SECTS} from './ck2-dlc-systems.js';
import {crossroadsView} from './crossroads-eras.js';
import {reignChaptersView,generateLegacySummary} from './reign-chapters.js';
import {renderModStudio} from './mod-ui.js';
import {renderPinButton} from './campaign-outliner.js';
import {feudalHierarchy,obligationProfile,EXEMPTION_COOLDOWN,VASSAL_CONTRACT_CLAUSES} from './feudal-obligations.js';
import {estateDisputes} from './estate-conflicts.js';
import {vassalCourt,vassalLiege,pendingVassalPetitions,petitionTerms} from './vassal-courts.js';
import {marriageTerms,marriageStrategicPreview,activeMarriageLinks,dynasticClaimOptions,MARRIAGE_POLICIES,marriagePolicy,marriageContract,divorceTerms,WEDDING_CONTRACTS,polygamyProfile,allSpouses} from './dynastic-ties.js';
import {campaignSearch} from './campaign-search.js';
import {AUTHORITY,authorityLevel,politicalEstates,authorityModifiers} from './realm-authority.js';
import {civilWarForces} from './political-conflict.js';
import {COUNCIL_TASKS,councilTaskTargets,councilorAgenda} from './council-tasks.js';
import {characterDirectory,vassalDirectory,portraitMark,preWarComparison} from './campaign-hud.js';
import {artIcon,traitIcon,portraitImage,dynastyArt,assetImage,eventImage} from './game-art.js';
import {compactCandidates,successionPreview,activeBetrothal,betrothalCandidates} from './dynastic-politics.js';
import {characterContext,campaignLinks,characterLink,provinceLink,sectionLink,contextualButton,realmWarContext} from './campaign-context.js';
import {COURT_OFFICES,courtCandidates,courtModifiers,courtLifeView,COURT_STANDARDS,COURT_PROJECTS,courtProjectCandidates} from './royal-court.js';
import {currentExpandedEvents,expandedDecisions,expandedChoiceStatus,currentEmergentEvent,formatEmergentChoicePreview,emergentDecisions,extendedEmergentDecisions} from './expanded-content.js';
import {COMMUNITY_POLICIES,characterHealth,officeOptions,researchPatronBonus} from './living-systems.js';
import {willAnswerCall,nonAggression,guaranteePartners,aidOptions,aidStrength,militaryAccess,militaryAccessTerms,fieldAidOptions,activeHostages,coalitionAgainst,coalitionPartners,tributaryOf,callToArmsOptions,diplomaticThreat,diplomaticThreatView} from './diplomacy-systems.js';
import {INSTITUTION_TYPES,institutionState,institutionTargets,institutionModifiers,tributeAccounts,estateReviewView,governmentSignatureActions,governmentOverviewView} from './government-institutions.js';
import {governmentMotionView} from './government-deliberations.js';
import {civilServiceView} from './imperial-civil-service.js';
import {merchantElectionView,steppePastureView} from './regional-institutions.js';
import {regionalPoliticalView} from './regional-politics.js';
import {crownInspectionView,memberAssemblyView} from './institution-procedures.js';
import {localProgramView} from './local-institution-programs.js';
import {PLOTS,SECRETS,plotTargets,activePlots,plotOdds,plotPowerBreakdown,counterBlackmailThreats,agentOptions,knownSecrets,hookStrength,heldHooks,courtWhispers,plotCategory,canStartPlot,networkView,agentMotive,knownThreats,schemeApproachView,schemeOutcomes} from './intrigue-systems.js';
import {TRADITIONS,INNOVATIONS,identityModifiers,researchOptions,localIdentities} from './identity-systems.js';
import {FAITH_CHARTER,faithCharterView,faithConfidence,faithExchangeView,pilgrimageSanctuary,faithSystemView,faithPoliticalImpact,holyWarCommandView} from './faith-institutions.js';
import {cultureView,cultureProfile,suggestedHybridName} from './culture-systems.js';
import {titleList,claimantCandidates,isImprisoned,regionalLoyalty,prisonerExchangeOptions} from './feudal-systems.js';
import {regionalDecision,AMBITIONS,currentChain,relationshipList,personalOpinion,ambitionAvailable,ambitionProgress,vassalOpinionBreakdown,dynastyChronicleSummary,playerAchievements} from './chronicle-systems.js';
import {temperament,strategicPlan,threatAssessment,borderRealms,militaryStrength,defenseSupport} from './strategic-ai.js';
import {occupation,controller,availableCasusBelli,CASUS_BELLI} from './campaign-war.js';
import {SHIPS,fleetStats,fleetDestinations,blockadeTargets,voyageMonths,portBlocked,embarked,navalUpkeep} from './naval-systems.js';
import {REGIMENTS,ENGINES,MERCENARY_COMPANIES,RELIGIOUS_ORDERS,armyCompositionBreakdown,regimentOptions,armyReadiness,commanderCandidates,commanderDevotionView} from './military-systems.js';
import {GOODS,INDUSTRIES,SETTLEMENTS,CRISES,HOLDING_BUILDINGS,HOLDING_TYPES,holdingBuildingCost,industryCost,tradeDestinations,economicLedgerBreakdown,economicForecast} from './economy-systems.js';
import {HISTORICAL_TRADE_ROUTES,realmTradeRoutes,routeStatus} from './trade-routes.js';
import {ACTIVITIES,RELICS,LEGACIES,activityDestinations,activityIncident,struggleView,heritageModifiers,activityPlanView,activityGuests,ACTIVITY_BUDGETS,ACTIVITY_ESCORTS,artifactMarkets} from './heritage-systems.js';
import {situationResponseView} from './regional-situations.js';
import {GOVERNMENTS,LIFESTYLES,civicModifiers,civicEvent} from './civic-systems.js';
import {initConflict,councilVotes,councilVoteBreakdown,availableClaims,peaceTerms,activeWar} from './political-conflict.js';
import {deepSystemsView,getIndependentPolity,MINOR_TITLES,OBLIGATION_POSTURES,SOCIETIES,BLOODLINES,GREAT_WORK_KINDS,activeSiegeAt,getProvinceProsperity,CONGENITAL_TRAITS,CHILDHOOD_FOCUSES,EDUCATION_TRAITS,characterBloodlines,moralAuthorityBreakdown,getObligationLaws,activeFavors} from './ck2-deep-systems.js';
import {stewardAdvice,productionBreakdown} from './hometown.js';
import {REGIMENT_ROLE_GUIDE} from './simple-card-battle.js';
/** Safe, copy-free royal court, trade and legacy interface views. */
import {marriageCandidates,politicalRevenue,politicalLevy,politicalDispatch} from './dynastic-politics.js';
import {currentRoyalEvent,currentCourt,tradeIncome,tradePactCount,merchantTreatyStatus,objectives,campaignStanding} from './kingdom-depth.js';
const fmt=x=>Math.round(x).toLocaleString('en-US');
function stat(name,value){return '<label>'+name+'</label><strong>'+value+'</strong>';}
function section(name){return '<div class="sectiontitle">'+name+'</div>';}
export function renderPreWarComparison(g,world,targetRealm,esc){
 const cmp=preWarComparison(g,world,targetRealm);if(!cmp)return '';
 const name=id=>g.factions?.[id]?.name||id;
 return '<div class="rule"><b>Pre-war strength comparison · '+esc(cmp.verdict)+'</b><div class="war-compare"><div><b>Your coalition · '+fmt(cmp.ourTotal)+'</b><small>Realm '+fmt(cmp.ourTroops)+' · Allies '+fmt(cmp.ourAllyTroops)+(cmp.ourAllies.length?' ('+cmp.ourAllies.map(id=>esc(name(id))).join(', ')+')':'')+'</small></div><div><b>'+esc(name(targetRealm))+' · '+fmt(cmp.theirTotal)+'</b><small>Realm '+fmt(cmp.theirTroops)+' · Allies '+fmt(cmp.theirAllyTroops)+(cmp.theirAllies.length?' ('+cmp.theirAllies.map(id=>esc(name(id))).join(', ')+')':'')+'</small></div></div><div class="smallnote">Force ratio '+(cmp.ratio===null?'Unopposed':cmp.ratio.toFixed(2)+':1')+(cmp.truceMonths?' · Truce active ('+cmp.truceMonths+' mo.)':'')+'</div></div>'+renderWarForecastCard(g,world,targetRealm,esc);
}
function decision(action,name,desc,price){const icon={audience:'diplomacy',steward:'steward',marshal:'marshal',chronicle:'chronicle',succession:'crown'}[action]||'crown';return '<button class="rowbtn decision-btn illustrated-decision" data-action="court-decision" data-type="'+action+'"><img class="decision-art" src="assets/ui-v2/icons/painted-'+icon+'.png" alt=""><span class="decision-copy"><span class="decision-head"><b>'+name+'</b><span class="cost-chip">'+price+'g</span></span><small>'+desc+'</small></span></button>';}
 export function renderCourt(g,esc){
  const c=currentCourt(g),f=g.factions[g.player];if(!c)return '<p class="paragraph">Court records are unavailable.</p>';
  const event=currentRoyalEvent(g),deep=deepSystemsView(g,g.player);
  const adults=Object.values(g.politics?.people||{}).filter(x=>x.alive&&x.realm===g.player&&x.age>=16&&x.id!==g.politics?.realms?.[g.player]?.ruler);
  let minorHtml=section('HONORARY MINOR TITLES')+'<p class="paragraph">Bestow courtly honors to cultivate loyalty and monthly dynastic prestige.</p>';
  for(const [tid,tdef] of Object.entries(MINOR_TITLES)){
   const heldId=deep?.minorTitles?.[tid]?.personId,holder=heldId&&g.politics?.people?.[heldId];
   const field='minor-title-'+tid;
   minorHtml+='<div class="rule illustrated-minor-title"><div class="minor-title-heading">'+(holder?portrait(holder,esc):'<img alt="" src="assets/ui-v2/icons/painted-prestige.png">')+'<b>'+esc(tdef.name)+'</b></div><p class="smallnote">+'+tdef.prestigeMonthly+' prestige/mo · +'+tdef.opinionBonus+' opinion · Holder: '+(holder?characterLink(holder,esc):'Vacant')+'</p>'
    +(holder?'<button class="rowbtn" data-action="deep" data-type="revoke-minor-title" data-id="'+esc(tid)+'">Revoke title</button>'
     :(adults.length?'<select class="select" id="'+field+'">'+adults.slice(0,25).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' ('+x.age+'y)</option>').join('')+'</select><button class="rowbtn" data-action="deep" data-type="grant-minor-title" data-id="'+esc(tid)+'" data-input="'+field+'">Bestow '+esc(tdef.name)+'</button>':''))+'</div>';
  }
 const royal=g.politics?.people?.[g.politics?.realms?.[g.player]?.ruler];
 const heir=adults.find(p=>p.name===c.heir.name)||Object.values(g.politics?.people||{}).find(p=>p.alive&&p.realm===g.player&&p.name===c.heir.name);
 const consort=g.politics?.people?.[royal?.spouse];
 let html='<div class="label">THE ROYAL HOUSE</div><div class="royal-household court-royal-gallery">'+
  royalPortrait(royal?{...royal,_isRuler:true}:null,'Sovereign',esc)+royalPortrait(consort,'Consort',esc)+royalPortrait(heir,'Designated heir',esc)+'</div>'+
  '<details class="rule"><summary>'+esc(c.dynasty)+'</summary><div class="statlist">'+
  stat('Stewardship',fmt(c.ruler.stewardship)+'/5')+stat('Martial ability',fmt(c.ruler.martial)+'/5')+
  stat('Diplomatic ability',fmt(c.ruler.diplomacy)+'/5')+stat('Successions',fmt(c.successions))+
  '</div></details>'+section('ROYAL ADVISORS')+
  '<div class="rule"><div class="statlist">'+stat('Chief steward',fmt(c.steward)+'/5')+stat('Royal marshal',fmt(c.marshal)+'/5')+
  stat('Prestige',fmt(f.prestige))+stat('Legitimacy',fmt(f.legitimacy)+'%')+stat('Technology',fmt(f.tech)+'/10')+'</div></div>'+
  section('ISSUE A COURT DECISION')+'<div class="decision-list">'+
  decision('audience','Hold public audience','Restore stability and lower provincial unrest',120)+
  decision('steward','Promote chief steward','Permanently improve tax efficiency',250)+
  decision('marshal','Reform army command','Improve experience and morale of your armies',250)+
  decision('chronicle','Commission a chronicle','Gain prestige and legitimacy',180)+
  decision('succession','Secure the succession','Improve legitimacy and stability',220)+'</div>';
 if(event){
  html+=section('DECISION REQUIRED · ROYAL EVENT')+
   '<div class="rule"><div class="label">COURT DISPATCH</div>'+eventImage(event,g.player)+'<h3>'+esc(event.title)+'</h3>'+
   '<p class="paragraph">'+esc(event.description)+'</p><div class="decision-list">'+
   event.choices.map((ch,i)=>'<button class="rowbtn decision-btn" data-action="royal-choice" data-choice="'+i+'"><span class="decision-head"><b>'+esc(ch.label)+'</b></span>'+
    '<small>'+Object.entries(ch).filter(([k])=>k!=='label').map(([k,v])=>esc(k)+' '+(v>0?'+':'')+fmt(v)).join(' · ')+'</small></button>').join('')+'</div></div>';
 }else html+=section('ROYAL DISPATCHES')+'<p class="paragraph">No unresolved court event. New events appear as the campaign advances.</p>';
 const threats=g.kingdom?.threats||[];
 if(threats.length)html+=section('FRONTIER WARNING')+threats.map(t=>
  '<div class="rule"><b>Enemy army gathering at '+esc(t.province)+'</b><p class="paragraph">'+fmt(t.eta)+' month(s) until invasion. Reinforce the garrison or recruit troops.</p></div>').join('');
 html+='<div class="smallnote">Ruler and heir names are fictional alternate-history content. Succession, decisions and events alter the simulated realm.</div>';
 return html+minorHtml+renderLivingCourt(g,esc)+renderPolitics(g,esc);
}
export function renderTrade(g,world,esc){
 const f=g.factions[g.player],pacts=Object.values(g.kingdom?.tradePacts||{}).filter(p=>p.partners.includes(g.player));
 const routes=realmTradeRoutes(g,g.player),ledger=economicLedgerBreakdown(g,g.player),stats=empireStats(g,g.player),forecast=economicForecast(g,g.player,stats);
 const foodRisk=forecast.food.monthsUntilShortage!==null?`⚠ Shortage in ~${forecast.food.monthsUntilShortage} mo`:'Surplus stable';
 const goldRisk=forecast.gold.monthsUntilBankruptcy!==null?`⚠ Treasury exhausted in ~${forecast.gold.monthsUntilBankruptcy} mo`:'Solvent';
 let html='<div class="label">COMMERCE, TRADE ROUTES &amp; ROYAL LEDGER</div>'+
  '<p class="paragraph">Command historical trade corridors, sponsor merchant caravans, blockade rival commerce, and manage sovereign debt and army supply lines.</p>'+
  '<div class="rule"><div class="statlist">'+stat('Trade treaties',fmt(tradePactCount(g)))+stat('Treaty income','+'+fmt(tradeIncome(g,g.player))+'g/mo')+
   stat('Macro routes','+'+fmt(stats.tradeRouteIncome||0)+'g/mo')+stat('Treasury',fmt(f.treasury)+'g')+
   stat('Sovereign debt',fmt(ledger.totalDebt)+'g')+stat('Monthly interest','−'+fmt(ledger.monthlyInterest)+'g')+
   stat('Inflation',fmt(ledger.inflation)+'%')+stat('Supply line surcharge','−'+fmt(stats.supplyLineUpkeep||0)+'g/mo')+
  '</div><div class="smallnote">Tariff policy: '+esc(ledger.tariffLabel)+' · Credit rating: '+fmt(ledger.credit)+'/100'+(ledger.merchantGuild?' · Royal Merchant Guild chartered':'')+(ledger.crises.length?' · ⚠ '+ledger.crises.length+' active economic disaster(s)':'')+'</div></div>'+
  '<div class="rule forecast-card"><b>RESOURCE &amp; DEFICIT FORECAST</b><div class="statlist">'+
   stat('Food net / mo',(forecast.food.net>=0?'+':'')+fmt(forecast.food.net))+
   stat('Food outlook',esc(foodRisk))+
   stat('Gold net / mo',(forecast.gold.net>=0?'+':'')+fmt(forecast.gold.net)+'g')+
   stat('Treasury outlook',esc(goldRisk))+
  '</div><div class="smallnote">Food breakdown: Harvest +'+fmt(forecast.food.gross)+' · Army drain −'+fmt(forecast.food.armyDrain)+' · Spoilage −'+fmt(forecast.food.spoilage)+'</div>'+
  '<div class="forecast-tips">'+forecast.suggestions.map(s=>'<div class="smallnote">• '+esc(typeof s==='string'?s:s.text)+'</div>').join('')+'</div></div>';
 html+=section('HISTORICAL MACRO TRADE ROUTES ('+routes.length+' ACTIVE)');
 if(!routes.length)html+='<p class="paragraph">Your realm does not currently hold a node on the 12 major inter-regional trade corridors. Conquer or ally with a hub to enter global trade.</p>';
 for(const rt of routes){
  const my=rt.myShare,rivals=Object.values(rt.shares).filter(s=>s.realm!==g.player);
  const topRival=rivals.sort((a,b)=>b.monthlyGold-a.monthlyGold)[0];
  html+='<div class="rule trade-route-card'+(my.blockaded?' blockaded':'')+'"><b>'+esc(rt.name)+'</b>'+(my.merchantRepublic?'<span class="trait-cat-badge">Merchant Republic +45%</span>':'')+(my.blockaded?'<span class="hook-badge strong">BLOCKADED</span>':'')+
   '<div class="smallnote">'+esc(rt.region)+' · Goods: '+esc(rt.goods)+' · Total flow '+fmt(rt.totalValue)+'g</div>'+
   '<div class="smallnote">Your share: <b>'+my.share+'%</b> (+'+fmt(my.monthlyGold)+'g/mo · Caravans lv.'+my.invested+')</div>'+
   '<button class="rowbtn" data-action="trade-route" data-type="invest" data-id="'+esc(rt.id)+'">Charter Caravan Expansion (160g)</button>'+
   (my.blockaded?'<button class="rowbtn" data-action="trade-route" data-type="lift-blockade" data-id="'+esc(rt.id)+'">Break Trade Blockade (120g)</button>':'')+
   (topRival&&!topRival.blockaded?'<button class="rowbtn" data-action="trade-route" data-type="blockade" data-id="'+esc(rt.id)+'" data-extra="'+esc(topRival.realm)+'">Blockade '+esc(g.factions[topRival.realm]?.name||topRival.realm)+' (100g)</button>':'')+
   '</div>';
 }
 html+='<details class="rule"><summary>Global 12 Historical Trade Corridors (1450)</summary>'+HISTORICAL_TRADE_ROUTES.map(r=>{const st=routeStatus(g,r.id);return '<div class="smallnote"><b>'+esc(r.name)+'</b> ('+esc(r.region)+') · '+esc(r.goods)+' · '+fmt(st?.totalValue||r.baseValue)+'g flow · '+(st?.activeNodes?.length||0)+' realms</div>';}).join('')+'</details>';
 html+=section('BILATERAL TRADE TREATIES');
 if(!pacts.length)html+='<p class="paragraph">No merchant treaties yet. Establish one with a court that has at least +10 relations.</p>';
 for(const treaty of pacts){
  const other=treaty.partners.find(id=>id!==g.player),name=g.factions[other]?.name||other;
  html+='<div class="rule"><div class="label">'+esc(merchantTreatyStatus(g,treaty).toUpperCase())+'</div><h3>'+esc(name)+'</h3><div class="smallnote">Established on campaign turn '+fmt(treaty.founded)+'. Markets and relations support commerce.</div></div>';
 }
 return html;
}
export function renderLegacy(g,esc){
 const result=campaignStanding(g),goals=objectives(g),summary=dynastyChronicleSummary(g),achs=playerAchievements(g);
 const coa=getRealmCoA(g,g.player);
 let html='<div class="label">THE LEGACY OF YOUR HOUSE</div>'+
  '<p class="paragraph">Your campaign is scored at the year 1500. Complete at least four of the six objectives while keeping your dynasty on the map to secure a victorious legacy.</p>'+
  '<div class="rule"><div class="legacy-coa-head">'+renderCoASvg(coa,{size:54,showMotto:true,esc})+'<div class="statlist">'+stat('Campaign year',fmt(g.year))+
  stat('Assessment year',fmt(result.targetYear))+
  stat('Legacy score',fmt(result.score))+stat('Completed objectives',fmt(result.fulfilled)+'/'+fmt(result.total))+
  stat('Years ruled',fmt(summary.yearsRuled))+stat('Successions endured',fmt(summary.crisesSurvived))+
  '</div></div><p class="smallnote">'+esc(summary.alternateHistory)+'</p>'+
  (summary.greatestBattle?'<div class="smallnote"><b>Greatest Battle:</b> '+esc(summary.greatestBattle.province)+' ('+fmt(summary.greatestBattle.year)+') vs '+esc(summary.greatestBattle.enemy||'Rivals')+' — '+fmt(summary.greatestBattle.engaged||0)+' troops engaged · '+(summary.greatestBattle.victory?'Victory':'Defeat')+' <button type="button" class="rowbtn" id="legacy-replay-battle" data-action="replay-greatest-battle">⚔ Replay Greatest Battle in 3D</button></div>':'')+
  '<button type="button" class="rowbtn goldbtn" id="open-chronicle-endscreen" data-action="chronicle-endscreen">✦ Open Greatest Story Chronicle &amp; Export Card</button></div>'+section('DYNASTIC OBJECTIVES');
 for(const o of goals){
  const w=Math.round(o.progress*100);
  html+='<div class="rule"><div class="label">'+(o.complete?'✓ COMPLETE':'IN PROGRESS')+'</div>'+
   '<h3>'+esc(o.name)+'</h3><div class="smallnote">'+fmt(o.value)+' / '+fmt(o.target)+'</div>'+
   '<div class="unithealth"><div style="width:'+w+'%"></div></div></div>';
 }
 html+=section('DYNASTY CHRONICLE &amp; ROYAL EPITAPHS');
 if(summary.epitaphs.length){
  for(const ep of summary.epitaphs){
   html+='<div class="rule obituary-panel"><b>'+esc(ep.rulerName)+' '+esc(ep.epithet||'')+'</b><div class="smallnote">Reigned '+fmt(ep.reignStart)+'–'+fmt(ep.deathYear)+' · Died age '+fmt(ep.ageAtDeath)+' · Cause: '+esc(ep.deathReason)+'</div><p class="smallnote">'+esc(ep.summary)+'</p></div>';
  }
 }else html+='<p class="paragraph">No royal obituaries recorded yet. When a sovereign passes, their epithet, cause of death, and realm legacy are inscribed here.</p>';
 const flags=(g.storyFlags||[]).filter(fl=>fl.realm===g.player);
 if(flags.length){
  html+=section('INTER-GENERATIONAL STORY MEMORY ('+flags.length+')')+flags.slice(-6).reverse().map(fl=>'<div class="rule"><b>'+esc(fl.title||fl.key)+'</b><div class="smallnote">Year '+fmt(fl.year)+' · '+(fl.triggered?'Echoed across generations':'Dormant memory awaiting callback')+'</div><p class="smallnote">'+esc(fl.detail||'')+'</p></div>').join('');
 }
 html+=section('DYNASTIC ACHIEVEMENTS ('+achs.filter(a=>a.done).length+'/'+achs.length+')')+'<div class="achievement-grid">'+
  achs.map(a=>'<div class="achievement-item'+(a.done?' unlocked':'')+'"><b>'+(a.done?'✓ ':'○ ')+esc(a.name)+'</b> <span class="smallnote">('+esc(a.progress)+')</span><div class="smallnote">'+esc(a.desc)+'</div></div>').join('')+'</div>';
 const rSummary=generateLegacySummary(g,g.player);
 if(rSummary?.reigns?.length||rSummary?.currentEpithet){
  html+=section('DYNASTY REIGN EPITHETS & CHAPTERS')+'<div class="rule"><div class="smallnote">Cumulative Chapter Renown: <b>'+fmt(rSummary.totalScore)+'</b>'+(rSummary.currentEpithet?' · Sovereign Title: <b>'+esc(rSummary.currentEpithet)+'</b>':'')+'</div>'+rSummary.reigns.slice(0,8).map(rn=>'<div class="smallnote">'+esc(rn.rulerName)+(rn.epithet?' '+esc(rn.epithet):'')+' ('+rn.startYear+'–'+rn.endYear+') · '+rn.objectivesCompleted+'/3 Chapters</div>').join('')+'</div>';
 }
 html+=section('MOD STUDIO & CUSTOM SCENARIOS')+'<details class="rule" data-section="mod-studio"><summary>Open JSON Mod Studio &amp; Scenario Editor</summary>'+renderModStudio(g,null,esc)+'</details>';
 if(result.ended)html+=section('CAMPAIGN ASSESSMENT')+'<div class="rule"><h3>'+
  esc(result.outcome)+'</h3><p class="paragraph">Final score: '+fmt(result.score)+'</p></div>';
 else html+='<p class="paragraph">Your legacy continues. Advance months, build the economy, develop the court, and protect your borders.</p>';
 return html;
}

// Use the same acceptance checks as the wedding action. The parent named
// by the contract determines both the child's house and its home court.
function marriageOptions(g,opts,esc,field){
 const rows=opts.map(m=>{
  const a=g.politics.people[m.a],b=g.politics.people[m.b];
  const prev=marriageStrategicPreview(g,a,b);
  const paid=!prev.accepted&&marriageTerms(g,a,b,'paternal_settlement').accepted;
  const father=a.sex==='male'?a:b,mother=father===a?b:a;
  const status=prev.accepted?(prev.hookUsed?'Compelled by Hook':'Willing'):paid?'Settlement required (280g)':'Declined';
  const parent=p=>p.house+' in '+(g.factions[p.realm]?.name||p.realm);
  const details=[
   `${prev.strategicRating} (${prev.strategicScore}/100)`,
   status,
   ...prev.bullets,
   ...prev.reasons,
   'Paternal → '+parent(father),
   'Maternal → '+parent(mother)
  ];
  if(prev.accepted||paid){
   const balance=g.factions[a.realm].treasury-(paid?280:180);
   details.push(balance<0?'Short by '+Math.ceil(-balance)+'g':'Treasury after cost: '+Math.floor(balance)+'g');
  }
  const hookTag=prev.hookUsed?' · HOOK':'';
  return {rank:prev.accepted?0:paid?1:2,score:prev.strategicScore,details:details.join(' · '),
   label:`${b.name} (${g.factions[b.realm]?.name||b.realm}) · ${prev.strategicRating} · ${status}${hookTag}`,id:b.id};
 }).sort((a,b)=>a.rank-b.rank||b.score-a.score);
 return '<select class="select" data-wedding-preview aria-label="Proposed spouse" id="'+esc(field)+'">'+
  rows.map(x=>'<option value="'+esc(x.id)+'" data-terms="'+esc(x.details)+'">'+esc(x.label)+'</option>').join('')+
  '</select><p class="smallnote p1-marriage-preview" aria-live="polite">'+esc(rows[0].details)+'</p>';
}

function renderPolitics(g,esc){
 const p=g.politics;if(!p)return '';const s=p.realms[g.player],r=p.people[s.ruler],vassals=Object.entries(p.holdings).filter(([id,v])=>v.realm===g.player&&g.provinces[id]?.owner===g.player&&v.lord!==r.id);
 const button=(action,id,label,extra='',input='')=>'<button class="rowbtn" data-action="politics" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-extra="'+esc(extra)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';
 const person=id=>p.people[id];const show=c=>c?characterLink(c,esc)+' · '+c.age+'y · '+esc(c.traits.join(', '))+(c.alive?'':' · deceased'):'None';const option=c=>c?esc(c.name)+' · '+c.age+'y · '+esc(c.traits.join(', ')):'None';
 let html=renderRegency(g,esc)+section('DYNASTY AND LIVING FAMILY')+'<div class="rule"><h3>'+esc(r.house)+'</h3><p class="paragraph">'+show(r)+'</p><div class="smallnote">Consort: '+show(person(r.spouse))+'</div><div class="smallnote">Parents: '+r.parents.map(id=>show(person(id))).join(' / ')+'</div>'+r.children.map(id=>'<div class="smallnote">Child: '+show(person(id))+' · spouse: '+show(person(person(id)?.spouse))+'</div>').join('')+'</div>';
 const dispatch=politicalDispatch(g);if(dispatch)html+=section('POLITICAL DISPATCH')+'<div class="rule"><h3>'+esc(dispatch.title)+'</h3><p class="paragraph">'+esc(dispatch.description)+'</p>'+dispatch.choices.map((x,i)=>button('dispatch',i,x.label+(x.cost?' ('+x.cost+'g)':''))).join('')+'</div>';
 html+=section('SUCCESSION LAW')+'<div class="rule"><b>'+esc(SUCCESSION_LAWS[s.law]||s.law)+'</b><p class="paragraph">Reform costs 250 gold, requires 65 legitimacy, and is limited to once per decade. House seniority, Tanistry, Patrician Elective, and Open succession enforce distinct heir rules.</p>'+governmentSuccessionProfile(g,g.player).allowed.filter(l=>l!==s.law&&!['primogeniture','ultimogeniture','gavelkind'].includes(l)).map(l=>button('law',l,'Adopt '+(SUCCESSION_LAWS[l]||l))).join('')+'</div>';
 const policy=crownPolicy(g,g.player);html+='<details class="rule"><summary>Crown eligibility · '+esc(GENDER_LAWS[policy.gender])+' · '+esc(FAITH_LAWS[policy.faith])+'</summary><p class="paragraph">Optional alternate-history crown laws. Preference orders hereditary branches; exclusive laws and faith requirements also restrict electoral candidates. Each reform costs 150 gold, requires 65 legitimacy and has a ten-year shared cooldown.</p>'+Object.entries(GENDER_LAWS).filter(([id])=>id!==policy.gender).map(([id,name])=>button('gender-law',id,name)).join('')+Object.entries(FAITH_LAWS).filter(([id])=>id!==policy.faith).map(([id,name])=>button('faith-law',id,name)).join('')+'</details>';
 html+=section('DYNASTIC MARRIAGES')+'<p class="paragraph">A wedding costs 180 gold. At +10 to +19 relations, a foreign court with a nonnegative opinion can accept a 100 gold settlement paid to the spouse. The usual threshold is +20.</p><details class="rule"><summary>Marriage charter · '+esc(MARRIAGE_POLICIES[marriagePolicy(g,g.player)])+'</summary><p class="smallnote">Optional court policies, not historical faith defaults. Reform costs 150 gold and requires council approval.</p>'+Object.entries(MARRIAGE_POLICIES).filter(([id])=>id!==marriagePolicy(g,g.player)).map(([id,name])=>button('marriage-policy',id,name)).join('')+'</details>';
 const matches=marriageCandidates(g,g.player);if(matches.length){const groups=Object.groupBy?Object.groupBy(matches,x=>x.a):matches.reduce((a,x)=>((a[x.a]??=[]).push(x),a),{});for(const [id,opts] of Object.entries(groups)){const field='spouse-'+id;html+='<div class="rule"><b>'+show(person(id))+'</b>'+marriageOptions(g,opts,esc,field)+button('marry',id,'Celebrate marriage (180g)','',field)+button('marry-maternal',id,'Maternal-house wedding (180g)','',field)+'<details><summary>Marriage settlements</summary>'+button('marry-settlement',id,'Paternal house + settlement (280g)','',field)+button('marry-maternal-settlement',id,'Maternal house + settlement (280g)','',field)+'</details>'+'</div>';}}else html+='<p class="paragraph">No eligible foreign matches at present.</p>';
 html+=section('ROYAL COUNCIL');const candidates=Object.values(p.people).filter(c=>c.alive&&c.realm===g.player&&c.age>=18&&c.id!==r.id&&!Object.values(s.council).includes(c.id)&&!Object.values(g.royalCourt?.realms[g.player]?.offices||{}).some(o=>o.person===c.id));
 for(const [role,id] of Object.entries(s.council)){const field='office-'+role;html+='<div class="rule"><b>'+esc(role)+'</b><div class="smallnote">'+show(person(id))+'</div>'+ (candidates.length?'<select class="select" id="'+field+'">'+candidates.map(c=>'<option value="'+esc(c.id)+'">'+option(c)+'</option>').join('')+'</select>'+button('appoint',role,'Appoint (80g)','',field):'')+'</div>';}
 const life=courtLifeView(g,g.player);if(life){html+=section('COURT GRANDEUR AND REPUTATION')+'<div class="rule"><b>'+esc(life.tradition)+'</b><div class="statlist">'+stat('Grandeur',life.grandeur+'/100')+stat('Reputation',life.reputation+'/100')+stat('Upkeep',life.upkeep+'g per quarter')+'</div><details><summary>Grandeur calculation</summary>'+life.components.map(x=>'<p class="smallnote">'+esc(x.name)+' · +'+x.value+'</p>').join('')+'</details>'+Object.entries(COURT_STANDARDS).filter(([id])=>id!==life.standard).map(([id,d])=>button('court-standard',id,d.name+' ('+d.cost+'g/quarter)')).join('')+'</div>';
 html+=section('ROYAL AUDIENCES')+'<div class="rule">'+(life.audience?'<p class="paragraph">'+esc(life.audience.kind)+' petition from '+show(person(life.audience.person))+'</p>'+button('court-audience-answer','support','Grant assistance (90g)')+button('court-audience-answer','hear','Hear the petition (35g)')+button('court-audience-answer','decline','Decline petition'):button('court-audience','','Receive a petitioner'))+'</div>';
 html+=section('CULTURAL PATRONAGE');if(life.project)html+='<div class="rule"><b>'+esc(COURT_PROJECTS[life.project.kind].name)+'</b><p class="smallnote">'+Math.max(0,life.project.ends-g.turn)+' months remaining · '+show(person(life.project.person))+'</p></div>';else for(const [id,d] of Object.entries(COURT_PROJECTS)){const candidates=courtProjectCandidates(g,g.player,id),field='court-project-'+id;if(candidates.length)html+='<div class="rule"><b>'+esc(d.name)+'</b><p class="smallnote">'+d.months+' months · '+d.cost+'g</p><select class="select" id="'+field+'">'+candidates.map(c=>'<option value="'+esc(c.id)+'">'+option(c)+'</option>').join('')+'</select>'+button('court-project',id,'Commission','',''+field)+'</div>';}
 html+=section('ROYAL COLLECTION')+life.collection.slice(0,8).map(x=>'<div class="rule"><b>'+esc(COURT_PROJECTS[x.kind]?.name||x.kind)+'</b><p class="smallnote">'+esc(x.culture)+' · '+x.year+' · Quality '+x.quality+'% · '+show(person(x.creator))+'</p></div>').join('');}
 html+=section('ROYAL HOUSEHOLD OFFICES')+'<details class="rule"><summary>Appoint salaried household specialists</summary><p class="paragraph">Offices are separate from council seats. Salaries are paid every three months; skill and opinion determine effectiveness.</p>';
 const offices=g.royalCourt?.realms[g.player]?.offices||{},mods=courtModifiers(g,g.player);
 html+='<div class="smallnote">Tax +'+Math.round((mods.tax-1)*100)+'% · Levies +'+Math.round((mods.levy-1)*100)+'% · Trade +'+Math.round((mods.trade-1)*100)+'%</div>';
 for(const [role,d] of Object.entries(COURT_OFFICES)){const o=offices[role],field='household-'+role,opts=courtCandidates(g,g.player,role);html+='<div class="rule"><b>'+esc(d.name)+'</b><p class="paragraph">'+esc(d.description)+' · '+d.salary+'g per quarter</p>'+(o?'<div class="smallnote">'+show(person(o.person))+'</div>'+button('court-dismiss',role,'Dismiss'):(opts.length?'<select class="select" id="'+field+'">'+opts.map(c=>'<option value="'+esc(c.id)+'">'+option(c)+' · '+esc(d.skill)+' '+c.skills[d.skill]+'</option>').join('')+'</select>'+button('court-appoint',role,'Appoint ('+(d.salary+40)+'g)','',''+field):'<div class="smallnote">No eligible unassigned adult.</div>'))+'</div>';}html+='</details>';
 html+=section('VASSAL CONTRACTS')+'<p class="paragraph">Tax yield '+Math.round(politicalRevenue(g,g.player)*100)+'% · recruitment yield '+Math.round(politicalLevy(g,g.player)*100)+'%. Raising obligations reduces loyalty.</p>';
 for(const [id,v] of vassals){html+='<div class="rule"><h3>'+esc(id.toUpperCase())+' · '+show(person(v.lord))+'</h3><div class="smallnote">Loyalty '+Math.round(v.loyalty)+'% · Wealth '+Math.round(v.wealth)+'g</div>';
 for(const kind of ['tax','levy','autonomy'])html+='<div class="smallnote">'+kind+': '+(v.exemptions?.[kind]?'Exempt':['Low','Standard','High'][v[kind]])+'</div>'+(v.exemptions?.[kind]?'':[0,1,2].filter(n=>n!==v[kind]).map(n=>button(kind,id,'Set '+kind+' '+['low','standard','high'][n],n)).join(''));
 html+=renderEstateCharter(g,v,(type,label,extra)=>button(type,id,label,extra));
 html+=button('gift',id,'Send gift (100g)')+button('replace',id,'Revoke and appoint (10 legitimacy)')+(v.loyalty<45?button('concede',id,'Negotiate concession (150g)'):'')+'</div>';}
 html+=section('POLITICAL SITUATIONS');const situations=Object.values(p.situations).filter(x=>x.realm===g.player);html+=situations.length?situations.map(x=>'<div class="rule"><b>'+esc(x.phase.toUpperCase())+' · '+esc(x.province)+'</b><p class="paragraph">'+show(person(x.lord))+' opposes royal authority. Negotiate or risk unrest.</p></div>').join(''):'<p class="paragraph">No active vassal grievances.</p>';
 return html;
}

export function renderConflict(g,world,esc){
 const c=initConflict(g),realm=g.player,p=g.politics,btn=(action,id,label,extra='',input='',disabled=false)=>'<button class="rowbtn"'+(disabled?' disabled':'')+' data-action="conflict" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-extra="'+esc(extra)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';
 const name=id=>g.factions[id]?.name||id,place=id=>world.provinces.find(x=>x.id===id)?.name||id;
 const lawVote=councilVoteBreakdown(g,realm,'law'),warVote=councilVoteBreakdown(g,realm,'war'),revVote=councilVoteBreakdown(g,realm,'revoke');
 const blockers=[...new Set([...lawVote.blockingReasons,...warVote.blockingReasons,...revVote.blockingReasons])];
 let html=renderPowerBlocsPanel(g,esc)+section('COUNCIL AUTHORITY')+'<div class="rule"><b>'+esc(c.council[realm]||'advisory')+'</b><p class="paragraph">Binding councils can veto succession reform, title revocation and formal claim wars. Support: Law '+lawVote.yesCount+'/'+lawVote.needed+' · War '+warVote.yesCount+'/'+warVote.needed+' · Revocation '+revVote.yesCount+'/'+revVote.needed+'.</p>'+(blockers.length?'<div class="smallnote"><b>Why proposals are blocked:</b> '+blockers.map(b=>esc(b)).join(' · ')+'</div>':'')+btn('council','binding','Empower council (150g)')+btn('council','advisory','Return to advisory (150g)')+'</div>';
 for(const v of lawVote.votes){const person=p.people[v.id],war=warVote.votes.find(x=>x.id===v.id),rev=revVote.votes.find(x=>x.id===v.id),why=v.reasons?.length?' · '+v.reasons.slice(0,2).map(esc).join(', '):'';html+='<div class="rule"><b>'+characterLink(person,esc)+' · '+esc(v.role)+' ('+(v.score>=0?'+':'')+v.score+')</b><div class="smallnote">Law '+(v.yes?'YES':'NO')+' · War '+(war?.yes?'YES':'NO')+' · Revocation '+(rev?.yes?'YES':'NO')+why+'</div>'+ (v.favor?'<div class="smallnote">Favor pledged</div>':btn('favor',v.id,'Secure favor (80g)'))+'</div>';}
 html+=section('FACTIONS AND CIVIL WARS')+'<p class="paragraph">Highly autonomous or aggrieved vassals can organize across eight faction types: Claimant, Independence, Liberty, Tax, Religious, Noble, Council, and Popular.</p>';
 const factionCatalog=[['claimant','Claimant'],['independence','Independence'],['liberty','Liberty'],['tax','Tax'],['religious','Religious'],['noble','Noble'],['council','Council'],['popular','Popular']];
 const factions=Object.values(c.factions).filter(x=>x.realm===realm&&['organizing','ultimatum','civil war'].includes(x.status));
 html+='<details class="rule"><summary>8 Faction Types & Standing ('+factions.length+' active)</summary><div class="smallnote">'+factionCatalog.map(([k,label])=>{const match=factions.filter(x=>x.kind===k);return esc(label)+': '+(match.length?match.map(m=>m.status+' '+Math.round(m.pressure||0)+'%').join(', '):'Dormant');}).join(' · ')+'</div></details>';
 if(!factions.length)html+='<p class="paragraph">No organized opposition. Vassals below 42 loyalty can form factions.</p>';
 for(const x of factions){const secretCount=(x.secretMembers||[]).length;html+='<div class="rule"><h3>'+esc(x.kind.toUpperCase())+' faction · '+esc(x.status)+(x.claimant?' · '+esc(p.people[x.claimant]?.name||x.claimant):'')+'</h3><p class="paragraph">'+(x.leader?'Leader: '+characterLink(p.people[x.leader],esc)+' · ':'')+x.members.map(id=>provinceLink(id,world,esc)).join(', ')+'</p><div class="smallnote">Pressure '+x.pressure+'% · Estimated rebel strength '+(x.rebels??x.power??0)+(Number.isFinite(x.strengthRatio)?' · '+x.strengthRatio+'% of nearby royal power':'')+(secretCount?' · '+secretCount+' suspected secret backer(s)':'')+(x.status==='ultimatum'?' · '+Math.max(0,x.deadline-g.turn)+' months to respond':'')+(x.status==='civil war'?' · War score '+x.score+' · Royal troops nearby '+fmt(civilWarForces(g,x,world).troops):'')+'</div>'+btn('accept',x.id,'Accept demands')+(x.status==='civil war'?(x.lastRound===g.turn?'<p class="smallnote">Campaign round completed this month.</p>':btn('mobilize',x.id,'Mobilize royal army (150g)'))+'<p class="smallnote">Only armies in rebel provinces or neighboring home provinces participate. Move troops nearby to strengthen the royal army.</p>':btn('negotiate',x.id,'Negotiate (150g)'))+(x.status==='ultimatum'?btn('refuse',x.id,'Reject ultimatum — civil war'):'')+'</div>';}
 html+=section('INTRIGUE AND CHANCERY');
 const running=Object.values(c.schemes).filter(x=>x.realm===realm&&x.status==='active');
 for(const x of running)html+='<div class="rule"><b>'+esc(x.kind)+' · '+esc(place(x.target))+'</b><div class="smallnote">'+Math.max(0,x.due-g.turn)+' months remaining · '+x.chance+'% estimated success</div></div>';
 const own=Object.values(g.provinces).filter(x=>x.owner===realm),foreign=Object.values(g.provinces).filter(x=>x.owner!==realm&&p.realms[x.owner]);
 for(const [type,label,targets] of [['fabricate','Fabricate claim (110g)',foreign],['undermine','Undermine foreign court (100g)',foreign],['sway','Sway vassal (60g)',own],['investigate','Investigate estate (80g)',own]]){const field='scheme-'+type;html+='<div class="rule"><b>'+esc(label)+'</b><select class="select" id="'+field+'">'+targets.map(v=>'<option value="'+esc(v.id)+'">'+esc(place(v.id))+' · '+esc(name(v.owner))+'</option>').join('')+'</select>'+btn('scheme',type,'Begin scheme','',field)+'</div>';}
 html+=renderIntrigue(g,esc);
 html+=section('TERRITORIAL CLAIMS');const claims=availableClaims(g,realm);const inherited=dynasticClaimOptions(g,world,realm).filter(x=>!x.existing);if(inherited.length)html+='<details class="rule"><summary>Inherited dynastic claims</summary>'+inherited.map(x=>'<div class="rule">'+characterLink(p.people[x.person],esc)+' · '+provinceLink(x.province,world,esc)+btn('dynastic-claim',x.person,'Recognize territorial claim (60g)',x.province)+'</div>').join('')+'</details>';
 if(!claims.length)html+='<p class="paragraph">No active claims. Use the chancellor to establish one.</p>';
 for(const x of claims){const targetOwner=g.provinces[x.province]?.owner;html+='<div class="rule"><b>'+provinceLink(x.province,world,esc)+'</b><div class="smallnote">Expires in '+Math.max(0,x.expires-g.turn)+' months · '+esc(name(targetOwner))+'</div>'+(targetOwner&&targetOwner!=='independent'?renderPreWarComparison(g,world,targetOwner,esc):'')+btn('declare',x.province,'Declare claim war (5 prestige)')+'</div>';}
 const cbTargets=Object.keys(g.factions).filter(id=>id!==realm&&id!=='independent'&&!activeWar(g,realm,id)).flatMap(id=>availableCasusBelli(g,world,realm,id));
 if(cbTargets.length){html+='<details class="rule"><summary>Available Casus Belli ('+cbTargets.length+')</summary>';for(const cb of cbTargets.slice(0,18)){const def=CASUS_BELLI[cb.cb];html+='<div class="rule"><b>'+esc(def?.name||cb.cb)+' → '+esc(name(cb.defender))+'</b><div class="smallnote">'+esc(cb.titleId||place(cb.goal))+' · Prestige '+cb.prestigeCost+'</div><button class="rowbtn" data-action="casus-belli" data-type="'+esc(cb.cb)+'" data-id="'+esc(cb.defender)+'" data-extra="'+esc(cb.titleId||cb.goal||'')+'">Declare '+esc(def?.name||cb.cb)+'</button></div>';}html+='</details>';}
 html+=section('WARS AND PEACE');const wars=Object.values(c.wars).filter(w=>w.status==='active'&&[w.attacker,w.defender].includes(realm));if(!wars.length)html+='<p class="paragraph">No formal claim wars.</p>';
 const activeSieges=deepSystemsView(g,realm)?.sieges||[];
 if(activeSieges.length){
  html+=section('ACTIVE COUNTY SIEGES');
  for(const sg of activeSieges){
   html+='<div class="rule"><b>Siege of '+esc(place(sg.provinceId))+'</b><div class="smallnote">Progress '+Math.round(sg.progress||0)+'% · Fort lv.'+(sg.fortLevel||1)+' · Attackers '+fmt(sg.attackers||0)+' vs Garrison '+fmt(sg.garrison||0)+'</div>'+(sg.attackerRealm===realm?'<button class="rowbtn" data-action="deep" data-type="assault-siege" data-id="'+esc(sg.id)+'">⚔ Storm Walls / Assault</button>':'')+'</div>';
  }
 }
 for(const w of wars){
  const terms=peaceTerms(g,w,realm);
  const occupied=Object.values(g.campaignWar.occupations).filter(o=>o.war===w.id);
  html+='<div class="rule"><b>'+esc(name(w.attacker))+' vs '+esc(name(w.defender))+'</b><div class="smallnote">Goal '+provinceLink(w.goal,world,esc)+' · Your war score '+(w.attacker===realm?w.score:-w.score)+' · Battles '+w.battles+'</div>';
  html+='<p class="paragraph">Occupied territories: '+(occupied.map(o=>provinceLink(o.province,world,esc)+' ('+esc(name(o.by))+')').join(', ')||'None')+'</p>';
  html+='<p class="smallnote">Signing peace starts a three-year truce.</p>';
  for(const term of terms)html+='<div>'+btn('peace',w.id,term.label,term.id,'',Boolean(term.reason))+'<p class="smallnote">'+esc(term.reason||term.description)+'</p></div>';
  html+='</div>';
 }
 html+=section('POLITICAL HISTORY')+c.history.filter(x=>x.realm===realm).slice(0,12).map(x=>'<div class="rule"><div class="smallnote">'+esc(x.message)+'</div></div>').join('');
 return html;
}

export function renderCivic(g,world,esc){
 const c=g.civic;if(!c)return '<p>Society records unavailable.</p>';const realm=g.player,s=c.realms[realm],gov=GOVERNMENTS[s.government],p=g.politics,r=p.people[p.realms[realm].ruler],rc=r.civic,mods=civicModifiers(g,realm),place=id=>world.provinces.find(x=>x.id===id)?.name||id;
 const button=(action,id,label,extra='',input='')=>'<button class="rowbtn" data-action="civic" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-extra="'+esc(extra)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';
 let html=section('GOVERNMENT AND INSTITUTIONS')+renderInstitutions(g,world,esc);
 html+='<div class="rule"><h3>'+esc(gov.name)+'</h3><div class="smallnote">Authority '+Math.round(s.authority)+'% · Cohesion '+Math.round(s.cohesion)+'% · Succession default '+esc(gov.law||'eldest')+'</div><div class="smallnote">Tax '+Math.round(mods.tax*100)+'% · Levies '+Math.round(mods.levy*100)+'% · Trade '+Math.round(mods.trade*100)+'% · Construction cost '+Math.round(mods.build*100)+'%</div><p class="paragraph">'+esc(gov.desc)+'</p>'+button('government','',gov.action+' ('+gov.cost+'g)')+'</div>';
 html+='<details class="rule"><summary>World government systems ('+Object.keys(GOVERNMENTS).length+' forms)</summary>'+Object.entries(GOVERNMENTS).map(([id,gd])=>'<div class="smallnote"><strong>'+esc(gd.name)+(id===s.government?' · Active':'')+'</strong> · Tax '+Math.round(gd.tax*100)+'% · Levy '+Math.round(gd.levy*100)+'% · Trade '+Math.round(gd.trade*100)+'% · '+esc(gd.desc)+'</div>').join('')+'</details>';
 if(s.government==='republic')html+='<p class="paragraph">Republican election in '+Math.max(0,60-g.turn+(s.lastElection??0))+' months. Elective succession is mandatory.</p>';
 html+=section('CULTURE AND FAITH')+'<div class="rule"><b>'+esc(s.culture)+'</b><p class="paragraph">'+esc(s.faith)+'</p><div class="smallnote">Patronage '+Math.round(s.patronage)+'% · Policy '+esc(s.policy)+'</div>'+['accommodation','pluralism','coercion'].filter(x=>x!==s.policy).map(x=>button('policy',x,'Adopt '+x+' (80g)')).join('')+button('patronage','','Support local institutions (110g)')+button('scholarship','','Fund scholarship (130g)')+'</div>';
 html+=section('PERSONAL LIFESTYLE')+'<div class="rule"><b>'+esc(r.name)+'</b><div class="smallnote">Focus '+esc(rc?.focus||'Unselected')+' · XP '+(rc?.xp||0)+' · Stress '+(rc?.stress||0)+'%</div><p class="paragraph">Perks: '+esc(rc?.perks.join(', ')||'None yet')+'</p>'+Object.entries(LIFESTYLES).filter(([id])=>id!==rc?.focus).map(([id,l])=>button('focus',id,'Study '+l.name)).join('')+button('rest','','Rest (70g)')+'</div>';
 const role=roleplayView(g,realm);html+=section('LIFESTYLE SPECIALIZATIONS')+role.branches.map(b=>'<div class="rule"><b>'+esc(b.name)+(b.selected?' · selected':'')+'</b><p class="smallnote">Branch XP '+b.xp+'/45 · rank '+b.rank+'/3</p><p class="paragraph">'+b.perks.map((p,i)=>(i<b.rank?'✓ ':'○ ')+esc(p)).join(' · ')+'</p>'+(b.canSelect?button('roleplay-branch',b.id,'Choose branch'):'')+(b.canUnlock?button('roleplay-unlock',b.id,'Unlock next perk (45 XP)'):'')+'</div>').join('');html+=section('COPING AND WELLBEING')+'<div class="rule"><p class="paragraph">Personal responses have an annual cooldown. Suitable personality traits improve the relief.</p>'+Object.entries(COPING).map(([id,v])=>button('roleplay-cope',id,v.name+' ('+v.cost+'g)')).join('')+(role.history||[]).slice(0,3).map(x=>'<p class="smallnote">'+esc(x.message)+'</p>').join('')+'</div>';
 html+=section('WARD EDUCATION');const guardians=Object.values(p.people).filter(x=>x.alive&&x.realm===realm&&x.age>=18);for(const id of r.children){const child=p.people[id];if(!child?.alive||child.age<6||child.age>=18)continue;const field='guardian-'+id;html+='<div class="rule"><b>'+esc(child.name)+' · age '+child.age+'</b><div class="smallnote">Guardian '+esc(p.people[child.civic?.guardian]?.name||'Unassigned')+' · Education progress '+(child.civic?.education||0)+'</div><select class="select" id="'+field+'">'+guardians.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' · '+esc(Object.entries(x.skills).map(([k,v])=>k+': '+v).join(' · '))+'</option>').join('')+'</select>'+button('guardian',id,'Assign guardian','',field)+'</div>';}
const dlc=dlcView(g,realm);if(dlc){
 html+=section('WAY OF LIFE & EXPANSION REALM DECISIONS')+'<div class="rule"><b>Way of Life Focus</b><div class="smallnote">Active: '+esc(dlc.focus?WAY_OF_LIFE_FOCUSES[dlc.focus.id]?.name||dlc.focus.id:'Unselected')+(dlc.pilgrim?' · Pilgrim':'')+(dlc.secretFaith?' · Secret Faith: '+esc(dlc.secretFaith.faith):'')+'</div>'+Object.entries(WAY_OF_LIFE_FOCUSES).filter(([fid])=>fid!==dlc.focus?.id).map(([fid,fd])=>'<button class="rowbtn" data-action="dlc" data-type="set-focus" data-id="'+esc(fid)+'">'+esc(fd.name)+'</button>').join('')+'</div>';
 html+='<div class="rule"><b>Royal & Expansion Actions</b><div class="smallnote">Eastern Empire: <b>'+esc(dlc.easternStatus?.name||'Open Silk Road')+'</b> · Grace: '+dlc.easternGrace+' · Patrician Fund: '+dlc.patricianFund+'g'+(dlc.nomadClan?' · Clan Sentiment: '+dlc.nomadClan.clanSentiment+'% · Horde Manpower: '+dlc.nomadClan.hordeManpower:'')+(dlc.sultanateDecadence!==null?' · Sultanate Decadence: '+dlc.sultanateDecadence+'%'+(dlc.sultanateDecadence>=65?' (CRISIS RISK)':''):'')+(dlc.imperialTheme?' · Theme Loyalty: '+dlc.imperialTheme.loyalty+'% · Coup Risk: '+dlc.imperialTheme.coupRisk+'%':'')+(dlc.loan?.active?' · Active Loan: 350g':'')+'</div>'
  +(!dlc.pilgrim?'<button class="rowbtn" data-action="dlc" data-type="pilgrimage">Great Pilgrimage / Hajj (120g)</button>':'')
  +(!dlc.loan?.active?'<button class="rowbtn" data-action="dlc" data-type="borrow-loan">Borrow from Financiers (+300g)</button>':'<button class="rowbtn" data-action="dlc" data-type="repay-loan">Repay Crown Debt (350g)</button>')
  +(!dlc.hasCustomKingdom?'<button class="rowbtn" data-action="dlc" data-type="custom-kingdom">Found Custom Kingdom (350g)</button>':'')
  +(!dlc.hasCustomEmpire?'<button class="rowbtn" data-action="dlc" data-type="custom-empire">Proclaim Custom Empire (700g)</button>':'')
  +'<button class="rowbtn" data-action="dlc" data-type="forge-bloodline">Forge Founder Bloodline (40 prestige)</button>'
  +'<button class="rowbtn" data-action="dlc" data-type="magnum-opus">Write Magnum Opus (140g)</button>'
  +(s.government==='republic'||s.government==='city'?'<button class="rowbtn" data-action="dlc" data-type="patrician-fund" data-extra="100">Fund Patrician Campaign (100g)</button><button class="rowbtn" data-action="dlc" data-type="patrician-palazzo">Upgrade Patrician Palazzo</button><button class="rowbtn" data-action="dlc" data-type="seize-trade-zone">Dominate Trade Zone (140g)</button>':'')
  +(s.government==='steppe'?'<button class="rowbtn" data-action="dlc" data-type="split-clan">Redistribute Grazing Pastures (60g)</button><button class="rowbtn" data-action="dlc" data-type="settle-feudal">Settle into Feudal Realm (120g)</button>':'')
  +(s.government==='imperial'?'<button class="rowbtn" data-action="dlc" data-type="imperial-theme">Reorganize Imperial Themes (100g)</button>':'')
  +(dlc.canReformFaith?'<select class="select" id="reform-nature">'+Object.entries(REFORMATION_NATURES).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v.name)+'</option>').join('')+'</select><select class="select" id="reform-doctrine">'+Object.entries(REFORMATION_DOCTRINES).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v.name)+'</option>').join('')+'</select><button class="rowbtn" data-action="dlc" data-type="reform-faith" data-input="reform-nature" data-extra="reform-doctrine">Reform Organized Faith (200g)</button>':'')
  +'<details><summary>Eastern Protectorate & Jade Grace ('+dlc.easternGrace+')</summary><div class="smallnote">'+esc(dlc.easternStatus?.desc||'')+'</div>'+Object.entries(JADE_DRAGON_ACTIONS).map(([ak,ad])=>'<button class="rowbtn" data-action="dlc" data-type="eastern-grace" data-id="'+esc(ak)+'">'+esc(ad.name)+'</button>').join('')+'</details>'
  +(dlc.patricianHouses?'<details><summary>Patrician Houses (Doge: '+esc(dlc.dogeElection?.winnerHouse||'Senate')+' · Zone +'+fmt(dlc.republicTradeZone?.bonusPct||0)+'%)</summary>'+dlc.patricianHouses.map(h=>'<div class="smallnote"><b>'+esc(h.name)+(h.isRulerHouse?' (Ruling Doge)':'')+'</b> · Palazzo Lv.'+h.palazzoLevel+' · Trade Posts '+h.familyTradePosts+' · Fund '+h.campaignFund+'g</div>').join('')+'</details>':'')
  +(dlc.nomadClan?.clans?'<details><summary>Horde Clans Balance'+(dlc.nomadClan.grazingDispute?' (DISPUTE)':'')+'</summary>'+dlc.nomadClan.clans.map(cl=>'<div class="smallnote"><b>'+esc(cl.name)+'</b> · '+cl.manpower+' horsemen · Pasture '+cl.pastureShare+'% · Loyalty '+cl.loyalty+'%</div>').join('')+'</details>':'')
  +(dlc.dharmicState?'<details><summary>Dharmic Patronage & Temple Endowments ('+esc(DHARMIC_SECTS[dlc.dharmicState.sect]?.name||dlc.dharmicState.sect)+')</summary><div class="smallnote">Temple Endowments '+dlc.dharmicState.templeEndowments+'/5 · Monsoon: '+(dlc.dharmicState.monsoonActive?'Active (+agriculture)':'Dry season')+'</div>'+Object.entries(DHARMIC_SECTS).map(([sk,sd])=>'<button class="rowbtn" data-action="dlc" data-type="dharmic-sect" data-id="'+esc(sk)+'">'+esc(sd.name)+'</button>').join('')+'<button class="rowbtn" data-action="dlc" data-type="temple-endowment">Endow Grand Temple (110g)</button></details>':'')
  +'</div>';
}
const xr=crossroadsView(g,realm);if(xr){
 html+=section('CROSSROADS GLOBAL ERAS (1450–1600)')+xr.eras.map(e=>'<div class="rule crossroads-card"><b>'+esc(e.name)+(e.adopted?' · ADOPTED':e.unlocked?' · READY':' · Locks until '+e.unlockYear)+'</b><div class="smallnote">'+esc(e.desc)+' ('+Math.round(e.progress)+'% progress)</div>'+(e.tradeoff?'<div class="smallnote"><i>Trade-off: '+esc(e.tradeoff)+'</i></div>':'')+(!e.adopted?(e.unlocked?'<button class="rowbtn" data-action="crossroads" data-type="adopt" data-id="'+esc(e.id)+'">Adopt '+esc(e.name)+' ('+e.cost+'g)</button>':'')+'<button class="rowbtn" data-action="crossroads" data-type="research" data-id="'+esc(e.id)+'">Patronize Scholars (80g)</button>':(!e.chartered?'<button class="rowbtn" data-action="crossroads" data-type="charter" data-id="'+esc(e.id)+'">Charter Estates (-12 prestige, +4 stability)</button>':'<span class="smallnote"> ✓ Estates reconciled</span>'))+'</div>').join('');
}
html+=section('PROVINCIAL COMMUNITIES');for(const v of Object.values(g.provinces).filter(x=>x.owner===realm)){const local=c.provinces[v.id];if(!local)continue;html+='<div class="rule"><b>'+esc(place(v.id))+'</b><p class="paragraph">'+esc(local.culture)+' · '+esc(local.faith)+'</p><div class="smallnote">Acceptance '+Math.round(local.acceptance)+'% · Local trust '+Math.round(local.localTrust)+'%</div>'+button('integrate',v.id,'Consult community (100g)')+'</div>';}
 html+=section('SOCIETY SITUATIONS');const crisis=c.situations['integration:'+realm];html+=crisis?'<div class="rule"><b>Regional integration '+esc(crisis.phase)+'</b><p class="paragraph">Average acceptance '+crisis.acceptance+'%. Improve local trust through consultation and accommodation.</p></div>':'<p class="paragraph">No regional integration crisis.</p>';
 const e=civicEvent(g);if(e)html+=section('SOCIETY DISPATCH')+'<div class="rule">'+eventImage(e,g.player)+'<h3>'+esc(e.title)+'</h3><p class="paragraph">'+esc(e.description)+(e.province?' · '+esc(place(e.province)):'')+'</p>'+e.choices.map((x,i)=>button('event',i,x.label+(x.cost?' ('+x.cost+'g)':''))).join('')+'</div>';
 html+=section('SOCIETY CHRONICLE')+c.history.filter(x=>x.realm===realm).slice(0,10).map(x=>'<div class="rule"><div class="smallnote">'+esc(x.message)+'</div></div>').join('')+'<p class="paragraph">Starting identities and governments are simplified alternate-history design profiles, not verified demographic records.</p>';
 return html;
}

export function renderHeritage(g,world,esc){
 const a=g.heritage,realm=g.player,s=a.realms[realm],r=g.politics.people[g.politics.realms[realm].ruler],d=a.dynasties[realm+'|'+r.house]||{renown:0,legacies:[],achievements:[]},mods=heritageModifiers(g,realm),place=id=>world.provinces.find(p=>p.id===id)?.name||id;
 const button=(action,id,label,extra='',input='',guest='')=>'<button class="rowbtn" data-action="heritage" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-extra="'+esc(extra)+'" data-input="'+esc(input)+'" data-guest="'+esc(guest)+'">'+esc(label)+'</button>';
 let html=section('ROYAL ACTIVITIES AND JOURNEYS');const x=a.activities[realm];
 if(x){html+='<div class="rule">'+eventImage(ACTIVITIES[x.kind].name,g.player)+'<h3>'+esc(ACTIVITIES[x.kind].name)+'</h3><p class="paragraph">'+esc(x.phase)+' · '+esc(place(x.path[x.index]))+' → '+esc(place(x.destination))+'</p><div class="smallnote">Quality '+Math.round(x.quality)+'% · '+(x.phase==='travel'?(x.path.length-1-x.index)+' outward steps remaining':x.phase==='return'?x.index+' return steps remaining':x.phase==='preparing'?'Preparing':x.remaining+' months remaining')+'</div><p class="paragraph">Route: '+x.path.map(id=>esc(place(id))).join(' → ')+'</p><p class="smallnote">Risk '+(x.risk??0)+'% · '+(x.participants||[]).length+' attending guests · Spent '+x.cost+'g</p>'+button('activity-cancel','','Cancel activity (no refund)')+'</div>';const e=activityIncident(g);if(e)html+='<div class="rule"><h3>'+esc(e.title)+'</h3><p class="paragraph">'+esc(e.desc)+'</p>'+e.choices.map((ch,i)=>button('incident',i,ch[0]+(ch[1]?' ('+ch[1]+'g)':''))).join('')+'</div>';}
 else if(s.plans){const p=activityPlanView(g,world,realm);html+='<div class="rule"><h3>'+esc(ACTIVITIES[p.kind].name)+' preparations</h3><p class="paragraph">'+esc(place(p.destination))+' · '+(p.estimatedMonths??'Unavailable')+' estimated months · '+p.total+'g total · Risk '+(p.risk??'—')+'%</p><p class="smallnote">Budget: '+esc(ACTIVITY_BUDGETS[p.budget].name)+' · Escort: '+esc(ACTIVITY_ESCORTS[p.escort].name)+'</p>'+Object.entries(ACTIVITY_BUDGETS).map(([id,v])=>button('activity-budget',id,v.name+' (+'+v.cost+'g)')).join('')+Object.entries(ACTIVITY_ESCORTS).map(([id,v])=>button('activity-escort',id,v.name+' (+'+v.cost+'g)')).join('')+'<p class="paragraph">Invite up to eight local guests (12g each). Rival guests may decline.</p>'+p.invited.map(id=>button('activity-uninvite',id,'Withdraw '+(g.politics.people[id]?.name||id))).join('')+'<select class="select" id="activity-invite">'+activityGuests(g,realm).filter(c=>!p.invited.includes(c.id)).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select>'+button('activity-invite','','Invite selected guest','','activity-invite')+button('activity-confirm','','Confirm ('+p.total+'g)')+button('activity-plan-cancel','','Discard plan')+'</div>';}
 else{const dest=activityDestinations(g,world,realm),foreign=activityDestinations(g,world,realm,'pilgrimage').filter(v=>v.foreign),guests=world.factions.filter(f=>f.id!==realm&&Object.values(g.provinces).some(p=>p.owner===f.id)&&(g.factions[realm].relations[f.id]||0)>=-30);
 html+='<p class="paragraph">Plan a destination, budget, escort and guest list. Outward and return travel take one month per connected province. Events may delay the party.</p><select class="select" id="heritage-destination">'+dest.map(v=>'<option value="'+esc(v.id)+'">'+esc(place(v.id))+(pilgrimageSanctuary(g,realm,v.id)?' · recognized sanctuary':'')+' · '+(v.route.length-1)+' travel months · '+(v.route.length-1)*15+'g travel cost</option>').join('')+'</select><p class="paragraph">Diplomatic summit guest</p><select class="select" id="heritage-guest">'+guests.map(f=>'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>').join('')+'</select>';
 if(foreign.length)html+='<div class="rule"><b>Foreign sacred journeys</b><p class="paragraph">Requires a recognized sanctuary of your faith, an unoccupied land route, mutual +20 relations and a current non-aggression agreement with every foreign host. Agreements must remain valid through the return.</p><select class="select" id="foreign-sanctuary">'+foreign.map(v=>'<option value="'+esc(v.id)+'">'+esc(place(v.id))+' · '+esc(g.factions[g.provinces[v.id].owner]?.name||g.provinces[v.id].owner)+' · '+(v.route.length-1)+' months each way</option>').join('')+'</select>'+button('activity-plan','pilgrimage','Plan foreign pilgrimage','','foreign-sanctuary')+'</div>';
 for(const [id,rule] of Object.entries(ACTIVITIES)){const cd=Math.max(0,24-g.turn+(s.last[id]??-1000));html+='<div class="rule"><b>'+esc(rule.name)+'</b><div class="smallnote">'+rule.cost+'g + travel · '+rule.duration+' event months'+(id==='pilgrimage'?' · recognized sanctuaries grant additional religious backing':'')+(cd?' · '+cd+' months cooldown':'')+'</div>'+button('activity-plan',id,'Plan '+rule.name,'','heritage-destination',id==='summit'?'heritage-guest':'')+'</div>';}}
 html+=section('INTERRUPTED ACTIVITIES')+(s.interruptedActivities||[]).slice(0,3).map(v=>'<div class="rule"><b>'+esc(ACTIVITIES[v.kind]?.name||v.kind)+'</b><p class="smallnote">'+esc(v.reason)+' · '+v.cost+'g spent</p></div>').join('');
 html+=section('RECENT ACTIVITIES')+(s.activityRecords||[]).slice(0,5).map(v=>'<div class="rule"><b>'+esc(ACTIVITIES[v.kind]?.name||v.kind)+'</b><p class="smallnote">'+esc(place(v.destination))+' · '+v.quality+'% quality · '+v.participants.length+' guests · '+v.cost+'g</p></div>').join('');
 html+=section('REGIONAL STRUGGLES');const struggles=struggleView(g,realm);if(!struggles.length)html+='<p class="paragraph">No predefined regional scenario for this polity.</p>';
 for(const v of struggles){const t=v.state,sv=v.conditional?situationResponseView(g,realm,v):null;const localStatus=sv?'<p class="paragraph">'+esc(sv.label)+': '+(sv.value===null?'Unavailable':Math.round(sv.value*10)/10)+' · Pressure threshold '+(sv.high?'≥ ':'≤ ')+sv.threshold+' · Recovery target '+(sv.high?'≤ ':'≥ ')+sv.goal+'</p><p class="smallnote">Healthy quarterly reviews: '+(t.healthyReviews||0)+'/2</p>':'';html+='<div class="rule"><h3>'+esc(v.name)+'</h3><p class="paragraph">'+esc(v.desc)+'</p><div class="smallnote">Phase '+esc(t.phase)+' · Tension '+t.tension+'% · Cooperation '+t.cooperation+'% · Cycle '+t.cycle+'</div><p class="paragraph">'+v.members.map(id=>esc(g.factions[id]?.name||id)+': '+(t.influence[id]||0)).join(' · ')+'</p>'+(v.conditional&&t.ended===null?localStatus+(sv.canRespond?button('initiative',v.id,v.model.action+' ('+v.model.cost+'g)','special'):'<p class="smallnote">'+esc(sv.reason)+'</p>')+'<p class="smallnote">'+esc(v.model.desc)+'</p>':t.ended===null?button('initiative',v.id,'Mediate (120g)','mediation')+button('initiative',v.id,'Apply diplomatic pressure (140g)','pressure')+button('initiative',v.id,'Commercial cooperation (150g)','commerce')+(v.model.phases.includes(t.phase)?button('initiative',v.id,v.model.action+' ('+v.model.cost+'g)','special'):'')+'<p class="smallnote">'+esc(v.model.desc)+'</p>':'<p class="paragraph">Scenario resolved; a new cycle can begin after five years.</p>')+'<p class="smallnote">'+(t.catalysts||[]).map(x=>esc(x.name)+': '+x.value).join(' · ')+'</p>'+(t.outcome?'<p class="smallnote">Outcome: '+esc(t.outcome.kind)+'</p>':'')+(t.history||[]).slice(0,4).map(x=>'<p class="smallnote">Month '+x.turn+' · '+esc(x.message)+'</p>').join('')+'</div>';}
 html+=section('DYNASTIC HERITAGE')+'<div class="rule"><h3>'+esc(d.house||r.house)+'</h3><div class="smallnote">Renown '+d.renown+' · Tax '+Math.round(mods.tax*100)+'% · Levies '+Math.round(mods.levy*100)+'% · Trade '+Math.round(mods.trade*100)+'%</div><p class="paragraph">Achievements: '+esc(d.achievements.join(', ')||'None yet')+'</p>'+Object.entries(LEGACIES).map(([id,l])=>d.legacies.includes(id)?'<div class="smallnote">'+esc(l.name)+' · unlocked</div>':l.requires&&!d.legacies.includes(l.requires)?'<div class="smallnote">'+esc(l.name)+' · requires '+esc(LEGACIES[l.requires].name)+'</div>':button('legacy',id,l.name+' ('+l.cost+' renown)')).join('')+'</div>';
 const deepH=deepSystemsView(g,realm),soc=deepH?.society,socDef=soc&&SOCIETIES[soc.societyId];
 html+=section('SOCIETIES AND SECRET ORDERS');
 if(soc&&socDef){
  html+='<div class="rule"><b>'+esc(socDef.name)+' · Rank '+soc.rank+'/4 ('+esc(socDef.ranks?.[soc.rank-1]||'')+')</b><p class="smallnote">'+esc(socDef.desc)+' · Devotion '+Math.round(soc.devotion||0)+'</p>'
   +(socDef.missions||[]).map(mk=>button('society-mission',mk,'Undertake '+esc(mk.replaceAll('_',' ')))).join('')
   +(soc.rank<4?button('advance-society','','Advance Rank ('+(soc.rank*100)+' devotion)'):'<p class="smallnote">Highest rank attained.</p>')+'</div>';
 }else{
  for(const [sid,sd] of Object.entries(SOCIETIES)){
   html+='<div class="rule"><b>'+esc(sd.name)+'</b><p class="smallnote">'+esc(sd.desc)+'</p>'+button('join-society',sid,'Join '+esc(sd.name))+'</div>';
  }
 }
 const isolated=Boolean(g.heritage?.isolated?.[realm]??g.deepSystems?.courtIsolation?.[realm]);
 const epiList=Object.values(g.economy?.crises||{}).filter(x=>x&&x.kind==='epidemic'&&g.provinces?.[x.province]);
 const ownEpi=epiList.filter(x=>g.provinces[x.province]?.owner===realm);
 html+=section('EPIDEMIC WATCH AND COURT ISOLATION')+'<div class="rule"><b>Court Gates: '+(isolated?'Isolated (Shut against pestilence)':'Open')+'</b><p class="smallnote">Active realm outbreaks: '+ownEpi.length+(epiList.length?' · Known outbreaks across world: '+epiList.slice(0,5).map(x=>esc(place(x.province))).join(', '):' · None active')+'</p>'+button('toggle-isolation',realm,isolated?'Reopen Royal Court Gates':'Shut Gates / Isolate Court (-4 prestige, -5 loyalty)')+'</div>';
 const rulerBls=deepH?.bloodlines||[];
 html+=section('FOUNDING BLOODLINES')+'<div class="rule">';
 if(rulerBls.length)html+=rulerBls.map(bl=>'<div class="smallnote"><b>'+esc(bl.name)+'</b> · +'+(bl.prestigeMonthly||0)+' prestige/mo · +'+(bl.vassalOpinion||0)+' opinion · +'+Math.round((bl.levyMod||0)*100)+'% levies</div>').join('');
 else html+='<p class="smallnote">No active dynastic bloodline yet.</p>';
 html+='<select class="select" id="bloodline-kind"><option value="conqueror">Conqueror Bloodline (500 prestige)</option><option value="architect">Grand Architect Bloodline (500 prestige)</option><option value="saint">Saintly Bloodline (500 prestige)</option><option value="diplomat">Diplomat Bloodline (500 prestige)</option><option value="philosopher">Philosopher Bloodline (500 prestige)</option></select><button class="rowbtn" data-action="heritage" data-type="forge-bloodline" data-input="bloodline-kind">Forge New Bloodline</button></div>';
 const market=artifactMarkets(g,realm);
 html+=section('TREASURY AND ARTIFACTS');for(const [id,l] of Object.entries(RELICS))html+=button('artifact',id,'Commission '+l.name+' ('+l.cost+'g)');
 for(const item of Object.values(a.artifacts).filter(x=>x.realm===realm)){const l=RELICS[item.kind],listing=market.owned.find(x=>x.item.id===item.id);if(!l)continue;const gift='artifact-gift-'+item.id,sale='artifact-sale-'+item.id,opts=ids=>ids.map(id=>'<option value="'+esc(id)+'">'+esc(g.factions[id].name)+'</option>').join('');html+='<div class="rule"><b>'+esc(l.name)+'</b><div class="smallnote">Created '+item.year+' · Condition '+item.durability+'% · '+(s.equipped[l.slot]===item.id?'Equipped':'Stored')+'</div><p class="smallnote">Culture: '+esc(item.culture||'Local traditions')+' · Creator: '+esc(g.politics.people[item.creator]?.name||item.creator)+' · Custodian: '+esc(g.politics.people[item.owner]?.name||item.owner||'Treasury')+'</p><details><summary>Artifact history</summary>'+(item.history||[]).map(x=>'<p class="smallnote">Month '+x.turn+' · '+esc(x.message)+'</p>').join('')+'</details>'+button('equip',item.id,'Equip')+button('repair',item.id,'Repair (80g)')+(listing?.gifts.length?'<details><summary>Offer a diplomatic gift</summary><select class="select" id="'+esc(gift)+'">'+opts(listing.gifts)+'</select>'+button('artifact-gift',item.id,'Give artifact','',''+gift)+'</details>':'')+(listing?.sales.length?'<details><summary>Sell for '+listing.price+'g</summary><select class="select" id="'+esc(sale)+'">'+opts(listing.sales)+'</select>'+button('artifact-sell',item.id,'Complete sale','',''+sale)+'</details>':'')+'</div>';}
 html+=section('FOREIGN ARTIFACTS')+(market.offers.length?market.offers.map(({item,price})=>'<div class="rule"><b>'+esc(RELICS[item.kind].name)+'</b><p class="smallnote">'+esc(g.factions[item.realm].name)+' · '+item.durability+'% condition · Origin '+esc(g.factions[item.origin]?.name||item.origin)+'</p>'+button('artifact-buy',item.id,'Acquire for '+price+'g')+'</div>').join(''):'<p class="paragraph">No eligible foreign treasury is offering an unequipped artifact. Build friendly diplomatic relations.</p>');
 html+=section('DYNASTIC CHRONICLE')+a.history.filter(x=>x.realm===realm).slice(0,15).map(x=>'<div class="rule"><div class="smallnote">'+esc(x.message)+'</div></div>').join('');return html;
}

export function renderEconomy(g,world,esc){
 const e=g.economy,realm=g.player,s=e.realms[realm],f=g.factions[realm],land=Object.values(g.provinces).filter(p=>p.owner===realm),name=id=>world.provinces.find(p=>p.id===id)?.name||id,btn=(action,id,label,extra='',input='',third='')=>'<button class="rowbtn" data-action="economy" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-extra="'+esc(extra)+'" data-input="'+esc(input)+'" data-third="'+esc(third)+'">'+esc(label)+'</button>';
 const advice=stewardAdvice(g,world,realm),bd=productionBreakdown(g,world,realm);
 const devastatedCount=land.filter(p=>(e.provinces[p.id]?.devastation||0)>=10).length;
 let html='<section id="v2-economy-forecast" class="v2-forecast-card" aria-label="Steward Economic Forecast">';
 const foodReserve=Math.round(f.food||0),netFood=Math.round(bd.food.net||0),grossFood=Math.round(bd.food.total||0),drainFood=Math.round(bd.food.consumption||0);
 const monthsLeft=netFood<0?Math.max(1,Math.floor(foodReserve/Math.max(1,-netFood))):null;
 const stMetrics=empireStats(g,realm);
 const maxFlow=Math.max(1,stMetrics.taxIncome||0,(stMetrics.trade||0)+(stMetrics.tradePosts||0),stMetrics.upkeep||0);
 html+='<div class="v2-fc-head"><div><span class="eyebrow">STEWARD ECONOMIC FORECAST</span><h3>Food Granary &amp; Monthly Ledger</h3></div><b class="v2-fc-delta '+(netFood>=0?'up':'down')+'">'+(netFood>=0?'+':'')+fmt(netFood)+' food/mo</b></div>'
  +'<div class="v2-fc-sub">'+(monthsLeft!==null?'⚠ Deficit: reserves last ~'+monthsLeft+' mo ('+fmt(foodReserve)+' stored)':'Surplus: '+fmt(foodReserve)+' stored · +'+fmt(grossFood)+' harvest vs −'+fmt(drainFood)+' army drain')+'</div>'
  +'<div class="v2-meter" title="Food reserve vs safe stockpile"><i style="width:'+Math.min(100,Math.round(foodReserve/Math.max(80,drainFood*6+60)*100))+'%;background:'+(netFood<0?'#b5453b':'#5c9455')+'"></i></div>'
  +'<div class="v2-flow-bars">'
  +'<div class="v2-flow-row"><span>Taxes (+'+fmt(stMetrics.taxIncome||0)+'g)</span><div class="v2-flow-bar"><i style="width:'+Math.round((stMetrics.taxIncome||0)/maxFlow*100)+'%;background:#d8b35e"></i></div></div>'
  +'<div class="v2-flow-row"><span>Trade (+'+fmt((stMetrics.trade||0)+(stMetrics.tradePosts||0))+'g)</span><div class="v2-flow-bar"><i style="width:'+Math.round(((stMetrics.trade||0)+(stMetrics.tradePosts||0))/maxFlow*100)+'%;background:#6ea675"></i></div></div>'
  +'<div class="v2-flow-row"><span>Army upkeep (−'+fmt(stMetrics.upkeep||0)+'g)</span><div class="v2-flow-bar"><i style="width:'+Math.round((stMetrics.upkeep||0)/maxFlow*100)+'%;background:#b9554a"></i></div></div>'
  +'</div>'
  +'<div class="v2-fc-actions"><span class="eyebrow">RECOMMENDED ACTIONS</span>'+(advice.length?advice.slice(0,3).map(a=>'<div class="v2-rec-row"><b>'+esc(a.title)+'</b><small>'+esc(a.detail)+'</small></div>').join(''):'<div class="smallnote">Royal granaries and treasury are currently stable.</div>')+'</div></section>';
 html+=section('STEWARD SHORTAGE & WAR LEDGER')+'<div class="rule"><div class="statlist">'+stat('Net Food / mo',(bd.food.net>=0?'+':'')+fmt(bd.food.net))+stat('Timber / Iron',fmt(bd.wood.total)+' / '+fmt(bd.iron.total))+stat('Troop Food Drain','−'+fmt(bd.food.consumption)+'/mo')+stat('War-Devastated Lands',fmt(devastatedCount))+'</div>'+(advice.length?advice.map(a=>'<div class="smallnote"><b>'+esc(a.title)+':</b> '+esc(a.detail)+'</div>').join(''):'')+'</div>';
 html+=section('TREASURY AND CREDIT')+'<div class="rule"><div class="statlist">'+stat('Treasury',fmt(f.treasury)+'g')+stat('Inflation',fmt(s.inflation)+'%')+stat('Credit',fmt(s.credit)+'/100')+stat('Goods trade last month',(s.tradeNet>0?'+':'')+fmt(s.tradeNet)+'g')+'</div>'+[300,600,1200].map(n=>btn('loan',n,'Borrow '+n+'g')).join('')+btn('debase','','Debase currency (+250g)')+btn('stabilize','','Stabilize currency (180g)')+(!s.merchantGuild?btn('guild','','Charter merchant guild (250g)'):'<p class="paragraph">Merchant guild chartered.</p>')+'</div>';
 for(const l of Object.values(e.loans).filter(l=>l.realm===realm&&['active','defaulted'].includes(l.status)))html+='<div class="rule"><b>'+esc(l.status)+' loan · '+fmt(l.remaining+l.interest)+'g outstanding</b><div class="smallnote">Interest '+l.rate+'% monthly · '+Math.max(0,l.due-g.turn)+' months to maturity</div>'+btn('repay',l.id,l.status==='defaulted'?'Settle arrears':'Repay loan')+'</div>';
 html+=section('MARKET PRICES')+'<div class="statlist">'+Object.entries(GOODS).map(([id,v])=>stat(esc(v.name),fmt(e.prices[id])+'g')).join('')+'</div>';
 html+=section('TRADE ROUTES')+'<p class="paragraph">Domestic routes move stock between connected provinces. Foreign routes require a merchant treaty, transfer gold and goods, and close during formal wars. Last-month goods cash flow is separate from existing treaty income.</p>'+[0,1,2].map(n=>btn('tariff',n,'Set '+['free trade','standard','high tariff'][n])).join('');
 for(const r of Object.values(e.routes).filter(r=>r.realm===realm&&r.status==='active'))html+='<div class="rule"><b>'+esc(GOODS[r.good].name)+' · '+esc(name(r.from))+' → '+esc(name(r.to))+'</b><div class="smallnote">'+r.lastVolume+' units last month · '+r.lastValue+'g gross value · '+r.total+' units shipped</div>'+btn('close-route',r.id,'Close route')+'</div>';
 for(const p of land){const l=e.provinces[p.id],targets=tradeDestinations(g,world,realm,p.id),field='route-to-'+p.id,good='route-good-'+p.id;if(targets.length)html+='<details class="rule"><summary>Establish route from '+esc(name(p.id))+'</summary><select class="select" id="'+field+'">'+targets.map(x=>'<option value="'+esc(x.id)+'">'+esc(name(x.id))+' · '+esc(g.factions[x.owner]?.name||x.owner)+'</option>').join('')+'</select><select class="select" id="'+good+'">'+Object.entries(GOODS).map(([id,v])=>'<option value="'+esc(id)+'">'+esc(v.name)+'</option>').join('')+'</select>'+btn('route',p.id,'Establish route (90g)','',field,good)+'</details>';}
 html+=section('PROSPERITY, TRADE POSTS & GREAT WORKS');
 const deepE=deepSystemsView(g,realm);
 html+='<div class="rule"><div class="statlist">'+stat('Avg Prosperity','Tier '+Number(deepE?.prosperity?.avgTier||0).toFixed(1)+'/3')+stat('Trade Posts',fmt(deepE?.tradePosts?.length||0))+stat('Great Works',fmt(deepE?.greatWorks?.length||0))+'</div>';
 if(land.length){
  const prosLabel=t=>['Depressed','Stable','Thriving','Booming'][t]||'Stable';
  html+='<select class="select" id="eco-deep-prov">'+land.map(x=>{const pt=getProvinceProsperity(g,x.id);return '<option value="'+esc(x.id)+'">'+esc(name(x.id))+' (Prosperity '+pt+'/3 · '+prosLabel(pt)+')</option>';}).join('')+'</select>'
   +btn('trade-post','','Build / Upgrade Trade Post (200g)','','eco-deep-prov')
   +'<select class="select" id="eco-gw-kind">'+Object.entries(GREAT_WORK_KINDS).map(([k,d])=>'<option value="'+esc(k)+'">'+esc(d.name)+' ('+d.cost+'g)</option>').join('')+'</select>'
   +btn('great-work','','Commission Great Work','','eco-deep-prov','eco-gw-kind');
 }
 for(const gw of (deepE?.greatWorks||[])){
  html+='<div class="smallnote"><b>'+esc(gw.name)+'</b> in '+esc(name(gw.provinceId))+' · Stage '+gw.completedStages+'/'+gw.maxStage+' ('+esc(gw.status)+') '+(gw.completedStages<gw.maxStage?btn('upgrade-great-work',gw.provinceId,'Fund Next Stage'):'')+'</div>';
 }
 html+='</div>';
 html+=section('SETTLEMENTS AND INDUSTRIES');
 for(const p of land){const l=e.provinces[p.id];html+='<details class="rule"><summary><b>'+esc(name(p.id))+' · '+esc(SETTLEMENTS[l.tier])+'</b>'+(l.devastation>1?' · Devastation '+Math.round(l.devastation)+'%':'')+'</summary><p class="paragraph">Resources: '+l.resources.map(id=>esc(GOODS[id].name)).join(', ')+'</p><div class="statlist">'+Object.entries(GOODS).map(([id,v])=>stat(esc(v.name),fmt(l.stock[id])+' · +'+fmt(l.output[id]||0))).join('')+'</div>'+btn('settlement',p.id,'Upgrade settlement ('+350*(l.tier+1)+'g)')+Object.entries(INDUSTRIES).map(([id,v])=>'<div class="smallnote">'+esc(v.name)+' · level '+l.industries[id]+' / 3 · '+esc(v.desc)+'</div>'+btn('industry',p.id,'Upgrade ('+industryCost(g,realm,p.id,id)+'g)',id)).join('')+'<div class="smallnote"><b>Castle, City & Temple Holdings</b></div>'+HOLDING_TYPES.map(ht=>'<div class="smallnote">'+esc(ht.toUpperCase())+' lv.'+(l.holdings?.[ht]?.level||1)+': '+Object.entries(HOLDING_BUILDINGS).filter(([,d])=>d.holding===ht).map(([bk,bd])=>{const cur=l.holdings?.[ht]?.buildings?.[bk]||0;return esc(bd.name)+' '+cur+'/'+bd.max+(cur<bd.max?' '+btn('holding-building',p.id,esc(bd.name)+' ('+holdingBuildingCost(g,realm,p.id,bk)+'g)',bk):'');}).join(' · ')+'</div>').join('')+'</details>';}
 html+=section('CRISES AND RELIEF');const active=Object.values(e.crises).filter(x=>g.provinces[x.province]?.owner===realm);html+=active.length?active.map(x=>'<div class="rule"><b>'+esc(CRISES[x.kind].name)+' · '+esc(name(x.province))+'</b><div class="smallnote">Severity '+fmt(x.severity)+'% · '+x.remaining+' months remaining</div>'+btn('relief',x.province,'Send relief (120g)')+'</div>').join(''):'<p class="paragraph">No active disasters in your holdings.</p>';
 html+=section('ECONOMIC CHRONICLE')+e.history.filter(x=>x.realm===realm).slice(0,12).map(x=>'<div class="rule"><div class="smallnote">'+esc(x.message)+'</div></div>').join('')+'<p class="paragraph">Resources and trade connections use the existing synthetic map and are gameplay approximations.</p>';return html;
}

export function renderArmyCommand(g,a,esc,prefix='army'){
 const r=g.military?.armies[a.id],field=prefix+'-commander-'+a.id,people=commanderCandidates(g,a.id),btn=(type,label,input='',disabled=false)=>'<button type="button" class="rowbtn" data-action="military" data-type="'+type+'" data-id="'+esc(a.id)+'" data-input="'+esc(input)+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
 if(!r)return '';
 const dev=commanderDevotionView(g,a.id);
 const riskTone=dev.loyaltyRisk==='Slighted Risk'?'neg':dev.loyaltyRisk==='Ambitious'?'warn':dev.loyaltyRisk==='Devoted'?'pos':'neutral';
 const canTriumph=Boolean(r.commander&&(g.factions?.[g.player]?.treasury||0)>=90);
 const bondsNotes=[];
 if(dev.swornAllies.length)bondsNotes.push('Sworn Battle-Brothers: '+dev.swornAllies.slice(0,2).map(x=>x.name).join(', '));
 if(dev.bloodNemeses.length)bondsNotes.push('Blood Nemeses: '+dev.bloodNemeses.slice(0,2).map(x=>x.name).join(', '));
 const devotionHtml=r.commander&&dev.commanderId?`<div class="p2-devotion-box" data-testid="army-devotion-${esc(a.id)}">
  <div class="p2-devotion-head"><span>Army Devotion to ${esc(dev.commanderName)}</span><span class="dossier-stamp tone-${riskTone}">${esc(dev.loyaltyRisk)} · ${dev.devotion}/100</span></div>
  <div class="p2-devotion-bar" aria-label="Army devotion ${dev.devotion} of 100"><i style="width:${dev.devotion}%"></i></div>
  <p class="smallnote">Victories <b>${dev.victories}</b> · Duels Won <b>${dev.duelsWon}</b> · Opinion <b>${dev.commanderOpinion>=0?'+':''}${dev.commanderOpinion}</b>${dev.powerBonus>0?' · <b>+8% Power &amp; +8 Morale Active</b>':' · Reach 65 Devotion for +8% Power'}${dev.triumphActive?' · <b>Campaign Triumph Active</b>':''}</p>
  ${bondsNotes.length?`<p class="smallnote">${esc(bondsNotes.join(' · '))}</p>`:''}
  ${btn('reward-commander','Award Campaign Triumph (90g · +18 Op, +10 Morale)','',!canTriumph)}
 </div>`:'';
 return '<div class="army-command"><b>Commander: '+(r.commander&&g.politics.people[r.commander]?characterLink(g.politics.people[r.commander],esc):'Not appointed')+'</b><p class="smallnote">Martial skill and Army Devotion boost combat power and morale. Dismissing celebrated commanders risks slighted-commander resentment.</p>'+devotionHtml+'<label for="'+esc(field)+'" class="smallnote">Choose commander</label><select class="select" id="'+esc(field)+'" '+(people.length?'':'disabled')+'>'+people.map(c=>'<option value="'+esc(c.id)+'" '+(c.id===r.commander?'selected':'')+'>'+esc(c.name)+' · Martial '+c.skills.martial+'</option>').join('')+'</select>'+(people.length?btn('commander','Appoint commander',field):'<p class="smallnote">No eligible commander available.</p>')+(r.commander?btn('dismiss-commander','Remove commander'):'')+'</div>';
}
export function renderMilitary(g,world,esc){
 const realm=g.player,btn=(action,id,label,extra='',input='')=>'<button class="rowbtn" data-action="military" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-extra="'+esc(extra)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';
 const armies=Object.values(g.armies).filter(a=>a.owner===realm),total=armies.reduce((n,a)=>n+a.infantry+a.archers+a.cavalry,0),provId=Object.values(g.provinces).find(p=>p.owner===realm&&controller(g,p.id)===realm)?.id||'';
 let html=renderLastBattleReportCard(g,world,esc)+section('YOUR ARMIES')+'<p class="paragraph">'+fmt(total)+' troops across '+armies.length+' armies. Select an army to appoint a commander, resupply, split/merge, or raise mercenaries & orders.</p>';
 if(provId){
  const mercField='hire-merc-sel',orderField='hire-order-sel',mercOpts=Object.entries(MERCENARY_COMPANIES).filter(([id])=>g.military?.mercenaries?.[id]?.status!=='active'),orderOpts=Object.entries(RELIGIOUS_ORDERS).filter(([id])=>g.military?.orders?.[id]?.status!=='active');
  if(mercOpts.length)html+='<div class="rule"><b>Mercenary Companies</b><select class="select" id="'+mercField+'">'+mercOpts.map(([id,d])=>'<option value="'+esc(id)+'">'+esc(d.name)+' · '+d.cost+'g</option>').join('')+'</select>'+btn('hire-mercenary',provId,'Hire mercenary company','',mercField)+'</div>';
  if(orderOpts.length)html+='<div class="rule"><b>Religious Orders</b><select class="select" id="'+orderField+'">'+orderOpts.map(([id,d])=>'<option value="'+esc(id)+'">'+esc(d.name)+' · '+(d.pietyCost||20)+' piety</option>').join('')+'</select>'+btn('hire-order',provId,'Summon religious order','',orderField)+'</div>';
 }
 if(!armies.length)html+='<p class="paragraph">No field armies. Recruit troops in one of your provinces.</p>';
 for(const a of armies.sort((a,b)=>(b.infantry+b.archers+b.cavalry)-(a.infantry+a.archers+a.cavalry))){const r=g.military.armies[a.id];if(!r)continue;const ready=armyReadiness(g,a),size=a.infantry+a.archers+a.cavalry,src=armyCompositionBreakdown(g,a),peers=armies.filter(o=>o.id!==a.id&&o.province===a.province&&!o.contingent&&!embarked(g,o.id));html+='<div class="rule army-overview"><h3>'+fmt(size)+' troops · '+esc(world.provinces.find(p=>p.id===a.province)?.name||a.province)+'</h3><div class="statlist">'+stat('Infantry',fmt(a.infantry))+stat('Archers',fmt(a.archers))+stat('Cavalry',fmt(a.cavalry))+stat('Supply',fmt(r.supply)+'%')+stat('Fatigue',fmt(r.fatigue)+'%')+stat('Combat power',fmt(ready.power*100)+'%')+'</div><div class="smallnote">Sources: Domain '+(src?.domain||0)+' · Vassals '+(src?.vassal||0)+' · Retinue '+(src?.retinue||0)+' · Mercs '+(src?.mercenary||0)+' · Orders '+(src?.order||0)+'</div>'+(embarked(g,a.id)?'<p class="smallnote">At sea — command changes unavailable.</p>':renderArmyCommand(g,a,esc)+btn('resupply',a.id,'Resupply (65g + 8 grain)')+(size>=40?btn('split',a.id,'Split army (50%)','0.5'):'')+(peers.length?btn('merge',a.id,'Merge with co-located army',peers[0].id):'')+'<details open><summary>Specialized regiments · Battlefield Counters</summary><div class="v2-regiment-grid">'+regimentOptions(g,realm).map(id=>{const rg=REGIMENT_ROLE_GUIDE[id]||{};return '<div class="v2-regiment-card"><div class="v2-reg-head"><span class="illustrated-regiment-icon">'+regimentCardIcon({kind:id,specialistId:id,type:REGIMENTS[id].type,realmId:realm,side:'attacker'})+'</span><b>'+esc(REGIMENTS[id].name)+'</b><span>'+(r.regiments[id]||0)+' active</span></div><small class="v2-reg-role">Role: '+esc(rg.role||REGIMENTS[id].type)+'</small><small class="v2-reg-weak">Weak vs: '+esc(rg.weakness||'Outflanking')+'</small>'+btn('specialize',a.id,'Train up to 30 ('+REGIMENTS[id].cost+'g)',id)+'</div>';}).join('')+'</div></details>')+'</div>';}
 return html;
}
export function renderNaval(g,world,esc){
 const n=g.naval,realm=g.player,place=id=>world.provinces.find(p=>p.id===id)?.name||id,btn=(action,id,label,extra='',input='',third='')=>'<button class="rowbtn" data-action="naval" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-extra="'+esc(extra)+'" data-input="'+esc(input)+'" data-third="'+esc(third)+'">'+esc(label)+'</button>';
 let html=section('NAVAL COMMAND')+'<p class="paragraph">Sea routes connect abstract ports in the same sea basin. Atlas v4 travel time varies by distance; older maps retain three-month voyages. Fleet travel is strategic, not a real-time naval battle. Monthly upkeep: '+navalUpkeep(g,realm)+'g.</p>';
 for(const p of Object.values(n.ports).filter(x=>g.provinces[x.province]?.owner===realm)){const l=g.economy.provinces[p.province];html+='<div class="rule"><h3>'+esc(place(p.province))+' · Port level '+p.level+'</h3><div class="smallnote">'+esc(p.basins.join(', '))+(p.abstractHub?' · Regional sea hub':'')+' · Timber '+Math.floor(l.stock.timber)+' · Tools '+Math.floor(l.stock.tools)+(portBlocked(g,p.province)?' · BLOCKADED':'')+(controller(g,p.province)!==realm?' · OCCUPIED':'')+'</div>'+btn('port',p.province,'Upgrade port ('+300*p.level+'g)')+Object.entries(SHIPS).map(([id,d])=>btn('ship',p.province,d.name+' ('+d.cost+'g / '+d.timber+' timber / '+d.tools+' tools)',id)).join('')+'</div>';}
 html+=section('FLEETS');
 for(const f of Object.values(n.fleets).filter(x=>x.realm===realm)){const s=fleetStats(f),dest=fleetDestinations(g,f),targets=blockadeTargets(g,f),d='fleet-dest-'+f.id,a='fleet-army-'+f.id,b='fleet-target-'+f.id;html+='<div class="rule"><h3>'+esc(f.id)+' · '+esc(place(f.port))+'</h3><div class="smallnote">'+esc(f.status)+' · '+(f.target?esc(place(f.target))+' · ':'')+f.remaining+' months remaining</div><div class="statlist">'+stat('Ships',s.count)+stat('Capacity',s.capacity)+stat('Combat strength',s.power)+stat('Monthly upkeep',s.upkeep+'g')+'</div><p class="paragraph">'+Object.entries(f.ships).map(([id,v])=>esc(SHIPS[id].name)+': '+v).join(' · ')+'</p>';
 if(f.status==='docked'){if(dest.length)html+='<select class="select" id="'+d+'">'+dest.map(x=>'<option value="'+esc(x.province)+'">'+esc(place(x.province))+' · '+voyageMonths(g,f.port,x.province)+' mo.</option>').join('')+'</select><select class="select" id="'+a+'"><option value="">Fleet only</option>'+Object.values(g.armies).filter(x=>x.owner===realm&&x.province===f.port&&!embarked(g,x.id)).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.commander)+' · '+(x.infantry+x.archers+x.cavalry)+' troops</option>').join('')+'</select>'+btn('voyage',f.id,'Begin voyage','',d,a);
 if(targets.length)html+='<select class="select" id="'+b+'">'+targets.map(x=>'<option value="'+esc(x.province)+'">'+esc(place(x.province))+'</option>').join('')+'</select>'+btn('blockade',f.id,'Sail to blockade','',b);if(portBlocked(g,f.port))html+=btn('break-blockade',f.id,'Sortie to break blockade');}
 else if(['blockade','approach'].includes(f.status))html+=btn('recall',f.id,'Recall fleet');html+='</div>';}
 html+=section('NAVAL CHRONICLE')+n.history.filter(x=>x.realm===realm).slice(0,12).map(x=>'<div class="rule"><div class="smallnote">'+esc(x.message)+'</div></div>').join('');return html;
}

export function renderStrategy(g,world,esc){
 const realm=g.player,s=g.strategy,name=id=>g.factions[id]?.name||id,others=world.factions.filter(f=>f.id!==realm&&Object.values(g.provinces).some(p=>p.owner===f.id));
 const places=new Map(world.provinces.map(p=>[p.id,p.name||p.id]));
 const describe=p=>{
  if(p?.objective?.status==='paused')return 'Recover at home · prior objective paused';
  const ambition={prepare_claim:'Prepare a territorial claim',conquer_target:'Press a war claim',religious_campaign:'Launch a religious campaign',prosecute_war:'Win an active war',defend_core:'Defend the realm',fortify_frontier:'Fortify the frontier',stabilize_realm:'Restore stability',commercial_hegemony:'Build commercial influence',build_alliances:'Cultivate diplomatic ties',coalition_response:'Contain an expanding power',prosper_realm:'Develop the realm'}[p?.objective?.kind]||p?.goal||'Unassessed';
  const province=places.get(p?.objective?.province);
  return [ambition,p?.target&&name(p.target),province].filter(Boolean).join(' · ');
 };
 const intentions=p=>{
  const dynasty=p?.dynasty;
  const aim=dynasty&&({secure_claim:'Secure a dynastic claim',gather_allies:'Build lasting alliances',protect_heartland:'Protect the heartland',build_prosperity:'Develop the dynasty’s estates'}[dynasty.kind]);
  const target=dynasty&&places.get(dynasty.province);
  const legacy=aim?[aim,target].filter(Boolean).join(' · '):'';
  const funded=p?.spending;
  return (p?.readiness?.reason?'<div class="smallnote">Council priority · '+esc(p.readiness.reason)+' · '+p.readiness.months+'-month outlook</div>':'')+
    (p?.lastMuster&&g.turn-p.lastMuster.turn<12?'<div class="smallnote">Emergency levy · '+esc(String(p.lastMuster.count))+' troops</div>':'')+
    (legacy?'<div class="smallnote">Dynastic aim · '+esc(legacy)+'</div>':'')+
    (p?.opening?.motive?'<div class="smallnote">'+esc(p.opening.motive)+'.</div>':'')+
    (funded?'<div class="smallnote">Last funded order · '+esc(funded.order)+' · '+esc(String(funded.cost))+'g</div>':'');
 };
 const btn=(action,id,label,input='',second='')=>'<button class="rowbtn" data-action="strategy" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-input="'+esc(input)+'" data-second="'+esc(second)+'">'+esc(label)+'</button>';
 const hp=playerHegemonProfile(g,world,realm);
 const activeThreats=(g.kingdom?.threats||[]).length;
 const diffModes=['peaceful','normal','hard','ruthless'];
 const diffBtns=diffModes.map(mode=>{
  const d=AI_DIFFICULTY_PROFILES[mode];
  const isAct=hp.difficulty===mode;
  return '<button type="button" class="rowbtn hegemon-diff-btn'+(isAct?' active':'')+(mode==='ruthless'?' ruthless':'')+'" data-action="hegemon-ai" data-type="set-difficulty" data-id="'+esc(mode)+'" aria-pressed="'+isAct+'">'+esc(d.label)+'</button>';
 }).join('');
 const coalHtml=hp.coalitionMembers.length
  ?'<div class="hegemon-coalition-box"><div class="hegemon-subhead">ANTI-HEGEMON COALITION ('+hp.coalitionMembers.length+')</div><div class="hegemon-coalition-list">'+hp.coalitionMembers.map(m=>'<div class="hegemon-coalition-row"><strong>'+esc(m.name)+'</strong><span>Rel '+m.relations+' · Str '+m.power+'</span></div>').join('')+'</div></div>'
  :'<div class="hegemon-quiet-note">No formal Anti-Hegemon Coalition yet — expand cautiously or rivals within 2 hops will unite against you.</div>';
 const vulnHtml=hp.vulnerable
  ?'<div class="hegemon-vuln-banner"><b>VULTURE WINDOW EXPOSED:</b> Hostile rulers detect '+esc(hp.vulnerableReasons.join(', '))+' and gain heightened war &amp; covert incentives.</div>'
  :'';
 const logHtml=hp.operationsLog.length
  ?'<div class="hegemon-intel-feed"><div class="hegemon-subhead">FOREIGN COVERT &amp; COALITION INTEL</div>'+hp.operationsLog.slice(0,6).map(e=>'<div class="hegemon-intel-item"><span class="hegemon-intel-yr">'+esc(String(e.year||g.year||1450))+'</span><p>'+esc(e.headline||'')+'</p></div>').join('')+'</div>'
  :'<div class="hegemon-quiet-note">No rival covert operations or coalition strikes logged yet. Watch for foreign rebel funding, war subsidies, and treaty betrayals as you expand.</div>';
 const warRoom='<section class="hegemon-war-room" data-testid="hegemon-ai-panel">'
  +'<div class="hegemon-head"><div><span class="hegemon-kicker">HEGEMON THREAT &amp; RIVAL AI WAR ROOM</span><h3 class="hegemon-title">Tier '+hp.tier+' · '+esc(hp.tierLabel)+'</h3></div><span class="hegemon-score-badge tone-'+esc(hp.tierTone)+'">Threat '+hp.score+'/100</span></div>'
  +'<div class="hegemon-tier-bar"><i style="width:'+hp.score+'%" class="tone-'+esc(hp.tierTone)+'"></i></div>'
  +'<p class="hegemon-summary">'+esc(hp.tierSummary)+'</p>'
  +'<div class="hegemon-metrics">'
   +'<div class="hegemon-metric"><small>PUNITIVE WAR READINESS</small><strong>'+hp.punitiveReadiness+'%</strong><span>'+hp.coalitionCount+' coalition member'+(hp.coalitionCount===1?'':'s')+'</span></div>'
   +'<div class="hegemon-metric"><small>SIMULTANEOUS FRONTS</small><strong>'+activeThreats+' / '+hp.maxSimultaneousThreats+'</strong><span>Max active invasions</span></div>'
   +'<div class="hegemon-metric"><small>HEGEMON BALANCE</small><strong>'+hp.powerRatio+'×</strong><span>'+hp.provCount+' districts · '+hp.infamy+' infamy</span></div>'
  +'</div>'
  +'<div class="hegemon-diff-section"><div class="hegemon-subhead">LIVE RIVAL SOVEREIGN AI HOSTILITY</div><div class="hegemon-diff-grid">'+diffBtns+'</div><div class="hegemon-diff-note">'+esc(AI_DIFFICULTY_PROFILES[hp.difficulty]?.shortDesc||'')+'</div></div>'
  +vulnHtml
  +coalHtml
  +'<div class="hegemon-counter-section"><div class="hegemon-subhead">ANTI-COALITION &amp; COUNTER-INTELLIGENCE OPERATIONS</div><div class="hegemon-counter-grid">'
   +'<button type="button" class="rowbtn hegemon-counter-btn" data-action="hegemon-ai" data-type="counter-intel"'+(hp.counterIntelActive?' disabled':'')+'><b>'+(hp.counterIntelActive?'Covert Shield Active ('+hp.counterIntelMonths+'m)':'Counter-Intelligence Purge')+'</b><small>'+(hp.counterIntelActive?'Blocking foreign subversion':'110g · −24 faction pressure &amp; 12m shield')+'</small></button>'
   +'<button type="button" class="rowbtn hegemon-counter-btn" data-action="hegemon-ai" data-type="divide-coalition"'+(hp.coalitionCount===0?' disabled':'')+'><b>Divide &amp; Bribe Coalition Rival</b><small>'+(hp.coalitionCount>0?'150g · Pull 1 member out + 2yr truce':'Requires an active coalition')+'</small></button>'
   +'<button type="button" class="rowbtn hegemon-counter-btn" data-action="hegemon-ai" data-type="mobilize-garrisons"'+(hp.garrisonMobilized?' disabled':'')+'><b>'+(hp.garrisonMobilized?'Garrisons Mobilized ('+hp.garrisonMonths+'m)':'Mobilize Frontier Garrisons')+'</b><small>'+(hp.garrisonMobilized?'+14% border defense active':'120g · +12 morale &amp; +14% border defense')+'</small></button>'
  +'</div></div>'
  +logHtml
 +'</section>';
 let html=warRoom+section('STRATEGIC INTELLIGENCE')+'<p class="paragraph">Estimates reflect current forces, ruler temperament, relations and formal wars. Rivals reassess war opportunities every three months and respond to changing defenses when they mobilize.</p>';
 const fronts=strategicPlan(g,realm)?.fronts||[];if(fronts.length){html+=section('ACTIVE FRONTS')+'<p class="smallnote">Highest threat first. Autonomous courts reserve distinct armies for reachable fronts.</p>'+fronts.map(x=>'<div class="rule"><b>'+esc(name(x.target))+'</b><p class="smallnote">'+esc(x.goal)+' · Priority '+x.priority+(x.occupied?' · War goal occupied':'')+'</p></div>').join('');}
 const ranked=borderRealms(g,world,realm).map(id=>({id,risk:threatAssessment(g,world,realm,id)})).sort((a,b)=>b.risk-a.risk);
 for(const {id,risk} of ranked){const t=temperament(g,id),p=strategicPlan(g,id);html+='<div class="rule"><h3>'+esc(name(id))+'</h3><div class="smallnote">'+esc(t.name)+' · Threat '+risk+'/100 · Field strength '+Math.round(militaryStrength(g,id))+'</div><p class="paragraph">Estimated objective: '+esc(describe(p))+'</p>'+intentions(p)+'<div class="smallnote">Aggression '+t.aggression+' · Prudence '+t.prudence+' · Commerce '+t.commerce+' · Diplomacy '+t.diplomacy+'</div></div>';}
 html+=section('DEFENSIVE PACTS')+'<p class="paragraph">Five-year agreements against a named threat. Partners contribute abstract defensive reserve strength, not separate controllable armies.</p><select class="select" id="pact-partner">'+others.map(f=>'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>').join('')+'</select><select class="select" id="pact-target">'+others.map(f=>'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>').join('')+'</select>'+btn('pact','','Propose defensive pact (100g)','pact-partner','pact-target');
 for(const p of Object.values(s.pacts).filter(p=>p.members.includes(realm)&&p.expires>g.turn))html+='<div class="rule"><b>'+esc(p.members.filter(id=>id!==realm).map(name).join(', '))+' · Against '+esc(name(p.target))+'</b><div class="smallnote">'+Math.max(0,p.expires-g.turn)+' months remaining · Combined reserve support '+defenseSupport(g,realm,p.target)+'</div>'+btn('leave',p.id,'Dissolve pact')+'</div>';
 html+=section('FOREIGN RULERS');for(const f of others){const p=strategicPlan(g,f.id),t=temperament(g,f.id);html+='<details class="rule"><summary>'+esc(f.name)+' · '+esc(rulerStyle(t.profile))+' · '+esc(t.name)+'</summary><p class="paragraph">Objective: '+esc(describe(p))+'</p>'+intentions(p)+'<div class="smallnote">Aggression '+t.aggression+' · Prudence '+t.prudence+' · Commerce '+t.commerce+' · Diplomacy '+t.diplomacy+'</div></details>';}
 return html;
}

 function renderNarrativeDramaHall(g,world,esc){
 const view=narrativeDramaView(g,world,g.player);
 if(!view)return '';
 const s=view.stress||{value:0,pct:0,label:'Composed',tone:'pos'};
 const active=view.active;
 const queued=view.queued;
 const era=view.era;
 const tension=view.tension;
 const prog=view.progress;
 const soundProfile=regionalSoundscapeProfile(g.player,Object.values(g.conflict?.wars||{}).some(w=>w.status==='active'&&[w.attacker,w.defender].includes(g.player))?'war':'peace');
 const ctaLabel=active
  ?'Open Drama Chamber'
  :queued
   ?`Convene Act ${queued.act}/${queued.totalActs} Now`
   :prog?.active
    ?`Continue ${prog.name} (Stop ${Math.min(prog.currentStop+1,prog.totalStops)}/${prog.totalStops})`
    :view.canConvene
     ?'Convene Royal Audience'
     :`Chancery Assembling (${view.audienceCooldown}m)`;
 const ctaType=active?'open-chamber':'audience';
 const ctaDisabled=!active&&!view.canConvene;
 const decreeWord=view.chronicle.length===1?'decree':'decrees';
 let html=section('ROYAL DRAMA & SOVEREIGN PSYCHOLOGY')
  +'<div class="rule drama-hall" data-testid="narrative-drama-hall">'
   +'<div class="drama-hall-head">'
    +'<div>'
     +'<strong class="drama-hall-sovereign">'+esc(view.rulerName)+(view.epithet?' <span class="drama-epithet-inline">'+esc(view.epithet.title)+'</span>':'')+'</strong>'
     +'<div class="smallnote">Reign '+esc(view.generationRoman||'I')+' · '+(view.rulerTraits.length?esc(view.rulerTraits.join(' · ')):'Steadfast')+' · '+view.catalogStats.multiActSagas+' sagas · '+view.catalogStats.totalScenes+' scenes · ∞ emergent</div>'
    +'</div>'
   +'</div>'
   +(view.destiny?'<div class="drama-destiny-strip" data-testid="campaign-destiny"><span class="drama-subhead">CAMPAIGN DESTINY · '+esc(view.destiny.title.toUpperCase())+'</span><div class="smallnote">'+esc(view.destiny.tagline)+'</div></div>':'')
   +(era?'<div class="drama-era-box" data-testid="campaign-era-panel">'
     +'<div class="drama-stress-labels"><span class="drama-subhead">ERA '+(era.index+1)+' · '+esc(era.title.toUpperCase())+'</span><b>'+esc(era.yearsLabel)+' · '+view.uniqueExperiencedCount+' unique</b></div>'
     +'<div class="smallnote">'+esc(era.summary)+(era.nextEra?' · Next: '+esc(era.nextEra.title)+' in '+era.yearsToNext+'y':' · Final Century of Legacy')+'</div>'
     +'<div class="drama-stress-labels"><span>Imperial Tension</span><b>'+tension.score+'/100 · '+esc(tension.label)+'</b></div>'
     +'<div class="drama-stress-bar tone-'+esc(tension.tone||'neutral')+'"><i style="width:'+tension.score+'%"></i></div>'
     +(tension.drivers?.length?'<div class="smallnote">'+esc(tension.drivers.join(' · '))+'</div>':'<div class="smallnote">Zero-repeat Story Director scales crises as your empire expands.</div>')
    +'</div>':'')
   +(view.epithet?'<div class="smallnote drama-epithet-note">'+esc(view.epithet.desc)+'</div>':'')
   +'<div class="drama-stress-block">'
    +'<div class="drama-stress-labels"><span>Sovereign Stress</span><b>'+s.value+'/300 · '+esc(s.label)+'</b></div>'
    +'<div class="drama-stress-bar tone-'+esc(s.tone||'neutral')+'"><i style="width:'+s.pct+'%"></i></div>'
    +'<div class="smallnote">Choices aligned with your traits ease stress; acting against your nature spikes stress toward Mental Breaks at 100 / 150 / 200.</div>'
   +'</div>'
   +'<button type="button" class="goldbtn drama-convene-btn" data-testid="convene-audience-btn" data-action="narrative" data-type="'+ctaType+'"'+(ctaDisabled?' disabled':'')+'>'+esc(ctaLabel)+'</button>';

 if(prog?.active){
  html+='<div class="drama-progress-active" data-testid="royal-progress-panel">'
   +'<div class="drama-stress-labels"><span class="drama-subhead">ROYAL PROGRESS · '+esc(prog.name.toUpperCase())+'</span><b>Stop '+Math.min(prog.currentStop+1,prog.totalStops)+'/'+prog.totalStops+'</b></div>'
   +'<div class="drama-progress-route">'+(prog.stops||[]).map((st,i)=>'<span class="drama-route-stop'+(st.visited?' done':i===prog.currentStop?' current':'')+'">'+(st.visited?'✓ ':'')+esc(st.provinceName)+'</span>').join('<span class="drama-route-sep">→</span>')+'</div>'
   +'</div>';
 }else{
  html+='<details class="drama-progress-details" data-testid="royal-progress-panel"><summary>Royal Progress &amp; Grand Journeys · '+(view.progressCooldown>0?view.progressCooldown+'m refit':'Ready')+'</summary>'
   +'<div class="smallnote">Embark on a 3-stop journey across your provinces for travel dramas, stress relief, loyalty, and lasting legends.</div>'
   +'<div class="drama-progress-grid">'
    +(view.progressModes||[]).map(m=>'<button type="button" class="rowbtn drama-progress-btn" data-action="narrative" data-type="start-progress" data-id="'+esc(m.id)+'"'+(m.ready?'':' disabled')+'>'
      +'<b>'+esc(m.name)+'</b><small>'+m.cost+'g · '+m.stops+' stops</small></button>').join('')
   +'</div></details>';
 }

 if(active){
  const actTag=active.totalActs>1?`ACT ${active.act} OF ${active.totalActs} · `:'';
  html+='<div class="drama-active-box">'
   +'<div class="drama-active-kicker">'+esc(actTag+String(active.category||'COURT').toUpperCase())+' · '+active.monthsLeft+'m left</div>'
   +'<h3>'+esc(active.title)+'</h3>'
   +(active.priorChoiceLabel?'<div class="drama-prior-quote"><span>Previous chapter</span><strong>You chose: “'+esc(active.priorChoiceLabel)+'”</strong></div>':'')
   +'<div class="smallnote">Confronting: <b>'+esc(active.cast.actorName)+'</b> ('+esc(active.cast.actorRole)+') · Regard '+(active.actorOpinion>0?'+':'')+active.actorOpinion+'</div>'
   +'<p class="paragraph">'+esc(active.body)+'</p>'
   +'<div class="drama-inline-choices">'+active.choices.map(c=>'<button type="button" class="rowbtn drama-inline-btn'+(c.isSignature?' signature':'')+'" data-action="narrative" data-type="resolve" data-id="'+esc(c.id)+'"'+(c.ready?'':' disabled')+'>'
     +(c.isSignature?'✦ ':'')+esc(c.label)+(c.cost?' (−'+c.cost+'g)':'')
     +'<small>'+esc(c.resonanceSummary||'Measured royal decree')+'</small>'
     +'</button>').join('')+'</div>'
  +'</div>';
 }else if(queued){
  html+='<div class="drama-queued-note"><b>Act '+queued.act+' of '+queued.totalActs+' Developing:</b> '+esc(queued.title)+' · Arrives naturally in '+queued.monthsUntil+'m'+(queued.priorChoiceLabel?' (following “'+esc(queued.priorChoiceLabel)+'”)':'')+'. Convene early above to press the matter now.</div>';
 }

 if(view.feuds?.length){
  html+='<div class="drama-feuds-box" data-testid="house-feuds-panel"><div class="drama-subhead">GENERATIONAL HOUSE FEUDS ('+view.feuds.length+')</div>'
   +view.feuds.slice(0,3).map(fd=>'<div class="drama-feud-item status-'+esc(fd.status||'active')+'">'
    +'<div class="drama-chronicle-top"><b>'+esc(fd.houseName)+'</b><span>'+(fd.status==='active'?`Gen ${fd.generations||1} · Intensity ${fd.intensity}/100`:`Truce (${fd.resolvedYear||''})`) +'</span></div>'
    +'<div class="smallnote">'+esc(fd.status==='active'?(fd.lastReason||fd.reason):(fd.resolution||'Settled by royal covenant'))+'</div>'
    +(fd.status==='active'?'<div class="drama-feud-actions">'
      +'<button type="button" class="rowbtn" data-action="narrative" data-type="feud-escalate" data-id="'+esc(fd.id)+'">Press Vendetta (55g)</button>'
      +'<button type="button" class="rowbtn" data-action="narrative" data-type="feud-truce" data-id="'+esc(fd.id)+'">Blood-Truce (90g)</button>'
     +'</div>':'')
   +'</div>').join('')
   +'</div>';
 }

 if(view.scars?.length){
  html+='<div class="drama-scars-box" data-testid="dynasty-scars-list"><div class="drama-subhead">DYNASTY SCARS &amp; PERMANENT LEGENDS ('+view.scars.length+')</div>'
   +view.scars.slice(0,4).map(sc=>'<div class="drama-scar-item tone-'+esc(sc.tone||'legend')+'">'
    +'<div class="drama-chronicle-top"><b>'+esc(sc.title)+'</b><span>'+sc.year+' · '+esc(sc.rulerName)+'</span></div>'
    +'<div class="smallnote">'+esc(sc.inheritedNote||sc.summary)+'</div>'
   +'</div>').join('')
   +'</div>';
 }

 if(view.echoes.length){
  html+='<div class="drama-echoes-box"><div class="drama-subhead">PLANTED STORY ECHOES ('+view.echoes.length+')</div>'
   +view.echoes.map(e=>'<div class="drama-echo-row"><b>'+esc(e.title)+'</b><small>From '+e.originYear+' · matures in '+e.monthsLeft+'m</small></div>').join('')
   +'</div>';
 }

 if(view.chronicle.length){
  html+='<details class="drama-chronicle-details" open><summary>Memorable Reign Biography ('+view.chronicle.length+' '+decreeWord+')</summary>'
   +'<div class="drama-chronicle-list" data-testid="narrative-chronicle">'
   +view.chronicle.slice(0,8).map(entry=>{
    const sTag=entry.isEcho?'Delayed Echo':entry.stressDelta>0?`+${entry.stressDelta} Stress`:entry.stressDelta<0?`${entry.stressDelta} Stress`:'Steady';
    return '<div class="drama-chronicle-item">'
     +'<div class="drama-chronicle-top"><b>'+esc(entry.title)+'</b><span>'+entry.year+' · '+esc(sTag)+'</span></div>'
     +'<div class="smallnote">'+(entry.isSignature?'✦ ':'')+esc(entry.choiceLabel)+(entry.actorName?' · with '+esc(entry.actorName):'')+'</div>'
     +'</div>';
   }).join('')
   +'</div></details>';
 }

 html+='<details class="drama-audio-details" data-testid="audio-atmosphere-panel"><summary>Regional Soundscape · '+esc(soundProfile.label)+'</summary>'
  +'<div class="smallnote">Active court motif: '+esc(soundProfile.instrument)+' · Reactive stingers sound automatically on duels, credit crises, coronations, and wax seals.</div>'
  +'<div class="drama-audio-grid">'
   +'<button type="button" class="rowbtn" data-action="audio-preview" data-type="parchment">Parchment</button>'
   +'<button type="button" class="rowbtn" data-action="audio-preview" data-type="wax_seal">Wax Seal</button>'
   +'<button type="button" class="rowbtn" data-action="audio-preview" data-type="war_horn">War Horn</button>'
   +'<button type="button" class="rowbtn" data-action="audio-preview" data-type="duel_clash">Duel Steel</button>'
   +'<button type="button" class="rowbtn" data-action="audio-preview" data-type="siege_drums">Siege Drums</button>'
   +'<button type="button" class="rowbtn" data-action="audio-preview" data-type="coin_clink">Gold Coins</button>'
  +'</div></details>';
 return html+'</div>';
}

export function renderStories(g,world,esc){
 const realm=g.player,s=g.chronicles.realms[realm],r=g.politics.people[g.politics.realms[realm].ruler],d=regionalDecision(g,realm);
 const btn=(action,id,label,input='')=>'<button class="rowbtn" data-action="story" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';
 let html=renderNarrativeDramaHall(g,world,esc);
 html+=section('REGIONAL DECISION')+'<div class="rule"><h3>'+esc(d[0])+'</h3><p class="paragraph">'+esc(d[1])+'</p><div class="smallnote">180g · '+Math.max(0,36-g.turn+s.decisionAt)+' months cooldown remaining</div>'+btn('decision','','Enact decision')+'</div>';
 const rcView=reignChaptersView(g,realm),lgSum=generateLegacySummary(g,realm);
 if(rcView?.chapter){
  html+=section('MONARCH REIGN CHAPTERS & ROYAL LEGACY')+'<div class="rule reign-chapter-card"><b>'+esc(rcView.chapter.rulerName)+(rcView.chapter.epithet?' '+esc(rcView.chapter.epithet):'')+' · Since '+rcView.chapter.startYear+' · Legacy Score '+lgSum.totalScore+'</b>'+rcView.chapter.objectives.map(o=>'<div class="smallnote">'+(o.completed?'✓ ':'○ ')+'<b>'+esc(o.title)+'</b> ('+o.progress+'/'+o.target+') — '+esc(o.desc)+(!o.completed?' <button class="rowbtn" data-action="reign" data-type="refresh-objective" data-id="'+esc(o.id)+'">Swap Objective</button>':' · Epithet "'+esc(o.epithet)+'"')+'</div>').join('')+(rcView.monuments?.length?'<div class="smallnote"><b>Permanent Legacies (+'+Math.round((rcView.permanentEffects.tax-1)*100)+'% tax/trade):</b> '+rcView.monuments.slice(0,3).map(m=>esc(m.title)+' ('+m.year+')').join(', ')+'</div>':'')+(rcView.grievances?.length?'<div class="smallnote"><b>Inherited Strain:</b> '+rcView.grievances.map(esc).join(' · ')+'</div>':'')+(rcView.legacyLog?.length?'<details class="smallnote"><summary>Dynastic Hall of Records ('+rcView.legacyLog.length+' past reigns)</summary>'+rcView.legacyLog.map(l=>'<div>'+esc(l.rulerName)+(l.epithet?' '+esc(l.epithet):'')+' ('+l.startYear+'–'+l.endYear+') · '+l.objectivesCompleted+' chapters · '+l.score+' pts'+(l.debtNote?' · '+esc(l.debtNote):'')+'</div>').join('')+'</details>':'')+'</div>';
 }
 html+=section('PERSONAL AMBITIONS');
 if(s.ambition){const a=AMBITIONS[s.ambition.id],progress=ambitionProgress(g,realm);html+='<div class="rule"><h3>'+esc(a.name)+'</h3><p class="paragraph">'+esc(a.desc)+'</p>'+(progress?'<p class="smallnote">Progress: '+progress.value+' / '+progress.target+(progress.detail?' · '+esc(progress.detail):'')+'</p>':'')+'<div class="smallnote">Reward: '+a.reward+' prestige and dynastic renown, 6 legitimacy.</div>'+btn('abandon','','Abandon ambition (-5 prestige)')+'</div>';}else{const groups={};for(const [id,a] of Object.entries(AMBITIONS)){if(!ambitionAvailable(g,realm,id))continue;(groups[a.category||'General']??=[]).push([id,a]);}for(const [category,goals] of Object.entries(groups))html+='<details class="rule"><summary>'+esc(category)+' · '+goals.length+' ambitions</summary>'+goals.map(([id,a])=>'<div class="rule"><b>'+esc(a.name)+'</b><p class="paragraph">'+esc(a.desc)+'</p>'+btn('ambition',id,'Choose ambition')+'</div>').join('')+'</details>';}
 html+=section('FRIENDS AND RIVALS');const people=Object.values(g.politics.people).filter(p=>p.alive&&p.realm===realm&&p.age>=18&&p.id!==r.id);
 html+='<p class="paragraph">Personal opinions influence council votes and provincial lord loyalty.</p><select class="select" id="story-person">'+people.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · Their opinion '+personalOpinion(g,p.id,r.id)+' · Yours '+personalOpinion(g,r.id,p.id)+'</option>').join('')+'</select>'+btn('befriend','','Offer friendship (90g)','story-person')+btn('challenge','','Challenge courtier','story-person');
 for(const x of relationshipList(g,realm).filter(x=>g.politics.people[x.other]?.alive).sort((a,b)=>b.opinion-a.opinion))html+='<div class="rule"><b>'+esc(g.politics.people[x.other].name)+'</b><div class="smallnote">'+'Your opinion '+x.opinion+' · Their opinion '+x.reverseOpinion+'</div></div>';
 html+=section('ONGOING STORIES');const x=currentChain(g);if(x){html+='<div class="rule">'+eventImage(x,g.player)+'<h3>'+esc(x.name)+' · '+(x.stage+1)+'/'+x.stageCount+'</h3><b>'+esc(x.title)+'</b><p class="paragraph">'+esc(x.desc)+'</p>'+(x.target&&g.politics.people[x.target]?'<p class="paragraph">Courtier: '+esc(g.politics.people[x.target].name)+'</p>':'')+(g.turn>=x.due?x.choices.map((ch,i)=>btn('chain',i,ch[0]+(ch[1]?' ('+ch[1]+'g)':''))).join(''):'<div class="smallnote">Next stage in '+(x.due-g.turn)+' months</div>')+'</div>';}else html+='<p class="paragraph">No active storyline. Succession, noble discontent, disasters, trade and rivalries may trigger new stories.</p>';
 html+=renderExpanded(g,world,esc);
 html+=section('COURT CHRONICLE')+g.chronicles.history.filter(x=>x.realm===realm).slice(0,20).map(x=>'<div class="rule"><div class="smallnote">'+esc(x.message)+'</div></div>').join('');return html;
}

function renderEstateSuccession(g,id,esc,panel){
 const h=g.politics.holdings[id],law=estateLaw(g,id),rules=ESTATE_LAWS[law],current=g.politics.realms[h.realm]?.ruler;
 if(h.lord===current)return '';
 const preview=estateSuccession(g,id);
 const terms=estateCharterTerms(g,g.player,id),field='estate-law-'+panel+'-'+id;
 let html='<details class="rule" data-section="estate-succession"><summary>Estate succession</summary><p class="smallnote"><b>'+esc(rules.name)+'</b> · '+esc(rules.description)+'</p>';
 html+='<p class="smallnote">Expected holder: '+(preview.heir?characterLink(preview.heir,esc):'An appointed local successor if no family heir survives.')+'</p>';
 if(preview.ballots.length)html+=preview.ballots.map(v=>'<p class="smallnote">'+esc(g.politics.people[v.voter].name)+' would vote for '+esc(g.politics.people[v.candidate].name)+' · '+v.weight+' votes</p>').join('');
 if(terms){
  if(terms.reason)html+='<p class="smallnote">'+esc(terms.reason)+'</p>';
  else html+='<label for="'+esc(field)+'" class="smallnote">New inheritance rule</label><select class="select" id="'+esc(field)+'">'+Object.entries(ESTATE_LAWS).filter(([key])=>key!==law).map(([key,rule])=>'<option value="'+esc(key)+'">'+esc(rule.name)+'</option>').join('')+'</select>'+contextualButton('feudal','estate-law','c:'+id,'Amend succession ('+terms.cost+'g)',esc,'',field);
 }
 return html+'</details>';
}

export function renderFeudal(g,world,esc){
 const realm=g.player,r=g.politics.realms[realm].ruler,titles=titleList(g,realm),name=id=>g.politics.people[id]?.name||id,place=id=>world.provinces.find(p=>p.id===id)?.name||id;
 const btn=(action,id,label,input='')=>'<button class="rowbtn" data-action="feudal" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';
 const adults=Object.values(g.politics.people).filter(p=>p.alive&&p.realm===realm&&p.age>=18&&!isImprisoned(g,p.id)&&p.id!==r);
 const crown=titles.filter(t=>(t.tier==='province'||t.tier==='county')&&t.holder===r);
 const empires=titles.filter(t=>t.tier==='empire'||t.id?.startsWith('e:'));
 const kingdoms=titles.filter(t=>t.tier==='crown'||t.tier==='kingdom'||t.id?.startsWith('k:'));
 const duchies=titles.filter(t=>t.tier==='regional'||t.tier==='duchy'||t.id?.startsWith('d:'));
 const counties=titles.filter(t=>t.tier==='province'||t.tier==='county'||t.id?.startsWith('c:'));
 const baronies=titles.filter(t=>t.tier==='barony'||t.id?.startsWith('b:'));
 const est=politicalEstates(g,realm);
 let html=section('TITLE HIERARCHY')+'<div class="rule"><h3>'+esc(g.factions[realm].name)+'</h3><p class="paragraph">Sovereign: '+esc(name(r))+' · Domain '+est.domain+'/'+est.limit+' ('+crown.length+' counties) · 5-tier landed hierarchy: Empire ('+empires.length+') → Kingdom ('+kingdoms.length+') → Duchy ('+duchies.length+') → County ('+counties.length+') → Barony ('+baronies.length+').</p>';
 if(empires.length)html+='<div class="hierarchy-tier"><small>Empires: '+empires.map(t=>esc(t.name)+' ('+esc(name(t.holder))+')').join(', ')+'</small></div>';
 if(kingdoms.length)html+='<div class="hierarchy-tier"><small>Kingdoms: '+kingdoms.map(t=>esc(t.name)+' ('+esc(name(t.holder))+')').join(', ')+'</small></div>';
 if(!empires.length&&counties.length>=12)html+=btn('create-title','e:'+realm,'Proclaim Empire of '+esc(g.factions[realm].name)+' (400g)');
 if(baronies.length)html+='<details><summary>Subordinate baronies ('+baronies.length+')</summary>'+baronies.slice(0,24).map(b=>'<div class="smallnote">'+esc(b.name||b.id)+' · '+esc(b.kind||b.holdingType||'holding')+' · Holder '+esc(name(b.holder))+(b.holder===r&&adults.length?' <button class="rowbtn" data-action="feudal" data-type="grant-barony" data-id="'+esc(b.id)+'" data-extra="'+esc(adults[0].id)+'">Grant barony</button>':'')+'</div>').join('')+'</details>';
 html+='</div>';
 for(const t of duchies){const field='regional-'+t.id.replaceAll(':','-'),members=t.members||[],lords=adults.filter(p=>members.some(id=>g.politics.holdings[id]?.lord===p.id));html+='<details class="rule"><summary>'+esc(t.name)+' · '+esc(name(t.holder))+(t.deJureParent||t.deJureRealm?' · De Jure '+esc(g.factions[t.deJureRealm]?.name||t.deJureParent||''):'')+'</summary><p class="paragraph">Regional loyalty effect: '+(members.length?regionalLoyalty(g,members[0]).toFixed(1):'0.0')+'</p>'+(lords.length?'<select class="select" id="'+field+'">'+lords.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select>'+btn('regional',t.id,'Grant regional title (120g)',field):'')+(t.holder===r&&duchies.length>1?btn('destroy-title',t.id,'Destroy duchy'):'')+(t.holder!==r?btn('revoke',t.id,'Revoke duchy'):'');
 for(const id of members){const v=g.politics.holdings[id],p=titles.find(x=>x.province===id||x.id==='c:'+id),grant='grant-'+id,xfer='xfer-'+id,subBaronies=baronies.filter(b=>b.province===id||b.parent==='c:'+id||b.deFactoLiege==='c:'+id),drift=g.deepSystems?.deJureDrift?.[id];html+='<div class="rule"><b>'+provinceLink(id,world,esc)+' · '+characterLink(g.politics.people[v?.lord],esc)+'</b><div class="smallnote">Loyalty '+Math.round(v?.loyalty??50)+'%'+(isImprisoned(g,v?.lord)?' · imprisoned':'')+(subBaronies.length?' · Baronies: '+subBaronies.map(b=>esc(b.kind||b.name||b.id)).join(', '):'')+(drift?' · De Jure Drift '+drift.months+'/120 mo. → '+esc(g.factions[drift.realm]?.name||drift.realm):'')+'</div>';
 if(v?.lord===r&&adults.length&&p)html+='<select class="select" id="'+grant+'">'+adults.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select>'+btn('grant',p.id,'Grant province',grant);
 else if(v?.lord!==r&&p){html+=btn('reclaim',p.id,'Reclaim with evidence (8 legitimacy)')+btn('revoke',p.id,'Revoke county');if(t.holder!==r&&t.holder!==v?.lord&&g.politics.people[t.holder]?.alive)html+='<button class="rowbtn" data-action="feudal" data-type="transfer-vassal" data-id="'+esc(p.id)+'" data-extra="'+esc(t.holder)+'">Transfer vassal to '+esc(name(t.holder))+'</button>';if(!isImprisoned(g,v.lord))html+=btn('arrest',v.lord,'Arrest with evidence (3 legitimacy)');html+=renderEstateSuccession(g,id,esc,'titles');}html+=renderSubholdings(g,id,r,esc)+'</div>';}html+='</details>';}
 html+=section('CROWN CLAIMANTS')+'<p class="paragraph">Other eligible children inherit claims on succession. Discontented vassals may support an adult claimant when legitimacy is low.</p>';for(const c of claimantCandidates(g,realm))html+='<div class="rule"><b>'+esc(name(c.person))+'</b><div class="smallnote">Claim from '+esc(name(c.from))+' · expires in '+Math.max(0,180-g.turn+c.created)+' months</div></div>';
 html+=section('PRISONERS AND RANSOM');
 for(const x of Object.values(g.feudal.prisoners).filter(x=>x.status==='held'&&(x.captor===realm||x.realm===realm))){
  html+='<div class="rule"><b>'+characterLink(g.politics.people[x.person],esc)+'</b><div class="smallnote">'+esc(x.reason)+' · held by '+esc(g.factions[x.captor]?.name||x.captor)+' · '+(g.turn-x.started)+' months</div>';
  if(x.captor===realm){
   html+=btn('release',x.person,'Release prisoner')+btn('ransom',x.person,'Ransom (100g)')+btn('execute',x.person,'Execute prisoner');
   const options=prisonerExchangeOptions(g,realm,x.person),field='exchange-'+x.person;
   if(options.length)html+='<label class="smallnote" for="'+esc(field)+'">Request a prisoner in return</label><select class="select" id="'+esc(field)+'">'+options.map(o=>'<option value="'+esc(o.id)+'">'+esc(name(o.id))+' · '+(o.gold?o.gold+' gold':'even exchange')+'</option>').join('')+'</select>'+btn('exchange',x.person,'Exchange prisoners',field);
  }
  html+='</div>';
 }
 return html;
}

export function renderIdentity(g,world,esc){
 const realm=g.player,s=g.identity?.realms?.[realm],c=g.civic?.realms?.[realm],place=id=>world.provinces.find(p=>p.id===id)?.name||id;
 const btn=(action,id,label,extra='',input='')=>'<button class="rowbtn" data-action="identity" data-type="'+esc(action)+'" data-id="'+esc(id)+'" data-extra="'+esc(extra)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';
 const mod=identityModifiers(g,realm);
 const fpi=faithPoliticalImpact(g,realm);
 let html=section('FAITH AND LOCAL INSTITUTIONS')+'<div class="rule"><h3>'+esc(c?.faith||'Traditions')+'</h3><p class="paragraph">Court culture: '+esc(c?.culture||'Court')+' · Institutional backing '+Math.round(s?.faithAuthority??50)+'/100</p><p class="paragraph">Institutions support existing local communities. Dialogue projects require trust and non-coercive policy. Local identities are simplified gameplay abstractions.</p></div>';
 if(fpi){
  html+=`<section class="p1-ledger" aria-label="Faith politics and clergy ledger">
   <div class="p1-ledger-head">
    <div><div class="dossier-eyebrow">FAITH POLITICS &amp; CLERGY LEDGER</div><h3>${esc(fpi.systemLabel)}</h3></div>
    <span class="dossier-stamp tone-${fpi.excommunicated||fpi.heresyRisk==='High'?'neg':fpi.heresyRisk==='Elevated'?'neutral':'pos'}">${esc(fpi.excommunicated?'Excommunicated':'Heresy Risk: '+fpi.heresyRisk)}</span>
   </div>
   <p class="smallnote">${esc(fpi.summary)}</p>
   <div class="p1-kv">
    <div><span>Moral Authority</span><b>${Math.round(fpi.moralAuthority)}%</b></div>
    <div><span>${esc(fpi.favorLabel)}</span><b>${Math.round(fpi.favor)}/100</b></div>
    <div><span>Clergy Mood</span><b class="${(fpi.clergyApproval??0)>=0?'up':'down'}">${fpi.clergyApproval===null?'—':(fpi.clergyApproval>=0?'+':'')+fpi.clergyApproval} (${fpi.clergyApprovalDrift>=0?'+':''}${fpi.clergyApprovalDrift}/m)</b></div>
    <div><span>Clergy Sway</span><b>${fpi.clergyInfluence===null?'—':fpi.clergyInfluence+'%'}</b></div>
   </div>
   ${fpi.factors.length?`<div class="p1-factor-list">${fpi.factors.map(fc=>`<div class="p1-factor-row tone-${esc(fc.tone)}"><b>${esc(fc.label)}</b><small>${esc(fc.detail)}</small></div>`).join('')}</div>`:''}
  </section>`;
 }
 const hwc=holyWarCommandView(g,realm);
 if(hwc){
  html+=`<section class="p1-ledger" aria-label="Great Holy War and religious conclave command">
   <div class="p1-ledger-head">
    <div><div class="dossier-eyebrow">GREAT HOLY WAR &amp; CONCLAVE COMMAND</div><h3>${esc(hwc.conclave.title)}</h3></div>
    <span class="dossier-stamp tone-${hwc.active?'neg':'neutral'}">${esc(hwc.active?hwc.kind+' Active':'No Active '+hwc.kind)}</span>
   </div>
   <div class="p1-kv">
    <div><span>Conclave Standing</span><b>${esc(hwc.conclave.stat)}</b></div>
    <div><span>${esc(hwc.active?hwc.kind+' War Chest':'Sacred Readiness')}</span><b>${esc(hwc.active?fmt(hwc.warChest)+'g · '+hwc.endsIn+'m left':(hwc.canDeclare?'Ready to Proclaim':'Awaiting Mandate'))}</b></div>
   </div>
   <p class="smallnote">${esc(hwc.conclave.detail)}</p>
   ${hwc.active?`<div class="p1-subgame-box">
    <div class="smallnote"><b>${esc(hwc.kind)} against ${esc(hwc.targetName)}</b> · Called by ${esc(hwc.callerName||'Faith Authority')}${hwc.pledged?` · Your rank #${hwc.playerRank||1} (${hwc.playerSharePct}% share)`:' · Not yet pledged'}</div>
    ${hwc.leaderboard.length?`<div class="p1-factor-list">${hwc.leaderboard.map((row,idx)=>`<div class="p1-factor-row tone-${row.realm===realm?'pos':'neutral'}"><b>#${idx+1} ${esc(row.name)} · ${row.sharePct}% share</b><small>Contribution ${row.contribution} · Projected Chest ${fmt(row.warChestShare)}g${row.beneficiaryName?' · Beneficiary: '+esc(row.beneficiaryName):''}</small></div>`).join('')}</div>`:''}
    <div class="p1-hook-actions">
     ${hwc.canPledge?btn('faith-pledge-crusade','','Pledge Realm Banners'):''}
     ${hwc.canSupply?'<button class="rowbtn" data-action="deep" data-type="crusade-supply">Send Crusade Supplies (120g · +25 pts)</button>':''}
    </div>
   </div>`:hwc.eligibleTargets.length?`<div class="smallnote"><b>Eligible ${esc(hwc.kind)} targets:</b> ${hwc.eligibleTargets.map(t=>`${esc(t.name)} (${esc(t.faith)})`).join(' · ')}</div>`:''}
  </section>`;
 }
 const faiths=localIdentities(g,realm).faith.filter(id=>id!==c?.faith);if(faiths.length)html+='<select class="select" id="identity-faith">'+faiths.map(id=>'<option value="'+esc(id)+'">'+esc(id)+'</option>').join('')+'</select>'+btn('adopt-faith','','Adopt a local faith (250g)','','identity-faith');
 for(const p of Object.values(g.provinces).filter(p=>p.owner===realm)){const l=g.civic.provinces[p.id],inst=g.identity.institutions[p.id],x=g.identity.projects[p.id];html+='<details class="rule"><summary>'+esc(place(p.id))+' · '+esc(l.faith)+'</summary><div class="smallnote">'+esc(l.culture)+' · Acceptance '+Math.round(l.acceptance)+' · Trust '+Math.round(l.localTrust)+' · Institution '+inst.level+'/3</div>'+btn('institution',p.id,'Expand local institution ('+180*(inst.level+1)+'g)')+btn('consult',p.id,'Consult community (100g)');
 if(x)html+='<p class="paragraph">'+esc(x.kind)+' dialogue · '+Math.round(x.progress)+'%</p>'+btn('cancel',p.id,'End dialogue');else{if(l?.faith!==c?.faith)html+=btn('dialogue',p.id,'Begin voluntary faith dialogue (180g)','faith');if(l?.culture!==c?.culture)html+=btn('dialogue',p.id,'Begin voluntary cultural dialogue (180g)','culture');}html+='</details>';}
 html+=renderCommunityCouncil(g,esc);
 const faith=faithCharterView(g,realm);
 if(faith){const fam=faith.family||'Traditions',instSummary=fam==='Christianity'?(faith.faith.includes('Eastern')?'Ecumenical Patriarchate · Autocephalous Synods & Sacramental Rites':'Papacy & College of Cardinals · Curia, Excommunication, Investiture & Crusades'):fam==='Islam'?'Caliphate & Ulama · Hajj Pilgrimage, Jizya/Conversion Policy & Legal Rulings':fam==='Buddhism'||fam==='Hindu traditions'?'Sangha & Matha Patronage · Dharma, Merit & Sacred Learning':'Regional Sacred Groves & Ancestral Rites';
 html+=section('RELIGIOUS CHARTER')+'<div class="rule"><b>'+esc(faith.faith)+'</b><p class="paragraph">Religious family: '+esc(faith.family)+(faith.parent?' · Parent rite: '+esc(faith.parent):'')+' · Shared institutional confidence '+(faithConfidence(g,faith.faith)??'—')+'/100 · Advisor: '+esc(faith.advisor||'No qualified same-faith advisor')+'</p><p class="smallnote">Institution structure: '+esc(instSummary)+'</p><p class="smallnote">These institutional charter choices are campaign policies, not claims about historical doctrines.</p>';
 if(faith.council){html+='<div class="smallnote">Council: '+esc(FAITH_CHARTER[faith.council.axis].options[faith.council.value].name)+' · '+Math.max(0,faith.council.ends-g.turn)+' months · '+faith.yes+'/'+faith.total+' projected votes</div>';for(const v of faith.voters)html+='<div class="smallnote">'+esc(v.name)+' · '+v.weight+' votes · support '+v.support+'/100</div>';}
 for(const [axis,def] of Object.entries(FAITH_CHARTER)){html+='<details class="rule"><summary>'+esc(def.name)+' · '+esc(def.options[faith.policies[axis]].name)+'</summary>';for(const [id,d] of Object.entries(def.options)){html+='<p class="smallnote">'+esc(d.name)+' — '+esc(d.desc)+'</p>';if(id!==faith.policies[axis])html+='<button class="rowbtn" data-action="identity" data-type="faith-council" data-id="'+esc(axis+':'+id)+'"'+(faith.canCouncil&&g.factions[realm].treasury>=d.cost+60?'':' disabled')+'>Debate '+esc(d.name)+' ('+(d.cost+60)+'g)</button>';}html+='</details>';}
 if(faith.last)html+='<p class="smallnote">'+esc(faith.last.message)+'</p>';html+='</div>';
  const sys=faithSystemView(g,realm);
  if(sys){
   const sdata=sys.state||{},otherRealms=Object.keys(g.factions).filter(id=>id!==realm&&id!=='independent'&&Object.values(g.provinces).some(p=>p.owner===id)),ownProvs=Object.values(g.provinces).filter(p=>p.owner===realm),adults=Object.values(g.politics.people).filter(p=>p.alive&&p.realm===realm&&p.age>=18&&p.id!==g.politics.realms[realm]?.ruler);
   html+='<div class="rule"><b>'+esc(sys.system.toUpperCase())+' RELIGIOUS INSTITUTIONS</b><div class="smallnote">';
   if(sys.system==='catholic')html+='Papal favor '+(sdata.papalFavor??55)+'/100 · Curia seats '+(sdata.curiaSeats||0)+'/4 · Investiture '+esc(sdata.investiture||'papal')+(sdata.excommunicated?' · EXCOMMUNICATED':'');
   else if(sys.system==='orthodox')html+='Patriarch favor '+(sdata.patriarchFavor??60)+'/100 · '+(sdata.autocephalous?'Autocephalous':'Ecumenical Patriarchate');
   else if(sys.system==='islamic')html+='Ulama '+(sdata.ulamaFavor??60)+'/100 · Jizya '+(sdata.jizyaActive?'Active':'Dawa');
   else if(sys.system==='dharmic')html+='Merit '+(sdata.merit??20)+' · Dharma '+(sdata.dharma??60)+'/100 · Endowments '+(sdata.monasticEndowments||0);
   else html+='Harmony '+(sdata.harmony??65)+'/100 · Sacred sites '+(sdata.sacredGroves||0);
   html+='</div>';
   if(sys.system==='catholic'){
    const ma=sys.moralAuthority??60,maInfo=moralAuthorityBreakdown(g,'catholic'),curia=sys.cardinals;
    html+='<div class="smallnote">Moral Authority: <b>'+Math.round(ma)+'%</b> (Holy sites '+(maInfo?.holySitesControlled||0)+'/'+(maInfo?.totalHolySites||2)+(maInfo?.antipopePenalty?' · Antipope −'+maInfo.antipopePenalty:'')+') · Pope: '+esc(curia?.pope?.name||'Nicholas V')+'</div>';
    if(sys.antipope)html+='<div class="smallnote">Antipope active: '+esc(sys.antipope.name)+' ('+esc(g.factions[sys.antipope.realm]?.name||sys.antipope.realm)+')</div>';
    html+=btn('faith-indulgence','','Papal indulgence (120g)')+btn('faith-investiture','','Toggle investiture (150g, 20 prestige)')+btn('faith-curia','','Seek Curia cardinal (180g)')+btn('faith-divorce','','Papal annulment (140g)');
    if(adults.length)html+='<select class="select" id="faith-bishop-sel">'+adults.slice(0,20).map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+' (Learning '+a.skills.learning+')</option>').join('')+'</select>'+btn('faith-promote-cardinal','','Campaign Cardinal Seat (150g)','','faith-bishop-sel')+(sys.antipope?btn('faith-depose-antipope','','Depose Antipope')+btn('faith-antipope-action','tax','Levy Antipapal Tithe'):btn('faith-appoint-antipope','','Appoint Antipope (200g, 25 prestige)','','faith-bishop-sel'));
    if(otherRealms.length)html+='<select class="select" id="faith-crusade-target">'+otherRealms.slice(0,25).map(id=>'<option value="'+esc(id)+'">'+esc(g.factions[id].name)+'</option>').join('')+'</select>'+btn('faith-excommunicate','','Excommunicate rival (100g)','','faith-crusade-target')+btn('faith-crusade','','Proclaim Crusade (200g)','','faith-crusade-target')+btn('faith-declare-crusade','','Call Great Crusade (100 piety)','','faith-crusade-target');
    if(sys.crusadeSummary?.active){
     html+='<div class="smallnote"><b>Crusade Active</b> · War Chest '+fmt(sys.crusadeSummary.warChest||0)+'g · Contributors: '+(sys.crusadeSummary.participants||[]).length+'</div>'+btn('faith-pledge-crusade','','Pledge Realm to Crusade');
     const benId=sys.crusadeSummary.beneficiaries?.[realm];
     if(benId)html+='<div class="smallnote">Designated Beneficiary: <b>'+esc(g.politics.people[benId]?.name||benId)+'</b></div>';
     if(adults.length)html+='<select class="select" id="faith-ben-sel">'+adults.slice(0,20).map(a=>'<option value="'+esc(a.id)+'" '+(a.id===benId?'selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select><button class="rowbtn" data-action="dlc" data-type="crusade-beneficiary" data-input="faith-ben-sel">Designate Crusade Beneficiary</button>';
    }
   }else if(sys.system==='orthodox'){
    html+=btn('faith-autocephaly','','Autocephaly (220g)')+btn('faith-synod','conciliar','Sacred Synod (140g)')+btn('faith-patriarch-blessing','','Patriarchal blessing (90g)');
   }else if(sys.system==='islamic'){
    html+=btn('faith-hajj','','Perform Hajj (180g)')+btn('faith-jizya','','Toggle Jizya policy (80g)')+btn('faith-ulama','','Endow Ulama (120g)');
    if(otherRealms.length)html+='<select class="select" id="faith-jihad-target">'+otherRealms.slice(0,25).map(id=>'<option value="'+esc(id)+'">'+esc(g.factions[id].name)+'</option>').join('')+'</select>'+btn('faith-jihad','','Proclaim Jihad (180g)','','faith-jihad-target');
   }else if(sys.system==='dharmic'){
    html+=btn('faith-merit-ritual','','Merit & Dharma rite (100g)')+btn('faith-patron-sect','sangha','Patronize Sangha (120g)');
    if(ownProvs.length)html+=btn('faith-monastic-patronage',ownProvs[0].id,'Endow monastery in '+esc(place(ownProvs[0].id))+' (150g)');
   }else{
    html+=btn('faith-ritual-festival','','Seasonal ritual festival (100g)')+btn('faith-elder-council','','Elder council compact (120g)');
    if(ownProvs.length)html+=btn('faith-sacred-grove',ownProvs[0].id,'Consecrate sacred site (130g)');
   }
   if(ownProvs.length&&adults.length)html+='<select class="select" id="faith-cleric-person">'+adults.slice(0,20).map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select>'+btn('faith-appoint-cleric',ownProvs[0].id,'Appoint cleric in '+esc(place(ownProvs[0].id))+' (80g)','','faith-cleric-person');
   if(sys.religiousLeagues?.active){
    const lg=sys.religiousLeagues,cath=lg.catholic?.members||[],prot=lg.protestant?.members||[];
    const mySide=cath.includes(realm)?'Catholic League':prot.includes(realm)?'Evangelical League':'Neutral';
    html+='<div class="rule"><b>RELIGIOUS LEAGUES (PRINTING PRESS SCHISM)</b><div class="smallnote">Standing: <b>'+esc(mySide)+'</b> · Catholic League ('+cath.length+') vs Evangelical League ('+prot.length+')</div>'+
     btn('faith-join-league','catholic','Join Catholic League')+btn('faith-join-league','protestant','Join Evangelical League')+btn('faith-join-league','neutral','Remain Neutral')+'</div>';
   }
   if(sys.heresySharePct>0){
    html+='<div class="rule"><b>HERESY SPREAD · '+sys.heresySharePct+'% OF REALM</b>'+(sys.heresySharePct>=30?'<span class="hook-badge strong">LEGITIMACY DRAIN</span>':'')+'<div class="smallnote">Heretical movements at 30%+ realm share erode crown legitimacy monthly unless reconciled or suppressed.</div></div>';
   }
   if(sys.sites?.length){
    html+='<div class="rule"><b>CONTROLLED SACRED SITES ('+sys.sites.length+')</b>'+sys.sites.map(st=>'<div class="smallnote">'+(st.sacred?'✦ ':'')+esc(st.name)+(st.matchingFaith?' · +Prestige &amp; Moral Authority':' · Contested faith')+'</div>').join('')+'</div>';
   }
   for(const h of sys.heresies||[])html+='<div class="smallnote">Active heresy: '+esc(h.name)+' in '+esc(place(h.province))+' (sev. '+h.severity+')</div>'+btn('faith-respond-heresy',h.province,'Reconcile heresy (110g)','reconcile')+btn('faith-respond-heresy',h.province,'Suppress heresy (90g)','suppress');
   const rulerId=g.politics.realms[realm]?.ruler,rulerPerson=g.politics.people[rulerId],canonOpts=Object.values(g.politics.people||{}).filter(q=>q&&!q.alive&&!g.deepSystems?.canonized?.[q.id]&&(q.realm===realm||q.house===rulerPerson?.house));
   html+='<div class="rule"><b>CORONATION, SAINTHOOD & RELIGIOUS SCHOOLS</b>';
   html+=sys.coronation?.rulerId===rulerId?'<div class="smallnote">Crowned ('+esc(sys.coronation.tier||'royal')+')</div>':btn('faith-coronate','modest','Modest Coronation (70g)')+btn('faith-coronate','royal','Royal Coronation (140g)')+btn('faith-coronate','imperial','Imperial Coronation (260g)');
   if(sys.religiousSchool)html+='<div class="smallnote">Active school: <b>'+esc(sys.religiousSchool.name)+'</b></div>';
   if(sys.availableSchools?.length)html+='<select class="select" id="faith-school-sel">'+sys.availableSchools.map(sc=>'<option value="'+esc(sc.id)+'">'+esc(sc.name)+'</option>').join('')+'</select>'+btn('faith-school','','Adopt Religious School (90g)','','faith-school-sel');
   if(sys.canonizedAncestors?.length)html+='<div class="smallnote">Canonized saints: '+sys.canonizedAncestors.map(cn=>esc(cn.name)).join(', ')+'</div>';
   if(canonOpts.length)html+='<select class="select" id="faith-canonize-sel">'+canonOpts.slice(0,15).map(q=>'<option value="'+esc(q.id)+'">'+esc(q.name)+' ('+esc(q.house)+')</option>').join('')+'</select>'+btn('faith-canonize','','Canonize Ancestor','','faith-canonize-sel');
   html+='</div></div>';
  }
  html+=section('SANCTUARIES AND RITES')+'<div class="rule"><p class="paragraph">Recognized sanctuaries arise from developed local institutions. Their faith is preserved if political control changes.</p>';
 for(const x of faith.sites)html+='<div class="smallnote">'+esc(place(x.id))+' · institution level '+x.level+'</div>';
 if(faith.candidates.length)html+='<select class="select" id="faith-site">'+faith.candidates.map(x=>'<option value="'+esc(x.id)+'">'+esc(place(x.id))+'</option>').join('')+'</select><button class="rowbtn" data-action="identity" data-type="faith-site" data-input="faith-site"'+(faith.canSite?'':' disabled')+'>Recognize sanctuary (180g)</button>';
 html+='<p class="smallnote">Founding a local rite requires two sanctuaries, backing 70, an approved charter change, a qualified advisor, 500g and 30 prestige. Only the court and ruler adopt it initially.</p><input class="select" id="faith-new-name" maxlength="48" placeholder="New local rite name"><button class="rowbtn" data-action="identity" data-type="faith-found" data-input="faith-new-name"'+(faith.canFound?'':' disabled')+'>Found local rite</button></div>';
 const exchange=faithExchangeView(g,realm);html+=section('RELIGIOUS EXCHANGES')+'<div class="rule"><p class="paragraph">Courts with qualified advisers can arrange a six-month scholarly exchange. Peace and mutual acceptance must persist.</p>';
 if(exchange.active)html+='<div class="smallnote">'+esc(g.factions[exchange.active.realm]?.name||exchange.active.realm)+' · '+Math.max(0,exchange.active.ends-g.turn)+' months remaining</div>';
 else if(exchange.options.length)html+='<select class="select" id="faith-exchange-target">'+exchange.options.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' · '+esc(x.faith)+' · relations '+x.relations+'</option>').join('')+'</select><button class="rowbtn" data-action="identity" data-type="faith-exchange" data-input="faith-exchange-target"'+(exchange.canStart?'':' disabled')+'>Arrange religious exchange (120g)</button>';
 else html+='<div class="smallnote">No willing qualified foreign court.</div>';
 if(exchange.wait&&!exchange.active)html+='<div class="smallnote">Next exchange in '+exchange.wait+' months</div>';html+='</div>';
 if(faith.conversions.length){html+=section('VOLUNTARY PERSONAL CONVERSION')+'<div class="rule"><p class="paragraph">Invite a free adult to adopt the court faith. The invitation can be refused. Acceptance requires a support score of 65 or higher.</p><select class="select" id="faith-person">'+faith.conversions.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' · '+esc(x.faith)+' · support '+x.score+'</option>').join('')+'</select><button class="rowbtn" data-action="identity" data-type="faith-conversion" data-input="faith-person"'+(faith.canConvert?'':' disabled')+'>Invite conversion (60g)</button></div>';}
 }
 const culture=cultureView(g,realm);
 if(culture){html+=section('CULTURE AND LANGUAGES')+'<div class="rule"><b>'+esc(culture.profile.label)+'</b><p class="paragraph">Regional grouping: '+esc(culture.profile.group)+' · Cultural leader: '+esc(g.factions[culture.leader?.realm]?.name||culture.leader?.realm||'No leader')+' · Court language: '+esc(culture.language)+' (Prestige '+fmt(culture.languagePrestige||1)+')</p><p class="smallnote">Court patron: '+esc(culture.patron||'No qualified patron')+' · Languages known: '+esc(culture.known.join(', '))+(culture.chancellorPolyglot?' · <span class="trait-cat-badge">Polyglot Chancellor (+Diplomacy)</span>':'')+'</p>';
 if(culture.profile.parents.length)html+='<p class="smallnote">Parent cultures: '+esc(culture.profile.parents.join(' + '))+'</p>';
 if(culture.study)html+='<p class="smallnote">Studying '+esc(culture.study.language)+' · '+Math.max(0,culture.study.ends-g.turn)+' months</p>';
 else{const options=culture.options.filter(x=>!culture.known.includes(x));if(options.length)html+='<select class="select" id="culture-study-language">'+options.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')+'</select><button class="rowbtn" data-action="identity" data-type="culture-study" data-input="culture-study-language"'+(culture.canStudy?'':' disabled')+'>Study language (80g)</button>';}
 const known=culture.known.filter(x=>x!==culture.language);if(known.length)html+='<select class="select" id="culture-court-language">'+known.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')+'</select><button class="rowbtn" data-action="identity" data-type="culture-language" data-input="culture-court-language"'+(culture.canLanguage?'':' disabled')+'>Adopt court language (100g)</button>';
 for(const x of culture.contact)html+='<div class="smallnote">'+esc(x.culture)+' · '+x.provinces+' provinces · acceptance '+x.acceptance+'% · trust '+x.trust+'% · rule tenure '+(x.tenureYears||0)+'y'+(x.tenureYears>=30?' (Fusion Ready)':'')+'</div>';
 if(culture.last)html+='<p class="smallnote">'+esc(culture.last.message)+'</p>';html+='</div>';
 html+=section('CULTURAL FUSION &amp; DIVERGENCE')+'<div class="rule"><p class="paragraph">Fuse your court culture with a subject culture after 30+ years of shared rule (or 65% acceptance &amp; 60% trust), or diverge after two innovations.</p>';
 for(const [index,x] of culture.hybrids.entries()){const suggestion=suggestedHybridName(culture.profile.label,x.culture);html+='<p class="smallnote">'+esc(x.culture)+' · '+esc(cultureProfile(g,x.culture).group)+' · Suggested: <b>'+esc(suggestion)+'</b></p><input class="select" id="culture-hybrid-'+index+'" maxlength="48" value="'+esc(suggestion)+'" placeholder="New hybrid culture name"><button class="rowbtn" data-action="identity" data-type="culture-hybrid" data-input="culture-hybrid-'+index+'" data-extra="'+esc(x.culture)+'"'+(culture.canHybrid?'':' disabled')+'>Fuse into Hybrid Culture (450g, 30 prestige)</button>';}
 html+='<input class="select" id="culture-diverge-name" maxlength="48" placeholder="New divergent culture name"><button class="rowbtn" data-action="identity" data-type="culture-diverge" data-input="culture-diverge-name"'+(culture.canDiverge?'':' disabled')+'>Establish divergent culture (450g, 30 prestige)</button></div>';
 if(culture.traditions?.length){
  html+=section('CULTURAL TECH TRADITIONS · '+esc(culture.traditionTree.toUpperCase()))+culture.traditions.map(t=>'<div class="rule"><b>'+esc(t.name)+(t.unlocked?' · UNLOCKED':'')+'</b><p class="smallnote">'+esc(t.desc)+'</p>'+(t.unlocked?'':'<button class="rowbtn" data-action="identity" data-type="culture-tradition" data-id="'+esc(t.id)+'"'+(t.canUnlock?'':' disabled')+'>Unlock Tradition ('+t.cost+'g, '+t.prestige+' prestige)</button>')+'</div>').join('');
 }
 }
 html+=section('REALM TRADITIONS')+'<p class="paragraph">'+s.traditions.length+'/4 slots · tax '+Math.round(mod.tax*100)+'% · levy '+Math.round(mod.levy*100)+'% · trade '+Math.round(mod.trade*100)+'% · construction '+Math.round(mod.build*100)+'%</p>';
 for(const [id,d] of Object.entries(TRADITIONS))html+='<div class="rule"><b>'+esc(d.name)+(s.traditions.includes(id)?' · adopted':'')+'</b><p class="paragraph">'+esc(d.desc)+'</p>'+(s.traditions.includes(id)?'':btn('tradition',id,'Adopt (350g, 20 prestige)'))+'</div>';
 if(culture?.leader?.realm===realm&&s.traditions.length){html+='<details class="rule"><summary>Reform existing traditions</summary><p class="smallnote">The cultural leader may replace a tradition after five years for 450g and 30 prestige.</p>';for(const old of s.traditions){const choices=Object.entries(TRADITIONS).filter(([id])=>!s.traditions.includes(id));if(choices.length)html+='<p class="smallnote">Replace '+esc(TRADITIONS[old].name)+'</p><select class="select" id="culture-replace-'+esc(old)+'">'+choices.map(([id,d])=>'<option value="'+esc(id)+'">'+esc(d.name)+'</option>').join('')+'</select>'+btn('culture-replace-tradition','','Replace tradition (450g, 30 prestige)',old,'culture-replace-'+old);}html+='</details>';}
 html+=section('INNOVATION TREE');const available=researchOptions(g,realm);if(s.research)html+='<div class="rule"><b>Researching '+esc(INNOVATIONS[s.research.id].name)+'</b><p class="paragraph">'+Math.round(s.research.progress)+' / '+INNOVATIONS[s.research.id].cost+' research points</p></div>';
 for(const [id,d] of Object.entries(INNOVATIONS))html+='<div class="rule"><b>'+esc(d.name)+' · '+(s.innovations.includes(id)?'Discovered':available.includes(id)?'Available':'Locked')+'</b><p class="paragraph">'+esc(d.desc)+'</p>'+(d.requires.length?'<div class="smallnote">Requires '+d.requires.map(k=>esc(INNOVATIONS[k].name)).join(', ')+'</div>':'')+(!s.research&&available.includes(id)?btn('research',id,'Commission (150g)'):'')+'</div>';
 const techSource=g.economy?.tech?.[realm]||g.identity?.tech?.[realm]||g.tech?.realms?.[realm]||{};
 const baseTech=(g.factions[realm]?.tech||0)*0.4+(s.innovations?.length||0)*0.35;
 const tracks=[['military_org','Military Organization','Increases levy morale, organization & supply'],['construction','Construction & Fortification','Reduces building costs and strengthens holdings'],['agriculture','Agrarian Economy','Improves food output and population recovery'],['trade','Commercial Networks','Increases trade route yield and merchant revenue'],['legal_admin','Legal & Administration','Raises domain limit and tax efficiency'],['cultural_dev','Cultural & Scholarship','Accelerates research and institutional trust'],['naval_tech','Naval Architecture','Improves fleet speed, capacity and port trade']];
 html+=section('REGIONAL TECHNOLOGY TRACKS')+'<div class="research-tracks">';
 const trackArt={military_org:'war',construction:'build',agriculture:'food',trade:'trade',legal_admin:'crown',cultural_dev:'tech',naval_tech:'truce'};
 for(const [tid,tname,tdesc] of tracks){
  const entry=techSource[tid];
  const level=typeof entry==='number'?entry:entry?.level??Math.min(10,Math.floor(baseTech));
  const progress=typeof entry==='object'&&entry?Math.round(entry.progress??0):Math.round((baseTech-Math.floor(baseTech))*100);
  html+=`<div class="research-track">
   <img src="assets/ui-v2/icons/painted-${trackArt[tid]}.png" alt="" loading="lazy">
   <div><b>${esc(tname)}</b><small>${esc(tdesc)}</small>
   <progress max="100" value="${Math.max(0,Math.min(100,progress))}" aria-label="${esc(tname)} spread">${progress}%</progress></div>
   <span>Lv. ${level}/10<small>${progress}% spread</small></span>
  </div>`;
 }
 html+='</div>';
 return html;
}

export function renderIntrigue(g,esc){
 const realm=g.player,s=g.intrigue,name=id=>g.politics.people[id]?.name||id;
 if(!s)return '';
 const btn=(type,id,label,input='')=>'<button class="rowbtn" data-action="intrigue" data-type="'+esc(type)+'" data-id="'+esc(id)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';
 const options=people=>people.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · '+esc(g.factions[p.realm]?.name||p.realm)+'</option>').join('');
 const active=activePlots(g,realm);
 const threats=knownThreats(g,realm);
 const blackmailRisks=counterBlackmailThreats(g,realm);
 const hooks=heldHooks(g,realm),whispers=courtWhispers(g,realm),secrets=knownSecrets(g,realm);
 const rId=g.politics?.realms?.[realm]?.ruler;
 const socMem=rId?g.deepSystems?.societies?.memberships?.[rId]:null;
 const curSoc=socMem?SOCIETIES[socMem.societyId]:null;
 const socThreshold=[0,80,180,320][socMem?.rank||1]??999;
 const canAdvanceSoc=Boolean(socMem&&curSoc&&socMem.rank<4&&(socMem.devotion||0)>=socThreshold);
 let html=section('CHARACTER INTRIGUE')+`<div class="intrigue-overview">
  ${[['spymaster','Active schemes',active.length],['legitimacy','Hooks',hooks.length],['war','Known threats',threats.length]].map(([art,label,value])=>`<div><img src="assets/ui-v2/icons/painted-${art}.png" alt=""><b>${value}</b><small>${label}</small></div>`).join('')}
 </div>`;
 if(blackmailRisks.length){
  html+=`<section class="p1-ledger p1-alert-ledger" aria-label="Counter-blackmail alert">
   <div class="p1-ledger-head">
    <div><div class="dossier-eyebrow">COUNTER-BLACKMAIL ALERT</div><h3>Sovereign Secret Known Abroad</h3></div>
    <span class="dossier-stamp tone-neg">${blackmailRisks.length} Exposed</span>
   </div>
   ${blackmailRisks.map(rk=>`<div class="p1-factor-row tone-neg"><b>${esc(rk.name)} (known to ${esc((rk.holders||[]).join(', '))})</b><small>Confessing publicly removes all foreign blackmail hooks at the cost of −5 prestige and −10 stress.</small></div>${btn('confess-secret',rk.secretId,'Confess Publicly & Neutralize Hooks')}`).join('')}
  </section>`;
 }
 html+=`<section class="p1-ledger" aria-label="Secret societies and court orders">
  <div class="p1-ledger-head">
   <div><div class="dossier-eyebrow">SECRET SOCIETIES &amp; COURT ORDERS</div><h3>${esc(curSoc?curSoc.name:'Uninitiated Sovereign')}</h3></div>
   <span class="dossier-stamp tone-${curSoc?'pos':'neutral'}">${esc(curSoc?(curSoc.ranks[(socMem.rank||1)-1]+' (Rank '+socMem.rank+'/4)'):'4 Orders Open')}</span>
  </div>
  ${curSoc?`<div class="p1-kv">
    <div><span>Order Devotion</span><b>${Math.round(socMem.devotion||0)}${socMem.rank<4?' / '+socThreshold:' (Grandmaster)'}</b></div>
    <div><span>Focus &amp; Standing</span><b>${esc(curSoc.focus.toUpperCase())} · Rank ${socMem.rank}/4</b></div>
   </div>
   <p class="smallnote">${esc(curSoc.desc)}</p>
   <div class="p1-hook-actions">
    <button class="rowbtn" data-action="deep" data-type="society-mission">Undertake Order Mission (+Devotion)</button>
    ${socMem.rank<4?`<button class="rowbtn" data-action="deep" data-type="advance-society"${canAdvanceSoc?'':' disabled'}>Advance to ${esc(curSoc.ranks[socMem.rank]||'Next Rank')} (${socThreshold} dev)</button>`:''}
   </div>`:`<p class="smallnote">Join a clandestine court order to unlock unique missions, passive ruler modifiers, and scheme power bonuses (Order of Shadows adds +12% plot power).</p>`}
  <details><summary>${curSoc?'Switch or inspect all 4 orders':'Browse &amp; join one of the 4 orders'}</summary>
   <div class="p1-factor-list">${Object.values(SOCIETIES).map(sd=>`<div class="p1-factor-row tone-${curSoc?.id===sd.id?'pos':'neutral'}"><b>${esc(sd.name)} · ${esc(sd.focus.toUpperCase())}</b><small>${esc(sd.desc)}</small><button class="rowbtn" data-action="deep" data-type="join-society" data-id="${esc(sd.id)}"${curSoc?.id===sd.id?' disabled':''}>${curSoc?.id===sd.id?'Current Order':'Join '+esc(sd.name)}</button></div>`).join('')}</div>
  </details>
 </section>`;
 html+='<details class="rule" open><summary>Plots, co-conspirators and counterespionage ('+Object.keys(PLOTS).length+' schemes)</summary><p class="paragraph">Run one controlled scheme in each category: personal, political and hostile. Recruit paid agents or coerce hooked co-conspirators for 0 gold.</p>';
 for(const p of active){
  const bd=plotPowerBreakdown(g,p),field='agent-'+p.id,agents=agentOptions(g,p),approach=schemeApproachView(g,p),aid='approach-'+p.id;
  const hookedAgents=agents.filter(a=>hookStrength(g,realm,a.id)>0);
  html+='<div class="rule"><b>'+esc(PLOTS[p.kind].name)+' · '+esc(name(p.target))+'</b><div class="smallnote">'+Math.max(0,p.due-g.turn)+' months · <b>'+bd.chance+'% power</b> · '+bd.exposure+'% exposure · '+p.agents.length+'/3 co-conspirators</div>'+
   '<div class="p1-plot-breakdown"><span>Ruler +'+(bd.rulerBonus)+'</span><span>Spymaster +'+(bd.spymasterBonus)+'</span><span>Agents +'+(bd.agentPower)+'</span>'+(bd.hookedBonus?'<span class="pos">Hooked +'+bd.hookedBonus+'</span>':'')+(bd.societyBonus?'<span class="pos">Shadows +'+bd.societyBonus+'</span>':'')+(bd.preparation?'<span>Prep +'+bd.preparation+'</span>':'')+'<span class="neg">Defense −'+bd.targetDefense+'</span></div>'+
   (agents.length&&p.agents.length<3?'<select class="select" id="'+field+'">'+options(agents)+'</select>'+btn('agent',p.id,'Recruit co-conspirator (60g)',field)+(hookedAgents.length?btn('agent-hook',p.id,'Coerce via Hook (0g, +10%)',field):''):'')+
   '<p class="smallnote">Spent '+(p.spent??PLOTS[p.kind].cost)+'g · Approach '+esc(approach.options.find(x=>x.id===approach.selected)?.name||'Not selected')+'</p>'+
   (!approach.selected&&approach.options.some(x=>x.ready)?'<select class="select" id="'+aid+'">'+approach.options.filter(x=>x.ready).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' · '+x.cost+'g · Success '+(x.chance>=0?'+':'')+x.chance+' · Exposure '+(x.exposure>=0?'+':'')+x.exposure+' · '+(x.months>=0?'+':'')+x.months+' months</option>').join('')+'</select>'+btn('approach',p.id,'Commit approach',aid):'')+
   (p.agents.length?'<select class="select" id="release-'+p.id+'">'+p.agents.map(id=>'<option value="'+esc(id)+'">'+esc(name(id))+'</option>').join('')+'</select>'+btn('release-agent',p.id,'Release co-conspirator','release-'+p.id):'')+
   btn('prepare',p.id,'Review preparations (80g)')+btn('cancel',p.id,'Abandon plot')+'</div>';
 }
 for(const [id,d] of Object.entries(PLOTS)){if(!canStartPlot(g,realm,id))continue;const field='plot-'+id,targets=plotTargets(g,realm,id);if(targets.length)html+='<div class="rule"><b>'+esc(d.name)+'</b><div class="smallnote">' +esc(plotCategory(id))+' · '+d.cost+'g · '+d.months+' months</div><select class="select" id="'+field+'">'+options(targets)+'</select>'+btn('start',id,'Begin plot',field)+'</div>';}
 const network=networkView(g,realm);html+='<div class="rule"><b>Intelligence network</b><p class="paragraph">Retained contacts cost 10g per quarter and can assist controlled schemes.</p>';for(const x of network.members)html+='<div class="smallnote">'+esc(x.name)+' · '+esc(x.motive)+'</div>'+btn('network-dismiss',x.id,'Release contact');if(network.canRecruit&&network.candidates.length)html+='<select class="select" id="intrigue-network-contact">'+network.candidates.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · '+esc(agentMotive(g,realm,p.id))+'</option>').join('')+'</select><button class="rowbtn" data-action="intrigue" data-type="network-recruit" data-id="" data-input="intrigue-network-contact">Retain contact (80g)</button>';html+='</div>';for(const p of threats)html+='<div class="rule"><b>Discovered foreign scheme</b><p class="paragraph">'+esc(PLOTS[p.kind].name)+' · target '+esc(name(p.target))+' · '+Math.max(0,p.due-g.turn)+' months</p>'+(p.disrupted?'<div class="smallnote">Disrupted</div>':btn('disrupt',p.id,'Disrupt scheme (90g)'))+'</div>';
 html+='<div class="rule"><b>Counterespionage</b><p class="paragraph">'+Math.max(0,(s.security[realm]?.until||0)-g.turn)+' months remaining.</p>'+btn('security','','Strengthen security (120g)')+'</div>';
 html+='<div class="rule"><b>SPYMASTER SECRET &amp; HOOK REPORT</b><div class="smallnote">'+hooks.length+' active hook(s) · '+secrets.length+' known secret(s) · '+whispers.length+' court whisper(s)</div>';
 if(hooks.length){
  const activePetitions=pendingVassalPetitions(g,realm);
  for(const hk of hooks){
   const hasPet=activePetitions.some(x=>x.person===hk.person);
   const ransomGold=65*(hk.strength||1);
   html+='<div class="rule"><b>'+esc(hk.name)+'</b><span class="hook-badge '+esc(hk.tier)+'">'+esc(hk.tier.toUpperCase())+' HOOK</span><div class="smallnote">Source: '+esc(hk.secretName)+' · '+hk.monthsLeft+' months remaining</div>'+
    btn('hook-vote',hk.person,'Force Council Vote (2y)')+
    (hasPet?btn('hook-petition',hk.person,'Withdraw Pending Petition'):'')+
    btn('hook-ransom',hk.person,'Extort Tribute ('+ransomGold+'g)')+
    (hk.tier==='strong'?btn('hook-no-rebel',hk.person,'Block Rebellion (5y)')+btn('hook-succession',hk.person,'Force Succession Backing'):'')+
    '</div>';
  }
 }else html+='<p class="smallnote">No active blackmail hooks yet. Uncover court secrets with your Spymaster to gain Weak or Strong Hooks.</p>';
 if(whispers.length){
  html+='<details><summary>Court Whispers ('+whispers.length+' suspected secrets)</summary>'+whispers.map(w=>'<div class="smallnote"><b>'+esc(w.name)+'</b> — '+esc(w.hint)+'</div>').join('')+'</details>';
 }
 html+='</div>';
 for(const x of secrets){const strength=hookStrength(g,realm,x.person);html+='<div class="rule"><b>'+esc(name(x.person))+' · '+esc(SECRETS[x.kind]?.name||x.kind)+'</b>'+btn('expose',x.id,'Expose secret')+(strength?'<div class="smallnote">Political leverage '+strength+'/3 ('+(strength>=3?'STRONG':'WEAK')+' HOOK)</div>':x.kind==='contested'?'<div class="smallnote">Contested evidence cannot establish leverage.</div>':x.usedBy?.includes(realm)?'<div class="smallnote">Leverage already used</div>':btn('blackmail',x.id,'Blackmail for Hook'))+(strength&&Object.values(g.politics.holdings).some(v=>v.realm===realm&&v.lord===x.person)?btn('favor',x.person,'Spend leverage for loyalty'):'')+'</div>';}
 html+='<details class="rule"><summary>Recent scheme outcomes</summary>'+schemeOutcomes(g,realm).slice(0,10).map(x=>'<div class="smallnote">'+esc(PLOTS[x.kind]?.name||x.kind)+' · '+esc(name(x.target))+' · '+esc(x.status)+' · '+x.spent+'g'+(x.exposed?' · Exposed':'')+'</div>').join('')+'</details>';
 html+='<div class="sectiontitle">INTELLIGENCE HISTORY</div>'+s.history.filter(x=>x.realm===realm).slice(0,8).map(x=>'<div class="smallnote">'+esc(x.message)+'</div>').join('')+'</details>';return html;
}

export function renderInstitutions(g,world,esc){
 const realm=g.player,s=institutionState(g,realm),d=INSTITUTION_TYPES[g.civic.realms[realm].government];if(!s||!d)return '';
 const place=id=>world.provinces.find(p=>p.id===id)?.name||id,name=id=>g.politics.people[id]?.name||id,targets=institutionTargets(g,realm),mod=institutionModifiers(g,realm);
 const gov=governmentOverviewView(g,realm);
 const btn='<button class="rowbtn" data-action="institution" data-input="'+(targets.length?'institution-target':'')+'" data-second="'+(s.mode==='administration'?'institution-person':'')+'">'+esc(d.action)+' ('+d.cost+'g)</button>';
 let html=`<section class="p1-ledger" aria-label="Realm government and institutional identity">
  <div class="p1-ledger-head">
   <div><div class="dossier-eyebrow">GOVERNMENT &amp; INSTITUTIONAL IDENTITY</div><h3>${esc(gov.title)} · ${esc(gov.institutionName)}</h3></div>
   <span class="dossier-stamp tone-neutral">${esc(gov.succession)}</span>
  </div>
  <div class="p1-kv">
   <div><span>${esc(gov.metricLabel)}</span><b>${esc(gov.metricValue)}</b></div>
   <div><span>Tax / Levies / Trade</span><b>${Math.round(mod.tax*100)}% · ${Math.round(mod.levy*100)}% · ${Math.round(mod.trade*100)}%</b></div>
  </div>
  <p class="smallnote">${esc(gov.metricDetail)}</p>
  <div class="p1-pillars">
   <div><span>Military Pillar</span><b>${esc(gov.militaryLoop)}</b></div>
   <div><span>Economic Pillar</span><b>${esc(gov.economyLoop)}</b></div>
   <div><span>Political Pillar</span><b>${esc(gov.politicsLoop)}</b></div>
  </div>
  ${gov.subgame?`<div class="p1-subgame-box">
   <div class="p1-subgame-head"><b>${esc(gov.subgame.title)}</b><small>${esc(gov.subgame.countdown)}</small></div>
   <div class="smallnote">${esc(gov.subgame.status)}</div>
   ${gov.subgame.meter?`<div class="p1-meter-wrap"><div class="p1-meter-labels"><span>${esc(gov.subgame.meter.label)}</span><b>${gov.subgame.meter.value}/${gov.subgame.meter.max}</b></div><div class="unithealth"><div style="width:${Math.min(100,Math.round(gov.subgame.meter.value/Math.max(1,gov.subgame.meter.max)*100))}%"></div></div></div>`:''}
   ${gov.subgame.rows?.length?`<div class="p1-factor-list">${gov.subgame.rows.map(rw=>`<div class="p1-factor-row tone-${esc(rw.tone||'neutral')}"><div class="dossier-list-row"><b>${esc(rw.label)}</b><small>${esc(rw.value)}</small></div>${rw.actionId?`<button class="rowbtn" data-action="institution" data-id="${esc(rw.actionId)}" data-extra="${esc(rw.actionExtra||'')}">${esc(rw.actionLabel||'Enact')}</button>`:''}</div>`).join('')}</div>`:''}
   ${gov.subgame.cta?`<button class="rowbtn" data-action="institution" data-id="${esc(gov.subgame.cta.id)}" data-extra="${esc(gov.subgame.cta.extra||'')}">${esc(gov.subgame.cta.label)}</button>`:''}
  </div>`:''}
  ${gov.activeEdicts.length?`<div class="smallnote"><b>Active edicts:</b> ${gov.activeEdicts.map(e=>`${esc(e.label)} (${e.monthsLeft}m)`).join(' · ')}</div>`:''}
  ${gov.signatureActions.length?`<div class="p1-sig-actions">${gov.signatureActions.map(a=>`<button class="rowbtn" data-action="institution" data-id="${esc(a.id)}"${a.ready?'':' disabled'}>${esc(a.label)}</button><div class="smallnote">${esc(a.desc)}${a.activeUntil>g.turn?' · Active ('+(a.activeUntil-g.turn)+'m)':''}</div>`).join('')}</div>`:''}
 </section>`;
 html+='<details class="rule"><summary>'+esc(d.name)+' · Actions &amp; Charters</summary><div class="smallnote">Next institutional action in '+Math.max(0,s.last+6-g.turn)+' months · Office rule: '+esc(gov.officeRule)+'</div>';
 const descriptions={estates:'Negotiate three-year estate compacts to improve local loyalty and levy support.',administration:'Assign qualified administrators to provinces. Stewardship affects tax yield.',merchants:'Invest in landed merchant houses. Their private wealth and trade influence grow over time.',retainers:'Fund retainer households to raise morale, levy capacity and their loyalty.',herds:'Maintain herds that provide food and levy capacity, but decline during shortages.',reserves:'Set aside communal food reserves for future shortages.',tribute:'Negotiate three-year monthly tribute payments with willing foreign realms.'};
 html+='<p class="paragraph">'+esc(descriptions[s.mode])+'</p>';
 if(targets.length)html+='<select class="select" id="institution-target">'+targets.map(id=>'<option value="'+esc(id)+'">'+esc(s.mode==='tribute'?g.factions[id].name:['estates','administration'].includes(s.mode)?place(id):name(id))+'</option>').join('')+'</select>';
 if(s.mode==='administration')html+='<select class="select" id="institution-person">'+Object.values(g.politics.people).filter(p=>p.alive&&p.realm===realm&&p.age>=18&&p.skills.stewardship>=2&&!isImprisoned(g,p.id)&&p.id!==g.politics.realms[realm].ruler).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · stewardship '+p.skills.stewardship+'</option>').join('')+'</select>';
 if(targets.length||['herds','reserves'].includes(s.mode))html+=btn;
 if(s.mode==='herds'||s.mode==='reserves')html+='<div class="smallnote">'+(s.mode==='herds'?'Herds: '+s.herds+'/100':'Reserve food: '+s.reserves+'/120')+'</div>';
 for(const [id,x] of Object.entries(s.compacts))html+='<div class="smallnote">'+esc(place(id))+' · compact '+Math.max(0,x.until-g.turn)+' months</div>';
 for(const [id,x] of Object.entries(s.offices))html+='<div class="smallnote">'+esc(place(id))+' · '+esc(name(x.person))+'</div>';
 for(const x of [...Object.values(s.houses),...Object.values(s.retainers)])html+='<div class="smallnote">'+esc(name(x.person))+' · level '+x.level+'/3</div>';
 for(const [id,x] of Object.entries(s.tributes))html+='<div class="smallnote">'+esc(g.factions[id]?.name||id)+' · '+x.amount+'g/month · '+Math.max(0,x.until-g.turn)+' months</div>';
 const estates=estateReviewView(g,realm);
 if(estates){html+='<div class="rule"><b>Estate consent and renewal</b><p class="paragraph">Compacts bind the current local lord. Renew consent near expiry rather than allowing a lapse. A change of lord invalidates the old agreement.</p>';
 for(const x of estates)html+='<div class="smallnote">'+esc(place(x.id))+' · '+Math.max(0,x.until-g.turn)+' months · loyalty '+Math.round(x.loyalty)+'</div><button class="rowbtn" data-action="institution" data-id="estate:renew" data-second="estate-renew-'+esc(x.id)+'"'+(x.canRenew?'':' disabled')+'>Renew estate consent (90g)</button><input type="hidden" id="estate-renew-'+esc(x.id)+'" value="'+esc(x.id)+'">';
 if(!estates.length)html+='<div class="smallnote">Negotiate an estate compact first.</div>';html+='</div>';}
 if(s.mode==='tribute'){html+='<div class="rule"><b>Tribute accounts</b><p class="paragraph">Missed payments accumulate as arrears. The compact recovers at most one extra month of debt per month; forgive arrears to clear the burden.</p>';
 const accounts=tributeAccounts(g,realm);
 for(const x of accounts)html+='<div class="smallnote">'+esc(g.factions[x.id]?.name||x.id)+' · '+x.amount+'g/month · arrears '+x.arrears+'g · '+x.missed+' missed months</div><button class="rowbtn" data-action="institution" data-id="tribute:waive" data-second="tribute-waive-'+esc(x.id)+'"'+(x.arrears?'':' disabled')+'>Forgive arrears</button><input type="hidden" id="tribute-waive-'+esc(x.id)+'" value="'+esc(x.id)+'">';
 if(!accounts.length)html+='<div class="smallnote">No active tribute agreements.</div>';html+='</div>';}
 const program=localProgramView(g,realm);
 if(program){const info={military:['Household service commissions','Commission a funded landed household for political service. After three months the serving lord receives a reward and increased loyalty.','military:commission','Commission household (100g)'],city:['Urban public works','Fund a six-month civic works project to improve community trust and reduce unrest.','city:works','Fund public works (160g)'],kinship:['Community relief allocations','Set aside 30 food from community stores for a three-month local relief program.','kinship:relief','Allocate relief (30 food)']}[program.kind];
 html+='<div class="rule"><b>'+esc(info[0])+'</b><p class="paragraph">'+esc(info[1])+'</p>';
 if(program.active)html+='<div class="smallnote">'+esc(place(program.active.province))+' · '+Math.max(0,program.active.ends-g.turn)+' months remaining</div>';
 else if(program.targets.length)html+='<select class="select" id="institution-program-target">'+program.targets.map(x=>'<option value="'+esc(x.id)+'">'+esc(place(x.id))+' · '+(x.person?esc(name(x.person))+' · loyalty '+Math.round(x.loyalty):'trust '+Math.round(x.trust))+'</option>').join('')+'</select><button class="rowbtn" data-action="institution" data-id="'+info[2]+'" data-second="institution-program-target"'+(program.canStart?'':' disabled')+'>'+esc(info[3])+'</button>';
 else html+='<div class="smallnote">No eligible controlled province or household.</div>';
 if(program.wait&&!program.active)html+='<div class="smallnote">Next program in '+program.wait+' months</div>';
 if(program.last)html+='<p class="smallnote">'+esc(program.last.message)+'</p>';html+='</div>';}
 const inspection=crownInspectionView(g,realm);
 if(inspection){html+='<div class="rule"><b>Royal inspection reports</b><p class="paragraph">Commission an appointed inspector to review local order. After three months, implement or decline the recommendations. Funding reduces unrest; refusal may anger the local estate.</p>';
 if(inspection.report){const x=inspection.report;html+='<div class="smallnote">'+esc(place(x.province))+' · '+esc(name(x.person))+' · '+(x.status==='ready'?'Report ready: reduce unrest by '+x.relief:'Investigating · '+Math.max(0,x.ends-g.turn)+' months')+'</div>';
 if(x.status==='ready')html+='<button class="rowbtn" data-action="institution" data-id="crown:fund"'+(inspection.canFund?'':' disabled')+'>Implement report (100g)</button><button class="rowbtn" data-action="institution" data-id="crown:dismiss">Decline recommendations</button>';
 }else if(inspection.targets.length)html+='<select class="select" id="crown-inspection-target">'+inspection.targets.map(x=>'<option value="'+esc(x.id)+'">'+esc(place(x.id))+' · unrest '+Math.round(x.unrest)+'</option>').join('')+'</select><button class="rowbtn" data-action="institution" data-id="crown:inspect" data-second="crown-inspection-target"'+(inspection.canStart?'':' disabled')+'>Commission inspection (70g)</button>';
 else html+='<div class="smallnote">Appoint an inspector above to unlock reports.</div>';
 if(inspection.last)html+='<p class="smallnote">'+esc(inspection.last.message)+'</p>';html+='</div>';}
 const members=memberAssemblyView(g,realm);
 if(members){html+='<div class="rule"><b>Confederate member assembly</b><p class="paragraph">Member chiefs vote equally on a common relief fund. A strict majority is required; only consenting members benefit from the agreement.</p><div class="smallnote">'+members.support+'/'+members.total+' chiefs support the fund'+(members.assembly?' · Vote in '+Math.max(0,members.assembly.ends-g.turn)+' months':'')+'</div>';
 for(const x of members.members)html+='<div class="smallnote">'+esc(x.name)+' · '+x.land+' holdings · loyalty '+x.loyalty+' · '+(x.loyalty>=55?'Supports':'Opposes')+'</div>';
 html+='<button class="rowbtn" data-action="institution" data-id="confed:assembly"'+(members.canStart?'':' disabled')+'>Convene member assembly (100g)</button>';
 if(members.last)html+='<p class="smallnote">'+esc(members.last.message)+'</p>';html+='</div>';}
 const regional=regionalPoliticalView(g,realm);
 if(regional){const disabled=regional.canAct?'':' disabled';html+='<div class="rule">';
 if(regional.kind==='regional'){
 html+='<b>Regional land grants</b><p class="paragraph">Negotiate a four-year grant with an existing chief: reduced crown tax, increased levy cooperation, trust and lower unrest. Ownership and inheritance do not change.</p>';
 for(const x of regional.grants)html+='<div class="smallnote">'+esc(place(x.id))+' · '+esc(name(x.lord))+' · '+Math.max(0,x.until-g.turn)+' months</div>';
 if(regional.candidates.length)html+='<select class="select" id="regional-grant-chief">'+regional.candidates.map(x=>'<option value="'+esc(x.id)+'">'+esc(place(x.id))+' · '+esc(name(x.lord))+' · loyalty '+Math.round(x.loyalty)+'</option>').join('')+'</select><button class="rowbtn" data-action="institution" data-id="regional:grant" data-second="regional-grant-chief"'+disabled+'>Negotiate land grant (130g)</button>';
 }else if(regional.kind==='sultanate'){
 html+='<b>Scholarly commission</b><p class="paragraph">Appoint a qualified scholar for two years to support institutions and legitimacy. Costs 120g initially and 12g each quarter; existing military households remain separate.</p>';
 if(regional.scholar)html+='<div class="smallnote">'+esc(regional.scholar.name)+' · '+Math.max(0,regional.scholar.until-g.turn)+' months</div>';
 else if(regional.candidates.length)html+='<select class="select" id="sultanate-scholar">'+regional.candidates.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' · learning '+x.learning+'</option>').join('')+'</select><button class="rowbtn" data-action="institution" data-id="sultanate:scholar" data-second="sultanate-scholar"'+disabled+'>Commission scholar (120g)</button>';
 }else{
 html+='<b>Military house rivalries</b><p class="paragraph">Rival houses draw power from their land and funded retainers. High tension damages authority and local order. An accord improves loyalty and protects the negotiating houses for 18 months.</p><div class="smallnote">Rivalry tension '+regional.tension+'/100 · Threat threshold 75</div>';
 for(const h of regional.rivals.slice(0,12))html+='<div class="smallnote">'+esc(h.house)+' · influence '+h.power+' · loyalty '+h.loyalty+'</div>';
 if(regional.mediation)html+='<div class="smallnote">Accord: '+esc(regional.mediation.houses.join(' and '))+' · '+Math.max(0,regional.mediation.until-g.turn)+' months</div>';
 html+='<button class="rowbtn" data-action="institution" data-id="shogunate:mediate"'+disabled+'>Mediate rival houses (150g)</button>';
 }
 if(regional.wait)html+='<div class="smallnote">Next institutional agreement in '+regional.wait+' months</div>';
 if(regional.last)html+='<p class="smallnote">'+esc(regional.last.message)+'</p>';
 html+='</div>';}
 const election=merchantElectionView(g,realm);
 if(election){html+='<div class="rule"><b>Merchant assembly elections</b><p class="paragraph">Invest in two different merchant houses to begin competitive elections for the assembly chair. The chair improves trade; this office does not alter crown succession.</p><div class="smallnote">Chair: '+esc(election.chair?.name||'Vacant')+' · '+(election.next===null?'Awaiting competing families':'Election in '+Math.max(0,election.next-g.turn)+' months')+'</div>';
 for(const c of election.candidates)html+='<div class="smallnote">'+esc(c.house)+' · '+esc(c.name)+' · '+c.score+' election score ('+c.base+' reputation + '+c.fund/5+' campaign) </div>';
 const eligible=election.candidates.filter(c=>c.fund<150);
 if(election.canFund&&eligible.length)html+='<select class="select" id="merchant-election-person">'+eligible.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+' · '+c.fund+'/150g</option>').join('')+'</select><button class="rowbtn" data-action="institution" data-id="merchant:campaign" data-second="merchant-election-person"'+(g.factions[realm].treasury<50?' disabled':'')+'>Fund campaign (50g)</button>';
 html+='</div>';}
 const pasture=steppePastureView(g,realm);
 if(pasture){html+='<div class="rule"><b>Clan pasture reserves</b><p class="paragraph">Secure seasonal grazing rights to reduce herd losses in shortages and accelerate herd recovery. The reserve lasts twelve months.</p><div class="smallnote">'+esc(pasture.season)+' · '+(pasture.active?Math.max(0,pasture.until-g.turn)+' months of protected pasture':'No reserve')+'</div><button class="rowbtn" data-action="institution" data-id="steppe:pasture"'+(pasture.active||pasture.herds<10||g.factions[realm].treasury<80?' disabled':'')+'>Reserve pasture (80g)</button></div>';}
 const civil=civilServiceView(g,realm);
 if(civil){html+='<div class="rule"><b>Imperial civil service</b><p class="paragraph">Examinations grant ranks based on learning and stewardship. Qualified governors improve tax administration; unqualified governors can accumulate corruption. Audits cost gold and can antagonize landed officials.</p>';
 const candidates=civil.candidates.filter(c=>c.canSit);
 if(candidates.length)html+='<select class="select" id="imperial-exam-person">'+candidates.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+' · merit '+c.score+'/100</option>').join('')+'</select><button class="rowbtn" data-action="institution" data-id="civil:exam" data-second="imperial-exam-person"'+(g.factions[realm].treasury<90?' disabled':'')+'>Hold civil examination (90g)</button>';
 for(const c of civil.candidates.filter(c=>c.last!==null))html+='<div class="smallnote">'+esc(c.name)+' · rank '+c.rank+'/3 · '+c.service+' months of service</div>';
 for(const o of civil.offices)html+='<div class="smallnote">'+esc(place(o.id))+' · '+esc(name(o.person))+' · corruption '+o.corruption+'%</div>';
 const audit=civil.offices.filter(o=>o.corruption>=10);
 if(audit.length)html+='<select class="select" id="imperial-audit-province">'+audit.map(o=>'<option value="'+esc(o.id)+'">'+esc(place(o.id))+' · '+o.corruption+'% corruption</option>').join('')+'</select><button class="rowbtn" data-action="institution" data-id="civil:audit" data-second="imperial-audit-province"'+(g.factions[realm].treasury<75?' disabled':'')+'>Conduct audit (75g)</button>';
 if(civil.last)html+='<p class="smallnote">'+esc(civil.last.message)+'</p>';html+='</div>';}
 const v=governmentMotionView(g,realm);
 if(v){const d=v.definition;html+='<div class="rule"><b>'+esc(d.name)+'</b><p class="paragraph">'+esc(d.desc)+'</p><div class="smallnote">'+(v.active?'Enacted':'Not enacted')+' · Tax '+Math.round(d.tax*100)+'% · Levies '+Math.round(d.levy*100)+'% · Trade '+Math.round(d.trade*100)+'% while enacted</div>';
 if(v.motion){html+='<div class="smallnote">Debate: '+(v.motion.enact?'Enact':'Repeal')+' · '+Math.max(0,v.motion.ends-g.turn)+' months remaining</div>';}
 html+='<div class="smallnote">Projected support '+v.yes+' / '+v.weight+' voting weight · strict majority required</div>';
 if(v.last)html+='<div class="smallnote">Last vote: '+(v.last.passed?'Passed':'Rejected')+' ('+v.last.yes+'/'+v.last.total+')</div>';
 if(!v.motion)html+='<button class="rowbtn" data-action="institution" data-id="motion:propose"'+(v.blocked?' disabled':'')+'>'+ (v.active?'Propose repeal':'Propose enactment')+' ('+d.cost+'g)</button>'+(v.blocked?'<div class="smallnote">'+esc(v.blocked)+'</div>':'');
 for(const e of v.electors)html+='<div class="smallnote">'+esc(e.name)+' · '+e.weight+' votes · '+e.support+'% support score · '+(e.support>=55?'Supports':'Opposes')+(e.lobbied?' · Lobbied':'')+'</div>';
 const available=v.electors.filter(e=>!e.lobbied);
 if(v.motion&&available.length)html+='<select class="select" id="institution-lobby-person">'+available.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.name)+'</option>').join('')+'</select><button class="rowbtn" data-action="institution" data-id="motion:lobby" data-second="institution-lobby-person"'+(g.factions[realm].treasury<35?' disabled':'')+'>Seek support (35g)</button>';
 html+='</div>';}
 const sigActions=governmentSignatureActions(g,realm);
 if(sigActions.length){html+='<div class="rule"><b>Signature Crown Powers</b>';for(const a of sigActions){const wait=a.activeUntil>g.turn?' · Active ('+(a.activeUntil-g.turn)+'m)':'';html+='<div class="smallnote"><b>'+esc(a.label)+'</b>'+wait+' — '+esc(a.desc)+'</div><button class="rowbtn" data-action="institution" data-id="'+esc(a.id)+'"'+(a.ready?'':' disabled')+'>'+esc(a.label)+'</button>';}html+='</div>';}

 return html+'</details>';
}

export function renderDiplomaticAgreements(g,other,esc,world){
 const d=g.diplomacy,r=g.player;if(!d)return '';const name=id=>g.factions[id]?.name||id;
 const btn=(type,id,label,input='')=>'<button class="rowbtn" data-action="diplomatic-agreement" data-type="'+esc(type)+'" data-id="'+esc(id)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';
 let html='<details class="rule"><summary>Treaties and allied support</summary>';const links=activeMarriageLinks(g,r,other);if(links.length)html+='<p class="smallnote">Living dynastic ties: '+links.map(x=>characterLink(g.politics.people[x.a],esc)+' × '+characterLink(g.politics.people[x.b],esc)).join(', ')+'</p>';
 html+=nonAggression(g,r,other)?'<p class="paragraph">Non-aggression agreement active.</p>'+btn('break',other,'Repudiate agreement (prestige and legitimacy penalty)'):btn('pact',other,'Non-aggression agreement (80g)');
 html+=btn('guarantee',other,'Guarantee independence (100g)');
 const trib=tributaryOf(g,other),coal=coalitionAgainst(g,other),hostages=activeHostages(g,r).filter(x=>x.from===other||x.to===other);
 html+='<div class="rule"><b>Tribute, Hostages & Coalitions</b><div class="smallnote">'+(trib===r?esc(name(other))+' pays monthly tribute to your crown.':'No active tribute.')+' · Threat '+Math.round(diplomaticThreat(g,other))+(coal?.members?.includes(r)?' · In defensive coalition ('+coal.members.length+')':coal?' · Coalition vs target ('+coal.members.length+')':'')+'</div>'+btn('tribute',other,'Demand tribute')+(tributaryOf(g,r)?btn('break-tribute','','Break tribute obligation'):'')+(coal?.members?.includes(r)?btn('coalition-leave',other,'Leave coalition'):btn('coalition-join',other,'Join coalition against '+esc(name(other))))+btn('hostage',other,'Exchange diplomatic hostage')+hostages.map(h=>btn('release-hostage',h.id,'Return hostage '+(g.politics.people[h.person]?.name||h.person))).join('')+'</div>';
 const access=militaryAccess(g,r,other),accessReason=militaryAccessTerms(g,r,other);
 html+='<div class="rule"><b>Military passage</b><p class="smallnote">Transit uses the army’s own supplies. Visiting armies withdraw when passage ends.</p>'
  +(access?'<p class="smallnote">Access remains open for '+(access.until-g.turn)+' months.</p>'
   :accessReason?'<p class="smallnote">'+esc(accessReason)+'</p>':btn('access',other,'Request military passage (90g)'))
  +'</div>';
 for(const p of Object.values(d.guarantees).filter(x=>x.protected===r||x.guarantor===r))html+='<div class="smallnote">'+esc(name(p.guarantor))+' guarantees '+esc(name(p.protected))+' · '+Math.max(0,p.until-g.turn)+' months</div>';
 for(const w of Object.values(g.conflict.wars).filter(w=>w.status==='active'&&[w.attacker,w.defender].includes(r))){
  const enemy=w.attacker===r?w.defender:w.attacker,ids=aidOptions(g,r,w),field='aid-'+w.id;
  html+='<div class="rule"><b>War with '+esc(name(enemy))+'</b><p class="smallnote">Logistical support '+aidStrength(g,r,enemy)+'</p>';
  const calls=callToArmsOptions(g,r,w);
  if(calls.length){
   const select='call-'+w.id;
   html+='<label class="smallnote" for="'+esc(select)+'">Call to arms</label><select class="select" id="'+esc(select)+'">'
    +calls.map(id=>'<option value="'+esc(id)+'">'+esc(name(id))+' · '+(willAnswerCall(g,r,w,id)?'Willing':'Will refuse')+'</option>').join('')
    +'</select>'+btn('call-to-arms',w.id,'Call to arms',select)
    +'<p class="smallnote">A willing court sends a field contingent if it can march here, or logistical aid otherwise. A refusal breaks any alliance.</p>';
  }
  for(const aid of Object.values(d.aid).filter(a=>a.war===w.id&&a.realm===r&&a.army&&g.armies[a.army]?.contingent)){
   const army=g.armies[aid.army],count=army.infantry+army.archers+army.cavalry;
   html+='<p class="smallnote">'+esc(name(aid.donor))+' · '+fmt(count)+' field troops'
    +(aid.route.length===1?' · Arrives next month':aid.route.length>1?' · '+aid.route.length+' months to arrival':' · Stationed at '+esc(army.province))+' · '+Math.max(0,aid.until-g.turn)+' months of service remaining</p>';
  }
  if(ids.length)html+='<select class="select" aria-label="Ally for logistical aid" id="'+field+'">'+ids.map(id=>'<option value="'+esc(id)+'">'+esc(name(id))+'</option>').join('')+'</select>'+btn('aid',w.id,'Request logistical aid',field);
  const offers=world?fieldAidOptions(g,world,r,w):[];
  if(offers.length){
   const contingentField='dispatch-'+w.id;
   html+='<label for="'+contingentField+'" class="smallnote">Ally for field contingent</label><select class="select" id="'+contingentField+'">'+offers.map(o=>'<option value="'+esc(o.donor)+'">'+esc(name(o.donor))+' · '+fmt(o.count)+' troops · '+o.route.length+(o.route.length===1?' month':' months')+'</option>').join('')+'</select>'+btn('field-aid',w.id,'Call field contingent',contingentField)+'<p class="smallnote">These troops join battles against this rival after arriving. They can march alongside your armies.</p>';
  }else if(ids.length)html+='<p class="smallnote">A field contingent requires available allied troops and a controlled land route.</p>';
  html+='</div>';
 }
 return html+'</details>';
}

function livingButton(type,id,label,input='',esc=String){return '<button class="rowbtn" data-action="living" data-type="'+esc(type)+'" data-id="'+esc(id)+'" data-input="'+esc(input)+'">'+esc(label)+'</button>';}
function livingOffice(g,role,label,esc){const s=g.living.realms[g.player],field='living-'+role,options=officeOptions(g,g.player,role);return '<div class="rule"><b>'+esc(label)+'</b><p class="paragraph">'+esc(g.politics.people[s[role]]?.name||'Unappointed')+'</p>'+(options.length?'<select class="select" id="'+field+'">'+options.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · learning '+p.skills.learning+'</option>').join('')+'</select>'+livingButton('appoint',role,'Appoint (100g)',field,esc):'')+'</div>';}
export function renderLivingCourt(g,esc){if(!g.living)return '';const r=g.player,s=g.living.realms[r],head=g.politics.people[g.politics.realms[r].ruler];if(!s)return '';const h=characterHealth(g,head.id);let html='<details class="rule"><summary>Family health and court physician</summary><p class="paragraph">Sovereign: '+esc(h.condition)+' · severity '+h.severity+'/100</p>'+livingOffice(g,'physician','Court physician',esc);for(const p of Object.values(g.politics.people).filter(p=>p.alive&&p.realm===r&&characterHealth(g,p.id).severity>0)){const h=characterHealth(g,p.id);html+='<div class="rule"><b>'+esc(p.name)+'</b><div class="smallnote">'+esc(h.condition)+' · severity '+h.severity+'/100</div>'+livingButton('care',p.id,'Provide care (70g)','',esc)+'</div>';}html+='</details><details class="rule"><summary>Cadet houses</summary><p class="paragraph">Landed adult relatives may establish a hereditary branch while retaining dynastic succession rights.</p>';for(const id of [...new Set(Object.values(g.politics.holdings).filter(h=>h.realm===r).map(h=>h.lord))]){const p=g.politics.people[id];if(p?.alive&&p.age>=18&&p.house===head.house&&id!==head.id&&!p.cadetBranch)html+=livingButton('branch',id,'Charter '+p.name+' (200g, 20 prestige)','',esc);}for(const x of Object.values(g.living.branches).filter(x=>x.realm===r))html+='<div class="smallnote">'+esc(x.name)+' · '+Object.values(g.politics.people).filter(p=>p.alive&&p.cadetBranch===x.founder).length+' living members</div>';return html+'</details>';}
export function renderCommunityCouncil(g,esc){if(!g.living?.realms[g.player])return '';const s=g.living.realms[g.player];let html='<details class="rule"><summary>Community leadership</summary>'+livingOffice(g,'faithAdvisor','Religious institutions advisor',esc)+livingOffice(g,'culturePatron','Cultural patron',esc)+'<p class="paragraph">Research bonus: '+researchPatronBonus(g,g.player)+' points per quarter. Institutional priority: '+esc(COMMUNITY_POLICIES[s.policy].name)+'</p>';for(const [id,d] of Object.entries(COMMUNITY_POLICIES))if(id!==s.policy)html+='<p class="smallnote">'+esc(d.desc)+'</p>'+livingButton('policy',id,'Adopt '+d.name+' (150g)','',esc);return html+'</details>';}

export function renderExpanded(g,world,esc){
 if(!g.expanded?.realms[g.player])return '';
 const r=g.player,place=id=>world.provinces.find(p=>p.id===id)?.name||id;
 const target=t=>!t?'':t.faction?(g.conflict.factions[t.faction]?.kind||'Local')+' faction':t.province?place(t.province):t.partner?g.politics.people[t.person]?.name+' & '+g.politics.people[t.partner]?.name:t.person?g.politics.people[t.person]?.name:t.other?g.factions[t.other]?.name:t.army?'Field army at '+place(g.armies[t.army]?.province):'';
 const labels={officeCorruption:'Administrative corruption',courtReputation:'Court reputation',branchXP:'Specialization experience',languageMonths:'Language study duration (months)',situationCooperation:'Regional cooperation',faithAuthority:'Religious authority',focusXP:'Lifestyle experience',securityMonths:'Security duration (months)'};
 const effect=e=>!e?'':Object.entries(e).map(([k,v])=>k==='wedding'?'Creates a dynastic marriage':esc(labels[k]||k.replace(/([A-Z])/g,' $1'))+' '+(v>0?'+':'')+v).join(' · ');
 const btn=(type,id,label,status={ready:true})=>'<button class="rowbtn" data-action="expanded" data-type="'+esc(type)+'" data-id="'+esc(id)+'"'+(status.ready?'':' disabled title="'+esc(status.reason)+'"')+'>'+esc(label)+'</button>';
 let html=section('CAMPAIGN EVENTS'),events=currentExpandedEvents(g,r),emergent=currentEmergentEvent(g,r);
 if(emergent){
  const cast=emergent.cast||{};
  const castLinks=[];
  if(cast.actorId&&g.politics?.people?.[cast.actorId])castLinks.push(characterLink(g.politics.people[cast.actorId],esc));
  if(cast.rivalId&&cast.rivalId!==cast.actorId&&g.politics?.people?.[cast.rivalId]&&['emergent_boundary_duel','emergent_noble_conspiracy','emergent_royal_feud','em_dlc_blood_vendetta'].some(k=>emergent.id.startsWith(k)))castLinks.push(characterLink(g.politics.people[cast.rivalId],esc));
  if(cast.provinceId)castLinks.push(provinceLink(cast.provinceId,world,esc));
  const actBadge=emergent.totalActs>1?`<span class="dossier-stamp tone-neutral">ACT ${emergent.act||1} OF ${emergent.totalActs}</span>`:'';
  const priorNote=emergent.priorChoiceLabel?`<div class="p1-prior-memory"><b>Previous chapter (${esc(emergent.priorTitle||'Prior Act')}):</b> You chose “${esc(emergent.priorChoiceLabel)}”.</div>`:'';
  html+='<div class="rule"><div class="p1-ledger-head"><div><h3>'+esc(emergent.title)+'</h3><div class="smallnote">'+esc(emergent.category||'Emergent')+' · '+Math.max(0,(emergent.expires||g.turn)-g.turn)+' months remaining</div></div>'+actBadge+'</div>'+priorNote+(castLinks.length?'<div class="p1-cast-row"><span>Figures &amp; Places:</span> '+castLinks.join(' · ')+'</div>':'')+'<p class="paragraph">'+esc(emergent.description)+'</p>';
  for(const [i,c] of (emergent.choices||[]).entries()){
   const preview=formatEmergentChoicePreview(c,cast,emergent.id,i);
   const cantAfford=c.cost&&(g.factions[r]?.treasury??0)<c.cost;
   html+='<button class="rowbtn" data-action="expanded" data-type="emergent-resolve" data-id="'+esc(emergent.id+':'+i)+'"'+(cantAfford?' disabled':'')+'>'+esc(c.label)+(c.cost?' ('+c.cost+'g)':'')+'</button><div class="smallnote p1-choice-preview">'+esc(preview)+'</div>';
  }
  html+='</div>';
 }
 if(events.length){for(const x of events){html+='<div class="rule">'+eventImage(x,r)+'<h3>'+esc(x.title)+'</h3><div class="smallnote">'+esc(x.category)+' · '+esc(target(x.target)||'Realm')+' · '+Math.max(0,x.expires-g.turn)+' months remaining</div><p class="paragraph">'+esc(x.description)+'</p>';if(g.turn<(x.availableAt??x.started))html+='<p class="smallnote">Follow-up available in '+(x.availableAt-g.turn)+' months.</p>';else for(const [i,c] of x.choices.entries()){const status=expandedChoiceStatus(g,r,x.target,c);html+=btn('resolve-event',x.id+':'+i,c.label+(c.cost?' ('+c.cost+'g)':''),status)+'<div class="smallnote">'+(effect(c.effects)||'No direct effect')+(c.next?' · Situation continues':'')+(status.ready?'':' · '+esc(status.reason))+'</div>';}html+='</div>';}}else if(!emergent)html+='<p class="paragraph">No new campaign event.</p>';
 const ds=[...expandedDecisions(g,world,r),...emergentDecisions(g,world,r),...extendedEmergentDecisions(g,world,r)],ready=ds.filter(d=>d.ready);
 html+='<details class="rule"><summary>Additional decisions · '+ready.length+' ready / '+ds.length+' relevant</summary>';
 if(!ds.length)html+='<p class="paragraph">No decisions match the current campaign conditions.</p>';
 for(const category of [...new Set(ds.map(d=>d.category))]){const group=ds.filter(d=>d.category===category).sort((a,b)=>Number(b.ready)-Number(a.ready)||a.title.localeCompare(b.title));html+='<details class="rule"><summary>'+esc(category)+' · '+group.filter(d=>d.ready).length+' ready</summary>';for(const d of group)html+='<div class="rule"><b>'+esc(d.title)+'</b><p class="paragraph">'+esc(d.description)+' '+esc(target(d.target)||'')+'</p><div class="smallnote">'+effect(d.effects)+'</div>'+btn('decision',d.id,'Enact ('+d.cost+'g)',d)+(d.ready?'':'<div class="smallnote">'+esc(d.reason)+'</div>')+'</div>';html+='</details>';}
 html+='</details><details class="rule"><summary>Recent campaign choices</summary>'+g.expanded.history.filter(h=>h.realm===r).slice(0,12).map(h=>'<div class="smallnote">'+esc(h.label)+'</div>').join('')+'</details>';return html;
}

export function renderCharacter(g,world,id,esc){const x=characterContext(g,id);if(!x)return '<p>Character no longer available.</p>';const p=x.person,s=g.politics.realms[g.player],f=g.factions[g.player],btn=(action,type,id,label,extra='',input='')=>contextualButton(action,type,id,label,esc,extra,input),link=id=>characterLink(g.politics.people[id],esc),place=id=>provinceLink(id,world,esc);
 const cBls=characterBloodlines(g,p.id)||[],dna=p.dna||'',eduTrait=p.educationTrait?(EDUCATION_TRAITS[p.educationTrait]?.name||p.educationTrait):'',congen=(p.congenital||[]).map(t=>CONGENITAL_TRAITS[t]?.name||t);
 const stressVal=Math.round(p.civic?.stress??p.stress??0),stressPct=Math.min(100,Math.round(stressVal/300*100)),stressClass=stressVal>=200?'danger':stressVal>=100?'warn':'';
 const stressLabel=stressVal>=200?'Major Break Risk':stressVal>=100?'Minor Break Risk':'Composed';
 const traitChips=(p.traits||[]).map(t=>{const def=traitDefinition(t);return '<span class="trait-chip" data-tooltip="'+esc(def.name+' ('+def.category+'): '+(def.desc||'Character trait'))+'">'+traitIcon(t)+esc(def.name)+'<span class="trait-cat-badge">'+esc(def.category)+'</span></span>';}).join(' ');
 const ageInfo=characterAgeStage(p.age);
 const gene=geneticAppearance(p,g.politics?.people);
 const geneHtml=gene?'<div class="smallnote" style="margin-top:4px"><span class="gene-badge">Eyes: '+esc(gene.eyes)+'</span><span class="gene-badge">Hair: '+esc(gene.hair)+'</span><span class="gene-badge">'+esc(gene.feature)+'</span>'+(gene.resembles?'<span class="gene-badge">Resembles '+esc(gene.resembles)+'</span>':'')+'</div>':'';
 const realm=g.factions[p.realm];
 const forgedEp=sovereignEpithet(g,p.id,p.realm);
 const charChronicle=(g.narrativeDrama?.realms?.[p.realm]?.chronicle||[]).filter(e=>e.rulerId===p.id||e.actorId===p.id).slice(0,5);
 const charScars=(g.narrativeDrama?.realms?.[p.realm]?.scars||[]).filter(sc=>sc.rulerId===p.id||x.sovereign).slice(0,4);
 const household=[
  ['Consort',p.spouse],
  ['Expected heir',x.sovereign?successionPreview(g,p.realm)?.id:null]
 ].filter(([,personId])=>personId&&g.politics.people[personId]);
 const family=x.family.filter(member=>!household.some(([,personId])=>personId===member.id));
 const skillLabels={diplomacy:'Diplomacy',martial:'Martial',stewardship:'Stewardship',intrigue:'Intrigue',learning:'Learning'};
 const mods=traitModifiers(p);
 const skillHealth=Math.floor((g.living?.health?.[p.id]?.severity||0)/35);
 const skillStress=(p.civic?.stress??0)>=85?1:0;
 const skills=Object.entries(p.skills||{}).map(([skill,value])=>{
  const effective=p.alive?effectiveCharacterSkill(g,p,skill):value;
  const label=skillLabels[skill]||skill;
  const base=Math.min(10,Math.max(1,Number(value)||1));
  const detail=p.alive?'Base '+base+' · Traits '+(mods[skill]||0)+' · Health −'+skillHealth+' · Stress −'+skillStress:'Last recorded skill';
  const summary=label+' · '+effective;
  return '<div data-skill="'+esc(skill)+'" tabindex="0" data-tooltip="'+esc(summary)+'" data-tooltip-detail="'+esc(detail)+'" data-tooltip-rule="'+(p.alive?'One point lost per 35 illness severity and one at stress 85. Effective skill cannot fall below one.':'No active modifiers.')+'"><dt>'+artIcon('skills',skill)+esc(label)+'</dt><dd>'+esc(effective)+'</dd></div>';
 }).join('');
 let h=`<section class="character-hero character-folio ${esc(ageInfo.cssClass)}">
  <div class="folio-identity">
   <div class="folio-sitter">
    ${portrait(x.sovereign?{...p,_isRuler:true}:p,esc)}
    ${assetImage(dynastyArt(p),'folio-shield')}
   </div>
   <div class="folio-name">
    <small>${esc(realm?.name||p.realm)}</small>
    <h2>${esc(p.name)}${forgedEp?' <span class="drama-epithet-inline">'+esc(forgedEp.title)+'</span>':''}</h2>
    <p>${esc(p.house)} · ${p.age} years${x.sovereign?' · Sovereign':''}</p>
    ${forgedEp?'<p class="smallnote">'+esc(forgedEp.desc)+'</p>':''}
    ${!p.alive?`<p>Deceased${p.deathReason?' · '+esc(p.deathReason):''}</p>`:x.prisoner?'<p>Imprisoned</p>':''}
    ${traitChips?'<div class="folio-traits">'+traitChips+'</div>':''}
   </div>
  </div>
  ${skills?'<dl class="character-skills folio-metrics" aria-label="Character skills">'+skills+'</dl>':''}
  ${household.length?'<div class="folio-household">'+household.map(([label,personId])=>royalPortrait(g.politics.people[personId],label,esc)).join('')+'</div>':''}
 </section>
 <div class="folio-actions">
  <button type="button" class="rowbtn" data-character-back>‹ Back</button>
  ${renderPinButton(g,'character',p.id,esc)}
  <button type="button" class="rowbtn" data-quick-character="${esc(p.id)}">Quick actions ▾</button>
 </div>
 <div class="v2-char-quickbar" role="group" aria-label="Character quick links">
  ${sectionLink('council','Council',esc)}${sectionLink('dynasty','Dynasty',esc)}
  ${realm&&p.realm!==g.player&&p.realm!=='independent'?'<button class="smallbtn" data-action="show-diplomacy" data-target="'+esc(p.realm)+'">Diplomacy</button>':''}
 </div>
 ${renderCharacterDossier(g,world,p.id,esc)}
 ${family.length?section('FAMILY')+'<div class="folio-family">'+family.map(({id,relation})=>royalPortrait(g.politics.people[id],relation,esc)).join('')+'</div>':''}
 <details class="rule">
  <summary>Character records</summary>
  <p class="smallnote">${esc(ageInfo.label)}${eduTrait?' · Education: '+esc(eduTrait):''}</p>
  ${geneHtml}
  ${congen.length?'<p class="smallnote">Congenital traits: '+congen.map(esc).join(', ')+'</p>':''}
  ${dna?'<p class="smallnote">Genetic identifier: '+esc(dna.slice(0,8))+'</p>':''}
  ${cBls.map(bl=>'<p class="smallnote">'+esc(bl.name)+' · +'+(bl.vassalOpinion||0)+' opinion · +'+(bl.prestigeMonthly||0)+' prestige/mo</p>').join('')}
 </details>
 ${p.alive?`<div class="stress-meter"><div class="stress-meter-head"><span><b>Stress</b> · ${stressVal}/300</span><span>${esc(stressLabel)}</span></div><div class="stress-bar ${stressClass}"><span style="width:${stressPct}%"></span></div></div>`:''}
 ${charScars.length?'<details class="rule" open><summary>Dynasty Scars &amp; Permanent Legends ('+charScars.length+')</summary>'+charScars.map(sc=>'<div class="smallnote"><b>'+esc(sc.title)+' ('+sc.year+')</b> — '+esc(sc.inheritedNote||sc.summary)+'</div>').join('')+'</details>':''}
 ${charChronicle.length?'<details class="rule" open><summary>Royal Drama &amp; Reign Memory ('+charChronicle.length+')</summary>'+charChronicle.map(e=>'<div class="smallnote"><b>'+esc(e.title)+' ('+e.year+')</b> — '+esc(e.choiceLabel)+(e.stressDelta?' ('+(e.stressDelta>0?'+':'')+e.stressDelta+' Stress)':'')+'</div>').join('')+'</details>':''}`;
 if(x.own&&p.alive&&p.age<16){
  const focusId='child-focus-'+p.id,curFocus=p.childhoodFocus||'etiquette';
  h+='<div class="rule"><b>Childhood Education Focus</b><p class="smallnote">Current: '+esc(CHILDHOOD_FOCUSES[curFocus]?.name||curFocus)+' (determines age-16 education tier)</p><select class="select" id="'+esc(focusId)+'">'+Object.entries(CHILDHOOD_FOCUSES).map(([k,fd])=>'<option value="'+esc(k)+'" '+(curFocus===k?'selected':'')+'>'+esc(fd.name)+' ('+esc(fd.skill)+')</option>').join('')+'</select><button class="rowbtn" data-action="deep" data-type="child-focus" data-id="'+esc(p.id)+'" data-input="'+esc(focusId)+'">Set Childhood Focus</button></div>';
 }
 h+=section('PERSONAL RESOURCES')+'<div class="statlist">'+stat('Personal wealth',fmt(p.wealth||0)+'g')+stat('Prestige',fmt(p.prestige??0))+stat('Piety',fmt(p.piety??0))+stat('Influence',characterInfluence(g,p.id)+'/100')+stat('Ambition',esc(characterAgenda(g,p.id)||'Not yet established'))+'</div>';
 const bondGroups=[['Friends',p.friends],['Rivals',p.rivals],['Lovers',p.lovers],['Mentors',p.mentors],['Wards',p.wards]].filter(([,arr])=>Array.isArray(arr)&&arr.length);
 if(bondGroups.length)h+='<div class="rule"><b>Personal bonds</b>'+bondGroups.map(([label,ids])=>'<p class="smallnote">'+esc(label)+': '+ids.map(bid=>link(bid)).join(', ')+'</p>').join('')+'</div>';if(x.own&&x.canServe&&p.id!==s.ruler&&g.politics.people[s.ruler].age>=18)h+='<div class="rule">'+btn('politics','personal-gift',p.id,'Personal gift (40 personal gold)')+btn('politics','personal-patronage',p.id,'Sponsor patronage (120 treasury gold)')+btn('politics','personal-rebuke',p.id,'Public rebuke (5 influence)')+'<p class="smallnote">Personal actions have a shared yearly cooldown and affect political relationships.</p></div>';
 h+=renderPersonalLife(g,p,esc);
 if(p.id!==s.ruler)h+='<p class="paragraph">Opinion of your ruler: '+personalOpinion(g,p.id,s.ruler)+' · Ruler’s opinion of them: '+personalOpinion(g,s.ruler,p.id)+'</p>';
 const contract=marriageContract(g,id),divorce=divorceTerms(g,id);if(contract){h+='<div class="rule"><b>Marriage contract</b><p class="smallnote">'+esc(contract.lineage==='maternal'?'Maternal house':'Paternal house')+' · Settlement '+(contract.settlement||0)+' gold</p>'+(x.own&&x.canServe&&!divorce.reason?btn('politics','divorce',id,'Dissolve marriage (120g, 15 prestige)'):divorce.reason?'<p class="smallnote">'+esc(divorce.reason)+'</p>':'')+'</div>';}
 const promise=activeBetrothal(g,id);
 if(promise){
  h+='<div class="rule"><b>Betrothed to</b> '+link(promise.a===id?promise.b:promise.a)
   +'<p class="smallnote">The wedding takes place when both are adults, the courts agree, and the sponsoring realm can pay '+(180+(WEDDING_CONTRACTS[promise.contract]?.settlement||0))+' gold. '+esc(WEDDING_CONTRACTS[promise.contract]?.name||'Paternal-house wedding')+'.</p>'
   +(x.own?btn('politics','break-betrothal',id,'Break betrothal')+(promise.partner!==promise.sponsor?'<p class="smallnote">Breaking the promise costs 15 relations with the other court.</p>':''):'')+'</div>';
 }else if(x.own&&p.age<18&&p.alive){
  const options=betrothalCandidates(g,g.player,id);
  if(options.length){
   const field='profile-betrothal',willing=options.filter(o=>o.accepted||marriageTerms(g,p,g.politics.people[o.id],'paternal_settlement').accepted);
   h+='<details class="rule"><summary>Arrange betrothal</summary><p class="smallnote">The promise reserves this match. A diplomatic marriage tie begins at the wedding.</p>'
    +(willing.length?'<label for="'+field+'" class="smallnote">Choose a royal match</label><select class="select" id="'+field+'">'
      +willing.map(o=>'<option value="'+esc(o.id)+'">'+esc(g.politics.people[o.id].name)+' · '+esc(g.factions[o.realm].name)+(o.accepted?'':' · Settlement required (280g at wedding)')+'</option>').join('')
      +'</select>'+btn('politics','betroth',id,'Arrange betrothal (60g)','',field)+btn('politics','betroth-maternal',id,'Maternal-house betrothal (60g)','',field)+'<details><summary>Betrothal with wedding settlement</summary>'+btn('politics','betroth-settlement',id,'Paternal house + settlement (60g now)','',field)+btn('politics','betroth-maternal-settlement',id,'Maternal house + settlement (60g now)','',field)+'</details>'
     :'<p class="smallnote">No eligible court currently accepts the match.</p>')+'</details>';
  }
 }
 const crown=crownExclusionTerms(g,g.player,id);
 if(crown){
  h+='<details class="rule"><summary>Crown succession rights</summary><p class="smallnote">'
   +(crown.excluded?'This character is excluded from crown succession.':'This character is eligible to inherit the crown.')
   +' Children retain their own inheritance rights. Requires 55 legitimacy and council approval where applicable.</p>'
   +btn('politics',crown.excluded?'restore-inheritance':'disinherit',id,
    (crown.excluded?'Restore rights':'Disinherit from the crown')+' ('+crown.prestige+' prestige, '+crown.legitimacy+' legitimacy)')
   +'</details>';
 }
 const seniorTitles=x.titles.filter(t=>t.tier!=='province');
 if(seniorTitles.length){
  h+=section('TITLES')+seniorTitles.map(t=>'<div class="rule"><b>'+esc(t.name)+'</b><div class="smallnote">'+(t.tier==='crown'?'Crown title':'Regional title')+'</div></div>').join('');
 }
 h+=section('LAND AND DUTIES')+(x.council.length||x.offices.length?'<p class="paragraph">'+esc([...x.council,...x.offices].join(' · '))+'</p>':'<p class="paragraph">No appointed court office.</p>');
 for(const a of x.armies)h+='<div class="rule">Commands '+fmt(a.troops)+' troops at '+place(a.province)+'</div>';
 for(const a of x.holdings){
  const title=g.feudal?.titles['c:'+a.id],historic=title?.deJureRealm;
  const historicalNote=historic&&historic!==a.realm
   ?' · 1450 campaign jurisdiction: '+esc(g.factions[historic]?.name||historic)
   :'';
  h+='<div class="rule">'+place(a.id)+'<div class="smallnote">Loyalty '+fmt(a.loyalty)+'% · Wealth '+fmt(a.wealth)+'g'+historicalNote+'</div>'+(x.own&&a.lord!==s.ruler&&p.alive?btn('politics','gift',a.id,'Send gift (100g)')+(a.loyalty<45?btn('politics','concede',a.id,'Concede autonomy (150g)'):''):'')+'</div>';
 }
 if(!x.own){h+=section('FOREIGN RELATIONS')+'<button class="rowbtn" data-action="show-diplomacy" data-target="'+esc(p.realm)+'">Open diplomacy with '+esc(g.factions[p.realm]?.name||p.realm)+'</button>';return h;}
 if(!x.canServe)return h;
 h+=section('AVAILABLE ACTIONS');
 if(!p.spouse&&!promise){const opts=marriageCandidates(g,g.player).filter(m=>m.a===p.id),field='profile-spouse';h+='<details class="rule" open><summary>Arrange marriage</summary>'+(opts.length?marriageOptions(g,opts,esc,field)+btn('politics','marry',id,'Celebrate wedding (180g)','',field)+btn('politics','marry-maternal',id,'Maternal-house wedding (180g)','',field)+'<details><summary>Marriage settlements</summary>'+btn('politics','marry-settlement',id,'Paternal house + settlement (280g)','',field)+btn('politics','marry-maternal-settlement',id,'Maternal house + settlement (280g)','',field)+'</details>':'<p class="paragraph">No eligible royal match.</p>')+'</details>';}
 const poly=polygamyProfile(g,g.player);
 if(poly.mode==='polygamy'&&allSpouses(g,p).length<poly.maxSpouses){const pOpts=Object.values(g.politics.people).filter(q=>q.alive&&q.realm===g.player&&q.age>=18&&q.id!==p.id&&q.sex!==p.sex&&!q.spouse);if(pOpts.length)h+='<details class="rule"><summary>Secondary spouse ('+allSpouses(g,p).length+'/'+poly.maxSpouses+')</summary><select class="select" id="profile-sec-spouse">'+pOpts.map(q=>'<option value="'+esc(q.id)+'">'+esc(q.name)+'</option>').join('')+'</select>'+btn('politics','add-spouse',id,'Take secondary spouse (100g)','','profile-sec-spouse')+'</details>';}
 if(poly.mode==='concubinage'&&(p.concubines||[]).filter(cid=>g.politics.people[cid]?.alive).length<poly.maxConcubines){const cOpts=Object.values(g.politics.people).filter(q=>q.alive&&q.realm===g.player&&q.age>=18&&q.id!==p.id&&q.sex!==p.sex&&!q.spouse&&!q.concubineOf);if(cOpts.length)h+='<details class="rule"><summary>Concubinage ('+(p.concubines||[]).length+'/'+poly.maxConcubines+')</summary><select class="select" id="profile-concubine">'+cOpts.map(q=>'<option value="'+esc(q.id)+'">'+esc(q.name)+'</option>').join('')+'</select>'+btn('politics','add-concubine',id,'Take concubine','','profile-concubine')+'</details>';}
 const armies=Object.values(g.armies).filter(a=>a.owner===g.player&&!embarked(g,a.id)&&commanderCandidates(g,a.id).some(c=>c.id===id));if(armies.length){const field='profile-army';h+='<details class="rule" open><summary>Military command</summary><select class="select" id="'+field+'">'+armies.map(a=>'<option value="'+esc(a.id)+'">'+fmt(a.infantry+a.archers+a.cavalry)+' troops · '+esc(world.provinces.find(q=>q.id===a.province)?.name||a.province)+'</option>').join('')+'</select><button class="rowbtn" data-action="profile-command" data-id="'+esc(id)+'" data-input="'+field+'">Appoint as commander</button></details>';}
 const eligibleCouncil=p.id!==s.ruler&&!Object.values(s.council).includes(id)&&!Object.values(g.royalCourt?.realms?.[g.player]?.offices||{}).some(o=>o.person===id);
 if(eligibleCouncil)h+='<details class="rule"><summary>Appoint to council</summary>'+Object.entries(s.council).map(([role,person])=>'<p class="smallnote">'+esc(role)+' · Current: '+link(person)+'</p>'+btn('politics','appoint',role,'Appoint '+p.name+' (80g)',id)).join('')+'</details>';
 const offices=Object.entries(COURT_OFFICES).filter(([role])=>!g.royalCourt?.realms?.[g.player]?.offices?.[role]&&courtCandidates(g,g.player,role).some(c=>c.id===id));if(offices.length)h+='<details class="rule"><summary>Household offices</summary>'+offices.map(([role,d])=>'<p class="smallnote">'+esc(d.description)+' · '+d.salary+'g per quarter</p>'+btn('politics','court-appoint',role,d.name+' ('+(d.salary+40)+'g)',id)).join('')+'</details>';
 const titles=titleList(g,g.player).filter(t=>t.tier==='province'&&t.holder===s.ruler&&controller(g,t.province)===g.player&&id!==s.ruler);if(titles.length)h+='<details class="rule"><summary>Grant a crown holding</summary><select class="select" id="profile-title">'+titles.map(t=>'<option value="'+esc(t.id)+'">'+esc(world.provinces.find(q=>q.id===t.province)?.name||t.province)+'</option>').join('')+'</select><button class="rowbtn" data-action="profile-grant" data-id="'+esc(id)+'" data-input="profile-title">Grant selected holding</button></details>';
 return h;}
function renderEstateCharter(g,holding,button){
 const remaining=Math.max(0,(holding.lastCharter??-EXEMPTION_COOLDOWN)+EXEMPTION_COOLDOWN-g.turn);
 let html='<details class="rule" data-section="estate-exemptions"><summary>Estate exemptions</summary><p class="smallnote">An exemption removes the estate’s tax or levy contribution and adds 22 loyalty. Revocation costs 10 legitimacy and 25 estate loyalty.</p>';
 if(remaining)html+='<p class="smallnote">Charter amendments reopen in '+remaining+' months.</p>';
 for(const [key,label] of [['tax','Tax'],['levy','Levy']]){
  const active=Boolean(holding.exemptions?.[key]);
  html+='<div class="smallnote">'+label+' exemption '+(active?'in effect':'available')+'</div>';
  if(!remaining)html+=button(active?'charter-revoke':'charter-grant',(active?'Revoke ':'Grant ')+label.toLowerCase()+' exemption',key);
 }
 return html+'</details>';
}

export function renderProvinceLord(g,world,id,esc){
 const h=g.politics?.holdings?.[id],p=g.politics?.people?.[h?.lord];
 if(!h||!p)return '<p class="smallnote">No recorded local lord.</p>';
 const own=h.realm===g.player&&g.provinces[id]?.owner===g.player&&controller(g,id)===g.player;
 const sovereign=g.politics.realms[h.realm]?.ruler===p.id;
 const btn=(type,label,extra='')=>contextualButton('politics',type,id,label,esc,extra);
 let out='<div class="rule"><b>'+(sovereign?'Crown holding':'Local lord')+'</b><p>'+characterLink(p,esc)+'</p><div class="smallnote">Loyalty '+fmt(h.loyalty)+'% · Wealth '+fmt(h.wealth)+'g</div>';
 if(own&&!sovereign){
  const labels=['Low','Standard','High'];
  for(const key of ['tax','levy','autonomy']){
   const exempt=h.exemptions?.[key];
   out+='<div class="smallnote">'+esc(key)+': '+(exempt?'Exempt':labels[h[key]])+'</div>';
   if(!exempt)out+='<div class="contract-options">'+[0,1,2].filter(n=>n!==h[key]).map(n=>btn(key,labels[n],n)).join('')+'</div>';
  }
  out+=renderEstateCharter(g,h,btn);
  out+=renderEstateSuccession(g,id,esc,'province');
  out+='<div class="action-stack">'+btn('gift','Send gift (100g)')+(h.loyalty<45?btn('concede','Negotiate concession (150g)'):'')+'</div>';
 }
 return out+'</div>';
}
export function renderProvinceBanner(game, province, esc, {name=province.name,own=false}={}) {
 const state=game.provinces[province.id];
 const realm=game.factions[state?.owner];
 const art=provinceArt(province,realm);
 const flag=provinceFlag(province,realm)||realmEmblem(realm);
 const holding=game.politics?.holdings?.[province.id];
 const lord=game.politics?.people?.[holding?.lord||game.politics?.realms?.[realm?.id]?.ruler];
 const local=game.civic?.provinces?.[province.id];
 const prosperity=['Depressed','Stable','Thriving','Booming'][getProvinceProsperity(game,province.id)];
 const occupier=occupation(game,province.id);
 const place=[province.terrain,holding?.culture||local?.culture,holding?.faith||local?.faith||local?.religion,prosperity].filter(Boolean);
 return `<figure class="province-banner${occupier?' occupied':''}">
  ${assetImage(art,'province-landscape')}
  <figcaption>
   ${assetImage(flag,'province-emblem')}
   <div class="province-caption">
    <small>${esc(realm?.name||'Independent polities')}${own?' · Your realm':''}</small>
    <h2>${esc(name)}</h2>
    <small>${esc(place.join(' · '))}</small>
    ${occupier?`<small class="occupier">Occupied by ${esc(game.factions[occupier.by]?.name||occupier.by)}</small>`:''}
   </div>
   ${lord?royalPortrait(lord,'Local lord',esc):''}
  </figcaption>
 </figure>`;
}

function royalPortrait(person,label,esc) {
 if(!person)return `<div class="royal-person empty">
  <span class="portrait-mark"><img src="assets/ui-v2/icons/painted-crown.png" alt=""></span>
  <small>${esc(label)}</small><span>None</span>
 </div>`;
 return `<button type="button" class="royal-person" data-character="${esc(person.id)}">
  ${portrait(person,esc)}
  <small>${esc(label)}</small><strong>${esc(person.name)}</strong>
 </button>`;
}

export function renderCampaignHub(game, esc) {
 const directory = [
  ['heritage','Activities and artifacts'], ['legacy','Dynastic legacy'], ['court','Court life'],
  ['characters','Character directory'], ['council','Royal council'], ['vassals','Vassals'],
  ['titles','Titles and prisoners'], ['diplomacy','Foreign relations'], ['political','Wars and factions'],
  ['strategy','Strategic intelligence'], ['economy','Treasury and production'], ['trade','Trade agreements'],
  ['society','Society'], ['military','Armies'], ['naval','Fleets'], ['stories','Events and decisions'],
  ['chronicle','Campaign chronicle'], ['search','Campaign search']
 ];

 const realm = game.factions[game.player];
 const reign = game.politics?.realms?.[game.player];
 const people = game.politics?.people || {};
 const ruler = people[reign?.ruler];
 const consort = people[ruler?.spouse];
 const heir = successionPreview(game,game.player);
 const law = SUCCESSION_LAWS[reign?.law] || reign?.law || 'Eldest';
 const goal = ambitionProgress(game,game.player);
 const ambition = AMBITIONS[game.chronicles?.realms?.[game.player]?.ambition?.id];
 const counts = campaignLinks(game);
 const traits = ruler?.traits?.slice(0,6) || [];
 const stats = [['Legitimacy',fmt(realm.legitimacy || 0)+'%'],['Succession',esc(law)],['Vassals',counts.vassals],['Active wars',realmWarContext(game).length]];
 const skills = [['diplomacy','Diplomacy'],['martial','Martial'],['stewardship','Stewardship'],['intrigue','Intrigue'],['learning','Learning']];
 return `<section class="royal-overview campaign-hub" aria-label="Your kingdom">
  <header>${assetImage(realmEmblem(realm),'crown-shield')}<div><small>${esc(realm.government || '')}</small><h2>${esc(realm.name)}</h2></div></header>
  <div class="royal-household">${royalPortrait(ruler?{...ruler,_isRuler:true}:null,'Sovereign',esc)}${royalPortrait(consort,'Consort',esc)}${royalPortrait(heir,'Expected heir',esc)}</div>
  ${ruler?`<dl class="royal-attributes">${skills.map(([key,label])=>`<div><dt>${artIcon('skills',key)} ${label}</dt><dd>${ruler.skills?.[key] ?? '—'}</dd></div>`).join('')}</dl>${traits.length?`<ul class="crown-traits">${traits.map(trait=>`<li>${traitIcon(trait)} ${esc(trait)}</li>`).join('')}</ul>`:''}`:''}
  <dl class="royal-vitals">${stats.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
  ${ambition&&goal?`<p class="royal-ambition">${esc(ambition.name)} · ${goal.value} / ${goal.target}</p>`:''}
  <nav class="royal-links" aria-label="Crown actions">${sectionLink('dynasty','Review succession',esc)}${sectionLink('decrees','Royal policies',esc)}${sectionLink('identity','Culture and faith',esc)}</nav>
  <details class="royal-directory"><summary>Campaign directory</summary>
   <nav class="royal-links" aria-label="Campaign directory">${directory.map(([tab,label])=>sectionLink(tab,label,esc)).join('')}${sectionLink('legacy','Mod Studio and scenarios',esc,'MOD STUDIO & CUSTOM SCENARIOS')}</nav>
  </details>
 </section>`;
}

export function renderDiplomacyFacing(game, target, esc, allianceTermsObj, nonAggressionTermsObj) {
 const ours=game.factions[game.player], theirs=game.factions[target], people=game.politics?.people || {};
 const ruler=id=>people[game.politics?.realms?.[id]?.ruler];
 const rA=ruler(game.player), rB=ruler(target);
 const rel=ours?.relations?.[target] || 0;
 const stance=ours?.atWarWith?.includes(target)?'At War':ours?.treaties?.[target]==='alliance'?'Allied':rel>=35?'Friendly':rel<=-25?'Hostile':'Neutral';
 const meterPct=Math.max(0,Math.min(100,Math.round((rel+100)/2)));
 const sideCard=(realmObj,person,sideLabel)=>`<div class="v2-diplo-side">
  ${assetImage(realmEmblem(realmObj),'diplomatic-realm-emblem')}
  ${royalPortrait(person?{...person,_isRuler:true}:null,realmObj?.name||sideLabel,esc)}
  ${realmObj===theirs?'<small>'+rulerStyle(temperament(game,target).profile)+'</small>':''}
 </div>`;
 const state=game.politics?.realms?.[target],pact=state?.compact,last=state?.lastFamilySettlement;
 const events=[];
 if(pact&&pact.ruler===rB?.id&&people[pact.kin]?.alive&&people[pact.heir]?.alive){
  const expected=successionPreview(game,target);
  events.push(people[pact.kin].name+' pledged support for '+people[pact.heir].name+
   (expected?.id!==pact.heir?' · Succession has changed':pact.prepaid?' · 120 gold paid':' · 180 gold due at accession'));
 }
 if(last&&last.heir===rB?.id)events.push(last.year+' · '+last.msg);
 const report=events.length?'<details class="rule"><summary>Succession at '+esc(theirs.name)+'</summary>'+
  events.map(text=>'<p class="smallnote">'+esc(text)+'</p>').join('')+'</details>':'';
 const hint=[];
 if(allianceTermsObj)hint.push('Alliance: '+(allianceTermsObj.accepted?'Likely':'Unlikely')+' ('+allianceTermsObj.score+'/'+allianceTermsObj.threshold+')');
 if(nonAggressionTermsObj)hint.push('Pact: '+(nonAggressionTermsObj.accepted?'Likely':'Unlikely'));
 const threatView=diplomaticThreatView(game,game.player);
 const detenteCd=Math.max(0,(game.diplomacy?.detenteCooldown?.[game.player+':'+target]||0)-(game.turn||0));
 const atWarNow=Boolean(ours?.atWarWith?.includes(target));
 const targetHasLand=Object.values(game.provinces||{}).some(p=>p.owner===target);
 const detenteDisabled=atWarNow||target==='independent'||!targetHasLand||detenteCd>0||(ours?.treasury||0)<100;
 const threatTone=threatView.threat>=60?'neg':threatView.threat>=35?'warn':'pos';
 const alreadyGuaranteed=Boolean(game.diplomacy?.guarantees?.[game.player+':'+target]?.until>game.turn);
 const coalitionBox=`<section class="p1-ledger p2-coalition-ledger" data-testid="diplomatic-coalition-ledger" aria-label="Coalition threat and diplomatic standing">
  <div class="p1-ledger-head"><h3>Coalition Threat &amp; Diplomatic Standing</h3><span class="dossier-stamp tone-${threatTone}">Threat ${threatView.threat}/100 · ${esc(threatView.tier)}</span></div>
  <div class="p1-kv">
   <div><span>Diplomatic Credibility</span><b>${threatView.credibility}/100</b></div>
   <div><span>Containment Coalition</span><b>${threatView.members.length?threatView.members.length+' Realm(s)':'None Active'}</b></div>
  </div>
  ${threatView.members.length?`<p class="smallnote"><b>Coalition Members Against You:</b> ${threatView.members.map(m=>esc(`${m.name} (${m.relations>=0?'+':''}${m.relations})`)).join(', ')}</p>`:'<p class="smallnote">No hostile containment coalition currently targets your crown. Rapid conquest raises Threat (coalitions form at 30+).</p>'}
  ${threatView.activeGuarantees.length?`<p class="smallnote"><b>Active Guarantees:</b> ${threatView.activeGuarantees.slice(0,3).map(x=>esc(`${x.guarantorName} → ${x.protectedName} (${x.monthsLeft}m)`)).join(' · ')}</p>`:''}
  <div class="p1-hook-actions">
   <button type="button" class="rowbtn" data-action="diplomatic-agreement" data-type="detente-envoy" data-id="${esc(target)}"${detenteDisabled?' disabled':''}>Send Detente Envoy to ${esc(theirs?.name||target)} (100g · −12 Threat, +14 Rel)${detenteCd?` · ${detenteCd}m cd`:''}</button>
   ${!atWarNow&&!alreadyGuaranteed&&ours?.treaties?.[target]!=='alliance'?`<button type="button" class="rowbtn" data-action="diplomatic-agreement" data-type="guarantee" data-id="${esc(target)}">Guarantee ${esc(theirs?.name||target)}</button>`:''}
  </div>
 </section>`;
 return `<section class="v2-diplo-duet envoy-header" aria-label="Diplomatic relations">
  ${sideCard(ours,rA,'Your Sovereign')}
  <div class="v2-diplo-mid"><span class="v2-stance-pill">${esc(stance)}</span><strong>${rel>0?'+':''}${rel}</strong><div class="v2-meter"><i style="width:${meterPct}%;background:${rel>=0?'#6eb568':'#c7534a'}"></i></div>${hint.length?`<small>${esc(hint.join(' · '))}</small>`:''}</div>
  ${sideCard(theirs,rB,'Foreign Ruler')}
 </section>`+coalitionBox+report;
}

export function renderDiplomacyHeader(game, target, esc) {
 return renderDiplomacyFacing(game, target, esc);
}

export function renderEnvoyProposal(title, terms, action, realm, esc, game) {
 const alliance = action === 'alliance';
 const ours = game?.factions?.[game.player];
 const active = alliance ? ours?.treaties?.[realm] === 'alliance' : game && nonAggression(game, game.player, realm);
 const unaffordable = !alliance && ours && ours.treasury < 80;
 const type=alliance?'':' data-type="pact" data-id="'+esc(realm)+'"';
 const status=active?'Already active':terms.accepted?'Will accept':'Will refuse';
 return `<details class="rule envoy-proposal"><summary>${esc(title)} <span>${status}</span></summary>
  <p class="smallnote">Acceptance score ${terms.score} / ${terms.threshold}${alliance?'':' · 80 gold'}${unaffordable?' · Insufficient treasury':''}</p>
  <dl>${terms.factors.map(f=>`<div><dt>${esc(f.label)}</dt><dd>${f.value>0?'+':''}${f.value}</dd></div>`).join('')}</dl>
  <button type="button" class="rowbtn" data-action="${action}"${type}${active||unaffordable||!terms.accepted?' disabled':''}>Send proposal</button>
 </details>`;
}

export function renderProvinceConnections(g,world,id,esc){const p=g.provinces[id],local=g.economy?.provinces?.[id];if(!p)return '';const owner=p.owner,our=owner===g.player&&controller(g,id)===g.player,btn=(type,label)=>contextualButton('conflict',type,id,label,esc);let out='';
 const polity=owner==='independent'?getIndependentPolity(g,id):null;
 if(polity){
  out+='<div class="rule"><b>'+esc(polity.name)+'</b><div class="statlist">'+stat('Ruler',esc(polity.ruler?.name||polity.title))+stat('Dynasty',esc(polity.dynasty))+stat('Faith / Culture',esc(polity.faith+' · '+polity.culture))+stat('Opinion',(polity.opinion>=0?'+':'')+polity.opinion)+stat('Garrison / Levies',fmt(polity.garrison)+' / '+fmt(polity.levies))+stat('Stance',esc(polity.stance.toUpperCase()))+'</div>'
   +'<button class="rowbtn" data-action="deep" data-type="polity" data-id="'+esc(id)+'" data-extra="subjugate">⚔ Demand Subjugation (25 prestige)</button>'
   +'<button class="rowbtn" data-action="deep" data-type="polity" data-id="'+esc(id)+'" data-extra="protectorate">⚜ Offer Protectorate (110g)</button>'
   +'<button class="rowbtn" data-action="deep" data-type="polity" data-id="'+esc(id)+'" data-extra="trade_compact">◈ Forge Trade Compact (90g)</button>'
   +'<button class="rowbtn" data-action="deep" data-type="polity" data-id="'+esc(id)+'" data-extra="missionary">✝ Send Missionary (60g)</button>'
   +'<button class="rowbtn negative" data-action="deep" data-type="polity" data-id="'+esc(id)+'" data-extra="raid">⚑ Frontier Raid (+gold, −opinion)</button></div>';
 }
 const siegeHere=activeSiegeAt(g,id);
 if(siegeHere){
  out+='<div class="rule"><b>Active Siege ('+Math.round(siegeHere.progress||0)+'%)</b><div class="smallnote">Fort lv.'+(siegeHere.fortLevel||1)+' · Attackers '+fmt(siegeHere.attackers||0)+' vs Garrison '+fmt(siegeHere.garrison||0)+'</div>'+(siegeHere.attackerRealm===g.player?'<button class="rowbtn" data-action="deep" data-type="assault-siege" data-id="'+esc(siegeHere.id)+'">⚔ Storm Walls / Assault</button>':'')+'</div>';
 }
 const pros=getProvinceProsperity(g,id);
 if(our)out+='<div class="smallnote">Provincial Prosperity: <b>Tier '+pros.tier+'/3</b> ('+esc(pros.label||'Steady')+')</div>';
 const title=g.feudal?.titles['c:'+id],district=g.feudal?.titles[title?.parent],historic=title?.deJureRealm,staticProv=world.provinces.find(q=>q.id===id);
 if(district||staticProv?.deJureKingdom){
  out+='<div class="rule"><b>'+esc(district?.name||staticProv?.deJureDuchy||'County')+'</b><div class="statlist">'+stat('Current realm',esc(g.factions[owner]?.name||owner))+(staticProv?.deJureKingdom?stat('De Jure Kingdom',esc(staticProv.deJureKingdom)):'')+(staticProv?.deJureDuchy?stat('De Jure Duchy',esc(staticProv.deJureDuchy)):'')+(staticProv?.tradeCenter?stat('Trade Center',esc(staticProv.tradeCenterName||'Regional Hub')):'')+(historic&&historic!==owner?stat('1450 campaign jurisdiction',esc(g.factions[historic]?.name||historic)):'')+'</div></div>';
 }
 if(local)out+='<div class="rule"><b>Local economy</b><div class="statlist">'+stat('Grain reserve',fmt(local.stock?.grain||0))+stat('Timber reserve',fmt(local.stock?.timber||0))+stat('Tools reserve',fmt(local.stock?.tools||0))+stat('Shortage',fmt(local.shortage||0))+'</div>'+(our?sectionLink('economy','Manage production and trade',esc):'')+'</div>';
 if(our){out+=sectionLink('titles','Manage land titles',esc)+sectionLink('military','Manage field armies',esc);if(g.naval?.ports?.[id])out+=sectionLink('naval','Manage port and fleet',esc);}
 else if(owner!==g.player&&g.politics?.realms?.[owner]){const claim=availableClaims(g,g.player).find(c=>c.province===id),wars=realmWarContext(g,owner),scheme=Object.values(g.conflict?.schemes||{}).find(s=>s.realm===g.player&&s.target===id&&s.kind==='fabricate'&&s.status==='active');out+=renderPreWarComparison(g,world,owner,esc)+'<div class="rule"><b>Claims and war</b>'+(wars.length?'<p class="paragraph">Active war · Score '+wars[0].ourScore+'</p>'+sectionLink('political','War and peace terms',esc,'WARS AND PEACE'):claim?btn('declare','Declare claim war (5 prestige)'):scheme?'<p class="smallnote">Claim in preparation · '+Math.max(0,scheme.due-g.turn)+' months remaining.</p>':contextualButton('conflict','scheme','fabricate','Fabricate claim (110g)',esc,id))+'</div>';}
 return out;}

const safeCssHex=(v,fb='#7a5c38')=>typeof v==='string'&&/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v.trim())?v.trim():fb;
const portrait=(p,esc)=>{const a=portraitMark(p),ageInfo=characterAgeStage(p?.age??25);return '<span class="portrait-mark '+ageInfo.cssClass+'" style="background:'+safeCssHex(a?.color)+'">'+(portraitImage(p)||esc(a.initials))+'</span>';};
const charCard=(p,esc,detail='')=>`<button type="button" class="person-row portrait-link" data-character="${esc(p.id)}">
 ${portrait(p,esc)}<span><strong>${esc(p.name)}</strong><small>${esc(detail||p.house||'')}</small></span>
</button>`;
export function renderCharacterDirectory(g,esc,state){const rows=characterDirectory(g,state),skills=['martial','diplomacy','stewardship','intrigue','learning'];return section('CHARACTER FINDER')+'<div class="directory-controls"><input id="people-query" type="search" placeholder="Search people, houses or traits" aria-label="Search characters" value="'+esc(state.query)+'"><select id="people-scope" class="select" aria-label="Character scope">'+[['court','Your realm'],['family','Your dynasty'],['foreign','Foreign characters'],['all','All characters']].map(([id,n])=>'<option value="'+id+'" '+(state.scope===id?'selected':'')+'>'+n+'</option>').join('')+'</select><select id="people-sort" class="select" aria-label="Sort characters">'+['name','age',...skills].map(id=>'<option value="'+id+'" '+(state.sort===id?'selected':'')+'>'+id.charAt(0).toUpperCase()+id.slice(1)+'</option>').join('')+'</select></div><p class="smallnote">'+rows.length+' matching characters'+(rows.length>80?' · first 80 shown; narrow search':'')+'</p><div class="directory-list">'+rows.slice(0,80).map(p=>charCard(p,esc,p.age+'y · '+(g.factions[p.realm]?.name||p.realm)+' · Martial '+p.skills.martial+' · Diplomacy '+p.skills.diplomacy)).join('')+'</div>';}
function renderCrownPromises(g,s,r,heir,esc){
 const people=g.politics.people,pact=s.compact;
 const line=t=>'<p class="smallnote">'+esc(t)+'</p>';
 const words=t=>({
  bribe_claimant:'Accepted a 160 gold settlement',diplomatic_deterrence:'Negotiated a 140 gold settlement',
  arrest_claimant:'Imprisoned',honor_partition:'Partition honored',assert_claims:'Crown claims asserted',
  buy_back:'Junior heirs compensated',smooth_accession:'Peaceful accession',coronation_bargain:'Coronation negotiations',
  foreign_backed_crisis:'Foreign intervention',succession_civil_war:'Civil unrest',claimant_installation:'Crown transferred to a claimant'
 }[t]||String(t||'').replaceAll('_',' '));
 let html='';
 if(heir){
  html+=line(heir.name+' · '+heir.age+' years · '+words(s.law)+(needsRegency(g,g.player,heir)?' · Regency expected ('+needsRegency(g,g.player,heir)+')':''));
  if(pact?.ruler===r.id&&people[pact.kin]?.alive){
   html+=line(people[pact.kin].name+' pledged to '+(people[pact.heir]?.name||'the former heir')+'. '+(pact.heir!==heir.id?'The pledge lapses if the successor changes.':pact.prepaid?'120 gold paid.': '180 gold due at accession.'+(g.factions[g.player].treasury<180?' The treasury is short.':'')));
  }else{
   const kin=compactCandidates(g);
   if(kin.length)html+='<details><summary>Secure family support</summary>'+
    line('One agreement per reign. Pay now or leave the bill to the named heir. Payment grants 8 legitimacy, 25 opinion and two years free from this relative’s claim. Default costs 12 legitimacy and creates a strong claim. Advance payments are final.')+
    kin.map(k=>'<div class="rule">'+characterLink(k,esc)+line(k.age+' years · '+(k.traits||[]).map(words).join(' · '))+
     line('Opinion of heir '+personalOpinion(g,k.id,heir.id)+' · Influence '+characterInfluence(g,k.id)+'/100 · '+words(characterAgenda(g,k.id)||'No declared ambition'))+
     contextualButton('politics','compact-now',k.id,'Pay 120 gold now',esc,heir.id)+
     contextualButton('politics','compact-later',k.id,'Promise 180 at accession',esc,heir.id)+'</div>').join('')+'</details>';
  }
 }
 for(const [id,peace] of Object.entries(s.crownPeace||{})){
  if(peace.ruler===r.id&&peace.until>g.turn&&people[id]?.alive)html+=line(people[id].name+' · Crown claim suspended for '+(peace.until-g.turn)+' more months.');
 }
 for(const h of s.crownHistory||[]){
  const result=h.verdict||g.conflict?.factions?.[h.faction]?.status;
  html+='<details><summary>'+esc(h.year+' · '+h.from+' → '+h.to)+'</summary>'+
   line(words(h.law)+' · '+h.legitimacy+' legitimacy at accession · '+words(h.outcome))+
   (h.reasons?.length?line(h.reasons.map(words).join(' · ')):'')+
   (h.backer?line('Foreign support from '+h.backer):'')+(h.compactResult?line(h.compactResult):'')+(h.partition?line(words(h.partition)):'')+
   (h.bargain?line(h.bargain):'')+(h.response?line(h.rival+' · '+(h.faction?'Claimant revolt':h.response==='crush_claimant'?'No lords rose':words(h.response))+(result?' · '+result:'')):'')+'</details>';
 }
 return html?section('CROWN AND FAMILY')+'<div class="rule">'+html+'</div>':'';
}
export function renderDynasty(g,esc){const p=g.politics,s=p.realms[g.player],r=p.people[s.ruler],heir=successionPreview(g,g.player),coa=getRealmCoA(g,g.player),node=id=>p.people[id]?charCard(p.people[id],esc,p.people[id].age+'y · '+(p.people[id].alive?'Living':'Deceased')+(heir?.id===id?' · HEIR':'')+(p.people[id].bastard?' · Bastard':'')+(crownExcluded(p.people[id],g.player)?' · Crown rights revoked':'')):'',row=(label,ids)=>'<div class="family-generation"><small>'+label+'</small>'+ids.map(node).join('')+'</div>';const line=successionCandidates(g,g.player),election=['elective','tanistry','patrician_elective'].includes(s.law)?electionView(g,g.player):null,ballot=election?section('CROWN ELECTION')+'<div class="rule"><p class="paragraph">Landed electors and councillors vote independently. Your nomination influences your own vote and supporters.</p>'+election.candidates.slice(0,20).map(x=>'<div class="rule">'+characterLink(p.people[x.id],esc)+' · '+x.votes+' votes'+(x.id===election.nominee?' · Nominated':'')+(x.id===election.winner?' · Leading':'')+contextualButton('politics','nominate-successor',x.id,'Nominate',esc)+'</div>').join('')+'<details><summary>Elector votes ('+election.electors.length+')</summary>'+election.electors.map(x=>'<p class="smallnote">'+characterLink(p.people[x.id],esc)+' → '+characterLink(p.people[x.vote],esc)+' · Weight '+x.weight+'</p>').join('')+'</details></div>':section('LINE OF SUCCESSION')+'<div class="rule">'+(line.length?line.slice(0,12).map((x,i)=>'<p class="smallnote">'+(i+1)+'. '+characterLink(x,esc)+'</p>').join(''):'<p class="paragraph">No eligible dynastic successor.</p>')+'</div>';const bastards=(r.children||[]).map(id=>p.people[id]).filter(c=>c?.alive&&c.bastard);const heldTitles=titleList(g,g.player).filter(t=>t.holder===r.id&&['crown','kingdom','duchy','regional','empire'].includes(t.tier));const houseBls=characterBloodlines(g,r.id)||[],treeHtml=renderLineage(g,r,heir,esc);
 const slv=successionLineView(g,g.player);
 const forecastLedger=slv?`<section class="p1-ledger" aria-label="Succession forecast, partition split and claim ledger">
  <div class="p1-ledger-head">
   <div><div class="dossier-eyebrow">SUCCESSION FORECAST &amp; CLAIM LEDGER</div><h3>${esc(slv.lawLabel)} · ${esc(slv.genderLabel)}</h3></div>
   <span class="dossier-stamp tone-${slv.partitionForecast.atRisk?'neg':'pos'}">${esc(slv.partitionForecast.atRisk?'Succession Risk':'Line Secured')}</span>
  </div>
  <div class="p1-kv">
   <div><span>Dynastic Prestige</span><b>${fmt(slv.dynasticPrestige)}</b></div>
   <div><span>Crown Domain Estates</span><b>${slv.partitionForecast.crownDomainCount} held · ${slv.partitionForecast.heirCount} heir(s)</b></div>
  </div>
  <p class="smallnote">${esc(slv.partitionForecast.summary)}</p>
  <div class="p1-factor-list">
   ${slv.line.length?slv.line.map(h=>`<div class="p1-factor-row tone-${h.sameHouse?'pos':'neg'}"><div class="dossier-list-row"><b>#${h.rank} ${characterLink(p.people[h.id],esc)} (${esc(h.relation)})</b><small>${h.age}y · ${esc(h.house)}${h.votes!==null?' · '+h.votes+' votes':''}</small></div></div>`).join(''):'<div class="p1-factor-row tone-neg"><b>No eligible heir</b><small>Arrange a royal marriage or reform succession laws immediately.</small></div>'}
  </div>
  ${slv.partitionForecast.splits.length>1?`<details><summary>Partition &amp; inheritance split forecast (${slv.partitionForecast.splits.length} heirs)</summary><div class="p1-factor-list">${slv.partitionForecast.splits.map(sp=>`<div class="p1-factor-row tone-${sp.isPrimary?'pos':'warn'}"><b>${esc(sp.heirName)} (${esc(sp.relation)})</b><small>${sp.provinces.length?'Inherits: '+sp.provinces.map(pr=>esc(pr.name)).join(', '):'No direct crown land'}${sp.gainsClaim?' · Gains rival throne claim':''}</small></div>`).join('')}</div></details>`:''}
  ${slv.pressableClaims.length?`<div class="p1-subgame-box"><div class="smallnote"><b>Pressable Foreign Dynastic Claims (${slv.pressableClaims.length}):</b></div><div class="p1-factor-list">${slv.pressableClaims.map(cl=>`<div class="p1-factor-row tone-${cl.sameHouse?'pos':'neutral'}"><b>${characterLink(p.people[cl.personId],esc)} → ${esc(cl.foreignName)}</b><small>${cl.sameHouse?'Royal House claim':'Courtier claim'}${cl.activeClaim?' · Formal war claim active':' · Pressable in Diplomacy/War'}</small></div>`).join('')}</div></div>`:'<p class="smallnote">No foreign dynastic claims in court yet — wed heirs into foreign succession lines to seed future claims.</p>'}
  ${slv.domesticClaimants.length?`<div class="smallnote"><b>Domestic Rival Claimants:</b> ${slv.domesticClaimants.map(dc=>`${characterLink(p.people[dc.personId],esc)} (${esc(dc.strength)})`).join(' · ')}</div>`:''}
 </section>`:'';
 return section('DYNASTY AND SUCCESSION')+renderCrownPromises(g,s,r,heir,esc)+renderPersonalUnions(g,esc)+'<div class="rule"><div class="legacy-coa-head">'+renderCoASvg(coa,{size:54,showMotto:true,esc})+'<div><h3>'+esc(r.house)+'</h3><p class="paragraph">Succession: '+esc(s.law)+' · '+esc(GENDER_LAWS[crownPolicy(g,g.player).gender])+' · '+esc(FAITH_LAWS[crownPolicy(g,g.player).faith])+' · Expected heir: '+characterLink(heir,esc)+'</p></div></div>'+(houseBls.length?'<div class="smallnote">Bloodlines: '+houseBls.map(b=>esc(b.name)).join(' · ')+'</div>':'')+(bastards.length?bastards.map(b=>contextualButton('politics','legitimize',b.id,'Legitimize '+b.name,esc)).join(''):'')+(heldTitles.length>1?'<details><summary>Per-title succession laws ('+heldTitles.length+')</summary>'+heldTitles.map(t=>'<div class="smallnote">'+esc(t.name)+' · '+esc(titleSuccessionLaw(g,t.id))+' '+['eldest','youngest','partition','seniority','elective'].filter(l=>l!==titleSuccessionLaw(g,t.id)).map(l=>'<button class="rowbtn" data-action="politics" data-type="title-law" data-id="'+esc(t.id)+'" data-extra="'+esc(l)+'">Set '+esc(l)+'</button>').join('')+'</div>').join('')+'</details>':'')+'</div>'+forecastLedger+treeHtml+renderCoAStudio(g,esc,g.player)+renderRegency(g,esc)+ballot+'<details class="rule"><summary>Family and inheritance status</summary>'+row('Parents',r.parents||[])+row('Sovereign and consort',[r.id,r.spouse].filter(Boolean))+row('Children',r.children||[])+row('Grandchildren',(r.children||[]).flatMap(id=>p.people[id]?.children||[]))+'</details>'+sectionLink('court','Marriage arrangements and succession laws',esc,'SUCCESSION LAW');}
export function renderCouncilDirectory(g,esc,world){const p=g.politics,s=p.realms[g.player],r=p.people[s.ruler],skills={chancellor:'diplomacy',marshal:'martial',steward:'stewardship',spymaster:'intrigue',scholar:'learning'},duties={chancellor:'Foreign relations and political negotiations',marshal:'Military training and levies',steward:'Tax efficiency and administration',spymaster:'Intelligence and schemes',scholar:'Scholarship and community reconciliation'},busy=new Set([...Object.values(s.council),...Object.values(g.royalCourt?.realms?.[g.player]?.offices||{}).map(o=>o.person)]);const favors=activeFavors(g,r.id)||[],delegated=!!g.councilTasks?.delegated?.[g.player];const seats=Object.entries(s.council);
 const gallery='<div class="council-gallery">'+seats.map(([role,id])=>{
  const ag=councilorAgenda(g,g.player,role);
  const enabled=g.councilTasks?.byOffice?.[g.player]?.[role]??delegated;
  const color=ag.stance==='devoted'?'#89cf94':ag.stance==='self_serving'?'#ff8977':'#e6c779';
  const motive=ag.discovered?(ag.personal?.title||'Public service'):(g.agency?.people?.[id]?.profile?.primaryLabel||(p.people[id]&&evaluateCharacterProfile(g,p.people[id])?.primaryLabel)||'Public service');
  return '<div>'+royalPortrait(p.people[id],role,esc)+'<div class="smallnote" style="color:'+color+'">'+esc(ag.stance.replaceAll('_',' '))+' · '+esc(p.people[id]?.traits?.[0]||'—')+' · '+esc(motive)+'</div>'+contextualButton('council-task','toggle-office',role,enabled?'Auto · '+role:'Manual · '+role,esc)+'</div>';
 }).join('')+'</div>';
 return section('ROYAL COUNCIL')+gallery+'<div class="rule"><p class="smallnote">Auto-delegation directs idle councilors based on their loyalty & personal agendas.</p>'+contextualButton('council-task','toggle','delegate',delegated?'Disable Council Auto-Delegation':'Enable Council Auto-Delegation',esc)+'</div>'+(favors.length?'<div class="rule"><b>Conclave Favors Owed ('+favors.length+')</b><p class="smallnote">Active favors force councillors to support your law and war votes.</p></div>':'')+seats.map(([role,id])=>{const skill=skills[role]||'learning',field='council-candidate-'+role,ag=councilorAgenda(g,g.player,role),opts=Object.values(p.people).filter(c=>c.alive&&c.realm===g.player&&c.age>=18&&c.id!==r.id&&!busy.has(c.id)&&!isImprisoned(g,c.id)).sort((a,b)=>b.skills[skill]-a.skills[skill]),hasFav=favors.some(fv=>fv.debtorId===id);const task=g.councilTasks?.realms?.[g.player]?.[role],definition=COUNCIL_TASKS[role]?.[task?.kind],person=p.people[id];
 const taskLabel=definition?.name||'Awaiting assignment';
 const suggestion=!task&&person&&Object.entries(COUNCIL_TASKS[role]||{}).find(([kind])=>councilTaskTargets(g,g.player,role,kind).length);
 const adv=stewardAdvice(g,world,g.player);
 const uncommandedArmies=Object.values(g.armies||{}).filter(a=>a.owner===g.player&&(a.infantry+a.archers+a.cavalry)>0&&!g.military?.armies?.[a.id]?.commander).length;
 const roleGuide={
  steward:{tab:'economy',action:adv[0]?adv[0].title:'Inspect treasury & harvests',cta:'Open Economy'},
  marshal:{tab:'military',action:g.kingdom?.threats?.length?'Border invasion threat incoming':uncommandedArmies?uncommandedArmies+' army lacks commander':'Drill levies & readiness',cta:'Open Military'},
  chancellor:{tab:'diplomacy',action:'Strengthen foreign alliances & envoys',cta:'Open Diplomacy'},
  spymaster:{tab:'political',action:'Watch court factions & schemes',cta:'Open Intrigue'},
  scholar:{tab:'economy',action:'Advance crown research & innovations',cta:'View Research'}
 }[role]||{tab:'realm',action:'Advise the crown',cta:'Review Realm'};
 const loyaltyBadge=ag.stance==='devoted'?'Devoted':ag.stance==='self_serving'?'Self-Serving':'Pragmatic';
 const firstTarget=suggestion?councilTaskTargets(g,g.player,role,suggestion[0])[0]:null;
 const agendaHtml=person&&ag.personal?(ag.discovered
  ?'<div class="agenda-card"><div class="smallnote"><b>Personal Agenda: '+esc(ag.personal.title)+'</b>'+(ag.resolved?' · <i>'+esc(ag.resolved)+'</i>':'')+'</div><div class="smallnote">'+esc(ag.personal.desc)+(ag.monthlySkim?' · Skimming ~'+ag.monthlySkim+'g/mo':'')+'</div>'+(!ag.resolved?contextualButton('council-task','agenda-confront',role,'Confront',esc)+contextualButton('council-task','agenda-tolerate',role,'Tolerate (+loyalty)',esc)+contextualButton('council-task','agenda-exploit',role,'Exploit as Hook',esc):'')+'</div>'
  :'<div class="agenda-card"><div class="smallnote"><b>Personal Agenda:</b> Concealed behind court etiquette</div>'+contextualButton('council-task','agenda-investigate',role,'Investigate Agenda (40g)',esc)+'</div>'):'';
 const painted={chancellor:'chancellor',marshal:'marshal',steward:'steward',spymaster:'spymaster',scholar:'tech'}[role]||'crown';
 const taskIcon={relations:'diplomacy',mediate:'truce',control:'stability',train:'war',develop:'build',collect:'gold',investigate:'spymaster',disrupt:'spymaster',research:'tech',reconcile:'legitimacy'};
 const taskButtons=Object.entries(COUNCIL_TASKS[role]||{}).map(([kind,def])=>{const target=councilTaskTargets(g,g.player,role,kind)[0];return '<button type="button" class="council-icon-action" title="'+esc(def.name+' · '+def.cost+' gold')+'" aria-label="'+esc(def.name)+'" data-council-task-picker="'+esc('task-'+role+'-'+kind)+'"'+(!target||!person||task?' disabled':'')+'><img alt="" src="assets/ui-v2/icons/painted-'+(taskIcon[kind]||painted)+'.png"></button>';}).join('');
 return '<article class="rule adviser-card illustrated-councillor" data-council-role="'+esc(role)+'"><div class="adviser-head"><h3><img alt="" src="assets/ui-v2/icons/painted-'+painted+'.png">'+esc(role)+'</h3><span class="adviser-badge '+(ag.stance==='devoted'?'pos':'warn')+'">'+(person?person.skills[skill]+'/5':'—')+'</span></div><div class="council-visual-row">'+
 (person?charCard(person,esc,loyaltyBadge+(hasFav?' · Favor owed':'')):'<p>Vacant office</p>')+'<div class="council-icon-actions">'+taskButtons+'</div></div><p class="adviser-task">'+esc(taskLabel)+'</p><details class="council-extra"><summary>Agenda &amp; advice</summary><p class="smallnote">'+esc(ag.loyaltyNote)+'</p>'+agendaHtml+'</details>'+
 '<div class="adviser-rec"><span>Recommendation: '+esc(roleGuide.action)+'</span><div class="adviser-rec-actions">'+(suggestion&&firstTarget?'<button type="button" class="rowbtn" data-action="council-task" data-type="'+esc(suggestion[0])+'" data-id="'+esc(role)+'" data-extra="'+esc(firstTarget)+'">Assign: '+esc(suggestion[1].name)+'</button>':'')+sectionLink(roleGuide.tab,roleGuide.cta,esc)+'</div></div>'+
 '<details class="rule"><summary>Manage '+esc(role)+'</summary><p class="smallnote">'+esc(duties[role]||'Government duties')+'</p>'+(p.people[id]?(hasFav?'<button class="rowbtn" data-action="deep" data-type="call-favor" data-id="'+esc(id)+'" data-extra="council_vote">Call in Favor for Council Support</button>':'<button class="rowbtn" data-action="conflict" data-type="favor" data-id="'+esc(id)+'">Buy Conclave Favor (80g)</button>'):'')+(opts.length?'<select class="select" id="'+field+'">'+opts.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+' · '+c.skills[skill]+'/5</option>').join('')+'</select>'+contextualButton('politics','appoint',role,'Appoint (80g)',esc,'',field):'<p class="smallnote">No available candidate.</p>')+renderCouncilAssignments(g,world,role,esc)+'</details></article>';}).join('')+sectionLink('court','Household offices',esc,'ROYAL HOUSEHOLD OFFICES')+sectionLink('political','Council authority and voting',esc,'COUNCIL AUTHORITY');}
export function renderVassalDirectory(g,world,esc,sort){const est=politicalEstates(g,g.player),level=authorityLevel(g,g.player),mod=authorityModifiers(g,g.player,est),hierarchy=feudalHierarchy(g,g.player),obligations=obligationProfile(g,g.player,hierarchy),obsLaws=getObligationLaws(g,g.player),rows=vassalDirectory(g,sort);if(sort==='power')rows.sort((a,b)=>(est.byLord[b.id]?.power||0)-(est.byLord[a.id]?.power||0));const wait=Math.max(0,(g.authority?.realms?.[g.player]?.changed??-120)+60-g.turn),controls=[level-1,level+1].filter(n=>n>=0&&n<=3).map(n=>contextualButton('politics','authority',String(n),(n>level?'Raise: ':'Lower: ')+AUTHORITY[n].name+(n>level?' (200g)':''),esc)).join('');const obHtml=section('CONCLAVE OBLIGATION LAWS')+'<div class="rule"><p class="paragraph">Shift feudal, burgher, and temple contracts between balanced, tax-focused (+18% tax), or levy-focused (+18% troops).</p>'+[['feudal','Feudal Lords',obsLaws.feudalObligations],['city','Cities & Burghers',obsLaws.cityObligations],['temple','Temples & Clergy',obsLaws.templeObligations]].map(([ek,elabel,cur])=>'<div class="smallnote"><b>'+esc(elabel)+':</b> '+esc(OBLIGATION_POSTURES[cur]?.name||cur)+'</div><div class="contract-options">'+Object.entries(OBLIGATION_POSTURES).map(([pk,pd])=>'<button class="rowbtn" data-action="deep" data-type="obligation" data-id="'+ek+'" data-extra="'+pk+'"'+(cur===pk?' disabled':'')+'>'+esc(pd.name)+'</button>').join('')+'</div>').join('')+'</div>';
const petitions=pendingVassalPetitions(g,g.player),requests=petitions.length?section('VASSAL PETITIONS')+petitions.map(x=>{
 const terms=petitionTerms(g,x);
 return '<div class="rule"><b>'+characterLink(g.politics.people[x.person],esc)+' · '+esc(terms.demand)+'</b><p class="smallnote">'+provinceLink(x.province,world,esc)+' · '+Math.max(0,x.deadline-g.turn)+' months to respond. '+esc(terms.summary)+'</p>'+(terms.factionRisk?'<p class="smallnote dossier-fallout-note"><b>If refused:</b> '+esc(terms.factionRisk)+'</p>':'')+(terms.available?contextualButton('politics','vassal-petition',x.id,terms.grant,esc,'accept'):'')+contextualButton('politics','vassal-petition',x.id,'Compromise ('+terms.price+'g)',esc,'compromise/'+terms.price)+
 (terms.swing?contextualButton('politics','vassal-petition',x.id,'Settle with '+terms.swing.name+' (40g)',esc,'separate/'+terms.swing.id):'')+
 contextualButton('politics','vassal-petition',x.id,'Reject',esc,'reject')+'</div>';
}).join(''):'';
const disputes=estateDisputes(g,g.player),conflicts=disputes.length?section('PRIVATE VASSAL WARS & TITLE DISPUTES')+disputes.map(x=>{
 const hasBelligerentHook=hookStrength(g,g.player,x.claimant)>0||hookStrength(g,g.player,x.defender)>0;
 return '<div class="rule"><h3>'+esc(x.status==='feud'?'Private Vassal Border War':'Disputed Estate Claim')+'</h3><p>'+characterLink(g.politics.people[x.claimant],esc)+' challenges '+characterLink(g.politics.people[x.defender],esc)+' for '+provinceLink(x.target,world,esc)+'</p><p class="smallnote">'+Math.max(0,x.deadline-g.turn)+' months remaining · Intervene as Liege or collect war-escrow taxes.</p>'+
  (hasBelligerentHook?contextualButton('politics','estate-dispute',x.id,'Enforce Realm Peace (Hook, 0g)',esc,'enforce-hook'):'')+
  contextualButton('politics','estate-dispute',x.id,'Mediate Peace (90g)',esc,'mediate')+
  contextualButton('politics','estate-dispute',x.id,'Back Defender (+35 retainers, 50g)',esc,'back-defender')+
  contextualButton('politics','estate-dispute',x.id,'Tax War Spoils (+95g)',esc,'tax-spoils')+
  contextualButton('politics','estate-dispute',x.id,'Recognize Claim (-5 leg)',esc,'recognize')+
  contextualButton('politics','estate-dispute',x.id,'Deny Claim',esc,'deny')+'</div>';
}).join(''):'';
const renderHoldingContracts=(holdingId,lordId)=>{
 const h=g.politics.holdings[holdingId];if(!h)return '';
 const hasHook=hookStrength(g,g.player,lordId)>0;
 const activeList=Object.entries(VASSAL_CONTRACT_CLAUSES).filter(([ck])=>h.contracts?.[ck]).map(([,d])=>d.name);
 return '<div class="p1-contract-box"><div class="smallnote"><b>Individual Feudal Contract</b> · '+(activeList.length?esc(activeList.join(' · ')):'Standard Feudal Terms')+'</div><div class="p1-hook-actions">'+
  Object.entries(VASSAL_CONTRACT_CLAUSES).map(([ck,cd])=>{
   const on=Boolean(h.contracts?.[ck]);
   return '<button class="rowbtn'+(on?' active':'')+'" data-action="politics" data-type="vassal-contract" data-id="'+esc(holdingId)+'" data-extra="'+esc(ck+':'+(on?'revoke':'grant'))+'" title="'+esc(cd.desc)+'">'+(on?'✓ ':'+ ')+esc(cd.name.replace(' Rights Guaranteed','').replace(' Revocation','').replace('Sanctioned Internal ','').replace('Border ',''))+'</button>';
  }).join('')+
  (hasHook?'<button class="rowbtn" data-action="politics" data-type="vassal-contract" data-id="'+esc(holdingId)+'" data-extra="hook-tax">Hook: Raise Tax (0 Tyranny)</button><button class="rowbtn" data-action="politics" data-type="vassal-contract" data-id="'+esc(holdingId)+'" data-extra="hook-levy">Hook: Raise Levies (0 Tyranny)</button>':'')+
  '</div></div>';
};
return requests+conflicts+section('CROWN AUTHORITY')+'<div class="rule"><h3>'+esc(AUTHORITY[level].name)+'</h3><div class="statlist">'+stat('Direct domain',est.domain+' / '+est.limit)+stat('Tax modifier',fmt(mod.tax*100)+'%')+stat('Levy modifier',fmt(mod.levy*100)+'%')+stat('Vassal loyalty target',String(mod.loyalty))+stat('Direct vassal holdings',obligations.directCount)+stat('Sub-vassal holdings',obligations.subCount)+stat('Crown tax from sub-vassals',Math.round(obligations.indirectShare*100)+'%')+'</div>'+(est.excess?'<p class="smallnote">Above domain limit: grant holdings to reduce administration penalties.</p>':'')+(wait?'<p class="smallnote">Reform available in '+wait+' months.</p>':controls)+'</div>'+obHtml+section('VASSALS')+'<p class="paragraph">'+rows.length+' landed vassals. Powerful lords expect a council seat; negotiate bespoke feudal contracts or leverage hooks to adjust dues without tyranny.</p><select class="select" id="vassal-sort" aria-label="Sort vassals">'+[['loyalty','Lowest loyalty'],['power','Most powerful'],['wealth','Highest wealth'],['holdings','Most holdings'],['population','Largest population']].map(([id,n])=>'<option value="'+id+'" '+(sort===id?'selected':'')+'>'+n+'</option>').join('')+'</select>'+rows.map(x=>{const p=est.byLord[x.id],op=vassalOpinionBreakdown(g,g.player,x.id);return '<div class="rule">'+charCard(x.person,esc,Math.round(x.loyalty)+'% loyalty · Opinion '+(op.total>=0?'+':'')+op.total+' · '+fmt(x.wealth)+'g')+'<div class="smallnote">'+x.holdings.length+' holdings · '+fmt(x.population)+'k population · '+Math.round((p?.share||0)*100)+'% of estate power'+(p?.powerful?' · Powerful vassal':'')+(p?.grievance?' · Wants council seat':p?.onCouncil?' · On council':'')+'</div>'+(p?.grievance?sectionLink('council','Review council appointments',esc):'')+'<p class="smallnote">Agenda: '+esc(vassalCourt(g,x.id)?.agenda||'Maintain estates')+' · Liege: '+characterLink(g.politics.people[hierarchy.byLord[x.id]?.liege],esc)+'</p>'+(hierarchy.byLord[x.id]?.subjects.length?'<p class="smallnote">Subordinate lords: '+hierarchy.byLord[x.id].subjects.map(id=>characterLink(g.politics.people[id],esc)).join(', ')+'</p>':'')+'<details><summary>Opinion breakdown ('+(op.total>=0?'+':'')+op.total+')</summary><div class="opinion-list">'+(op.items.length?op.items.map(it=>'<div class="opinion-row"><span>'+esc(it.label)+'<span class="tag">['+esc(it.type)+']</span></span><span class="'+(it.delta>=0?'pos':'neg')+'">'+(it.delta>=0?'+':'')+it.delta+'</span></div>').join(''):'<div class="smallnote">Neutral standing with the crown.</div>')+'</div></details><details><summary>Holdings, feudal contracts &amp; obligations</summary>'+x.holdings.map(id=>'<div class="rule">'+provinceLink(id,world,esc)+renderHoldingContracts(id,x.id)+'<button class="rowbtn" data-action="deep" data-type="viceroyalty" data-id="'+esc(id)+'" data-extra="'+esc(x.id)+'">Grant as Life Viceroyalty</button>'+renderProvinceLord(g,world,id,esc)+'</div>').join('')+'</details></div>';}).join('')+sectionLink('political','Factions and civil wars',esc,'FACTIONS AND CIVIL WARS');}

function renderCouncilAssignments(g,world,role,esc){const r=g.player,t=g.councilTasks?.realms?.[r]?.[role],defs=COUNCIL_TASKS[role]||{},place=id=>world?.provinces?.find(p=>p.id===id)?.name||id;if(t){const d=defs[t.kind],person=g.politics.people[t.person],skill=Math.max(1,person?.skills?.[d?.skill]||1),pct=Math.min(100,Math.round(t.progress/t.required*100));return '<div class="rule"><b>'+esc(d?.name||t.kind)+'</b><p class="smallnote">'+pct+'% complete · approximately '+Math.ceil((t.required-t.progress)/skill)+' months remaining</p><div class="unithealth"><div style="width:'+pct+'%"></div></div>'+contextualButton('council-task','cancel',role,'Cancel assignment',esc)+'</div>';}return '<details class="rule"><summary>Assign council task</summary>'+Object.entries(defs).map(([id,d])=>{const field='task-'+role+'-'+id,targets=councilTaskTargets(g,r,role,id),label=target=>d.target==='foreign'?g.factions[target]?.name:d.target==='realm'?g.factions[r].name:d.target==='army'?place(g.armies[target].province)+' · '+(g.armies[target].infantry+g.armies[target].archers+g.armies[target].cavalry)+' troops':place(target);return '<div class="rule"><b>'+esc(d.name)+'</b><p class="smallnote">'+d.cost+' gold · '+d.months+' months at skill 3</p>'+(targets.length?'<select class="select" id="'+field+'">'+targets.map(x=>'<option value="'+esc(x)+'">'+esc(label(x)||x)+'</option>').join('')+'</select>'+contextualButton('council-task',id,role,'Begin assignment',esc,'',field):'<p class="smallnote">No eligible target.</p>')+'</div>';}).join('')+'</details>';}

export function renderCampaignSearch(g,world,esc,query=''){
 const rows=campaignSearch(g,world,query);
 const pageArt={realm:'crown',decrees:'legitimacy',economy:'gold',trade:'trade',characters:'chancellor',dynasty:'prestige',council:'steward',vassals:'crown',political:'spymaster',titles:'build',diplomacy:'diplomacy',military:'war',naval:'truce',stories:'chronicle',identity:'tech',heritage:'prestige',strategy:'marshal',society:'stability',legacy:'prestige',chronicle:'chronicle',court:'chancellor'};
 const districts=new Map((world?.provinces||[]).map(province=>[province.id,province]));
 return section('CAMPAIGN FINDER')+`<input id="campaign-query" class="select" type="search"
  aria-label="Search characters, provinces, realms and management pages"
  placeholder="Search the campaign" value="${esc(query)}"><div class="finder-results">
 ${rows.length?rows.map(row=>{
  const target=row.kind==='page'?'data-priority-tab':row.kind==='province'?'data-province-link':'data-character';
  let art;
  if(row.kind==='character')art=portrait(g.politics.people[row.id],esc);
  else if(row.kind==='province')art=assetImage(provinceArt(districts.get(row.id),g.provinces[row.id]?.owner),'finder-landscape');
  else art=assetImage('assets/ui-v2/icons/painted-'+(pageArt[row.id]||'chronicle')+'.png','finder-icon');
  return `<button type="button" class="finder-row" ${target}="${esc(row.id)}">${art}<span><b>${esc(row.label)}</b><small>${esc(row.detail)}</small></span></button>`;
 }).join(''):'<p class="paragraph">No matching results.</p>'}</div>`;
}


export function renderRegency(g,esc){const r=g.player,x=regencyView(g,r);if(!x)return '';const p=g.politics.people,head=p[x.sovereign],opts=regentCandidates(g,r).filter(c=>c.id!==x.regent),wait=Math.max(0,x.lastAction+6-g.turn);return section('REGENCY AND AUTHORITY')+'<div class="rule"><h3>'+characterLink(p[x.regent],esc)+'</h3><p class="paragraph">'+(head.age<18?'Minority regency':'Entrenched regency')+' · Influence '+x.influence+'/100</p><p class="smallnote">'+(x.influence>=65?'The regent can block wars and reforms, depending on loyalty and personality.':'The crown retains effective control of major decisions.')+'</p>'+(wait?'<p class="smallnote">Negotiations available in '+wait+' months.</p>':contextualButton('politics','regency-concession',x.regent,'Negotiate concession (100g)',esc)+(head.age>=18?contextualButton('politics','regency-assert',x.regent,'Assert authority (20 prestige)',esc):'')+(opts.length&&x.influence<65?'<select class="select" id="regent-candidate">'+opts.map(c=>'<option value="'+esc(c.id)+'">'+esc(p[c.id].name)+'</option>').join('')+'</select>'+contextualButton('politics','regency-replace','', 'Replace regent (120g)',esc,'','regent-candidate'):''))+'</div>';}

export function renderCharacterDossier(g,world,id,esc){
 const d=explainCharacter(g,id,world);
 if(!d)return '';
 const link=pid=>characterLink(g.politics.people[pid],esc);
 const place=pid=>provinceLink(pid,world,esc);
 const arc=d.wants.careerArc;
 const arcStepNames=['Wealth','Marriage','Allies','Office','Broker','Legacy'];
 const arcBar=arc?`<div class="dossier-arc">
  <div class="dossier-arc-head">
   <span><b>Lifetime Arc:</b> ${esc(arc.stageLabel)}</span>
   <span class="dossier-stamp tone-${arc.path==='opposition'?'neg':arc.path==='insider'?'pos':'neutral'}">${esc(arc.path==='opposition'?'Opposition Broker':arc.path==='insider'?'Crown Insider':'Rising')}</span>
  </div>
  <div class="dossier-arc-steps" aria-label="Career arc progress">${arcStepNames.map((lbl,idx)=>`<span class="${idx<arc.stageIndex?'done':idx===arc.stageIndex?'active':''}">${esc(lbl)}</span>`).join('')}</div>
  <p class="smallnote"><b>Next step:</b> ${esc(arc.nextStep)}</p>
  ${arc.milestones.length?`<p class="smallnote"><b>Recent milestone:</b> ${esc(arc.milestones[0])}</p>`:''}
 </div>`:'';

 const stanceBlock=d.rulerStance.isRuler
  ?`<p class="smallnote">Reigning sovereign of ${esc(d.identity.realmName)}.</p>`
  :`<div class="dossier-stance-head">
    <span class="dossier-score tone-${d.rulerStance.tone}">${d.rulerStance.total>=0?'+':''}${d.rulerStance.total} · ${esc(d.rulerStance.label)}</span>
    <span class="smallnote">Ruler’s view: ${d.rulerStance.reverseTotal>=0?'+':''}${d.rulerStance.reverseTotal}</span>
   </div>
   <div class="dossier-factor-list">${d.rulerStance.factors.length
    ?d.rulerStance.factors.map(f=>`<div class="dossier-factor-row"><span>${esc(f.label)}</span><b class="${f.delta>=0?'up':'down'}">${f.delta>=0?'+':''}${f.delta}</b></div>`).join('')
    :'<p class="smallnote">No strong grievances or favors toward the ruler yet.</p>'}</div>`;

 const supportersHtml=d.supporters.members.length
  ?`<div class="dossier-list">${d.supporters.members.map(m=>`<div class="dossier-list-row"><span>${link(m.id)}</span><small>${esc(m.relation+(m.detail?' · '+m.detail:''))}</small></div>`).join('')}</div>`
  :`<p class="smallnote">No formal backers, compacts, or allied houses recorded yet.</p>`;

 const possessionsHtml=`<div class="dossier-kv">
   <div><span>Personal gold</span><b>${fmt(d.possessions.personalGold)}g</b></div>
   <div><span>Estate coffers</span><b>${fmt(d.possessions.estateGold)}g</b></div>
   <div><span>Retainers</span><b>${fmt(d.possessions.totalRetinue)}</b></div>
   <div><span>Realm clout</span><b>${d.possessions.estatePowerShare}%</b></div>
  </div>
  ${d.possessions.holdings.length?`<div class="dossier-sublist">${d.possessions.holdings.slice(0,4).map(h=>`<div class="dossier-list-row"><span>${place(h.id)}</span><small>${h.loyalty}% loyalty · Tax ${h.tax}/2 · Aut ${h.autonomy}/2</small></div>`).join('')}</div>`:'<p class="smallnote">Holds no direct provincial estates.</p>'}
  ${d.possessions.contracts?.length?`<p class="smallnote"><b>Feudal Contracts:</b> ${esc(d.possessions.contracts.join(' · '))}</p>`:''}
  ${d.society?`<p class="smallnote"><b>Secret Order:</b> ${esc(d.society.name)} — ${esc(d.society.rankName)} (Rank ${d.society.rank}/4)</p>`:''}
  ${d.possessions.councilRoles.length||d.possessions.courtOffices.length?`<p class="smallnote"><b>Offices:</b> ${esc([...d.possessions.councilRoles,...d.possessions.courtOffices].join(', '))}</p>`:''}
  ${d.capitalDistricts?.length?`<p class="smallnote"><b>Capital Stewardship:</b> ${d.capitalDistricts.map(cd=>esc(`${cd.label} (Lv ${cd.level}${cd.hasUncompLoss?`, −${cd.wealthLost}g siege loss`:''})`)).join(', ')}</p>`:''}
  ${d.creditorRole?`<p class="smallnote"><b>Crown Financier:</b> ${fmt(d.creditorRole.owedDebt)}g crown debt · ${esc(d.creditorRole.freezeReason)}</p>`:''}
  ${d.possessions.armies.length?`<p class="smallnote"><b>Commands:</b> ${d.possessions.armies.map(a=>`${fmt(a.troops)} troops at ${esc(a.provinceName)} (Devotion ${a.devotion}/100 · ${esc(a.loyaltyRisk)})`).join('; ')}</p>`:''}
  ${d.possessions.claims.length?`<p class="smallnote"><b>Claims:</b> ${d.possessions.claims.map(c=>`${esc(c.titleId)} (${esc(c.strength)})`).join(', ')}</p>`:''}`;

 const bondsHtml=d.bonds?.length
  ?`<div class="dossier-sublist">${d.bonds.map(b=>`<div class="dossier-list-row"><span>${link(b.otherId)} <span class="dossier-stamp tone-${b.kind==='sworn_ally'?'pos':'neg'}">${esc(b.label)}</span></span><small>${esc(b.reason||'Since '+b.year)}</small></div>`).join('')}</div>`
  :'';

 const fearsHtml=`<div class="dossier-list">${d.fears.map(f=>`<div class="dossier-threat"><b>${esc(f.label)}</b><small>${esc(f.detail)}</small></div>`).join('')}</div>`;

 const plansHtml=d.currentPlans.items.length
  ?`<div class="dossier-list">${d.currentPlans.items.map(it=>`<div class="dossier-plan"><b>${esc(it.label)}</b><small>${esc(it.detail)}</small></div>`).join('')}</div>`
  :`<p class="smallnote">No active court petition, scheme, or faction recorded.</p>`;

 const forecastsHtml=d.decisionForecasts.length
  ?`<div class="dossier-forecast-list">${d.decisionForecasts.map(fc=>`<div class="dossier-forecast tone-${fc.tone}"><b>${esc(fc.decision)}</b><small>${esc(fc.outcome)}</small></div>`).join('')}</div>`
  :`<p class="smallnote">Forecasts appear for vassals, councillors, and rivals.</p>`;

 const hookBar=(()=>{
  if(d.identity.isRuler||d.identity.realm!==g.player||!d.identity.alive)return '';
  const hs=d.hookStatus;
  if(hs?.strength>0){
   const ransom=65*hs.strength;
   return `<div class="p1-hook-bar">
    <div class="p1-hook-bar-head"><b>${esc(hs.tier==='strong'?'Strong':'Weak')} Crown Hook Held (${hs.monthsLeft}m)</b><small>${esc(hs.secretName)}</small></div>
    <div class="p1-hook-actions">
     <button class="rowbtn" data-action="intrigue" data-type="hook-vote" data-id="${esc(id)}">Force Vote (2y)</button>
     ${hs.hasPendingPetition?`<button class="rowbtn" data-action="intrigue" data-type="hook-petition" data-id="${esc(id)}">Withdraw Petition</button>`:''}
     <button class="rowbtn" data-action="intrigue" data-type="hook-ransom" data-id="${esc(id)}">Extort ${ransom}g</button>
     ${hs.tier==='strong'?`<button class="rowbtn" data-action="intrigue" data-type="hook-no-rebel" data-id="${esc(id)}">Block Rebellion (5y)</button>`:''}
    </div>
   </div>`;
  }
  if(hs?.knownSecret){
   return `<div class="p1-hook-bar">
    <div class="p1-hook-bar-head"><b>Known Secret: ${esc(hs.knownSecret.name)}</b><small>Unexploited court leverage</small></div>
    <div class="p1-hook-actions">
     <button class="rowbtn" data-action="intrigue" data-type="blackmail" data-id="${esc(hs.knownSecret.id)}">Blackmail for Hook</button>
     <button class="rowbtn" data-action="intrigue" data-type="expose" data-id="${esc(hs.knownSecret.id)}">Expose Secret</button>
    </div>
   </div>`;
  }
  return '';
 })();

 const headerStamps=[...d.identity.tags.slice(0,3),d.identity.feudalTier,d.society?d.society.rankName:null].filter(Boolean);

 return `<section class="character-dossier" aria-label="Character motives and forecast">
  <div class="dossier-header">
   <div>
    <div class="dossier-eyebrow">CHARACTER DOSSIER · MOTIVES &amp; FORECAST</div>
    <h3>${esc(d.identity.archetype)}</h3>
    <p class="smallnote">${esc(d.identity.summary)}</p>
   </div>
   <div class="dossier-stamps">${headerStamps.map(t=>`<span class="dossier-stamp">${esc(t)}</span>`).join('')}</div>
  </div>
  ${hookBar}
  <div class="dossier-grid">
   <article class="dossier-card">
    <h4>What They Want</h4>
    <p class="dossier-lead"><b>${esc(d.wants.primaryLabel)}</b>${d.wants.secondaryLabel?' <span class="muted">· Secondary: '+esc(d.wants.secondaryLabel)+'</span>':''}</p>
    ${d.wants.reasons.length?`<p class="smallnote">${esc(d.wants.reasons.slice(0,3).join(' · '))}</p>`:''}
    ${d.wants.inheritedStanding?`<p class="smallnote"><b>Inherited standing:</b> +${d.wants.inheritedStanding.inheritedInfluence} influence from ${esc(d.wants.inheritedStanding.fromName)}.</p>`:''}
    ${arcBar}
   </article>
   <article class="dossier-card">
    <h4>Why They ${d.rulerStance.total>=0?'Support':'Oppose'} the Ruler</h4>
    ${stanceBlock}
   </article>
   <article class="dossier-card">
    <h4>Who Supports Them (${d.supporters.count})</h4>
    ${supportersHtml}
    ${bondsHtml?`<div class="smallnote" style="margin-top:4px"><b>Blood Bonds &amp; Sworn Oaths</b></div>${bondsHtml}`:''}
   </article>
   <article class="dossier-card">
    <h4>What They Own</h4>
    ${possessionsHtml}
   </article>
   <article class="dossier-card">
    <h4>What They Fear</h4>
    ${fearsHtml}
   </article>
   <article class="dossier-card">
    <h4>What They Are Planning</h4>
    ${plansHtml}
   </article>
  </div>
  <article class="dossier-card dossier-card-wide">
   <h4>How They Might Respond to Your Decisions</h4>
   ${forecastsHtml}
  </article>
 </section>`;
}

export function renderPersonalLife(g,p,esc){const x=characterLifeView(g,p.id);if(!x)return '';const link=id=>characterLink(g.politics.people[id],esc),goal=x.goal;let h='<details class="rule" open><summary>Personal life and ambitions</summary><div class="statlist"><label>Health</label><strong>'+esc(x.health.condition)+' · '+x.health.severity+'/100</strong><label>Stress</label><strong>'+x.stress+'/100</strong><label>Agenda</label><strong>'+esc(x.agenda||'Not established')+'</strong>'+(x.profile?'<label>Archetype</label><strong>'+esc(x.profile.archetype||x.profile.primaryLabel)+'</strong>':'')+(x.careerArc?'<label>Career arc</label><strong>'+esc(String(x.careerArc.stage||'').replace(/_/g,' '))+(x.careerArc.path?' ('+esc(x.careerArc.path)+')':'')+'</strong>':'')+'<label>Standing</label><strong>'+Math.round(x.prestige)+' prestige · '+Math.round(x.influence)+' influence · '+Math.round(x.wealth)+'g</strong></div>';if(x.profile?.reasons?.length)h+='<p class="smallnote"><b>Motivation:</b> '+x.profile.reasons.slice(0,3).map(esc).join(' · ')+'</p>';if(x.inheritedStanding?.fromName)h+='<p class="smallnote"><b>Inherited standing:</b> from '+esc(x.inheritedStanding.fromName)+'</p>';if(x.careerArc?.milestones?.length)h+='<h3>Life milestones</h3>'+x.careerArc.milestones.slice(0,5).map(m=>'<p class="smallnote">• '+esc(m)+'</p>').join('');if(goal)h+='<p class="paragraph">'+esc(goal.kind)+' · '+esc(goal.status)+' · Progress '+Math.floor(goal.progress)+(goal.target?' · '+link(goal.target):'')+'</p>';if(p.age<18)h+='<p>Guardian: '+link(x.guardian)+' · '+esc(x.educationFocus||'General education')+' · '+x.education+'/8</p>';if(humanControlsCharacter(g,p.id)&&p.alive&&p.age>=18){const button=(action,target,label)=>'<button class="rowbtn" data-action="player-life" data-id="'+esc(p.id)+'" data-type="'+action+'" data-extra="'+esc(target)+'">'+esc(label)+'</button>';h+='<h3>Your personal goals</h3>';const chosen=x.chosenGoal;if(chosen)h+='<p>'+esc(chosen.label)+' · '+esc(chosen.status)+' · '+chosen.progress+'/'+chosen.required+(chosen.target?' · '+link(chosen.target):'')+(chosen.skill?' · '+esc(chosen.skill):'')+'</p>';if(chosen?.status==='active')h+=button('abandon','','Abandon goal');else h+=Object.entries(PERSONAL_GOALS).filter(([key])=>!x.completed['player:'+key]).map(([key,label])=>button('goal',key,label)).join('');h+='<h3>Personal actions</h3>'+button('rest','','Rest (30 personal gold)')+Object.entries(p.skills||{}).filter(([k,v])=>v<5).map(([k])=>button('train',k,'Train '+k+' (60 personal gold)')).join('');if(chosen?.status==='active'&&chosen.kind==='friend'&&chosen.target)h+=button('befriend',chosen.target,'Cultivate friendship (35 personal gold)');}h+='<h3>Personal decisions</h3>';for(const d of personalDilemmas(g,p.id)){h+='<div class="rule"><b>'+esc(d.kind)+'</b><p>'+link(d.actor)+' and '+link(d.target)+' · '+(d.deadline-g.turn)+' months remaining</p>'+['mediate','support','decline'].map((c,i)=>'<button class="rowbtn" data-action="personal-life" data-id="'+esc(d.id)+'" data-type="'+c+'">'+['Mediate (40 personal gold)','Support petitioner (60 personal gold)','Decline'][i]+'</button>').join('')+'</div>';}const ties=[['Friends',x.friends],['Rivals',x.rivals],['Lovers',x.lovers]].filter(([,arr])=>arr?.length);if(ties.length)h+='<h3>Notable ties</h3>'+ties.map(([lbl,arr])=>'<p class="smallnote"><b>'+lbl+':</b> '+arr.slice(0,5).map(link).join(', ')+'</p>').join('');if(x.grievances?.length)h+='<h3>Active grievances</h3>'+x.grievances.slice(0,5).map(gr=>'<p class="smallnote">'+link(gr.against)+' · '+esc(gr.reason)+' (severity '+Math.round(gr.severity||0)+(gr.permanent?', permanent':'')+')</p>').join('');if(x.petitionMemory?.length)h+='<h3>Petition memory</h3>'+x.petitionMemory.slice(0,4).map(pm=>'<p class="smallnote">'+esc(pm.detail||(pm.kind+' petition '+pm.choice))+' ('+(pm.delta>=0?'+':'')+pm.delta+')</p>').join('');h+='<h3>Relationships</h3>'+ (x.relations.length?x.relations.map(r=>'<p>'+link(r.other)+' · '+'Opinion of this contact '+r.opinion+' · Contact’s opinion '+r.reverseOpinion+' · Trust '+r.trust+' · Grievance '+r.grievance+'</p>').join(''):'<p class="smallnote">No recorded relationships.</p>')+'<h3>Personal memories</h3>'+ (x.memories.length?x.memories.slice(0,12).map(m=>'<p class="smallnote">'+esc(m.text)+'</p>').join(''):'<p class="smallnote">No recorded personal events.</p>')+'</details>';return h;}
