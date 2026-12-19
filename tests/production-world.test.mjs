import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCampaignWorlds} from '../src/production-world.js';
import {worldForSave} from '../src/historical-world.js';
import {createGame, advanceMonth, snapshot, restoreGame} from '../src/simulation.js';
import {hashCanonicalGameState} from '../src/contracts/simulation-contract.js';
import {campaignEvidence,productionWorld} from '../scripts/campaign-fixture.mjs';

test('production world agrees with the browser and still selects all legacy atlases',()=>{
 const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
 const {legacy,atlasV2,atlasV3,atlasV4,atlasWorld}=buildCampaignWorlds(read('world'),read('historical-polities-1450'));
 const generations=[legacy,atlasV2,atlasV3,atlasV4,atlasWorld];
 for(const world of generations){
  const raw=JSON.stringify({mapVersion:world.meta?.mapVersion});
  assert.equal(worldForSave(raw,...generations),world);
 }
 assert.deepEqual(productionWorld(),atlasWorld);
 assert.deepEqual([atlasWorld.provinces.length,atlasWorld.factions.length,
  atlasWorld.provinces.filter(p=>p.owner==='independent').length],[929,122,64]);
});

test('seed zero survives a save, including continuation through the quarterly tick',()=>{
 const world=productionWorld();
 const game=createGame(world,'england',{seed:0,difficulty:'hard'});
 const other=createGame(world,'england',{seed:1,difficulty:'hard'});
 for (const key of ['seed','courtSeed']) assert.notEqual(game[key],other[key]);
 advanceMonth(game,world);
 const restored=restoreGame(snapshot(game),world);
 assert.equal(hashCanonicalGameState(restored),hashCanonicalGameState(game));
 for(let i=0;i<2;i++){
  advanceMonth(game,world);
  advanceMonth(restored,world);
 }
 assert.equal(hashCanonicalGameState(restored),hashCanonicalGameState(game));
 const info=campaignEvidence(world,restored,3);
 assert.equal(info.seed,0);
 assert.equal(info.difficulty,'hard');
 assert.equal(info.worldVersion,'atlas-1450-v5');
});
