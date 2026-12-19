"""Create a portable preview using the same asset filter as web and Electron."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import subprocess
import sys
import hashlib
from check_release_package import CONFIG, validate
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'dist'/CONFIG['commercial' if '--commercial-clean' in sys.argv else 'playtest']
if '--commercial-clean' in sys.argv:
    import json
    subprocess.run(['node','scripts/audit_audio_rights.mjs'],cwd=ROOT,check=True)
    ledger=json.loads((ROOT/'verification/audio-rights-ledger.json').read_text())
    if not ledger.get('commercialCleanGuarantee'):
        raise RuntimeError('Audio rights still under review. Commercial packaging blocked.')
subprocess.run(['node','--experimental-vm-modules','scripts/link-campaign.mjs'],cwd=ROOT,check=True)
subprocess.run(['node','scripts/package-preview.mjs'], cwd=ROOT, check=True)
source = ROOT/'dist'/'desktop-app'
if not (source/'www/assets/ui-v2').is_dir():
    raise RuntimeError('Missing campaign interface')
temporary = OUT.with_suffix(".zip.tmp")
with ZipFile(temporary,'w',compression=ZIP_DEFLATED) as archive:
    for path in sorted(source.rglob('*')):
        if path.is_file():
            archive.write(path,Path(CONFIG['folder'])/path.relative_to(source))
validate(temporary, source)
if '--commercial-clean' in sys.argv:
    # An audio audit alone cannot certify a complete commercial archive.
    register = ROOT / 'docs/production/commercial-approvals.json'
    approved = json.loads(register.read_text()) if register.exists() else {}
    for path in sorted(source.rglob('*')):
        if path.is_file() and 'assets' in path.relative_to(source).parts:
            entry = approved.get(path.relative_to(source).as_posix(), {})
            if not entry.get('licenseEvidence') or entry.get('sha256') != hashlib.sha256(path.read_bytes()).hexdigest():
                temporary.unlink()
                raise RuntimeError('Missing commercial rights evidence for '+path.name)
temporary.replace(OUT)
digest = hashlib.sha256(OUT.read_bytes()).hexdigest()
OUT.with_suffix('.zip.sha256').write_text(f'{digest}  {OUT.name}\n')
print(OUT)
