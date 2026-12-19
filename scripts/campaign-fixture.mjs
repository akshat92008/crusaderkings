import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {buildCampaignWorlds} from '../src/production-world.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json', import.meta.url)));
export function productionWorld() {
 return buildCampaignWorlds(read('world'), read('historical-polities-1450')).atlasWorld;
}

export function campaignEvidence(world, game, months, cwd=root) {
 let commit;
 try { commit = execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim(); }
 catch { commit = 'unavailable'; }
 return {
  commit, environment: [process.platform,process.arch,process.version].join(' '),
  worldVersion: world.meta?.mapVersion ?? 'legacy', districts: world.provinces.length,
  realms: world.factions.length, seed: game.campaignSeed, difficulty: game.kingdom.difficulty,
  realm: game.player, months
 };
}
