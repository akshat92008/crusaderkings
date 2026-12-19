"""Validate that the Reign 1450 downloadable playtest ZIP includes all required runtime assets."""
from pathlib import Path
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_NAME = 'Reign-1450-Commercial-Clean.zip' if '--commercial-clean' in sys.argv else 'Reign-1450-Playtest.zip'
cli_paths = [a for a in sys.argv[1:] if not a.startswith('--')]
zip_path = (ROOT / cli_paths[0]) if cli_paths else (ROOT / 'dist' / DEFAULT_NAME)
if not zip_path.exists():
    raise FileNotFoundError(f'Missing required release archive: {zip_path}')

PREFIX = 'Reign-1450/'
WWW = PREFIX + 'www/'
required = [
    PREFIX + 'launch.py',
    PREFIX + 'Play.command',
    PREFIX + 'Play.bat',
    PREFIX + 'READ-ME.md',
    WWW + 'index.html',
    WWW + 'styles.css',
    WWW + 'manifest.webmanifest',
    WWW + 'sw.js',
    WWW + 'data/world.json',
    WWW + 'data/historical-polities-1450.json',
    WWW + 'src/main.js',
    WWW + 'src/production-world.js',
    WWW + 'src/simulation.js',
    WWW + 'src/battle.js',
    WWW + 'src/banner-renderer.js',
    WWW + 'src/kingdom-depth.js',
    WWW + 'src/kingdom-ui.js',
    WWW + 'src/hometown.js',
    WWW + 'src/hometown-ui.js',
    WWW + 'src/mobile-storage.js',
    WWW + 'src/ui/v2/tokens.css',
    WWW + 'src/ui/v2/illuminated-campaign.css',
    WWW + 'assets/ui-v2/manifest.json',
    WWW + 'assets/ui-v2/fonts/SourceSerif4Variable-Roman.woff2',
    WWW + 'assets/ui-v2/fonts/SourceSans3VF-Upright.woff2',
    WWW + 'assets/game-art/manifest.json',
    WWW + 'assets/game-art/portraits/western-00.webp',
    WWW + 'assets/battle/sprites/manifest.json',
    WWW + 'assets/branding/icon-192.png',
    WWW + 'assets/branding/icon-512.png',
]

with ZipFile(zip_path) as z:
    names = set(z.namelist())
    missing = [x for x in required if x not in names]
    if missing:
        raise RuntimeError('The playtest ZIP is missing runtime files: ' + ', '.join(missing))
    bad = z.testzip()
    if bad:
        raise RuntimeError('ZIP checksum failed: ' + bad)
    if any('/source/' in n or '/node_modules/' in n for n in names):
        raise RuntimeError('Unexpected authoring assets in runtime package')
    if any('Crown-of-Nations' in n for n in names):
        raise RuntimeError('Obsolete Crown-of-Nations path found inside Reign 1450 archive')

print(f'Validated portable playtest: {zip_path} ({zip_path.stat().st_size} bytes, {len(required)} required runtime checks passed)')
