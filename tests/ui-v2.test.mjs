import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const root=new URL('../',import.meta.url);
test('v2 shell loads all layers and retains campaign controls',()=>{
 const html=read('index.html');assert.match(html,/<body class="ui-v2">/);
 for(const name of ['tokens','primitives','shell','screens','court-diplomacy']){assert.ok(html.includes('src/ui/v2/'+name+'.css'));assert.ok(read('sw.js').includes('src/ui/v2/'+name+'.css'))}
 for(const id of ['quick-nav','open-priorities','open-pending-event','open-search','world-map','province-drawer','management-panel','battle-start','battle-result'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
});
test('semantic runtime assets exist with exact case and size budget',()=>{
 const manifest=JSON.parse(read('assets/ui-v2/manifest.json'));
 for(const entry of Object.values(manifest.assets)){
  let dir=root.pathname;for(const segment of entry.path.split('/')){assert.ok(readdirSync(dir).includes(segment),entry.path);dir=join(dir,segment)}
  const size=statSync(dir).size;
  assert.ok(size>0 && size<=(entry.maxBytes??1_500_000),entry.path);
  if(Number.isFinite(entry.maxBytes))assert.ok(read('src/ui/v2/tokens.css').includes(entry.path),entry.path);
 }
});
test('required CSS button states and event tiers are declared',()=>{
 const m=JSON.parse(read('assets/ui-v2/manifest.json'));
 for(const key of ['button.primary','button.secondary'])for(const state of ['default','hover','pressed','selected','focus','disabled'])assert.ok(m.components[key].states.includes(state));
 const css=read('src/ui/v2/primitives.css')+read('src/ui/v2/tokens.css');
 for(const state of ['hover','active','focus-visible','disabled','aria-pressed'])assert.ok(css.includes(state));
 assert.match(read('src/main.js'),/open-pending-event.*addEventListener/);
});

test('drawers retain an independent scroll container and non-overlapping desktop dock',()=>{
 const css=read('src/ui/v2/shell.css');
 const rail=css.match(/#quick-nav\.chronicle-nav\s*\{[^}]*left:\s*(\d+)px;[^}]*width:\s*(\d+)px;/);
 const drawer=css.match(/#management-panel\.leftbar\s*\{[^}]*left:\s*(\d+)px;/);
 assert.ok(rail&&drawer);
 assert.ok(Number(drawer[1])>=Number(rail[1])+Number(rail[2]));
 const html=read('index.html');
 assert.match(html,/class="panel-right"[^>]*>[\s\S]*?id="tab-content"/);
 assert.match(read('src/ui/v2/court-diplomacy.css'),/#tab-content\s*\{[^}]*overflow-y:\s*auto/);
});
test('petition and province shortcuts use the existing render and action routes',()=>{
 const s=read('src/main.js');
 assert.ok(s.includes('pending.find(p=>p.key===key)'));
 assert.ok(s.includes('target.open=true;target.scrollIntoView'));
 assert.ok(s.includes("dataset.v2Phase='after_action'"));
 for(const p of ['scripts/package_desktop.mjs','scripts/package_playable.py','scripts/build_runtime_manifest.mjs'])assert.ok(read(p).includes('ui-v2'),p);
});

test('offline fonts have a WOFF2 signature and OFL notices',()=>{
 for(const name of ['SourceSerif4Variable-Roman','SourceSans3VF-Upright'])assert.equal(readFileSync(new URL('../assets/ui-v2/fonts/'+name+'.woff2',import.meta.url)).subarray(0,4).toString(),'wOF2');
 for(const name of ['SourceSerif4','SourceSans3'])assert.match(read('assets/ui-v2/fonts/'+name+'-OFL.md'),/SIL OPEN FONT LICENSE/i);
});
test('map context selects only grounded realm districts and stationed friendly troops',async()=>{
 const {contextProvinceIds}=await import('../src/ui/v2/context.js');
 const g={player:'a',provinces:{p:{owner:'a'},q:{owner:'b'},r:{owner:'a'}},armies:{a:{owner:'a',province:'p',infantry:20,archers:0,cavalry:0},b:{owner:'b',province:'q',infantry:10,archers:0,cavalry:0}},politics:{people:{n:{realm:'b'}}}};
 assert.deepEqual(contextProvinceIds(g,'tax'),['p','r']);
 assert.deepEqual(contextProvinceIds(g,'army'),['p']);
 assert.deepEqual(contextProvinceIds(g,'character','n'),['q']);
 assert.deepEqual(contextProvinceIds(g,'province','unknown'),[]);
});

test('asset audit validates dimensions, semantic references, and local WOFF2 binaries',async()=>{
 const {auditUiAssets}=await import('../scripts/audit_ui_v2_assets.mjs');
 const result=auditUiAssets();
 assert.deepEqual(result.errors,[]);
 assert.ok(result.assets.length>=10);
});
