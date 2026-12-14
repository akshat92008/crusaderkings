import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,advanceMonth,restoreGame,snapshot,startMarch} from '../src/simulation.js';
import {advanceReign,innerCourtAction,reignPanel,trustedSpy,leakedOrders} from '../src/living-reign.js';
import {intrigueAction} from '../src/intrigue-systems.js';
import {changeOpinion} from '../src/chronicle-systems.js';

const world = JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const game = () => createGame(structuredClone(world),'ottomans');

test('court decisions survive monthly play and saves without duplicate effects',()=>{
  const g = game();
  const id = g.livingReign.ruler;
  assert.ok(innerCourtAction(g,'faith','',id).ok);
  assert.equal(innerCourtAction(g,'guard','',id).ok,false);
  assert.match(intrigueAction(g,world,'start','discredit','unknown').msg,/slander/);
  const spy = g.politics.realms[g.player].council.spymaster;
  changeOpinion(g,spy,id,35);
  assert.ok(innerCourtAction(g,'favor',spy,id).ok);
  assert.ok(trustedSpy(g,g.player));
  assert.equal(innerCourtAction(g,'favor',spy,id).ok,false);
  for(let i=0;i<12;i++) advanceMonth(g,world);
  const restored = restoreGame(snapshot(g),world);
  assert.deepEqual(restored.livingReign,g.livingReign);
  assert.match(reignPanel(restored,String),/THE INNER COURT/);
  delete restored.livingReign;
  const old = restoreGame(snapshot(restored),world);
  assert.equal(old.livingReign.ruler,id);
});

test('rival leaks, private wealth, late pressure and succession',()=>{
  const g = game();
  const court = g.politics.realms[g.player];
  const id = court.ruler;
  const act = kind => assert.ok(innerCourtAction(g,kind,'',id).ok,kind);
  act('guard');
  g.turn = 24;
  advanceReign(g);
  act('snub');
  changeOpinion(g,court.council.chancellor,id,-100);
  g.conflict.wars.example={attacker:'enemy',defender:g.player,status:'active'};
  g.turn = 27;
  advanceReign(g);
  assert.ok(leakedOrders(g,'enemy',g.player));
  delete g.conflict.wars.example;
  g.turn = 96;
  advanceReign(g);
  act('vault');
  const f = g.factions[g.player];
  f.treasury = 1000;
  g.turn = 99;
  advanceReign(g);
  advanceReign(g);
  assert.equal(f.treasury,955);
  g.turn = 360;
  advanceReign(g);
  assert.ok(g.livingReign.pressure>0);
  if (g.livingReign.restless) act('seat');
  act('watch');
  assert.ok(g.politics.people[id].traits.includes('paranoid'));
  court.ruler = court.council.marshal;
  advanceReign(g);
  assert.equal(g.livingReign.oath,undefined);
  assert.equal(innerCourtAction(g,'guard','',id).ok,false);
});

test('an uphill attack is refused before the army moves',()=>{
  const g = game();
  const army = Object.values(g.armies).find(a=>a.owner===g.player);
  const from = army.province;
  const to = Object.keys(g.provinces).find(id=>g.provinces[id].owner!==g.player);
  const map = structuredClone(world);
  const source = map.provinces.find(p=>p.id===from);
  source.neighbors=[to];
  source.terrain='plains';
  map.provinces.find(p=>p.id===to).terrain='highlands';
  const commander = g.politics.realms[g.player].council.marshal;
  g.military.armies[army.id].commander=commander;
  g.politics.people[commander].traits=['coward'];
  assert.match(startMarch(g,map,from,to).msg,/uphill/);
  assert.equal(army.province,from);
});

test('a named court obligation survives succession and save reload',()=>{
  let g = game();
  const court = g.politics.realms[g.player];
  const former = court.ruler;
  assert.ok(innerCourtAction(g,'guard','',former).ok);
  g.turn = 24;
  advanceReign(g);
  assert.ok(innerCourtAction(g,'snub','',former).ok);
  const successor = court.council.marshal;
  court.ruler = successor;
  g.turn = 72;
  advanceReign(g);
  g = restoreGame(snapshot(g),world);
  assert.match(reignPanel(g,String),/The insult returns/);
  assert.ok(innerCourtAction(g,'deny-obligation','',successor).ok);
  assert.equal(g.courtObligations[0].resolved,'deny');
  assert.equal(innerCourtAction(g,'deny-obligation','',successor).ok,false);
});

const grants = g => Array.from(reignPanel(g,String).matchAll(/data-type="(grant-[^"]+)"/g),m=>m[1]);

test('an inherited grant survives a save and cannot be paid twice',()=>{
  let g=game();
  const tick=t=>{g.turn=t;advanceReign(g);};
  const act=k=>innerCourtAction(g,k,'',g.livingReign.ruler).ok;
  tick(6);
  const key=grants(g)[1];
  g.factions[g.player].treasury=0;
  assert.equal(act(key),false);
  g.factions[g.player].treasury=500;
  assert.ok(act(key));
  assert.equal(act(key),false);
  assert.equal(g.factions[g.player].treasury,420);
  g=restoreGame(snapshot(g),world);
  const court=g.politics.realms[g.player];
  court.ruler=court.heir;
  tick(7);
  assert.equal(g.grantLedger[g.player].active.crisis,'succession');
  const revoke=grants(g)[1];
  assert.ok(act(revoke));
  assert.equal(act(revoke),false);
  assert.equal(g.factions[g.player].treasury,450);
  tick(55);
  assert.ok(grants(g).length);
  tick(67);
  assert.equal(grants(g).length,0);
  assert.equal(g.grantLedger[g.player].history.length,2);
});

test('war reopens a contested grant early and sharing prevents a dispute',()=>{
  for(const shared of [true,false]){
    const g=game();
    g.turn=6;
    advanceReign(g);
    g.factions[g.player].treasury=500;
    assert.ok(innerCourtAction(g,grants(g)[shared?2:0],'',g.livingReign.ruler).ok);
    g.conflict.wars.example={attacker:'enemy',defender:g.player,status:'active'};
    g.turn++;
    advanceReign(g);
    assert.equal(g.grantLedger[g.player].active?.crisis,shared?undefined:'war');
  }
});

import {recordGrievance} from '../src/character-agency.js';
const pleas=g=>Array.from(reignPanel(g,String).matchAll(/data-type="(redress-[^"]+)"/g),m=>m[1]);
const decide=(g,key)=>innerCourtAction(g,key,'',g.livingReign.ruler).ok;

test('a grant reversal leads to restitution across a save and a succession',()=>{
  let g=game();
  g.turn=6;
  advanceReign(g);
  g.factions[g.player].treasury=500;
  assert.ok(decide(g,grants(g)[0]));
  const actor=g.grantLedger[g.player].active.pair[0].id;
  const ruler=g.livingReign.ruler;
  g.turn=42;
  advanceReign(g);
  assert.ok(decide(g,grants(g)[1]));
  recordGrievance(g,actor,ruler,'another offence',10);
  g.turn=48;
  advanceReign(g);
  assert.match(reignPanel(g,String),/revoked grant/);
  g=restoreGame(snapshot(g),world);
  const court=g.politics.realms[g.player];
  court.ruler=court.heir;
  g.turn++;
  advanceReign(g);
  const key=pleas(g)[0];
  const p=g.politics.people[actor];
  const before=p.wealth||0;
  const gold=g.factions[g.player].treasury;
  assert.ok(decide(g,key));
  assert.equal(decide(g,key),false);
  assert.equal(p.wealth,before+80);
  assert.equal(g.factions[g.player].treasury,gold-80);
  assert.ok(p.grievances.some(x=>x.reason==='another offence'));
  assert.ok(!p.grievances.some(x=>x.reason==='revoked grant'));
});

test('marriage unlocks mediation and losing the tie invalidates the button',()=>{
  const g=game(), court=g.politics.realms[g.player];
  const a=g.politics.people[court.council.steward], b=g.politics.people[court.council.marshal];
  recordGrievance(g,a.id,b.id,'family lands',60);
  g.turn=12;
  advanceReign(g);
  assert.equal(pleas(g).length,2);
  a.spouse=b.id;
  const key=pleas(g)[1];
  assert.match(key,/mediate/);
  a.spouse=null;
  assert.ok(!decide(g,key));
  a.spouse=b.id;
  g.factions[g.player].treasury=0;
  assert.ok(decide(g,key));
  assert.equal(a.grievances.length,0);
});

test('refusal, silence and death have distinct effects and never repeat',()=>{
  for(const path of ['deny','expire','death']){
    const g=game(), court=g.politics.realms[g.player];
    const h=Object.values(g.politics.holdings).find(x=>x.realm===g.player && x.lord!==court.ruler && g.politics.people[x.lord]?.age>=18);
    const a=g.politics.people[h.lord], b=g.politics.people[court.council.marshal];
    h.loyalty=70;
    recordGrievance(g,a.id,b.id,'lost inheritance',60);
    g.turn=12;
    advanceReign(g);
    const key=pleas(g).at(-1);
    assert.match(key,/deny/);
    if(path==='deny') assert.ok(decide(g,key));
    if(path==='death') b.alive=false;
    g.turn=24;
    advanceReign(g);
    assert.ok(!decide(g,key));
    assert.equal(h.loyalty,{deny:55,expire:62,death:70}[path]);
    assert.equal(a.grievances.some(x=>x.reason==='denied redress'&&x.against===court.ruler),path==='deny');
    g.turn=60;
    advanceReign(g);
    assert.equal(pleas(g).length,0);
  }
});
