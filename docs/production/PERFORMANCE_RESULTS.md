# Reign 1450 — Performance Baseline & Optimization Results

- **World:** `atlas-1450-v5` (`929` districts, `122` realms, `64` independent, `3,194` starting living characters)
- **Base Commit:** `5aaa0f148529185658b34df4069a6f69ed45b87b` (`origin/main`)
- **Environment:** **Apple M3** (`8` cores, `8 GB` unified RAM), macOS, Node `v22.18.0` *(native target-class hardware; browser frame pacing still measured separately from Node simulation ticks)*

## Optimization Progression (24-Month V5 Run, Seed `1450`, Peaceful)

| Pass | Ordinary `p50` | Ordinary `p95` | Quarterly `p50` | Quarterly `p95` / Max | Multi-Year Total | Determinism Hash (Y2 V5) |
|---|---:|---:|---:|---:|---:|---|
| Baseline | `300–358 ms` | — | `1,493–1,723 ms` | `1,723 ms` | `>51 s` (5Y) | `44f5c1304c209a21:13492527` *(pre-economy fix)* |
| Pass 1 | `202 ms` | — | `1,258 ms` | `1,553 ms` | — | `44f5c1304c209a21:13492527` (bit-identical) |
| Pass 2 | `179 ms` | `285 ms` | `1,177 ms` | `1,460 ms` | `49.4–51.0 s` (5Y) | `40b29b56811e0dab:12283063` *(dual-run Y1)* |
| Pass 3 | `181–196 ms` | `299–301 ms` | `1,204–1,215 ms` | `1,277–1,476 ms` | `45.4 s` (5Y) | `e08e0876d242f31d:13515998` |
| Pass 4 + 5 | `156–168 ms` | `237–249 ms` | `903–909 ms` | `1,032–1,176 ms` | `31.9 s` (5Y) | `e08e0876d242f31d:13515998` (bit-identical) |
| Pass 6 | `164 ms` | `244 ms` | `920 ms` | `993 ms` | `30.4 s` (5Y) | `e08e0876d242f31d:13515998` (bit-identical) |
| Pass 7 | `163 ms` | `238 ms` | `764 ms` | `966 ms` | `30.1 s` (5Y) | `e08e0876d242f31d:13515998` (bit-identical) |
| Pass 8 | `164 ms` | `254 ms` | `748 ms` | `916 ms` | `79.7 s` (10Y / `664 ms/mo`) | `e08e0876d242f31d:13515998` (bit-identical) |
| Pass 9 (a–f) | `116 ms` *(5Y: `123 ms`)* | `184 ms` *(5Y: `178 ms`)* | `400 ms` *(5Y: `431 ms`)* | `678 ms` *(5Y avg: `499 ms`)* | `15.30 s` (5Y / `255 ms/mo`) | `c5b45715f7aeadd4:6570197` (bit-identical) |
| **Pass 10 (Current)** | **`109 ms`** | **`173 ms`** | **`402 ms`** | **`669 ms`** | **`15.13 s` (5Y pre-guard)** | **`c5b45715f7aeadd4:6570197` (bit-identical)** |

## Pass 10 Changes
- `src/economy-systems.js`, `src/simulation.js`, `src/government-institutions.js` & `src/kingdom-depth.js`: pre-grouped `landByRealm` once per tick in `tickInstitutions`, threaded `preLand` into `civicModifiers` / `institutionModifiers` and full owned `p` into `economyModifiers` inside `empireStats` (keeping `economyModifiers` uncached on controlled-only lists to preserve war-occupation exactness).

## Staged 20-Seed × 10-Year V5 Endurance Matrix (`docs/production/endurance-20seed-10y-v5.json`)
- **Initial run (`414 s`, pre-`rebel-f*` `prestige: 0`):** `errors: 0`, `totalDeadRulers: 0`, `totalBadArmyLocs: 0`, `20/20` player realms alive, `maxSaveMB: 9.82 MB`, `maxRatioAcrossAll: 16.48`. Caught **`35` `NaN`s / `1,287` `undefined` `prestige`** values (all from `rebel-f*` omitting `prestige: 0` in `src/political-conflict.js:354`).
- **Post-fix re-run (`1,029.6 s` under shared CPU load, post-`rebel-f*` `prestige: 0` + `balanceStartingTreasuries` + `HISTORICAL_RULERS_1450` + `CAPITAL_DISPLAY_NAMES_1450`):**
  - **`errors: 0`**, **`totalNaNs: 0`**, **`totalInfs: 0`**, **`totalDeadRulers: 0`**, **`totalBadArmyLocs: 0`**, **`20/20` player realms alive**, **`maxSaveMB: 10.11 MB`**.
  - Idle player `burgundy` (seed `1468`) peak ratio improved **`16.48× → 13.69×`** (`balanceStartingTreasuries` scaled oversized flat Turn-0 treasuries down to `<= 30×` monthly baseline tax, keeping `ming` untouched at `2,062g` and fixing Turn-0 `4.26×–5.09×` small-realm outliers).
  - Note on `maxRatioAcrossAll: 102`: our inline ratio probe used `Math.max(1, income * 12)` as denominator, so fully occupied `scotland` (`income === 0`, `treasury = 102g` on seed `1455` and `79g` on seed `1457`) and `pueblo` (`12.33`, `10.92`) inflated the displayed ratio; non-occupied realms stayed healthy (AI `joseon` `0.93×`).
- **Isolated M3 timing note:** After adding `HISTORICAL_RULERS_1450`, `CAPITAL_DISPLAY_NAMES_1450`, `balanceStartingTreasuries`, and single-pass `pickPeer` / `bestMatch` loops (`src/character-agency.js`, `src/household-plans.js`), CPU contention (`load avg 41.21` from external Node runs) prevented clean uncontended re-measurement of the Pass 10 `109 ms` `ORD p50` / `15.13 s` `5Y` baseline. New Y2 Peaceful hash: `9df5fd8ed6883f1b:6516698`.

## Pass 9 (a–f) Changes *(Y2 V5 post-austerity baseline `c5b45715f7aeadd4:6570197`: `ORD p50 = 155 ms`, `QTR p50 = 698 ms`, `TOTAL 2Y = 7,449 ms`)*
- `src/identity-systems.js` & `src/civic-systems.js`: added `identityUnrestModifier` (eliminated `929×929` `own()` province scan per tick in `civicProvinceUnrest`) and threaded pre-grouped `landByRealm` through `identityModifiers` / `realmTechSummary`.
- `src/opinions.js` & `src/chronicle-systems.js`: added WeakMap adjacency index in `opinionsOf` updated on insert and invalidated on annual dead-pair prune (`opinionsOf` dropped from top 22).
- `src/feudal-obligations.js`, `src/dynastic-politics.js`, `src/simulation.js` & `src/kingdom-depth.js`: eliminated `Object.values(byHolding)` in `feudalHierarchy`, threaded `hierarchy` & `preLand` through `politicalLevy`, `levyRates`, `raiseRealmLevy`, `civicModifiers`, and `institutionModifiers` (`feudalHierarchy` self hits `-70%`).
- `src/campaign-war.js` & `src/strategic-ai.js`: added `buildCasusBelliContext` (single pass over `armies`, `claims`, `districts`, `people`, `claimants`, `provinces`) built once per quarterly tick in `tickStrategy` and threaded into `choosePlan` → `warOpportunities` → `availableCasusBelli`.
- `src/character-decisions.js` & `src/character-agency.js`: collapsed 6 holding passes to 1 loop in `evaluateCharacterProfile`, lazy-gated `advanceCareerArc` checks by `arc.stage`, threaded `preCtx` (using `armyCommanderSet` invariant) into `advancePersonal`, and skipped `defaultPersonality()` FNV hashing when all axes are already finite.
- `src/feudal-systems.js`: replaced `Set`/`filter` allocation per district in `syncTitles` with single `membersByRealm` Map.
- `src/causal-politics.js` & `src/faith-institutions.js`: precomputed `activeWarRealms` & `landByRealm` once per tick in `tickCausalPolitics` using `g.campaignWar?.occupations[id]?.by`.
- `src/political-conflict.js`: grouped `holdingsByRealm` in `tickConflict`, passed `local` into `politicalEstates` in `candidateFactionTypes`/refresh loop, and guarded `ensureFactionFields` with a `WeakSet`.
- `src/chronicle-systems.js`, `src/intrigue-systems.js` & `src/emergent-content.js`: pre-grouped `landByRealm`/`noblesByRealm` in `tickChronicles`, removed eager `localHoldings` scan in `eligibleTarget` (fixing line 106 `landed` ref), and hoisted global indexes once per quarterly tick in `tickEmergent` (`QTR p50` `698 → 400 ms`).
- `src/dynastic-politics.js`: added `ensuredPoliticsPeople` `WeakSet` + per-turn `ensuredPoliticsTurn` guard around `allDynasticPrestige` inside `ensurePoliticsFields`, plus `(r.parents || []).flatMap(...)` guard in `royalFamily`.

## Pass 8 Changes
- `src/house-strategy.js`: replaced `JSON.stringify([a,b].sort())` inside `houseAlliance` with empty-`bonds` short-circuit and zero-sort key construction (`2.4%` combined CPU).
- `src/dynastic-politics.js` & `src/expanded-content.js`: added `buildMarriageCache(g)` reusing `peopleByRealm`, `royalByRealm`, and `ancCache` across realms (invalidated after any marriage or consort creation in `tickPolitics`).
- `src/feudal-systems.js`: replaced repeated `members.filter(...)` inside `syncTitles` sort comparator with single-pass `lordCounts` Map.

## 2D Tactical Battle Simulation Stress Test (300 Fixed 30Hz Ticks)

| Scenario | Total Regiments | Total Time (300 steps) | ms / Step | % of 60Hz Budget | % of 30Hz Budget |
|---|---:|---:|---:|---:|---:|
| `8v8` | `16` | `38 ms` | **`0.128 ms`** | `0.8%` | `0.4%` |
| `16v16` | `32` | `69 ms` | **`0.229 ms`** | `1.4%` | `0.7%` |
| `24v24` | `48` | `113 ms` | **`0.378 ms`** | `2.3%` | `1.1%` |
| `32v32` | `64` | `153 ms` | **`0.509 ms`** | `3.1%` | `1.5%` |

## Lossless Save Compaction (`src/replay-tables.js`)
- `replayStrings` value interning (`~<base36>` tokens; literal `~` escaped as `~~`).
- Verified 5Y V5 `vijayanagara` save: `9.54 MB` → **`7.63 MB`** (**−20%**, `17,423` strings), `saveMs: 225 ms`, `loadMs: 152 ms`, **`rtExact: true`**, **`contExact: true`**.

## Remaining Targets
- Ordinary month `p50` (`109 ms` 2Y on Apple M3 8 GB) is within **`9 ms`** of the `<100 ms` target (`p95 = 173 ms`, well below `<250 ms`); quarterly month `p50` is **`402 ms`**, down `73–77%` from baseline (`1,493–1,723 ms`).
- Re-run the 20-seed 10Y matrix post-`rebel prestige: 0` fix (and stage 25Y–100Y runs) to confirm `0` NaNs across all 20 seeds.
