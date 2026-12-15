import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

function sha256(filePath) {
 return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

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

function zipEntries(zipPath) {
 try {
  const raw = execFileSync('unzip', ['-l', zipPath], { encoding: 'utf8' });
  const map = new Map();
  for (const line of raw.split(/\r?\n/)) {
   const m = line.match(/^\s*(\d+)\s+\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2}\s+Audio\/([^\s]+)$/);
   if (m) map.set(m[2], Number(m[1]));
  }
  return map;
 } catch {
  return new Map();
 }
}

export function runAudioRightsAudit() {
 const impactEntries = zipEntries('assets/audio/kenney_impact-sounds.zip');
 const interfaceEntries = zipEntries('assets/audio/kenney_interface-sounds.zip');
 const files = walkFiles('assets/audio');

 const ledger = [];
 for (const relPath of files) {
  const name = path.basename(relPath);
  const bytes = statSync(relPath).size;
  const hash = sha256(relPath);
  let category = 'other';
  let license = 'UNVERIFIED';
  let provenance = 'Unknown';
  let commercialStatus = 'HOLD_UNVERIFIED';
  let shipInCommercial = false;
  let notes = '';

  if (relPath.startsWith('assets/audio/sfx/kenney/') && relPath.endsWith('.ogg')) {
   category = 'sfx_kenney_ogg';
   const inImpact = impactEntries.get(name) === bytes;
   const inInterface = interfaceEntries.get(name) === bytes;
   if (inImpact || inInterface) {
    license = 'CC0 1.0 Universal';
    provenance = inImpact
     ? 'Kenney Impact Sounds 1.0 (assets/audio/kenney_impact-sounds.zip)'
     : 'Kenney Interface Sounds 1.0 (assets/audio/kenney_interface-sounds.zip)';
    commercialStatus = 'CLEARED_CC0';
    shipInCommercial = true;
    notes = 'Exact byte-size match against bundled Kenney CC0 archive.';
   } else {
    license = 'CC0 1.0 Universal (unmatched filename)';
    provenance = 'assets/audio/sfx/kenney/';
    commercialStatus = 'HOLD_UNVERIFIED';
    shipInCommercial = false;
    notes = 'Could not match byte size against Kenney archive.';
   }
  } else if (relPath.startsWith('assets/audio/sfx/') && relPath.endsWith('.txt')) {
   category = 'license_notice';
   license = 'CC0 1.0 Universal (Kenney notice)';
   provenance = 'Kenney archive LICENSE.txt';
   commercialStatus = 'CLEARED_NOTICE';
   shipInCommercial = true;
  } else if (relPath.startsWith('assets/audio/sfx/') && relPath.endsWith('.mp3')) {
   category = 'sfx_legacy_mp3';
   license = 'UNVERIFIED (claimed Kenney derivative MP3 in AUDIO_README.txt without source mapping)';
   provenance = 'assets/audio/AUDIO_README.txt (unmapped MP3 conversion)';
   commercialStatus = 'HOLD_UNVERIFIED';
   shipInCommercial = false;
   notes = 'Use CC0 Kenney .ogg equivalents or procedural WebAudio synthesis in commercial builds.';
  } else if (relPath.startsWith('assets/audio/music/') && relPath.endsWith('.mp3')) {
   category = 'music_mp3';
   license = 'UNVERIFIED (user-supplied; AUDIO_README.txt requires redistribution verification)';
   provenance = 'User-supplied Crown of Nations score (commit b466eae)';
   commercialStatus = 'HOLD_UNVERIFIED';
   shipInCommercial = false;
   notes = 'Excluded from commercial-clean bundles; procedural WebAudio BGM fallback active.';
  } else if (name === 'Crown of Nations.mp3' || name === 'war theme.ogg') {
   category = 'music_legacy';
   license = 'UNVERIFIED';
   provenance = 'Legacy audio asset';
   commercialStatus = 'HOLD_UNVERIFIED';
   shipInCommercial = false;
   notes = 'Excluded from shipping bundles.';
  } else if (relPath.endsWith('.zip') || relPath.endsWith('.7z')) {
   category = 'source_archive';
   license = relPath.includes('kenney_') ? 'CC0 1.0 Universal (Kenney source archive)' : 'UNVERIFIED (3rd-party archive)';
   provenance = relPath;
   commercialStatus = relPath.includes('kenney_') ? 'SOURCE_ARCHIVE_DEV_ONLY' : 'HOLD_UNVERIFIED';
   shipInCommercial = false;
   notes = 'Dev/source archive excluded from runtime packages.';
  } else if (name === 'AUDIO_README.txt') {
   category = 'documentation';
   license = 'Project documentation';
   provenance = 'Repository';
   commercialStatus = 'DEV_DOC';
   shipInCommercial = false;
  }

  ledger.push({
   path: relPath,
   bytes,
   sha256: hash,
   category,
   license,
   provenance,
   commercialStatus,
   shipInCommercial,
   notes
  });
 }

 const summary = {
  generatedAt: new Date().toISOString(),
  totalFiles: ledger.length,
  clearedCommercialRuntimeCount: ledger.filter(x => x.shipInCommercial).length,
  clearedCommercialRuntimeBytes: ledger.filter(x => x.shipInCommercial).reduce((s, x) => s + x.bytes, 0),
  holdUnverifiedCount: ledger.filter(x => x.commercialStatus === 'HOLD_UNVERIFIED').length,
  sourceArchivesExcludedCount: ledger.filter(x => x.category === 'source_archive').length,
  commercialCleanGuarantee: ledger.some(x=>x.shipInCommercial) && !ledger.some(x=>x.path.startsWith('assets/audio/sfx/kenney/') && !x.shipInCommercial) && ledger.filter(x => x.shipInCommercial).every(x => ['CLEARED_CC0', 'CLEARED_NOTICE'].includes(x.commercialStatus)),
  entries: ledger
 };

 mkdirSync('verification', { recursive: true });
 writeFileSync('verification/audio-rights-ledger.json', JSON.stringify(summary, null, 2) + '\n', 'utf8');

 const md = [
  '# Audio Rights & Provenance Ledger — Reign 1450',
  '',
  `Generated: \`${summary.generatedAt}\``,
  '',
  `- **Total files under \`assets/audio/\`:** \`${summary.totalFiles}\``,
  `- **Cleared commercial runtime audio & license files (\`CC0 1.0\`):** \`${summary.clearedCommercialRuntimeCount}\` (${(summary.clearedCommercialRuntimeBytes / 1024).toFixed(1)} KB)`,
  `- **Hold / unverified files excluded from \`--commercial-clean\` shipping bundles:** \`${summary.holdUnverifiedCount}\``,
  `- **Dev-only source archives excluded from all builds:** \`${summary.sourceArchivesExcludedCount}\``,
  '',
  '## Commercial Distribution Policy',
  '',
  'Commercial builds (`dist/desktop-app`, `dist/mobile-www`, and `scripts/package_playable.py --commercial-clean`) ship **only** verified `CC0 1.0` Kenney `.ogg` SFX (`assets/audio/sfx/kenney/*.ogg` + license files) paired with the engine\'s clean-room procedural WebAudio soundtrack (`CampaignAudio` / `BattleMusic` in `src/field-audio.js`). User-supplied MP3/OGG tracks (`assets/audio/music/*.mp3`, `Crown of Nations.mp3`, `war theme.ogg`, `sfx/*.mp3`) and `.7z`/`.zip` source archives remain on `HOLD_UNVERIFIED` until explicit written commercial redistribution licenses are added.',
  '',
  '## Per-File Ledger',
  '',
  '| Path | Size (B) | Status | Ship in Commercial | License / Provenance | SHA-256 (prefix) |',
  '|---|---:|---|---:|---|---|',
  ...ledger.map(e => `| \`${e.path}\` | ${e.bytes} | \`${e.commercialStatus}\` | ${e.shipInCommercial ? 'Yes' : 'No'} | ${e.license} | \`${e.sha256.slice(0, 16)}\` |`)
 ].join('\n') + '\n';
 mkdirSync('docs/production', { recursive: true });
 writeFileSync('docs/production/AUDIO_RIGHTS_LEDGER.md', md, 'utf8');
 return summary;
}

if (import.meta.url === `file://${process.argv[1]}`) {
 const s = runAudioRightsAudit();
 console.log(`Audio Rights Audit: ${s.clearedCommercialRuntimeCount} cleared commercial files, ${s.holdUnverifiedCount} unverified files held back, ${s.sourceArchivesExcludedCount} archives excluded.`);
}
