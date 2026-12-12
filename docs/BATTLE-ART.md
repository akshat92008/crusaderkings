# Reign 1450 · Army muster

The v4 playtest uses a 2D isometric renderer. A C++17 offline tool projects articulated geometry onto a transparent pixel grid at 30° elevation, using a depth buffer and stepped shading. No 3D meshes are loaded by the battlefield. The 19 cultural sets contain ten role illustrations apiece, plus 13 generic and supplemental strips. They depict units that may occur in the simulation. Art availability alone does not unlock a unit.

## Sheet contract

Each lossless WebP is 12 columns × 8 rows. Rows begin at south, then southeast, east, northeast, north, northwest, west, southwest. The accompanying manifest gives the footprint and ground anchor. Foot troops are 84 × 88 per frame. Mounted troops, elephants and commanders use 104 × 108. Columns are zero-based.

| Action | Columns |
|---|---|
| Rest | 0 |
| March | 0–7 |
| Attack | 8–9 |
| Hit | 10 |
| Rout | 11 |

The renderer selects a heading in world space and compensates for the reversed defence camera. A moving unit follows velocity, an attacking unit follows its target and a retreating unit heads home. Regiment offsets rotate with the front. The world map retains the earlier shield markers. The base roster is always available while regional strips load.

## Rebuild and review

From the repository root, with Python 3, Pillow and a C++17 compiler on Linux, run

    python3 scripts/build_battle_sprites.py
    python3 scripts/inspect_armies.py Army-Muster.html
    node --test tests/miniatures.test.mjs tests/banner-renderer.test.mjs

The inspector verifies eight distinct directional rows, twelve distinct columns and 19,488 nonempty, unclipped cells. The standalone HTML embeds all regional strips for offline playback. Open it in a browser. Choose the military tradition, role and action, then pause and advance individual frames. Small unit previews are included separately. Fourteen effects and siege assets and eleven terrain backdrops carry forward from the original miniatures pass.

## Art provenance and scope

The army renderer builds anatomy and cloth layers from geometry, with supersampled edges, directional lighting and depth shading. The pre-retro campaign art, including the supplied character and court images, is restored from bcdeda3. No generated replacements are written over those files. The Hometown scene combines the existing regional architecture and villager strip with a new OpenAI-generated clearing. Outlying dwellings are decorative and do not count as economic structures. The earlier battle landscapes remain in use. Historical accuracy, commercial art approval and rights review remain open.
