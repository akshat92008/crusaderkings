/**
 * REIGN 1450 — UI v2 Shared Component Helpers, 3-Level Tooltips,
 * Crown Dispatch Inbox & /ui-gallery Showcase.
 */

export const UI_V2_MANIFEST_PATH = 'assets/ui-v2/manifest.json';

export function eventPresentationTier(evt) {
 const badge = String(evt?.badge || '').toUpperCase();
 const tier = String(evt?.tier || '').toLowerCase();
 if (tier === 'critical' || /CRISIS|SUCCESSION|PARTITION|WAR|MENTAL BREAK|OBITUARY|EMERGENCY/.test(badge)) {
  return 'crisis';
 }
 if (tier === 'major' || /DIPLOMAC|COUNCIL|FACTION|TREATY|SCHISM|HERESY/.test(badge)) {
  return 'political';
 }
 if (/COURT|ROYAL|HEIR|MARRIAGE|REGENCY/.test(badge)) {
  return 'court';
 }
 return 'routine';
}

export function formatTooltipHtml({level = 1, locked = false, text = '', detail = '', rule = '', esc = s => String(s ?? '')}) {
 const hasMore = Boolean(detail || rule);
 const levelNames = {1: 'Instant Summary', 2: 'Causal Breakdown', 3: 'Formula & Rule'};
 let html = `<div class="tip-head"><span>${esc(levelNames[level] || `Level ${level}`)} (${level}/3)${locked ? ' · Locked' : ''}</span><span>${hasMore ? '[T] Expand' : 'Info'}</span></div>`;
 html += `<div class="tip-summary">${esc(text)}</div>`;
 if (level >= 2 && detail) {
  html += `<div class="tip-detail"><strong>Why / Breakdown:</strong> ${esc(detail)}</div>`;
 }
 if (level >= 3 && rule) {
  html += `<div class="tip-rule"><strong>System Rule:</strong> ${esc(rule)}</div>`;
 }
 if (locked) {
  html += `<div class="tip-actions">${hasMore ? `<button type="button" data-tip-action="expand">Level ${(level % 3) + 1}</button>` : ''}<button type="button" data-tip-action="close">Close ×</button></div>`;
 }
 return html;
}

export function renderCrownDispatchDrawerHtml({cards = [], log = [], esc = s => String(s ?? '')}) {
 const groupOf = card => {
  if (card.level === 'urgent') return 'Urgent';
  if (card.level === 'high') return 'Decision';
  return 'Opportunity';
 };
 const groups = {Urgent: [], Decision: [], Opportunity: []};
 for (const c of cards) groups[groupOf(c)].push(c);

 const renderGroup = (title, badgeCls, list) => {
  if (!list.length) return '';
  return `<section class="dispatch-group" style="margin-bottom:14px">
   <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
    <span class="ui-badge ${badgeCls}">${esc(title)} (${list.length})</span>
   </div>
   ${list.map(c => `<div class="ui-surface-walnut" style="padding:10px 12px;border-radius:8px;margin-bottom:8px">
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:4px">
     <strong style="font-size:13px">${esc(c.title)}</strong>
     <small style="color:var(--brass-bright);font-size:10px">${esc(c.category)}</small>
    </div>
    <p style="font-size:12px;color:var(--text-muted);line-height:1.45;margin-bottom:8px">${esc(c.detail)}</p>
    <button type="button" class="ui-btn ui-btn-secondary" data-dispatch-goto="${esc(c.tab)}" style="width:100%;justify-content:space-between">
     <span>${esc(c.cta)}</span><span aria-hidden="true">›</span>
    </button>
   </div>`).join('')}
  </section>`;
 };

 const chronicleHtml = log?.length
  ? `<section class="dispatch-group" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--brass-hairline)">
     <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
      <strong style="font-size:12px;color:var(--brass-bright)">Chronicle</strong>
      <button type="button" class="smallbtn" data-dispatch-goto="chronicle" style="min-height:26px;padding:3px 8px;font-size:11px">Full Chronicle</button>
     </div>
     ${log.slice(0, 4).map(item => `<div style="font-size:11.5px;color:var(--text-muted);padding:4px 0;border-bottom:1px dashed rgba(182,139,69,0.16)">
      <strong style="color:var(--text-main)">${esc(item.date || '')}</strong> · ${esc(item.text || '')}
     </div>`).join('')}
    </section>`
  : '';

 return `<div class="dispatch-drawer-head">
  <h2><img src="assets/ui-v2/buttons/wax-seal.svg" alt="" width="20" height="20"> Crown Dispatch</h2>
  <button type="button" id="close-dispatch-drawer" class="smallbtn" aria-label="Close Crown Dispatch">Close ×</button>
 </div>
 ${renderGroup('Urgent', 'urgent', groups.Urgent)}
 ${renderGroup('Decision', 'decision', groups.Decision)}
 ${renderGroup('Opportunity', 'opportunity', groups.Opportunity)}
 ${!cards.length ? '<p style="font-size:12px;color:var(--text-muted)">No urgent crown dispatches this month.</p>' : ''}
 ${chronicleHtml}`;
}

export function renderUiGallery(container, {onClose} = {}) {
 if (!container) return;
 container.hidden = false;
 container.innerHTML = `<div class="ui-gallery-wrap">
  <header class="ui-gallery-head">
   <div>
    <h1 style="font-size:24px;color:var(--brass-bright)">Reign 1450 · UI v2 Component Gallery</h1>
    <p style="font-size:12px;color:var(--text-muted);margin-top:4px">Royal Cartographer's War Chamber — All 10 visual primitive families &amp; interactive states verified against <code>assets/ui-v2/manifest.json</code></p>
   </div>
   <div style="display:flex;gap:8px;align-items:center">
    <span class="ui-badge decision">10 Rows · Offline Assets</span>
    <button type="button" class="ui-btn ui-btn-secondary" id="ui-gallery-close">Close Gallery ×</button>
   </div>
  </header>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>1. Primary Action</span><small>Default · Hover Preview · Selected · Disabled</small></div>
   <div class="ui-gallery-states">
    <button type="button" class="ui-btn ui-btn-primary">Begin Campaign</button>
    <button type="button" class="ui-btn ui-btn-primary is-selected" style="filter:brightness(1.08);border-color:#FFF0C8">Hover / Focus</button>
    <button type="button" class="ui-btn ui-btn-primary" disabled>Disabled (Insufficient Gold)</button>
   </div>
  </section>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>2. Secondary Action</span><small>Default · Selected · Disabled</small></div>
   <div class="ui-gallery-states">
    <button type="button" class="ui-btn ui-btn-secondary">Inspect Vassals</button>
    <button type="button" class="ui-btn ui-btn-secondary is-selected">Active Layer: Kingdoms</button>
    <button type="button" class="ui-btn ui-btn-secondary" disabled>Locked by Truce</button>
   </div>
  </section>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>3. Destructive Action</span><small>Default · Focus · Disabled</small></div>
   <div class="ui-gallery-states">
    <button type="button" class="ui-btn ui-btn-destructive">Declare War</button>
    <button type="button" class="ui-btn ui-btn-destructive" style="border-color:#EA8B7D">Execute Prisoner</button>
    <button type="button" class="ui-btn ui-btn-destructive" disabled>Protected by Pact</button>
   </div>
  </section>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>4. Domain Nav Icons</span><small>7 SVG Icons · Selected Rail Tile</small></div>
   <div class="ui-gallery-states">
    ${['crown', 'court', 'diplomacy', 'economy', 'military', 'capital', 'chronicle', 'search'].map((k, idx) => `
     <button type="button" class="ui-btn ui-btn-secondary ${idx === 0 ? 'is-selected' : ''}" style="min-width:86px;flex-direction:column;padding:8px">
      <img src="assets/ui-v2/icons/${k === 'search' ? 'search-lens' : 'domain-' + k}.svg" alt="${k}" width="20" height="20">
      <span style="font-size:11px;text-transform:capitalize">${k}</span>
     </button>`).join('')}
   </div>
  </section>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>5. 3-Level Progressive Tooltip</span><small>Instant · Explanatory · Advanced Locked</small></div>
   <div class="ui-gallery-states" style="align-items:flex-start">
    <div class="ui-tooltip" style="position:static;pointer-events:auto;max-width:260px">${formatTooltipHtml({level: 1, text: 'Treasury: 1,240 gold (+42/mo)'})}</div>
    <div class="ui-tooltip locked" style="position:static;max-width:340px">${formatTooltipHtml({level: 3, locked: true, text: 'Treasury: 1,240 gold (+42/mo)', detail: 'Tax +84g · Trade +36g · Military −52g · Admin −26g', rule: 'Deficit below 0g lowers stability by −3/mo and increases claimant faction support.'})}</div>
   </div>
  </section>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>6. Small Panel &amp; Walnut Dispatch Card</span><small>Nine-Slice Divider · Dispatch Severity Badges</small></div>
   <div class="ui-gallery-states" style="align-items:stretch">
    <div class="ui-surface-walnut" style="padding:14px;border-radius:8px;max-width:340px">
     <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <span class="ui-badge urgent">Urgent</span>
      <small style="color:var(--text-muted)">April 1450</small>
     </div>
     <strong style="font-size:14px">Border Garrison Unsupplied</strong>
     <div class="ui-divider"></div>
     <p style="font-size:12px;color:var(--text-muted)">Three regiments along the frontier lack winter grain reserves.</p>
    </div>
    <div class="ui-surface" style="padding:14px;max-width:320px">
     <span class="ui-badge opportunity">Opportunity</span>
     <h3 style="margin-top:8px;font-size:15px">Venetian Silk Accord</h3>
     <p style="font-size:12px;color:var(--text-muted);margin-top:4px">Signing a merchant pact increases monthly trade yield by +18g.</p>
    </div>
   </div>
  </section>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>7. Vellum Event Frame</span><small>Editorial Parchment · Brass Divider · Crimson Wax Seal</small></div>
   <div class="ui-surface-vellum" style="padding:18px;max-width:540px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
     <span class="ui-badge urgent" style="background:var(--wax);color:#FFF4EF">Succession Crisis</span>
     <small style="color:var(--ink-dark-muted);font-weight:700">May 1450</small>
    </div>
    <h3 style="font-size:20px;color:#1D140D">The Marshals Demand a Charter</h3>
    <p style="font-family:var(--font-editorial);font-size:14px;color:#2E2118;margin:8px 0 12px">Generals assembled outside the council hall warn that delayed pay risks mutiny before spring maneuvers.</p>
    <div style="display:flex;align-items:center;justify-content:space-between">
     <span class="ui-badge decision" style="background:rgba(43,33,26,0.14);color:#251B14">Treasury −120 · Army Morale +10</span>
     <img src="assets/ui-v2/buttons/wax-seal.svg" alt="Wax seal" width="28" height="28">
    </div>
   </div>
  </section>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>8. Portrait &amp; Heraldic Crest Frames</span><small>Youth · Prime · Mature · Elder</small></div>
   <div class="ui-gallery-states">
    <div class="ui-heraldry"><span style="font-size:14px;color:var(--brass-bright)">♛</span></div>
    ${['Youth', 'Prime', 'Mature', 'Elder'].map((stage, i) => `
     <div style="display:flex;align-items:center;gap:8px">
      <div class="ui-portrait-frame ${i === 1 ? 'is-selected' : ''}" style="width:44px;height:44px;display:grid;place-items:center;background:#273B3E;font-weight:700;color:var(--brass-bright)">${stage[0]}</div>
      <div><strong style="font-size:12px">${stage}</strong><small style="color:var(--text-muted);font-size:11px">Stage ${i + 1}</small></div>
     </div>`).join('')}
   </div>
  </section>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>9. Resource &amp; Battlefield Badges</span><small>Treasury · Food · Men · Battle Command Plaque</small></div>
   <div class="ui-gallery-states">
    <div class="ui-surface" style="padding:8px 14px;display:flex;gap:16px;align-items:center">
     <span><small style="color:var(--text-muted)">Treasury</small> <strong class="ui-num">1,240 ◈</strong></span>
     <span><small style="color:var(--text-muted)">Food</small> <strong class="ui-num">480 (+12)</strong></span>
     <span><small style="color:var(--text-muted)">Men</small> <strong class="ui-num">3,420</strong></span>
    </div>
    <img src="assets/ui-v2/battle/order-badge.svg" alt="Battle order badge" width="38" height="38">
   </div>
  </section>

  <section class="ui-surface ui-gallery-row">
   <div class="ui-gallery-row-title"><span>10. Army Unit Cards</span><small>Active Selected · Deployed · Reserve · Routed</small></div>
   <div class="ui-gallery-states">
    <div class="unitcard active" style="width:140px;padding:10px;border-radius:8px;border:1px solid var(--brass-bright);background:linear-gradient(175deg,#483B22,#221D12)">
     <b>Royal Pike</b>
     <small style="color:var(--brass-bright);display:block;margin-top:2px">120 · Braced</small>
     <div style="height:4px;background:#263d37;margin-top:6px"><div style="width:92%;height:100%;background:var(--success-bright)"></div></div>
    </div>
    <div class="unitcard" style="width:140px;padding:10px;border-radius:8px;border:1px solid var(--brass-hairline);background:#16282A">
     <b>Horse Archers</b>
     <small style="color:var(--text-muted);display:block;margin-top:2px">80 · Flanking</small>
     <div style="height:4px;background:#263d37;margin-top:6px"><div style="width:78%;height:100%;background:var(--success-bright)"></div></div>
    </div>
    <div class="unitcard reserve" style="width:140px;padding:10px;border-radius:8px;border:1px dashed var(--brass-hairline);background:#142325;opacity:0.8">
     <b>Heavy Lancers</b>
     <small style="color:var(--text-muted);display:block;margin-top:2px">Reserve · Ready</small>
     <div style="height:4px;background:#263d37;margin-top:6px"><div style="width:100%;height:100%;background:var(--brass)"></div></div>
    </div>
   </div>
  </section>
 </div>`;

 container.querySelector('#ui-gallery-close')?.addEventListener('click', () => {
  container.hidden = true;
  if (onClose) onClose();
 });
}
