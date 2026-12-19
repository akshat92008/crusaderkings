const CACHE_NAME = 'reign-1450-v17-campaign-world';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './src/ui/v2/tokens.css',
  './src/ui/v2/primitives.css',
  './src/ui/v2/shell.css',
  './src/ui/v2/screens.css',
  './src/ui/v2/court-diplomacy.css',
  './src/ui/v2/illuminated-campaign.css',
  './src/ui/illustrated-panels.js',
  './src/ui/grand-strategy.css',
  './assets/ui-v2/manifest.json',
  './assets/ui-v2/fonts/SourceSerif4Variable-Roman.woff2',
  './assets/ui-v2/fonts/SourceSans3VF-Upright.woff2',
  './assets/game-art/ui/buttons-00.webp',
  './assets/game-art/ui/buttons-01.webp',
  './assets/game-art/ui/buttons-02.webp',
  './assets/game-art/ui/buttons-03.webp',
  './assets/game-art/ui/buttons-08.webp',
  './assets/game-art/ui/buttons-09.webp',
  './assets/game-art/ui/buttons-10.webp',
  './assets/game-art/ui/buttons-11.webp',
  './assets/game-art/ui/buttons-12.webp',
  './assets/game-art/ui/panels-00.webp',
  './src/ui/v2/context.js',
  './assets/ui/parchment/parchmentBasic.webp',
  './assets/game-art/ui/ornaments-04.webp',
  './assets/court-theme.css',
  './assets/hometown.css',
  './manifest.webmanifest',
  './assets/branding/sovereign-logo.webp',
  './assets/branding/icon-192.png',
  './assets/branding/icon-512.png',
  './assets/hometown/manifest.json',
  './assets/battle/sprites/manifest.json',
  './data/world.json',
  './data/historical-polities-1450.json',
  './src/main.js',
  './src/campaign-story-engine.js',
  './src/replay-tables.js',
  './src/character-decisions.js',
  './src/character-explain.js',
  './src/ui/chronicle-shell.css',
  './src/ui/minimap.js',
  './src/ui/chronicle.css',
  './src/ui/chronicle.js',
  './src/ui/royal-economy.css',
  './src/ui/royal-economy.js',
  './src/ui/politics.css',
  './src/ui/lineage.js',
  './src/ui/asset-registry.js',
  './src/ui/chronicle-art-data.js',
  './src/ui/field-command.css',
  './src/simulation.js',
  './src/ui/grand-strategy-panels.js',
  './src/treaty-negotiation.js',
  './src/succession-pipeline.js',
  './src/operational-warfare.js',
  './src/great-powers-flavor.js',
  './src/causal-politics.js',
  './src/causal-economy.js',
  './src/causal-chronicle.js',
  './src/battle-contract.js',
  './src/ai-planner.js',
  './src/strategic-ai.js',
  './src/hegemon-rival-ai.js',
  './src/narrative-drama.js',
  './src/narrative-drama-catalog.js',
  './src/narrative-drama-expansion.js',
  './src/narrative-long-campaign.js',
  './src/diplomacy-systems.js',
  './src/invasions.js',
  './src/military-systems.js',
  './src/character-agency.js',
  './src/political-conflict.js',
  './src/campaign-war.js',
  './src/economy-systems.js',
  './src/map.js',
  './src/banner-renderer.js',
  './src/kingdom-ui.js',
  './src/kingdom-depth.js',
  './src/dynastic-politics.js',
  './src/expanded-content.js',
  './src/hometown.js',
  './src/hometown-ui.js',
  './src/feudal-systems.js',
  './src/mobile-storage.js',
  './src/portable-save.js',
  './src/dispatch-ui.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  const url = new URL(req.url);
  const freshFirst = req.mode === 'navigate' || /\.(html|css|js|json|webmanifest)$/i.test(url.pathname) || url.pathname === '/';
  if (freshFirst) {
    event.respondWith(
      fetch(req).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => {
      if (res && res.status === 200 && res.type === 'basic') {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {});
      }
      return res;
    }).catch(() => cached))
  );
});
