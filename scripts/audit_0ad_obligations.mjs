import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

function walkGlbs(dir) {
 const out = [];
 if (!existsSync(dir)) return out;
 for (const entry of readdirSync(dir, { withFileTypes: true })) {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) out.push(...walkGlbs(full));
  else if (entry.isFile() && entry.name.endsWith('.glb')) out.push(full);
 }
 return out.sort();
}

export function run0adObligationsAudit() {
 const provenancePath = 'docs/production/0ad_asset_provenance.json';
 const licensePath = 'assets/battle/0ad/LICENSES.md';
 const manifestPath = 'assets/battle/0ad/manifest.json';

 const missingMeta = [provenancePath, licensePath, manifestPath, 'THIRD_PARTY_LICENSES.txt'].filter(p => !existsSync(p));
 const prov = JSON.parse(readFileSync(provenancePath, 'utf8'));
 const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
 const provByPath = new Map((prov.assets || []).map(a => [a.outputPath, a]));

 const glbs = walkGlbs('assets/battle/0ad');
 const missingProvenance = [];
 const shaMismatches = [];
 const missingNoticeFields = [];

 for (const file of glbs) {
  const entry = provByPath.get(file);
  if (!entry) {
   missingProvenance.push(file);
   continue;
  }
  const actualSha = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (entry.sha256 && entry.sha256 !== actualSha) {
   shaMismatches.push({ path: file, expected: entry.sha256, actual: actualSha });
  }
  if (!entry.license || !entry.authors || !entry.sourceRepo || !entry.upstreamSourceUrl || !entry.modifications) {
   missingNoticeFields.push(file);
  }
 }

 const manifestMissingFiles = [];
 for (const [fam, famObj] of Object.entries(manifest.families || {})) {
  for (const [role, roleObj] of Object.entries(famObj.roles || {})) {
   if (roleObj?.path && !existsSync(roleObj.path)) {
    manifestMissingFiles.push({ family: fam, role, path: roleObj.path });
   }
  }
 }

 const ok =
  missingMeta.length === 0 &&
  missingProvenance.length === 0 &&
  shaMismatches.length === 0 &&
  missingNoticeFields.length === 0 &&
  manifestMissingFiles.length === 0;

 const report = {
  generatedAt: new Date().toISOString(),
  ok,
  total0adGlbs: glbs.length,
  provenanceEntries: provByPath.size,
  missingMeta,
  missingProvenance,
  shaMismatches,
  missingNoticeFields,
  manifestMissingFiles
 };

 mkdirSync('verification', { recursive: true });
 writeFileSync('verification/0ad-obligations-audit.json', JSON.stringify(report, null, 2) + '\n', 'utf8');
 return report;
}

if (import.meta.url === `file://${process.argv[1]}`) {
 const rep = run0adObligationsAudit();
 if (!rep.ok) console.error(JSON.stringify(rep, null, 2));
 console.log(`0 A.D. Obligations Audit: ${rep.ok ? 'PASS' : 'FAIL'} (${rep.total0adGlbs} GLBs checked against provenance & CC BY-SA 3.0 notices).`);
 if (!rep.ok) process.exit(1);
}
