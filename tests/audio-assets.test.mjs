import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync,readFileSync} from 'node:fs';
import {SOUNDTRACK,soundtrackPaths} from '../src/soundtrack.js';
import {SAMPLE_FILES,samplePath} from '../src/sample-audio.js';
test('all runtime soundtrack and effect files are actual nonempty Ogg assets',()=>{const paths=new Set([...Object.keys(SOUNDTRACK).flatMap(soundtrackPaths),...Object.values(SAMPLE_FILES).flat().map(samplePath)]);assert.equal(paths.size,16);for(const path of paths){const url=new URL('../'+path,import.meta.url);assert.ok(statSync(url).size>512,path);const b=readFileSync(url);assert.equal(b.subarray(0,4).toString(),'OggS',path);}});
