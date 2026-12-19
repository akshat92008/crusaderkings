"""Verify the staged 2D runtime, desktop wrapper and launchers inside the ZIP."""
import hashlib
import json
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / 'scripts/release.json').read_text())
PLAYTEST = ROOT / 'dist' / CONFIG['playtest']
MANIFEST = 'data/runtime-asset-manifest.json'


def validate(archive, source):
    prefix = CONFIG['folder'] + '/'
    web = prefix + 'www/'
    staged = {prefix + p.relative_to(source).as_posix(): p
              for p in source.rglob('*') if p.is_file()}
    required = {prefix + f for f in ('Play.command','Demo.command','Play.bat','Demo.bat',
                                      'launch.py','READ-ME.md','package.json','main.js','preload.js')}
    required.update(web + f for f in (
        'index.html','demo.html','styles.css','sw.js','manifest.webmanifest',
        'src/main.js','src/production-world.js','src/simulation.js','src/simple-card-battle.js',
        'src/kingdom-depth.js','src/hometown.js','src/mobile-storage.js','data/world.json',
        'data/historical-polities-1450.json','data/build-metadata.json',MANIFEST,
        'LICENSE','THIRD_PARTY_LICENSES.txt','docs/HISTORICAL_CONTEXT.md',
        'assets/game-art/manifest.json','assets/game-art/portraits/western-00.webp',
        'assets/hometown/manifest.json','assets/hometown/CREDITS.txt',
        'assets/hometown/sprites/village_hall.webp','assets/battle/sprites/manifest.json',
        'assets/court-theme.css','assets/branding/icon-192.png','assets/branding/icon-512.png'))
    with ZipFile(archive) as z:
        names = set(z.namelist())
        if len(names) != len(z.infolist()) or names != staged.keys() or not required <= names:
            raise ValueError(f'Archive mismatch. Missing {sorted((required | staged.keys()) - names)[:10]}, unexpected {sorted(names - staged.keys())[:10]}')
        manifest = json.loads(z.read(web + MANIFEST))
        entries = {web + row['file']: row for row in manifest['files']}
        runtime = {n for n in names if n.startswith(web)} - {web + MANIFEST}
        if entries.keys() != runtime or len(entries) != len(manifest['files']) or len(entries) != manifest['runtimeFileCount']:
            raise ValueError('Runtime manifest and ZIP inventory disagree')
        total = 0
        for name, path in staged.items():
            parts = PurePosixPath(name).parts
            if any(p in parts for p in ('..','source','sources','packs','node_modules','characters_3d','0ad')) or path.suffix.lower() in {'.mp3','.glb','.gltf','.zip','.7z','.blend','.psd'}:
                raise ValueError('Authoring asset in runtime '+name)
            data = z.read(name)  # Also checks ZIP CRC.
            if not data or data != path.read_bytes():
                raise ValueError('Missing or stale file '+name)
            if name in entries:
                row = entries[name]
                total += len(data)
                if row['bytes'] != len(data) or row['sha256'] != hashlib.sha256(data).hexdigest():
                    raise ValueError('Manifest mismatch '+name)
        if total != manifest['runtimeTotalBytes'] or total >= 400_000_000:
            raise ValueError('Invalid runtime size')
    return len(entries)


if __name__ == '__main__':
    count = validate(PLAYTEST, ROOT/'dist/desktop-app')
    print('Validated', count, 'runtime entries in', PLAYTEST.name)
