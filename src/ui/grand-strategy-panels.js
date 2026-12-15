/**
 * Reign 1450 — Deep Grand Strategy UI Panels
 * Renders:
 * 1. Causal Economy: 8 Strategic Goods Market, Supply/Demand, Shortages, Fiscal Stress & Crisis Levers with Live Forecasts
 * 2. Causal Politics: 5 Political Power Blocs, Influence Balance, Approval, Rebellion Risk, Typed Grievances & Concessions
 * 3. Multi-Clause Treaty & Peace Conference Builder with Live War Score, Credibility & AI Acceptance Breakdown
 * 4. Shared Consequence Forecast Cards (War & Policy Decrees)
 * 5. Post-Battle Multi-Factor Causal Report & Tactical Staff Wargame
 */
import { causalEconomyView, capitalCausalProfile } from '../causal-economy.js';
import { causalPoliticsView } from '../causal-politics.js';
import { TREATY_CLAUSES, realmCredibility, eligibleCessionProvinces, evaluateTreatyProposal } from '../treaty-negotiation.js';
import { forecastActionConsequences } from '../ai-planner.js';
import { successionPipelineView } from '../succession-pipeline.js';
import { causalChronicleView } from '../causal-chronicle.js';

const fmt = n => new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(Number.isFinite(n) ? n : 0);
const signed = n => `${n > 0 ? '+' : ''}${fmt(n)}`;

export function renderCausalEconomyPanel(g, esc) {
  const view = causalEconomyView(g, g.player);
  if (!view) return '<p class="smallnote">Causal market records initializing…</p>';

  const stressTone = view.fiscalStress >= 50 ? 'gs-danger' : view.fiscalStress >= 25 ? 'gs-warn' : 'gs-good';
  const rowsHtml = view.goodsRows.map(row => {
    const net = row.supply - row.demand;
    const shortPct = Math.round(row.shortage * 100);
    const priceDiff = Math.round(((row.price / row.basePrice) - 1) * 100);
    return `<tr>
      <td><b>${esc(row.icon)} ${esc(row.name)}</b></td>
      <td>${fmt(row.stock)}</td>
      <td class="${net >= 0 ? 'gs-up' : 'gs-down'}">${signed(net)}/m</td>
      <td>${fmt(row.price)}g <small class="${priceDiff > 10 ? 'gs-down' : priceDiff < -5 ? 'gs-up' : ''}">(${priceDiff >= 0 ? '+' : ''}${priceDiff}%)</small></td>
      <td>${shortPct > 0 ? `<span class="gs-badge gs-danger">−${shortPct}%</span>` : '<span class="gs-badge gs-good">Met</span>'}</td>
    </tr>`;
  }).join('');

  const cred = view.creditor;
  const fiscalActions = [
    { id: 'merchant_loan', label: cred?.creditFrozen ? 'Merchant Loan (Frozen by Financier)' : 'Merchant Syndicate Loan (+220g)', disabled: view.debtWorkout || view.debt >= 1200 || Boolean(cred?.creditFrozen) },
    { id: 'emergency_tax', label: 'Emergency Hearth Tax (+160g)', disabled: false },
    { id: 'debase_coin', label: 'Debase Royal Coinage (+180g)', disabled: view.inflation >= 0.65 },
    { id: 'grant_noble_privilege', label: 'Grant Noble Tax Charter (+200g)', disabled: view.charters.includes('noble_tax_exemption') },
    { id: 'repay_debt', label: `Retire Guild Debt (${fmt(view.debt)}g owed)`, disabled: view.debt <= 0 || (g.factions[g.player]?.treasury || 0) < 40 }
  ];

  const leversHtml = fiscalActions.map(act => {
    const fc = forecastActionConsequences(g, null, g.player, { type: 'fiscal_action', fiscalType: act.id });
    const summary = act.id === 'repay_debt'
      ? 'Retires up to 240g of merchant guild debt, lowering monthly interest and easing fiscal stress.'
      : fc.rationale;
    return `<div class="gs-lever">
      <button type="button" class="rowbtn" data-action="causal-fiscal" data-type="${esc(act.id)}"${act.disabled ? ' disabled' : ''}>${esc(act.label)}</button>
      <p class="smallnote">${esc(summary)}</p>
    </div>`;
  }).join('');

  const creditorTone = cred?.creditFrozen ? 'gs-danger' : cred?.patronOpinion < 0 ? 'gs-warn' : 'gs-good';
  const creditorCard = cred ? `<section class="rule p2-creditor-card" data-testid="personal-creditor-card">
    <div class="gs-header">
      <div>
        <b>Personal Creditor &amp; Market Financier</b>
        <p class="smallnote"><b>${esc(cred.creditorName)}</b> (${esc(cred.creditorHouse)}) · Personal Coffers ${fmt(cred.creditorWealth)}g · Opinion <b>${signed(cred.patronOpinion)}</b></p>
      </div>
      <span class="gs-badge ${creditorTone}">${esc(cred.freezeReason)}</span>
    </div>
    <p class="smallnote">Demand: <b>${esc(cred.politicalDemand)}</b>${cred.inSuccessionWindow ? ' · <b>Succession window active</b> (untested heir triggers freeze if opinion &lt; +5)' : ''}${cred.claimantFundingRisk ? ' · <span class="gs-down"><b>Warning: Hostile financier funding rival claimants!</b></span>' : ''}</p>
    <div class="gs-btn-row">
      <button type="button" class="rowbtn" data-action="causal-fiscal" data-type="appease_creditor">Appease Financier (45g / 5p)</button>
      <button type="button" class="rowbtn" data-action="causal-fiscal" data-type="seize_creditor_assets"${cred.seizureFreeze ? ' disabled' : ''}>Seize Creditor Assets (+260g, +12 Tyranny)</button>
    </div>
  </section>` : '';

  return `<section class="gs-panel" data-testid="causal-economy-panel">
    <div class="gs-header">
      <div>
        <h3>Strategic Goods Market &amp; Fiscal State</h3>
        <p class="smallnote">8 commodities couple harvests, iron, warhorses, and arms directly to treasury, construction, and battle readiness.</p>
      </div>
      <span class="gs-badge ${stressTone}">Fiscal Stress ${view.fiscalStress}/100</span>
    </div>
    <div class="gs-kpi-grid">
      <div class="gs-kpi"><small>Inflation</small><strong>${Math.round(view.inflation * 100)}%</strong></div>
      <div class="gs-kpi"><small>Guild Debt</small><strong>${fmt(view.debt)}g</strong>${view.debtWorkout ? '<small>Restructured. New guild loans and interest paused.</small>' : ''}</div>
      <div class="gs-kpi"><small>Workforce</small><strong>${Math.round(view.workforceRatio * 100)}%</strong></div>
      <div class="gs-kpi"><small>Army Equip</small><strong>${Math.round(view.equipmentRatio * 100)}%</strong></div>
    </div>
    ${renderCapitalCausalStrip(g, esc)}
    ${creditorCard}
    ${view.charters.length ? `<p class="smallnote"><b>Active Fiscal Charters:</b> ${view.charters.map(c => esc(c.replaceAll('_', ' '))).join(', ')}</p>` : ''}
    <div class="royal-table-scroll">
      <table class="royal-ledger gs-goods-table">
        <thead><tr><th>Commodity</th><th>Stock</th><th>Net</th><th>Price</th><th>Status</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    <h4 class="gs-subhead">Fiscal Crisis Levers (Live Consequence Forecast)</h4>
    <div class="gs-levers">${leversHtml}</div>
  </section>`;
}

export function renderCapitalCausalStrip(g, esc) {
  const cap = capitalCausalProfile(g, g.player);
  if (!cap) return '';
  const statusLabel = cap.occupied ? 'Capital Occupied (−75% Commerce)' : cap.blockaded ? 'Port Blockaded (−45% Trade)' : 'Capital Supply Open';
  const statusTone = cap.occupied ? 'gs-danger' : cap.blockaded ? 'gs-warn' : 'gs-good';
  return `<div class="rule gs-forecast-card" data-testid="capital-causal-strip">
    <div class="gs-header">
      <b>Living Capital Causal Link · Tier ${cap.level}</b>
      <span class="gs-badge ${statusTone}">${esc(statusLabel)}</span>
    </div>
    <p class="smallnote">Import Boost <b>+${Math.round(cap.importCapacity * 100)}%</b> · Famine Resilience <b>${Math.round(cap.famineResilience * 100)}%</b> · Commerce Power <b>${fmt(cap.commerce)}</b> · Martial Infra <b>${fmt(cap.martial)}</b> · Palace Upkeep <b>${fmt(cap.palaceUpkeep)}g/m</b></p>
  </div>`;
}

export function renderPowerBlocsPanel(g, esc) {
  const view = causalPoliticsView(g, g.player);
  if (!view) return '';

  const riskTone = view.rebellionRisk >= 45 ? 'gs-danger' : view.rebellionRisk >= 22 ? 'gs-warn' : 'gs-good';
  const blocsHtml = view.blocs.map(b => {
    const appTone = b.approval >= 10 ? 'gs-up' : b.approval <= -10 ? 'gs-down' : '';
    const isDom = b.id === view.dominantBloc;
    return `<article class="gs-bloc-card${isDom ? ' is-dominant' : ''}">
      <div class="gs-bloc-head">
        <strong>${esc(b.icon)} ${esc(b.name)}${isDom ? ' <em>(Dominant)</em>' : ''}</strong>
        <span>Influence <b>${fmt(b.influence)}%</b> · Approval <b class="${appTone}">${signed(b.approval)}</b></span>
      </div>
      <div class="gs-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(b.influence))}%"></i></div>
      <p class="smallnote">${esc(b.focus)}</p>
      <div class="gs-btn-row">
        <button type="button" class="rowbtn" data-action="power-bloc" data-type="patronize" data-id="${esc(b.id)}">Patronize (110g)</button>
        <button type="button" class="rowbtn" data-action="power-bloc" data-type="concede_charter" data-id="${esc(b.id)}">Concede Charter</button>
        <button type="button" class="rowbtn" data-action="power-bloc" data-type="curb_influence" data-id="${esc(b.id)}">Curb (−10p)</button>
      </div>
    </article>`;
  }).join('');

  const grievancesHtml = view.grievances.length
    ? `<ul class="gs-grievance-list">${view.grievances.slice(0, 6).map(gr =>
        `<li><b>${esc(gr.personName)}</b> (${esc(gr.type.replaceAll('_', ' '))}, ${gr.weight}): ${esc(gr.summary)} · ${Math.max(0, gr.expiresTurn - (g.turn || 0))} mo left</li>`
      ).join('')}</ul>`
    : '<p class="smallnote">No active court grievances against the crown.</p>';

  return `<section class="gs-panel" data-testid="power-blocs-panel">
    <div class="gs-header">
      <div>
        <h3>Political Power Blocs &amp; Estate Balance</h3>
        <p class="smallnote">Taxation, levies, debt, and warfare reshape estate influence and realm-wide tax (${Math.round((view.taxMod - 1) * 100)}%) &amp; trade (${Math.round((view.tradeMod - 1) * 100)}%) efficiency.</p>
      </div>
      <span class="gs-badge ${riskTone}">Rebellion Risk ${view.rebellionRisk}%</span>
    </div>
    <div class="gs-blocs-grid">${blocsHtml}</div>
    <h4 class="gs-subhead">Active Court Grievances (${view.grievances.length})</h4>
    ${grievancesHtml}
  </section>`;
}

export function renderWarForecastCard(g, world, targetRealm, esc) {
  const fc = forecastActionConsequences(g, world, g.player, { type: 'declare_war', target: targetRealm });
  if (!fc) return '';
  const tone = fc.ok ? 'gs-good' : 'gs-danger';
  return `<div class="rule gs-forecast-card" data-testid="war-forecast-card">
    <div class="gs-header">
      <b>Shared Consequence Forecast (Economy · Blocs · Dynasty · Arms)</b>
      <span class="gs-badge ${tone}">${fc.ok ? 'Viable' : 'Hazardous'} (${signed(fc.score)})</span>
    </div>
    <p class="smallnote">${esc(fc.rationale)}</p>
    ${fc.benefits.length ? `<ul class="gs-fc-list gs-up">${fc.benefits.map(b => `<li>+ ${esc(b)}</li>`).join('')}</ul>` : ''}
    ${fc.risks.length ? `<ul class="gs-fc-list gs-down">${fc.risks.map(r => `<li>− ${esc(r)}</li>`).join('')}</ul>` : ''}
    ${fc.warnings.length ? `<ul class="gs-fc-list gs-warn-text">${fc.warnings.map(w => `<li>! ${esc(w)}</li>`).join('')}</ul>` : ''}
  </div>`;
}

export function renderPolicyForecastNote(g, world, key, value, esc) {
  const fc = forecastActionConsequences(g, world, g.player, { type: 'set_policy', key, value });
  return `<div class="smallnote gs-policy-fc"><b>Forecast:</b> ${esc(fc.rationale)}</div>`;
}

export function renderTreatyConferencePanel(g, world, targetRealm, esc, draft = {}) {
  const target = g.factions?.[targetRealm];
  if (!target) return '';
  const cred = realmCredibility(g, g.player);
  const targetCred = realmCredibility(g, targetRealm);
  const activeWar = Object.values(g.conflict?.wars || {}).find(w => w.status === 'active' && [w.attacker, w.defender].includes(g.player) && [w.attacker, w.defender].includes(targetRealm));

  const selectedTypes = new Set(draft.types || []);
  const selectedProvince = draft.provinceId || '';
  const cessions = eligibleCessionProvinces(g, world, g.player, targetRealm, activeWar?.id);

  const clauses = [];
  if (selectedTypes.has('cede_province') && selectedProvince) {
    clauses.push({ type: 'cede_province', provinceId: selectedProvince });
  }
  for (const key of Object.keys(TREATY_CLAUSES)) {
    if (key === 'cede_province') continue;
    if (selectedTypes.has(key)) clauses.push({ type: key });
  }

  const evalRes = evaluateTreatyProposal(g, world, {
    proposer: g.player,
    target: targetRealm,
    warId: activeWar?.id || null,
    clauses
  });

  const clauseControls = Object.entries(TREATY_CLAUSES).map(([key, def]) => {
    if (key === 'cede_province') {
      if (!cessions.length) return '';
      const checked = selectedTypes.has('cede_province');
      return `<div class="gs-clause-row">
        <button type="button" class="rowbtn${checked ? ' is-selected' : ''}" data-action="treaty-clause-toggle" data-type="cede_province" data-id="${esc(selectedProvince || cessions[0].id)}" aria-pressed="${checked}">${checked ? '✓ ' : '+ '}${esc(def.name)}</button>
        <select class="select" id="treaty-cession-province" aria-label="Province to demand in treaty">
          ${cessions.slice(0, 12).map(p => `<option value="${esc(p.id)}"${(selectedProvince || cessions[0].id) === p.id ? ' selected' : ''}>${esc(p.name)} (${p.cost} WS${p.occupied ? ' · Occupied' : ''})</option>`).join('')}
        </select>
      </div>`;
    }
    const checked = selectedTypes.has(key);
    return `<button type="button" class="rowbtn${checked ? ' is-selected' : ''}" data-action="treaty-clause-toggle" data-type="${esc(key)}" aria-pressed="${checked}">${checked ? '✓ ' : '+ '}${esc(def.name)} (${def.baseCost >= 0 ? def.baseCost : def.baseCost} WS)</button>`;
  }).join('');

  const breakdownHtml = evalRes.breakdown.map(b =>
    `<li><span>${esc(b.label)}</span><b class="${b.value >= 0 ? 'gs-up' : 'gs-down'}">${signed(b.value)}</b></li>`
  ).join('');

  const activeReps = (g.treaties?.reparations || []).filter(r => r.payee === g.player || r.payer === g.player);

  return `<section class="gs-panel" data-testid="treaty-conference-panel">
    <div class="gs-header">
      <div>
        <h3>Multi-Clause Treaty &amp; Peace Conference</h3>
        <p class="smallnote">${activeWar ? `Active War Conference with ${esc(target.name)}` : `Grand Treaty Negotiations with ${esc(target.name)}`}</p>
      </div>
      <span class="gs-badge ${cred >= 60 ? 'gs-good' : 'gs-warn'}">Credibility ${cred}/100</span>
    </div>
    <div class="smallnote">Target Credibility: <b>${targetCred}/100</b> · Treaty Cost: <b>${evalRes.totalCost} WS</b> · Acceptance: <b class="${evalRes.accepted ? 'gs-up' : 'gs-down'}">${signed(evalRes.acceptanceScore)}</b></div>
    <div class="gs-clauses-grid">${clauseControls}</div>
    <ul class="gs-breakdown-list">${breakdownHtml}</ul>
    <p class="smallnote">${esc(evalRes.summary)}</p>
    <button type="button" class="goldbtn" data-action="treaty-execute" data-id="${esc(targetRealm)}"${evalRes.accepted ? '' : ' disabled'}>✦ Propose &amp; Sign Treaty (${evalRes.accepted ? 'Will Accept' : 'Rejected'})</button>
    ${activeReps.length ? `<div class="smallnote" style="margin-top:8px"><b>Active War Reparations:</b> ${activeReps.map(r => `${esc(g.factions[r.payer]?.name || r.payer)} → ${esc(g.factions[r.payee]?.name || r.payee)} (${Math.max(0, r.untilTurn - (g.turn || 0))} mo)`).join(' · ')}</div>` : ''}
  </section>`;
}

export function renderLastBattleReportCard(g, world, esc) {
  const rep = g.lastBattleReport;
  const provName = id => world?.provinces?.find(p => p.id === id)?.name || id;
  const realmName = id => g.factions?.[id]?.name || id;

  if (!rep) {
    return `<section class="gs-panel" data-testid="battle-report-panel">
      <div class="gs-header">
        <div>
          <h3>Campaign ↔ Battle Causal Report</h3>
          <p class="smallnote">Every field battle resolves across force quality, terrain, weather, formation counters, commander traits, supply, and equipment.</p>
        </div>
      </div>
      <button type="button" class="rowbtn" data-action="battle-wargame">⚔ Run Royal Staff Wargame Simulation</button>
    </section>`;
  }

  const rows = (rep.factorBreakdown || []).map(f =>
    `<li><span><b>${esc(f.factor)}</b> <small>${esc(f.detail)}</small></span><b class="${f.delta >= 0 ? 'gs-up' : 'gs-down'}">${signed(f.delta)}</b></li>`
  ).join('');

  return `<section class="gs-panel" data-testid="battle-report-panel">
    <div class="gs-header">
      <div>
        <h3>Last Battle Causal Report · ${esc(provName(rep.provinceId))}</h3>
        <p class="smallnote">${esc(realmName(rep.attackerRealm))} vs ${esc(realmName(rep.defenderRealm))} · Year ${rep.year} · Win Odds ${Math.round((rep.winProbability || 0.5) * 100)}%</p>
      </div>
      <span class="gs-badge ${rep.victory ? 'gs-good' : 'gs-danger'}">${rep.victory ? 'Victory' : 'Defeat'}</span>
    </div>
    <div class="smallnote">Casualties: Attacker <b>${fmt(rep.totalCasualties?.attacker || 0)}</b> · Defender <b>${fmt(rep.totalCasualties?.defender || 0)}</b></div>
    <ul class="gs-breakdown-list">${rows}</ul>
    <button type="button" class="rowbtn" data-action="battle-wargame">⚔ Run Fresh Staff Wargame</button>
  </section>`;
}

export function renderSuccessionBargainPanel(g, esc) {
  const view = successionPipelineView(g, g.player);
  if (!view) return '';
  const active = view.activeBargain;
  const f = g.factions?.[g.player];

  if (!active) {
    const histHtml = view.history.length
      ? `<ul class="gs-grievance-list">${view.history.slice(0, 4).map(h =>
          `<li><b>${h.year}</b> · ${esc(h.heirName)} — ${esc(String(h.outcome || '').replaceAll('_', ' '))}${h.topPretender ? ` (rival: ${esc(h.topPretender)})` : ''}${h.foreignBacker ? ` · backed by ${esc(h.foreignBacker)}` : ''}</li>`
        ).join('')}</ul>`
      : '<p class="smallnote">No contested crown transition currently pending. Heir legitimacy, estate approval, treasury solvency, and rival claims determine accession stability.</p>';

    return `<section class="gs-panel" data-testid="succession-pipeline-panel">
      <div class="gs-header">
        <div>
          <h3>Succession Stability &amp; Coronation Pipeline</h3>
          <p class="smallnote">Crown Legitimacy <b>${fmt(f?.legitimacy ?? 65)}%</b> · Realm Stability <b>${fmt(f?.stability ?? 75)}%</b></p>
        </div>
        <span class="gs-badge ${(f?.legitimacy ?? 65) >= 60 ? 'gs-good' : 'gs-warn'}">${(f?.legitimacy ?? 65) >= 60 ? 'Secure Line' : 'Contested Risk'}</span>
      </div>
      ${histHtml}
    </section>`;
  }

  const tone = active.outcome === 'succession_civil_war' ? 'gs-danger' : 'gs-warn';
  const claimantsHtml = (active.claimants || []).slice(0, 4).map(c =>
    `<li><span><b>${esc(c.name)}</b> <small>(${esc(c.role)}, age ${c.age})</small></span><b>Score ${c.claimScore}</b></li>`
  ).join('');

  const buttonsHtml = view.bargains.map(b => {
    const disabled = b.id === 'military_donative' && (f?.treasury || 0) < 150;
    return `<div class="gs-lever">
      <button type="button" class="rowbtn" data-action="succession-bargain" data-type="${esc(b.id)}"${disabled ? ' disabled' : ''}>${esc(b.name)}</button>
      <p class="smallnote">${esc(b.summary)}</p>
    </div>`;
  }).join('');

  return `<section class="gs-panel" data-testid="succession-pipeline-panel">
    <div class="gs-header">
      <div>
        <h3>Active Coronation Bargain · ${esc(active.heirName)}</h3>
        <p class="smallnote">Law: <b>${esc(active.law)}</b> · Heir Legitimacy <b>${active.heirLegitimacy}%</b> · Military Loyalty <b>${active.militaryLoyalty}%</b>${active.foreignBacker ? ` · Foreign Backer: <b>${esc(active.foreignBacker.realmName)}</b>` : ''}</p>
      </div>
      <span class="gs-badge ${tone}">${esc(active.outcome.replaceAll('_', ' '))}</span>
    </div>
    ${claimantsHtml ? `<h4 class="gs-subhead">Ranked Claimants</h4><ul class="gs-breakdown-list">${claimantsHtml}</ul>` : ''}
    <h4 class="gs-subhead">Choose Coronation Settlement</h4>
    <div class="gs-levers">${buttonsHtml}</div>
  </section>`;
}

export function renderCausalChroniclePanel(g, esc) {
  const view = causalChronicleView(g, g.player);
  const chainsHtml = view.chains.length
    ? view.chains.map(ch => `<article class="rule gs-forecast-card">
        <div class="gs-header">
          <b>Causal Chain · ${ch.startYear}–${ch.lastYear}</b>
          <span class="gs-badge gs-good">${ch.steps.length} linked events</span>
        </div>
        <p class="smallnote">${esc(ch.summary)}</p>
      </article>`).join('')
    : '<p class="smallnote">Linked cause-and-effect chains emerge automatically as fiscal levers, power-bloc charters, treaties, Crossroads shifts, battles, and successions ripple across the realm.</p>';

  const eventsHtml = view.events.length
    ? `<ul class="gs-grievance-list">${view.events.slice(0, 10).map(ev =>
        `<li><b>${ev.year} · ${esc(ev.title)}</b> — ${esc(ev.narrative)}${ev.causeTitle ? ` <em>(triggered by: ${esc(ev.causeTitle)})</em>` : ''}</li>`
      ).join('')}</ul>`
    : '<p class="smallnote">No systemic realm events recorded yet.</p>';

  return `<section class="gs-panel" data-testid="causal-chronicle-panel">
    <div class="gs-header">
      <div>
        <h3>Emergent Causal Chronicle</h3>
        <p class="smallnote">Tracks multi-step historical causality connecting economy, estates, diplomacy, wars, Crossroads eras, and succession.</p>
      </div>
      <span class="gs-badge gs-good">${view.chains.length} chains · ${view.totalLinkedEvents} links</span>
    </div>
    ${chainsHtml}
    <h4 class="gs-subhead">Systemic Causal Ledger</h4>
    ${eventsHtml}
  </section>`;
}
