import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const root=new URL('../',import.meta.url);
test('v2 shell loads all layers and retains campaign controls',()=>{
 const html=read('index.html');assert.match(html,/<body class="ui-v2">/);
 for(const name of ['tokens','primitives','shell','screens']){assert.ok(html.includes('src/ui/v2/'+name+'.css'));assert.ok(read('sw.js').includes('src/ui/v2/'+name+'.css'))}
 for(const id of ['quick-nav','open-priorities','open-pending-event','open-search','world-map','province-drawer','management-panel','battle-start','battle-result'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
});
test('semantic runtime assets exist with exact case and size budget',()=>{
 const manifest=JSON.parse(read('assets/ui-v2/manifest.json'));
 for(const entry of Object.values(manifest.assets)){
  let dir=root.pathname;for(const segment of entry.path.split('/')){assert.ok(readdirSync(dir).includes(segment),entry.path);dir=join(dir,segment)}
  assert.ok(statSync(dir).size<=entry.maxBytes,entry.path);
  assert.ok(read('src/ui/v2/tokens.css').includes(entry.path),entry.path);
 }
});
test('required CSS button states and event tiers are declared',()=>{
 const m=JSON.parse(read('assets/ui-v2/manifest.json'));
 for(const key of ['button.primary','button.secondary'])for(const state of ['default','hover','pressed','selected','focus','disabled'])assert.ok(m.components[key].states.includes(state));
 for(const state of ['hover','active','focus-visible','disabled','aria-pressed'])assert.ok(read('src/ui/v2/primitives.css').includes(state));
 assert.match(read('src/main.js'),/open-pending-event.*addEventListener/);
});

test('drawers retain an independent scroll container and non-overlapping desktop dock',()=>{
 const css=read('src/ui/v2/shell.css');
 assert.match(css,/#management-panel\{left:92px/);
 assert.match(css,/#management-panel>\.tab-content\{[^}]*overflow:auto/);
});
test('petition and province shortcuts use the existing render and action routes',()=>{
 const s=read('src/main.js');
 assert.ok(s.includes('pending.find(p=>p.key===key)'));
 assert.ok(s.includes('target.open=true;target.scrollIntoView'));
 assert.ok(s.includes("dataset.v2Phase='after_action'"));
 for(const p of ['scripts/package_desktop.mjs','scripts/package_playable.py','scripts/build_runtime_manifest.mjs'])assert.ok(read(p).includes('ui-v2'),p);
});
