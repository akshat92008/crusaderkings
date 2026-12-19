import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SAVE_KEY } from '../src/portable-save.js';
import {
  BRAND_SAVE_KEY,
  saveCampaignDurable,
  loadCampaignDurable,
  readBestLocalSave,
  listSaveSlots,
  saveModPacksDurable,
  loadModPacksDurable
} from '../src/mobile-storage.js';
import { buildMonthlyDispatch, renderCrownDispatch } from '../src/dispatch-ui.js';
import { createGame } from '../src/simulation.js';

function fakeIndexedDb() {
  const stores = new Map([['saves', new Map()], ['mods', new Map()]]);
  return {
    open() {
      const req = {
        result: {
          objectStoreNames: { contains: name => stores.has(name) },
          createObjectStore: name => stores.set(name, new Map()),
          transaction(storeName) {
            const st = stores.get(storeName);
            let txDone = null;
            const tx = {
              objectStore() {
                return {
                  put(val, key) { st.set(key, val); queueMicrotask(() => tx.oncomplete?.()); },
                  get(key) {
                    const gReq = {};
                    queueMicrotask(() => { gReq.result = st.get(key); gReq.onsuccess?.(); });
                    return gReq;
                  },
                  getAllKeys() {
                    const kReq = {};
                    queueMicrotask(() => { kReq.result = [...st.keys()]; kReq.onsuccess?.(); });
                    return kReq;
                  }
                };
              },
              set oncomplete(fn) { txDone = fn; },
              get oncomplete() { return txDone; }
            };
            return tx;
          },
          close() {}
        }
      };
      queueMicrotask(() => { req.onupgradeneeded?.(); req.onsuccess?.(); });
      return req;
    }
  };
}

function fakeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v))
  };
}

test('Mobile storage handles >4MB payloads via IndexedDB and migrates legacy Crown of Nations saves', async () => {
  const idb = fakeIndexedDb();
  const storage = fakeStorage();
  const hugePayload = JSON.stringify({
    version: 1, turn: 12, year: 1451, month: 0, player: 'england',
    factions: { england: { id: 'england', treasury: 500, food: 50, stability: 80, policies: {} } },
    provinces: {}, armies: {}, pad: 'x'.repeat(4200000)
  });

  const saved = await saveCampaignDurable(hugePayload, { slot: 'autosave', storage, idb });
  assert.equal(saved.idb, true);
  const loaded = await loadCampaignDurable({ slot: 'autosave', storage, idb });
  assert.equal(loaded.source, 'indexeddb');
  assert.equal(loaded.raw.length, hugePayload.length);

  const slots = await listSaveSlots({ idb });
  assert.equal(slots.length, 1);
  assert.equal(slots[0].player, 'england');

  // Newer IndexedDB save MUST beat older stale localStorage save
  const newerPayload = JSON.stringify({
    version: 1, turn: 24, year: 1452, month: 0, player: 'england',
    factions: { england: { id: 'england', treasury: 900, food: 80, stability: 85, policies: {} } },
    provinces: {}, armies: {}
  });
  const staleLocal = JSON.stringify({
    version: 1, turn: 3, year: 1450, month: 3, player: 'england',
    factions: { england: { id: 'england', treasury: 100, food: 50, stability: 70, policies: {} } },
    provinces: {}, armies: {}
  });
  const conflictStorage = fakeStorage({ [SAVE_KEY]: staleLocal, [BRAND_SAVE_KEY]: staleLocal });
  await saveCampaignDurable(newerPayload, { slot: 'autosave', storage: null, idb });
  const chosen = await loadCampaignDurable({ slot: 'autosave', storage: conflictStorage, idb });
  assert.equal(chosen.source, 'indexeddb');
  assert.equal(chosen.turn, 24);

  // Automatic backup rotation and recovery when primary save is corrupted
  const backupTest = await loadCampaignDurable({ slot: 'autosave-backup', idb });
  assert.equal(backupTest.raw.length, hugePayload.length);
  const corruptIdb = fakeIndexedDb();
  const goodV1 = JSON.stringify({
    version: 1, turn: 5, year: 1450, month: 5, player: 'england',
    factions: { england: { id: 'england', treasury: 400, food: 50, stability: 80, policies: {} } },
    provinces: {}, armies: {}
  });
  const goodV2 = JSON.stringify({
    version: 1, turn: 9, year: 1450, month: 9, player: 'england',
    factions: { england: { id: 'england', treasury: 550, food: 50, stability: 80, policies: {} } },
    provinces: {}, armies: {}
  });
  await saveCampaignDurable(goodV1, { slot: 'autosave', storage: null, idb: corruptIdb });
  await saveCampaignDurable(goodV2, { slot: 'autosave', storage: null, idb: corruptIdb });
  // Manually corrupt primary autosave
  await new Promise(resolve => {
    const req = corruptIdb.open();
    req.onsuccess = () => {
      const tx = req.result.transaction('saves', 'readwrite');
      tx.objectStore('saves').put({ slot: 'autosave', raw: '{corrupt!', checksum: 'bad' }, 'slot:autosave');
      tx.oncomplete = resolve;
    };
  });
  const recovered = await loadCampaignDurable({ slot: 'autosave', storage: null, idb: corruptIdb });
  assert.equal(recovered.source, 'indexeddb-backup');
  assert.equal(recovered.recovered, true);
  assert.equal(recovered.turn, 5);

  // Manual save slots work independently and failed storage returns ok:false
  await saveCampaignDurable(goodV2, { slot: 'slot-1', storage: null, idb: corruptIdb });
  const slot1 = await loadCampaignDurable({ slot: 'slot-1', idb: corruptIdb });
  assert.equal(slot1.turn, 9);
  const failSave = await saveCampaignDurable(goodV2, { slot: 'autosave', storage: null, idb: null });
  assert.equal(failSave.ok, false);

  // Legacy migration
  const idb2 = fakeIndexedDb();
  const validLegacy = JSON.stringify({
    version: 1, turn: 2, year: 1450, month: 2, player: 'france',
    factions: { france: { id: 'france', treasury: 200, food: 40, stability: 70, policies: {} } },
    provinces: {}, armies: {}
  });
  const legacyStore = fakeStorage({ [SAVE_KEY]: validLegacy });
  assert.equal(readBestLocalSave(legacyStore), validLegacy);
  const migrated = await loadCampaignDurable({ slot: 'autosave', storage: legacyStore, idb: idb2 });
  assert.equal(migrated.source, 'legacy-migrated');
  assert.equal(legacyStore.getItem(BRAND_SAVE_KEY), validLegacy);

  // Mods durable registry
  const modOk = await saveModPacksDurable([{ id: 'custom1', name: 'Test Mod' }], { idb, storage });
  assert.equal(modOk, true);
  const mods = await loadModPacksDurable({ idb, storage });
  assert.equal(mods.length, 1);
  assert.equal(mods[0].id, 'custom1');
});

test('Crown Dispatch prioritizes invasions, heir warnings, and famine deterministically', () => {
  const world = JSON.parse(fs.readFileSync(new URL('../data/world.json', import.meta.url), 'utf8'));
  const g = createGame(world, 'england');
  g.politics.realms.england.heir = null;
  g.factions.england.food = 10;
  g.kingdom.threats.push({ by: 'france', province: 'p0', eta: 1, status: 'ready' });
  const cards = buildMonthlyDispatch(g, world, { pendingEvents: 2 });
  assert.ok(cards.length >= 4);
  assert.equal(cards[0].id, 'dispatch-invasion');
  assert.ok(cards.some(c => c.id === 'dispatch-heir'));
  assert.ok(cards.some(c => c.id === 'dispatch-famine'));
  const html = renderCrownDispatch(g, world, s => String(s));
  assert.match(html, /THE CROWN DISPATCH/);
  assert.match(html, /data-priority-tab="/);
});

test('rapid autosaves preserve the newest local and IndexedDB snapshots in request order',async()=>{
 const idb=fakeIndexedDb(),storage=fakeStorage();
 const raw=turn=>JSON.stringify({version:1,turn,year:1450,month:turn,player:'england',factions:{england:{id:'england',treasury:500,food:50,stability:80,policies:{}}},provinces:{},armies:{}});
 const writes=[0,1,2].map(turn=>saveCampaignDurable(raw(turn),{storage,idb}));
 assert.equal(JSON.parse(storage.getItem(SAVE_KEY)).turn,2);
 await Promise.all(writes);
 assert.equal(JSON.parse(storage.getItem(SAVE_KEY)).turn,2);
 assert.equal((await loadCampaignDurable({storage,idb})).turn,2);
 assert.equal((await loadCampaignDurable({slot:'autosave-backup',storage,idb})).turn,1);
});

test('blocked local storage does not hide a valid database save or its backups',async()=>{
 const idb=fakeIndexedDb();
 const storage={getItem(){throw Error('blocked')},setItem(){throw Error('quota')}};
 const raw=JSON.stringify({version:1,turn:1,year:1450,month:1,player:'england',factions:{england:{id:'england',treasury:200,food:50,stability:80,policies:{}}},provinces:{},armies:{}});
 const result=await saveCampaignDurable(raw,{storage,idb});
 assert.deepEqual([result.local,result.idb],[false,true]);
 assert.equal((await loadCampaignDurable({storage,idb})).raw,raw);
 assert.equal(readBestLocalSave(storage),null);
});

test('same-length valid JSON damage in a large payload recovers the previous autosave',async()=>{
 const idb=fakeIndexedDb(), storage=null;
 const make=turn=>JSON.stringify({version:1,turn,year:1450,month:turn,player:'england',factions:{england:{id:'england',treasury:200,food:50,stability:80,policies:{}}},provinces:{},armies:{},pad:'x'.repeat(50000)});
 await saveCampaignDurable(make(1),{storage,idb});
 await saveCampaignDurable(make(2),{storage,idb});
 await new Promise(resolve=>{
  const request=idb.open();
  request.onsuccess=()=>{
   const tx=request.result.transaction('saves','readwrite');
   const store=tx.objectStore('saves'), get=store.get('slot:autosave');
   get.onsuccess=()=>{
    const record=get.result;
    record.raw=record.raw.slice(0,1001)+'y'+record.raw.slice(1002);
    store.put(record,'slot:autosave');
   };
   tx.oncomplete=resolve;
  };
 });
 const recovered=await loadCampaignDurable({storage,idb});
 assert.equal(recovered.raw,make(1));
 assert.equal(recovered.recovered,true);
});
