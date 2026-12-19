# Reign 1450 — Known Bugs & Technical Debt Register

- **Updated:** `2026-12-19`
- **Reference Commit:** `5aaa0f148529185658b34df4069a6f69ed45b87b`

## Resolved in This Session

| ID | Severity | Area | Root Cause | Fix & Evidence |
|---|---|---|---|---|
| BUG-001 | P0 | UI / Court Navigation | `#management-panel.leftbar` overlapped `#quick-nav`. | Moved drawer to `left: 86px; top: 78px; bottom: 48px;` and widened rail to `74px`. Verified **9/9 viewports**, `0` console errors. |
| BUG-002 | P0 | Release Verification | Verification scripts constructed V3 (`486` districts) or a slice. | Shared `src/production-world.js` & `scripts/production-world-loader.mjs` now build **V5** (`929` districts / `122` realms). |
| BUG-003 | P0 | Release Packaging | Obsolete `Crown-of-Nations` filename & silent skip on missing archive. | Added `scripts/release-config.mjs`; hard fail if missing. Validated `dist/Reign-1450-Playtest.zip` (`98,366,196` bytes, `30/30` checks). |
| BUG-004 | P0 | UI / Main Menu | `BEGIN YOUR REIGN ›` clipped below `.startcard.reign-start-card` at `1440×900`. | Compacted card spacing + `flex-shrink: 0`. Verified in `01-menu-1440-fixed.png`. |
| BUG-005 | P0 | Save Determinism & Size | Lossy `agency.people` compaction broke `roundtripExact`; replay saves grew to `9.54 MB`. | Reverted lossy edit; added lossless `replayStrings` interning in `src/replay-tables.js`. 5Y V5: **`7.63 MB` (`−20%`)**, `rtExact: true`, `contExact: true`. |
| BUG-006 | P1 | Economy / 10Y Insolvency Spiral | Deeply insolvent realms (`treasury < -200`) kept paying full peacetime bureaucracy + court forever (`sibir: -8,952g`, `maxRatio: 12.42×`). | Added skeleton-staffing **insolvency austerity** (`treasury < -200`) in `src/economy-ledger.js` alongside sparse cap & `2,500g` reserve floor. 10Y V5: `sibir` `-8,952g/-160/mo → -201g/+7/mo`, `maxRatio` `12.42× → 4.83×`, `inuit` `55 → 303` troops, `0` NaNs. `fiscal-book.test.mjs` unmodified & passing. |
| BUG-007 | P1 | Perf / Hotspots (Passes 1–8) | Repeated global scans, sorts, and `JSON.stringify([a,b].sort())` in 13 modules. | Zero-staleness indexes (`houseAlliance`, `buildMarriageCache`, `syncTitles` `lordCounts`, etc.). Bit-identical Y2 hash `e08e0876d242f31d:13515998`. Ord `p50` `164 ms`, qtr `p50` `748 ms`, `maxMs` `916 ms`, 10Y `79.7 s`. |
| BUG-008 | P1 | Battle / Controls & HUD | Transparent wrapper swallowed minimap clicks; no multi-select, waypoints, or dbl-click type select; `#battle-pause` wrapped. | Fixed wrapper `pointer-events`, added `Shift+Click`/`Shift+Drag`, `Ctrl/Cmd+1..9`, `Shift+Right-Click` waypoints, dbl-click type select, `#battle-pause` nowrap. Verified in Chrome (`0` page errors, `16-battle-waypoints-1440.png`). Stress test: `64` regs = `0.509 ms/step`. |
| BUG-009 | P1 | Audio / Bus Leaks | `setMuted(false)` / `setMode()` reset `master` / `bgmGain` to hardcoded values; no persisted `battle` volume. | Honored `this.bus.master` / `this.bus.music`; added persisted `battleVolume` (`getBattleVolume` / `setBusVolume('battle', v)`). `phase13-17-stage2.test.mjs` `2/2`. |
| BUG-010 | P1 | UI / Dark Theme & Overlaps | Raw white buttons, onboarding strip & label overlaps. | Royal Atlas palette, `#royal-outliner-dock`, repositioned strip & tighter curved labels. |
| BUG-011 | P1 | Null Safety | `quote?.price.gold` threw `TypeError` in `src/kingdom-depth.js:374`. | Changed to `quote?.price?.gold`; fixed `phase-zero-audit.test.mjs`. |

## Open / Remaining Issues

| ID | Severity | Area | Description & Next Step |
|---|---|---|---|
| OPEN-001 | P1 | Performance | Ord `p50` (`164 ms`) & qtr `p50` (`748 ms`) still exceed `<100 ms` ordinary target (`maxMs: 916 ms` is `<1 s`). MacBook Air M3 (8 GB) benchmark pending. |
| OPEN-002 | P2 | Browser Matrix | Chromium verified (9/9 viewports + full E2E session, `0` page errors). Firefox & WebKit Playwright binaries are not installed locally. |
| OPEN-003 | P2 | Git / Workspace | `/Users/ashishsingh/Projects/reign1450` is not yet initialized as a git repo or pushed to `github.com/akshat92008/crusaderkings.git` (`3.9 GiB` free disk). |
| OPEN-004 | P2 | Deccan Expansion & Onboarding | Bespoke court chapters & opening experiences for **France, Ottoman Empire, and Ming** remain queued. |
| OPEN-005 | P2 | Endurance Matrix | Full 20-seed 100Y V5 endurance matrix remains unscheduled (`~10 min`/seed). |
| OPEN-006 | P2 | Battle AI Debug Overlay | Tactical simulation stress-tested (`64` regs = `0.509 ms/step`); optional AI decision debug overlay remains unimplemented. |
| OPEN-007 | P3 | Legal / Release | Commercial audio/art clearance audit, code signing/notarization, and external human playtest rounds remain external prerequisites. |
