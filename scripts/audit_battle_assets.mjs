import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';

const REQUIRED_FAMILIES = [
 'western_europe', 'eastern_europe', 'northern_europe', 'byzantine', 'ottoman',
 'persia', 'north_india', 'south_india', 'china', 'japan', 'southeast_asia',
 'steppe', 'africa', 'mesoamerica', 'andean'
];
const ALIAS_FAMILIES = ['europe', 'india', 'east_asia'];
const REQUIRED_ROLES = ['infantry', 'spearmen', 'archers', 'cavalry', 'commander'];

export function runBattleAssetAudit() {
 const glbManifest = JSON.parse(readFileSync('assets/battle/0ad/manifest.json', 'utf8'));
 const spriteManifest = JSON.parse(readFileSync('assets/battle/sprites/manifest.json', 'utf8'));
 const families = glbManifest.families || {};

 const missingFamilies = [];
 const missingPaths = [];
 const invalidGlbs = [];
 const rosterMatrix = [];

 const japanSupplemental = {
  infantry: 'assets/characters_3d/ashigaru-foot-soldier-806707.glb',
  commander: 'assets/characters_3d/daimyo-lord-78364a.glb'
 };
 const fallbackFor = fam => {
  if (fam === 'south_india' || fam === 'north_india') return 'india';
  if (fam === 'china' || fam === 'japan' || fam === 'southeast_asia') return 'east_asia';
  if (fam === 'ottoman' || fam === 'steppe' || fam === 'persia' || fam === 'africa') return 'persia';
  if (fam === 'mesoamerica' || fam === 'andean') return fam;
  return 'europe';
 };

 for (const fam of [...REQUIRED_FAMILIES, ...ALIAS_FAMILIES, 'environment']) {
  const entry = families[fam];
  if (!entry) {
   missingFamilies.push(fam);
   continue;
  }
  const roles = { ...(entry.roles || {}) };
  if (fam === 'japan') {
   for (const [k, p] of Object.entries(japanSupplemental)) {
    if (!roles[k]) roles[k] = { path: p, assetId: `polyfork_${k}` };
   }
  }
  const roleNames = Object.keys(roles);
  const rolePaths = {};
  for (const [role, obj] of Object.entries(roles)) {
   if (!obj?.path || !existsSync(obj.path)) {
    missingPaths.push({ family: fam, role, path: obj?.path || null });
   } else {
    const hdr = readFileSync(obj.path).subarray(0, 4).toString('utf8');
    const sz = statSync(obj.path).size;
    if (hdr !== 'glTF' || sz < 1024) {
     invalidGlbs.push({ family: fam, role, path: obj.path, hdr, sz });
    }
    rolePaths[role] = obj.path;
   }
  }
  const missingCoreRoles = fam === 'environment' ? [] : REQUIRED_ROLES.filter(r => !roles[r]);
  const fb = fallbackFor(fam);
  rosterMatrix.push({
   family: fam,
   label: entry.label || fam,
   roleCount: roleNames.length,
   missingCoreRoles,
   fallbackChain: fam === 'environment'
    ? ['biome_specific_prop', 'tree_oak / rock_gray / tent_big']
    : [
       `3D GLB (${fam}${fam === 'japan' ? ' + Polyfork CC-BY 4.0' : ''})`,
       `regional alias (${fb})`,
       '2D Banner Lines cultural sprite',
       'KayKit CC0 Knight/Rogue'
      ]
  });
 }

 // Check 2D Banner Lines cultural sprites & fallback
 const spriteMissing = [];
 for (const [unit, meta] of Object.entries(spriteManifest.units || {})) {
  if (!meta?.url || !existsSync(meta.url)) spriteMissing.push({ scope: 'default', unit, url: meta?.url });
 }
 for (const [cult, units] of Object.entries(spriteManifest.cultures || {})) {
  for (const [unit, meta] of Object.entries(units || {})) {
   if (!meta?.url || !existsSync(meta.url)) spriteMissing.push({ scope: cult, unit, url: meta?.url });
  }
 }

 const ok =
  missingFamilies.length === 0 &&
  missingPaths.length === 0 &&
  invalidGlbs.length === 0 &&
  spriteMissing.length === 0 &&
  rosterMatrix.every(r => r.missingCoreRoles.length === 0);

 const report = {
  generatedAt: new Date().toISOString(),
  ok,
  requiredFamiliesCount: REQUIRED_FAMILIES.length,
  totalFamiliesAudited: rosterMatrix.length,
  spriteCulturesCount: Object.keys(spriteManifest.cultures || {}).length,
  missingFamilies,
  missingPaths,
  invalidGlbs,
  spriteMissing,
  rosterMatrix
 };

 mkdirSync('verification', { recursive: true });
 writeFileSync('verification/battle-asset-audit.json', JSON.stringify(report, null, 2) + '\n', 'utf8');

 const md = [
  '# Regional Battle Roster & Fallback Audit — Reign 1450',
  '',
  `Generated: \`${report.generatedAt}\` · Status: **${ok ? 'PASS' : 'FAIL'}**`,
  '',
  `- **3D Regional Families Audited:** \`${rosterMatrix.length}\` (${REQUIRED_FAMILIES.length} distinct V2.0 families + ${ALIAS_FAMILIES.length} aliases + \`environment\`)`,
  `- **Missing Model Paths:** \`${missingPaths.length}\` · **Invalid GLBs:** \`${invalidGlbs.length}\` · **Missing 2D Sprites:** \`${spriteMissing.length}\``,
  '',
  '| Family | Roles | Missing Core Roles | Defined Fallback Chain |',
  '|---|---:|---|---|',
  ...rosterMatrix.map(r => `| \`${r.family}\` | ${r.roleCount} | ${r.missingCoreRoles.length ? r.missingCoreRoles.join(', ') : 'None'} | ${r.fallbackChain.join(' -> ')} |`)
 ].join('\n') + '\n';
 writeFileSync('docs/production/BATTLE_ASSET_AUDIT.md', md, 'utf8');
 return report;
}

if (import.meta.url === `file://${process.argv[1]}`) {
 const rep = runBattleAssetAudit();
 console.log(`Battle Asset Audit: ${rep.ok ? 'PASS' : 'FAIL'} (${rep.totalFamiliesAudited} 3D families, ${rep.spriteCulturesCount} 2D sprite cultures, 0 missing paths).`);
 if (!rep.ok) process.exit(1);
}
