import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

function walkFiles(dir) {
 const out = [];
 if (!existsSync(dir)) return out;
 for (const entry of readdirSync(dir, { withFileTypes: true })) {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) out.push(...walkFiles(full));
  else if (entry.isFile()) out.push(full);
 }
 return out.sort();
}

const RUNTIME_PREFIXES = [
 'index.html',
 'ui-gallery.html',
 'styles.css',
 'manifest.webmanifest',
 'sw.js',
 'LICENSE',
 'THIRD_PARTY_LICENSES.txt',
 'src/',
 'data/',
 'assets/branding/',
 'assets/game-art/',
 'assets/hometown/',
 'assets/battle/0ad/',
 'assets/battle/arenas/',
 'assets/battle/characters/',
 'assets/battle/sprites/',
 'assets/ui/parchment/',
 'assets/ui-v2/',
 'assets/three/basis/',
 'assets/audio/sfx/kenney/',
 'assets/audio/sfx/kenney_impact-sounds-LICENSE.txt',
 'assets/audio/sfx/kenney_interface-sounds-LICENSE.txt',
 'assets/terrain/',
 'assets/characters_3d/ashigaru-foot-soldier-806707.glb',
 'assets/characters_3d/daimyo-lord-78364a.glb',
 'assets/characters_3d/LICENSE-Polyfork.txt',
 'assets/icons/Strategy_game_trait_icon_sheet_807567b6.jpg',
 'assets/icons/Character_trait_icon_sheet_fe2300f5.jpg',
 'assets/icons/Medieval_strategy_game_skill_icons_c1080878.jpg',
 'assets/icons/Medieval_political_office_icon_s…_7042e0b0.jpg',
 'assets/icons/Create_historical_strategy_game_…_7e8a58fa.jpg',
 'assets/icons/Medieval_strategy_game_icon_sheet_8967b69f.jpg',
 'assets/video/Medieval_war_table_map_animation_ac51bb4b.mp4',
 'assets/favicon.svg',
 'assets/court-theme.css',
 'assets/hometown.css',
 'assets/court-compass.svg',
 'assets/monarch-crest.svg',
 'assets/archery_range.png',
 'assets/barracks.png',
 'assets/blacksmith.png',
 'assets/castle.png',
 'assets/stable.png',
 'assets/watchtower_wooden_full_size.png',
 'assets/house1.png',
 'assets/house1b.png',
 'assets/house1c.png'
];

const EXCLUDED_AUTHORING_DIRS = [
 'assets/packs',
 'assets/artwork-downloads-2026-11-28',
 'assets/portraits',
 'assets/cliopatria',
 'assets/documents',
 'assets/maps',
 'assets/medieval_village',
 'assets/models',
 'assets/gold_mine',
 'assets/notes',
 'assets/audio/music',
 'source'
];

export function buildRuntimeManifest() {
 const runtimeFiles = [];
 const seen = new Set();
 for (const item of RUNTIME_PREFIXES) {
  if (item.endsWith('/')) {
   for (const f of walkFiles(item.slice(0, -1))) {
    if (!seen.has(f)) { seen.add(f); runtimeFiles.push(f); }
   }
  } else if (existsSync(item) && statSync(item).isFile()) {
   if (!seen.has(item)) { seen.add(item); runtimeFiles.push(item); }
  }
 }

 const runtimeEntries = runtimeFiles.sort().map(p => ({ path: p, bytes: statSync(p).size }));
 const runtimeBytes = runtimeEntries.reduce((s, e) => s + e.bytes, 0);

 const excludedSummary = [];
 let excludedBytes = 0;
 let excludedFiles = 0;
 for (const dir of EXCLUDED_AUTHORING_DIRS) {
  const files = walkFiles(dir);
  const bytes = files.reduce((s, f) => s + statSync(f).size, 0);
  excludedBytes += bytes;
  excludedFiles += files.length;
  excludedSummary.push({ path: dir, files: files.length, mb: Number((bytes / (1024 * 1024)).toFixed(2)) });
 }

 const manifest = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  runtimeFileCount: runtimeEntries.length,
  runtimeTotalBytes: runtimeBytes,
  runtimeTotalMB: Number((runtimeBytes / (1024 * 1024)).toFixed(2)),
  excludedAuthoringFileCount: excludedFiles,
  excludedAuthoringTotalMB: Number((excludedBytes / (1024 * 1024)).toFixed(2)),
  excludedDirectories: excludedSummary,
  runtimeFiles: runtimeEntries
 };

 writeFileSync('data/runtime-asset-manifest.json', JSON.stringify(manifest, null, 2) + '\n', 'utf8');
 return manifest;
}

if (import.meta.url === `file://${process.argv[1]}`) {
 const m = buildRuntimeManifest();
 console.log(`Runtime Asset Manifest: ${m.runtimeFileCount} runtime files (${m.runtimeTotalMB} MB) vs ${m.excludedAuthoringFileCount} excluded authoring/unverified files (${m.excludedAuthoringTotalMB} MB).`);
}
