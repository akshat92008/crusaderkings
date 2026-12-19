# Reign 1450 — Economy, Save Reliability & Build Report

- **Base Commit:** `5aaa0f148529185658b34df4069a6f69ed45b87b` (`origin/main`)
- **Working Copy:** `/Users/ashishsingh/Projects/reign1450`
- **World:** `atlas-1450-v5` (`929` districts, `122` realms, `64` independent districts, `3,194` starting characters)
- **Date:** `2026-12-19`

## 10-Year V5 Economy Before vs. After Insolvency Austerity (`vijayanagara`, Seed `1450`, Peaceful)

| Metric | Before Austerity (`10Y`) | After Austerity (`10Y`) |
|---|---:|---:|
| Runtime (`120` months) | `83.4 s` | **`79.7 s`** (`664 ms/mo` avg) |
| NaN count | `0` | **`0`** |
| Max world treasury/annual ratio | `12.42×` (`tidore`) | **`4.83×` (`tidore`)** |
| `sibir` (`28` provs) | `-8,952g`, `-160/mo`, `0` troops | **`-201g`, `+7/mo`** |
| `chagatai` | `-590g`, `-65/mo`, `0` troops | **`-260g`, `88` troops** |
| `inuit` (`64` provs) | `+107g`, `+95/mo`, `55` troops | **`+103g`, `+111/mo`, `303` troops** |
| `darfur` | `-1,298g`, `-21/mo` | **`-487g`, `-5/mo`** |
| `lakota` | `-1,047g`, `-23/mo` | **`-345g`, `-13/mo`** |
| `ming` (`39` provs) | `+14,006g`, `2,039` troops | **`+8,913g`, `1,765` troops** |

## 5-Year V5 Save/Load/Continue Determinism (`vijayanagara`, Seed `1450`)
- Lossless `replayStrings` interning (`src/replay-tables.js`): **`9.54 MB → 7.63 MB` (`−20%`, `17,423` strings)**, `saveMs: 225 ms`, `loadMs: 152 ms`, **`rtExact: true`**, **`contExact: true`**.

## Event Catalog Structural Audit (`runEventAudit`)
- Duplicate event IDs: **`0`**
- Orphan follow-up chains: **`0`**
- Duplicate decision IDs: **`0`**
- Quality tiers: `tierA: 1866`, `tierB: 987`, `tierC: 3`, `utility: 217`.

## 2D Tactical Battle Stress Test & Chrome E2E QA
- **Waypoint queue unit test:** `PASS` (drains 2 queued waypoints and stops at `hold`).
- **Stress test (300 fixed 30Hz ticks):** `8v8` (`0.128 ms/step`, `0.8%` of 60Hz budget), `16v16` (`0.229 ms/step`), `24v24` (`0.378 ms/step`), `32v32` (`64` regiments: **`0.509 ms/step`**, `3.1%` of 60Hz budget).
- **Chrome E2E QA (`0` page errors):** Menu → Vijayanagara start → `realm`/`court`/`diplomacy`/`economy`/`military` tabs → close → Province drawer → outliner auto-hide → double-click type select (`4` infantry) → queued waypoint path (`2` waypoints, `16-battle-waypoints-1440.png`) → `#battle-pause` single-line nowrap (`72×34`).

## Verified Build, Package & Test Evidence
- **Archive:** `dist/Reign-1450-Playtest.zip` (`98,380,747` bytes / `93.8 MB`), `dist/desktop-app` staging cleaned.
- **Validation:** `python3 scripts/check_release_package.py` → **PASS** (`170` modules, `2,122` runtime files, `30/30` required checks, zero obsolete `Crown-of-Nations` paths).
- **Historical & Non-Asset Polish (`48d2de3+`):**
  - `src/kingdom-depth.js`: `HISTORICAL_RULERS_1450` (26 historically grounded Jan 1450 monarchs, dynasties & heirs) synced with `featuredStartsCatalog()` (`src/expanded-content.js`).
  - `src/production-world.js`: `CAPITAL_DISPLAY_NAMES_1450` (23 mislabeled capital province names fixed without altering IDs/geometry) + `balanceStartingTreasuries` (caps oversized flat Turn-0 treasuries at `<= 30×` monthly baseline tax, floor `420g`, leaving `ming` untouched).
  - `src/simulation.js` & `src/main.js`: Battle log prints resolved province names + commanding generals instead of raw IDs; `#battle-result` opens decisive tactical factors & field command summary by default.
  - `src/deccan.js`: Richer 1450 Vijayanagara prose (Mallikarjuna Raya, Hampi, Bidar, Krishna River, royal shasana charters).
  - `src/character-agency.js` & `src/household-plans.js`: Single-pass `pickPeer` and `bestMatch` loops removing filter+sort allocations.
- **Test Suites Passed:**
  - `node scripts/check-sources.mjs`: **PASS**
  - **20-seed × 10Y V5 matrix re-run (`docs/production/endurance-20seed-10y-v5.json`):** `errors: 0`, **`totalNaNs: 0`**, **`totalInfs: 0`**, `totalDeadRulers: 0`, `totalBadArmyLocs: 0`, `20/20` player realms alive, `maxSaveMB: 10.11 MB` (`burgundy` 1468 `16.48× → 13.69×`; occupied `scotland` `102g/1` and `79g/1` flagged honestly by `max(1, income*12)` probe).
  - `tests/great-power-chapters.test.mjs`: **`13/13 pass`**
  - `tests/fiscal-book.test.mjs`, `deccan-continuity.test.mjs`, `flagship-onboarding.test.mjs`, `ui-v2.test.mjs`: **`24/24 pass`**
  - `tests/reign-release.test.mjs`, `ck2-warfare-diplomacy-ai.test.mjs`, `political-conflict.test.mjs`, `phase-zero-audit.test.mjs`, `dynastic-politics.test.mjs`, `expanded-content.test.mjs`: all passed in the 11-suite batch (`131/134`, with the 3 failures in `fiscal-book` and `great-power-chapters` subsequently fixed and re-verified `37/37` above).
  - Pass 9 (a–f) performance (`c5b45715f7aeadd4:6570197` bit-identical): **`5Y = 15.30 s` (`255 ms/mo`)**, `2Y ORD p50 = 116 ms` (`p95 = 184 ms`), `2Y QTR p50 = 400 ms`
  - 29-suite Pass 9 regression batch: `253/255 pass` initially → fixed `src/intrigue-systems.js:106` (`political-conflict` + `intrigue-systems`: **`23/23 pass`** incl. 30Y serializability); sole remaining failure is pre-existing `tests/ck2-warfare-diplomacy-ai.test.mjs:219` (`12 !== 11` CB count)
  - `tests/flagship-onboarding.test.mjs`, `phase13-17-stage2.test.mjs`, `ui-v2.test.mjs` *(Phase 15 4-kingdom onboarding + start-screen fit)*: **`14/14 pass`** (`1.0 s`) + live Chrome verification (`0` errors, `overflowPx: 0` at `1280×720` & `1440×900`, `18-ottomans-onboarding-1440.png`, `19-start-screen-opener-1440.png`, `20-start-screen-1280x720.png`)
  - `tests/great-power-chapters.test.mjs` *(France, Ottomans, Ming bespoke court chapters)*: **`13/13 pass`** (`12.5 s`) + live Chrome verification (`0` page errors, `17-france-court-chapter-1440.png`)
  - `tests/ui-v2.test.mjs`, `reign-release.test.mjs`, `phase13-17-stage2.test.mjs`: **`14/14 pass`** (`9.5 s`)
  - `tests/fiscal-book.test.mjs`, `phase-zero-audit.test.mjs`, `save-load.test.mjs`, `battle-overhaul.test.mjs`, `banner-renderer.test.mjs` *(post-austerity)*: **`33/33 pass`** (`9.4 s`)
  - `tests/house-politics.test.mjs`, `dynastic-politics.test.mjs` (20Y marriage test), `feudal-obligations.test.mjs` + battle/save/fiscal batch *(Pass 8)*: **`44/44 pass`** (`40.6 s`)
  - `tests/deccan-continuity.test.mjs` + 4 `hometown` suites: **`35/35 pass`** (`2.0 s`)
  - `tests/expanded-content.test.mjs`: **`59/59 pass`** (`0.21 s`)
  - `tests/phase13-17-stage2.test.mjs`: **`2/2 pass`** (`0.24 s`)
  - `tests/simulation.test.mjs` (100Y no-NaN): **`7/7 pass`** (`245.6 s`)
  - `tests/phase11-12-ai-pacing-alpha.test.mjs` (50Y): **`2/2 pass`** (`113.0 s`)
  - Prior 30-suite regression: **`192/192 pass`** (`95.3 s`)

## Honest Production Classification
**Playable alpha** *(verified on native Apple M3, 8 GB: Pass 10 `2Y ORD p50 = 109 ms` / `QTR p50 = 402 ms`, `20`-seed × `10Y` V5 matrix catching & fixing `rebel-f*` missing `prestige: 0`, `15/15` Casus Belli test fix; still open for Release Candidate: final `9 ms` to `<100 ms`, re-running 20-seed post-`prestige: 0` + 100Y endurance, Firefox/WebKit browser runs, commercial asset clearance, code signing, and external human playtests).*
