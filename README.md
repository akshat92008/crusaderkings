# Reign 1450 (Grand Strategy & Tactical Battle Command)

**An original, offline-capable PWA, Desktop & Capacitor-ready grand-strategy game** set across a global 1450–1600 crossroads map (**`929` playable districts** across **`122` historical kingdoms & realms** across six continents), featuring **Crossroads Eras**, **Monarch Reign Chapters & Epithets**, **The Crown Dispatch**, **Living Capital (64-plot development & 2D↔3D siege synchronization)**, **County Map Granular Sub-Holdings**, **`3,051` bespoke narrative events**, **`437` sovereign mandates & decisions**, **5-generation Family Tree & Heraldic Coat of Arms Studio**, **JSON Mod Studio**, asymmetric government & religious depth, autonomous strategic/character AI, and real-time Three.js 3D tactical battles.

![World map preview](docs/world-preview.png)

> **Release status & docs:** See [Release Acceptance](docs/RELEASE_ACCEPTANCE.md), [Known Limitations](docs/KNOWN_LIMITATIONS.md), [Commercial Licensing](docs/COMMERCIAL_LICENSING.md), and [Asset License Register](docs/production/ASSET_LICENSE_REGISTER.md). Note: **`135` automated test suites (`tests/*.test.mjs`)** plus Playwright browser smokes verify core mechanics, 3D battles, subholdings, saves, and multi-century endurance; physical iOS/Android/Windows store hardware signing remains a pre-launch release step.

## Play locally or install as Mobile PWA — zero server required

1. Download/extract the project ZIP (or clone the Git repository). On a Mac, you can double-click `START_GAME_MAC.command` (if Python 3 is installed). Windows users can launch `START_GAME_WINDOWS.bat`.
2. Open a terminal in the project directory.
3. Run `python3 -m http.server 8080` (Mac/Linux), or `py -m http.server 8080` on Windows.
4. Visit **http://localhost:8080** in Chrome, Edge, Firefox, or Safari.
5. Choose a historical polity and click **Begin Your Reign** (or tap **Add to Home Screen** on Android/iOS for offline PWA play, or run `node scripts/build_mobile_www.mjs` + `npx cap sync` via `capacitor.config.json`).

The game runs locally after the files load; it does not need a game server, npm packages, cloud accounts, or a paid API. Saves persist durably via **IndexedDB (`sovereign1450-db`)** with compacted `localStorage` fallback plus portable `.json` export/import.

## Core pillars & what works today

- **Global 1450 World Map (`atlas-1450-v5`):** `929` playable districts across Europe, Middle East, Africa, India, East Asia, Southeast Asia, Steppe, Americas & Oceania across `122` historical 1450 kingdoms (`<7%` independent pockets), while preserving legacy save compatibility.
- **County Map Sub-Holdings & Hometowns:** Inspect and develop Castle, Town, and Temple baronies directly in every county inspector or vassal view, appoint barons/mayors/bishops, and watch AI realms expand their own Hometown infrastructure.
- **Original Identity Systems:** **Crossroads Eras (1450–1600)** (*Gunpowder Foundries*, *Oceanic Navigation*, *Printing Press*, *Chartered Finance*, *Global First Contact*), **Monarch Reign Chapters & Legacy Epithets**, and **The Crown Dispatch** mobile priority deck.
- **Bespoke Multi-Choice Narrative & Asymmetric Government Depth:** `3,051` bespoke events (with 3–4 branching choices across Sovereign stories, Alchemist/Hermetic quests, Secret Cults, Crusades, Crossroads shocks, Stress Crises, and global civilizational arcs), `437` mandates & decisions, Merchant Republic 5-house Doge elections & convoys, Nomad multi-clan pastures & sky-oaths, Eastern Empire themes & censorship purges, Shogunate sword hunts & hostage accords, Sultanate decadence & iqta cadastres, and Dharmic sects & monsoons.
- **Complete JSON Mod Studio:** Author, validate, toggle, import, and export custom kingdoms, characters, start years (`400–2000`), declarative JSON events, traits, and religions persisted in IndexedDB.

## Controls

| Campaign | Battlefield |
| --- | --- |
| Drag map to pan; scroll to zoom | Left-click regiment or press `1–6` |
| Click a province to inspect | Right-click terrain to move selected regiment |
| In an owned province, choose **Issue March / Attack Order** then click an adjacent destination | `WASD` pan, `Q/E` rotate, mouse wheel zoom |
| **Advance Month** steps the campaign; `▶` auto-progresses | `Space` pause, Retreat button concedes |
| Save button stores the campaign locally | After battle, **Return to Campaign** applies casualties and territorial result |

## Project structure

```text
index.html                     Main application shell and accessible controls
styles.css                     Dark parchment-themed strategy UI
src/main.js                    Screens, event handling, game orchestration
src/map.js                     Interactive Canvas2D cartographic renderer
src/simulation.js              Deterministic economic, political, & war simulation
src/subholdings.js             County-level Castle/Town/Temple sub-holdings & inspector UI
src/content/                   Modular 3-4 choice bespoke Sovereign & Crossroads event packs
src/battle.js                  WebGL2 / perspective 2D tactical renderer and AI
data/world.json                Base province & adjacency graph (expanded to 929 districts in runtime atlas)
data/historical-polities-1450.json  Historical 1450 polity polygons & metadata
assets/naturalearth/           Bundled Natural Earth public-domain shapefile
assets/favicon.svg             Original icon
scripts/build_world.py         Rebuild province layout from bundled data
scripts/verify_guard.mjs       Syntax check & battle-code exclusion guard
tests/*.test.mjs               135 Node.js simulation, UI, storage & endurance test suites
docs/GAME_BLUEPRINT.md         Architecture and extended design specification
docs/ASSET_MANIFEST.md         Verified CC0/public-domain assets and import priorities
docs/IMPLEMENTATION_PLAN.md    Concrete next implementation milestones
docs/KNOWN_LIMITATIONS.md      What is incomplete and what was actually tested
```

## Verification

```bash
node --test tests/*.test.mjs
node --check src/main.js
node --check src/simulation.js
node --check src/map.js
node --check src/battle.js
```

The Python-based visual test in `scripts/render_smoke_test.py` is a development-only harness requiring Python Playwright and a local Chromium executable; its hardcoded Linux path must be adapted on Mac/Windows. The actual game has **no Python or npm dependencies at runtime**, except a tiny static file server to serve ES modules and JSON. Previews included in `docs/` were taken from this integration harness.

## Sources and licenses

- **Natural Earth** geography is [public domain](https://www.naturalearthdata.com/about/terms-of-use/); included shapefile is used for coastlines/landmass, not modern national borders in gameplay. **Cliopatria 1450** historical polity reference polygons are **CC BY 4.0**.
- Game engine source code is released under the **MIT License** (see `LICENSE`), cleanly separated from third-party art/audio assets and commissioned UI/soundtrack assets.
- Cleared runtime assets include **CC0 1.0** packs (Kenney, KayKit, Quaternius, polyy.ai, Foozle, Feudal Wars, Screaming Brain Studios), **CC BY 4.0 / 3.0** assets (Polyfork, Cliopatria, Bleed's Game Art, Varkalandar), and cleared **0 A.D.** **CC BY-SA 3.0** 3D unit/structure models (`assets/battle/0ad/`) shipped with full attribution and license notices. See [Commercial Licensing](docs/COMMERCIAL_LICENSING.md) and [Asset License Register](docs/production/ASSET_LICENSE_REGISTER.md).

## Publishing to a *new* GitHub repository

The package can be used as a local Git repository. If you're adding the downloaded ZIP to an empty repository created on GitHub, from its extracted directory run:

```bash
git remote add origin https://github.com/YOUR_USERNAME/crown-of-nations.git
git push -u origin main
```

Create an empty repository in GitHub first, **without** initializing README/license, and replace `YOUR_USERNAME` with your own account. Creating a remote repository requires repository-creation permissions. The game is not hosted or automatically deployed just because the files exist locally.

## Credits

Design and implementation: AI-assisted prototype built for the requester. Map base data: Natural Earth (public domain). No assets from Crusader Kings, Europa Universalis or Total War are distributed with this project; their names describe genre references only.

---

## Historical Development Archive (Milestones 01–06)

> *Note: The sections below preserve historical milestone notes from earlier development checkpoints (`44` factions, `23` events, prototype caveats) and do not represent current `main` totals (`122` realms, `929` districts, `3,051` events, `437` decisions).*

## Milestone 01 — Real GLB battlefield scenery

The native WebGL2 battle can load CC0 Kenney castle GLB models and existing historical Indian source models. Infantry formations now use additional low-poly geometry types. Existing campaign, diplomacy, economy and battle-result logic are preserved. See [milestone verification](docs/MILESTONE_01_BATTLE_3D.md).

The downloadable Milestone 01 package includes a small CC0 Kenney subset. When using this GitHub branch directly, import your copy of the official [Kenney Castle Kit](https://kenney.nl/assets/castle-kit) using:

```bash
python3 scripts/import_kenney_castle.py /path/to/kenney_castle-kit.zip
```

The source branch's stone wall GLB is a fallback when the local Kenney wall is absent. The world map and battle graphics are still work in progress; native WebGL2 visual quality has not yet been GPU-tested in this environment.

## Milestone 02: Interactive 3D World Atlas

This development branch includes a WebGL2 3D relief campaign renderer, political and terrain modes, an optional Cliopatria historical-reference overlay, and graceful 2D fallback. The 3D height field is a **stylized approximation, not a surveyed elevation model**, while the original 299 playable provinces remain experimental/synthetic.

Run the static build using `python3 -m http.server 8080`. See [the full milestone report](docs/MILESTONE_02_CAMPAIGN_3D.md) for the source-asset generation commands and limitations. The ready-to-run Milestone 02 ZIP supplied in chat already contains its generated imagery and historical GeoJSON; the GitHub branch does not yet bundle those binaries/data.


## Milestone 03: Animated 3D armies (development preview)

WebGL2 battles now use original CC0 KayKit **Knight** and **Rogue Hooded** character GLBs, animated at runtime, including mounted Knight riders on procedural horses. The game continues to work without WebGL2 by rendering the previous geometric battlefield.

The two locally bundled rigged characters and the self-hosted Three.js scene come from a reproducible script:

```bash
npm ci
npm run build:battle
python3 -m http.server 8080
```

No internet connection is needed to play the packaged release. See [Milestone 03 report](docs/MILESTONE_03_ANIMATED_ARMIES.md) and the [actual browser-rendered screenshot](docs/battle-real-kaykit-3d.png). **This is not yet a complete or visually polished grand-strategy game.**


## Milestone 04: Medieval Battlefields (v0.5 development playtest)

The browser battle now renders an original medieval fortified settlement, village, castle gate, camps, catapults, roads, trees, barrels and textures. Animated KayKit infantry, archers and mounted soldiers remain playable. Environment geometry is batched for efficient WebGL2 rendering. The walls and catapults are visual scenery and are **not yet destructible**.

**To inspect it immediately:** begin a reign, then select **⚔ BATTLE SHOWCASE** from the map controls. This starts a practice encounter without changing your troops, treasury, provinces, or saves.

See the [milestone details](docs/MILESTONE_04_MEDIEVAL_BATTLEFIELD.md) and [actual Chromium screenshot](docs/battle-medieval-fortress-3d.png). The v0.5 playable ZIP includes the local KayKit GLBs and browser-renderer bundle; the 730 MB raw architecture library remains outside the playtest.


## Milestone 05 — Royal Courts, Trade, Events and AI

The campaign now includes generated (fictional) royal dynasties and succession for all 44 factions, five playable court decisions, merchant trade treaties, dynastic marriage diplomacy, **23 interactive narrative events**, smarter rule-based kingdom AI and attacks with warning periods, Peaceful/Normal/Hard difficulty, six campaign objectives, and a year-1500 legacy assessment.

Use the new **ROYAL COURT**, **TRADE**, and **LEGACY** tabs to play these systems. Royal events appear every nine months of game time if there is no unresolved event. Old saves are upgraded automatically. All AI behavior is local and deterministic—not based on an external paid service.

See [Milestone 05 details and limitations](docs/MILESTONE_05_KINGDOM_AI.md).

This remains an early-access prototype: historically correct world borders, full dynasty/vassal depth, naval mechanics, complex siege gameplay, cultural unit diversity and final optimization are still missing.


## Milestone 06 — Cultural warfare and enemy attacks

The v0.7 development branch now includes **15 original military doctrines** and **ten tactical formations** with actual differences in army mixes and battle statistics. Animated troops use visible wedge, line, square and flanking deployments.

Rival kingdoms can **initiate border invasions** instead of leaving every war to the human player. They marshal an existing army, cross connected territory, issue a warning and launch a playable defensive battle. Choose a troop formation and a left/center/right deployment lane, then click **Start Assault**. A defending player may also auto-resolve the battle. Defenses, casualties and the resulting province ownership are saved.

This does **not** implement a complete Clash of Clans destructible village system or CK3's full title/claim/dynasty simulation. Read [the technical milestone report](docs/MILESTONE_06_CULTURAL_WARFARE.md).
