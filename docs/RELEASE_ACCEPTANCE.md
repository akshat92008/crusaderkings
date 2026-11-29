# Release Acceptance — Reign 1450

Run from the repository root with Node 22 and Python 3.11+:

```sh
npm ci
npm run verify:guard
npm run check
npm run audit:events
npm run audit:capability
npm run verify:release
python3 scripts/audit_release_assets.py
python3 scripts/package_playable.py --commercial-clean
python3 scripts/check_release_package.py
node scripts/build_mobile_www.mjs
node scripts/package_desktop.mjs
```

## Architecture Scope Covered by Acceptance

- **Grand Strategy Campaign (`atlas-1450-v5`):** `929` playable districts across `122` historical 1450 polities (`src/world-kingdoms-1450.js`), CK2-inspired parchment court HUD (`assets/court-theme.css`), economic transparency tooltips (`formatTreasuryTooltip`, `formatStabilityTooltip`), 5-tier feudal titles, council voting, dynastic succession, royal court & `3,051` canonical (`+18` reactive/DLC supplemental = `3,069`) events / `437` canonical (`+56` regional charter) decisions & mandates, plus the **2D Living Capital** (`Hometown`) settlement loop.
- **Three.js 3D Tactical Open-Field Battles & 2D Banner Fallback:** `src/three-battle-scene.js` (0 A.D. CC BY-SA 3.0 + Polyfork + KayKit GLBs) + `src/simple-card-battle.js` + `src/banner-renderer.js` (`assets/battle/sprites/manifest.json` 13 cultural rosters), 5 deployment presets, reserves, and directional formations.
- **Deliberate Initial-Release Exclusions (P3):** Campaign launch keeps playable 3D/2D tactical siege battles abstract/disabled, uses 2D/limited court character presentation, remains on the native JS + Three.js stack, and is strictly offline-first single-player (no multiplayer). See [docs/CAPABILITY_REPORT.md](CAPABILITY_REPORT.md) for machine-generated canonical counts.

## Endurance Verification Commands

The release endurance suite verifies multi-century campaigns, save/restore round-trips, title hierarchy integrity, and determinism across dense & global worlds:

```sh
CROWN_ENDURANCE_MONTHS=1200 node --test tests/release-endurance.test.mjs
CROWN_ENDURANCE_MONTHS=3600 node --test tests/release-endurance.test.mjs
```

## Browser QA Commands

```sh
python3 -m pip install playwright
python3 -m playwright install chromium firefox webkit
python3 scripts/mobile_browser_smoke.py
python3 scripts/battle_browser_smoke.py
python3 scripts/warfare_browser_smoke.py
```

Browser QA verifies desktop campaign play, topbar HUD & portraits, backup export/import, allied field contingents, vassal career mode, 2D Hometown construction/progression, and 2D Banner Lines battle deployment/reserves/audio in Chromium, Firefox, and Playwright WebKit (with Chromium additionally covering `390x844` and `320x640` touch viewports). Passing source checks alone does not establish release readiness.

## Manual Acceptance Before Tagging a Release

- Play one normal and one hard campaign for at least 10 years; test invasion defense, open-field and fortified siege battles, retreat, diplomacy, succession, economy tooltips, and naval voyages.
- Inspect `docs/ASSET_MANIFEST.md` (regenerated via `python3 scripts/audit_release_assets.py`) and `docs/COMMERCIAL_LICENSING.md` to ensure all bundled runtime assets match approved licenses and attribution notices.
- On actual Windows/macOS desktop builds (`docs/PC_PACKAGING.md`) and Android/iOS devices (`dist/mobile-www/`), verify text readability, window/touch scaling, sustained frame rate, audio mix, and local save persistence.
- Confirm backup import across legacy and default atlas versions, zero console errors, zero broken asset URLs, and clean CI status on the exact release commit.
