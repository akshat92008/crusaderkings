"""Create a portable preview using the same asset filter as web and Electron."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import subprocess
import sys
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'dist'/('Reign-1450-Commercial-Clean.zip' if '--commercial-clean' in sys.argv else 'Reign-1450-Playtest.zip')
subprocess.run(['node','scripts/package-preview.mjs'], cwd=ROOT, check=True)
source = ROOT/'dist'/'desktop-app'
if not (source/'www/assets/ui-v2').is_dir():
    raise RuntimeError('Missing campaign interface')
with ZipFile(OUT,'w',compression=ZIP_DEFLATED) as archive:
    for path in sorted(source.rglob('*')):
        if path.is_file():
            archive.write(path,Path('Reign-1450')/path.relative_to(source))
print(OUT)
