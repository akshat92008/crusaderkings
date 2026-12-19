import test from 'node:test';
import assert from 'node:assert/strict';
import {BattleGame} from '../src/battle.js';
import {initializeFieldGroup,stepField,issueGroupMoveOrder,issueGroupTargetOrder,issueFieldOrder} from '../src/field-tactics.js';
import {cardFormationChoices,coordinateCardBattleAI,cardBattleOutcome} from '../src/simple-card-battle.js';
import {availableFormations} from '../src/military-doctrines.js';
import {groupPriorities,campaignOutliner} from '../src/campaign-outliner.js';

function unit(id,side='attacker',x=0,z=0){
 return initializeFieldGroup({id,side,x,z,type:'infantry',troopCount:120,life:100,
  morale:78,speed:4,damage:11,range:2.5,armor:1,cooldown:0,simpleField:true});
}
function fixture(){
 const a=unit('a'),b=unit('b','attacker',12),enemy=unit('e','defender',30,-32);
 issueFieldOrder(enemy,'hold');
 const battle=Object.assign(Object.create(BattleGame.prototype),{
  simpleField:true,descriptor:{fieldBattle:true},selected:0,selectedIds:new Set(['a','b']),
  groups:[a,b,enemy],report(){},rayGround:(x,z)=>[x/10,0,z/10],
  project:([x,y,z])=>[x*10,z*10]
 });
 return {a,b,enemy,battle}
}
test('Context orders preserve lateral spacing, reach both waypoints, then hold',()=>{
 const {a,b,battle}=fixture();
 assert.ok(battle.fieldClick(0,100));
 assert.ok(battle.fieldClick(100,100,true));
 assert.equal(b.waypoints.length,1);
 assert.ok(a.moveX<b.moveX);
 for(let i=0;i<250;i++)stepField(battle,1/30);
 assert.equal(a.fieldOrder,'hold');
 assert.equal(b.fieldOrder,'hold');
 assert.ok(Math.abs(a.x-5.5)<.1&&Math.abs(b.x-14.5)<.1);
 assert.equal(a.waypoints.length,0);
});
test('Target orders replace routes and stop clears focus for the entire selection',()=>{
 const {a,b,enemy,battle}=fixture();
 battle.fieldClick(100,100);battle.fieldClick(200,100,true);
 assert.ok(battle.fieldClick(300,-320));
 for(const g of [a,b]){assert.equal(g.focusTargetId,enemy.id);assert.deepEqual(g.waypoints,[])}
 assert.ok(battle.fieldCommand('stop'));
 for(const g of [a,b]){assert.equal(g.focusTargetId,null);assert.equal(g.fieldOrder,'hold')}
});
test('Attack-move fights within reach, resumes when clear, and respects a queued ordinary move',()=>{
 const {a,b,enemy,battle}=fixture();
 b.side='defender';b.x=2;issueFieldOrder(b,'hold');
 issueGroupMoveOrder(a,6,0,{attackMove:true});
 issueGroupMoveOrder(a,12,0,{queue:true});
 stepField(battle,1/30);
 assert.equal(a.x,0);assert.ok(b.life<100);
 b.routed=true;
 for(let i=0;i<52;i++)stepField(battle,1/30);
 assert.ok(a.x>6);assert.equal(a.attackMove,false);
 assert.equal(enemy.life,100);
});
test('Cannot redirect reserve or routed groups and a full queue rejects overflow',()=>{
 const {a,b,battle}=fixture();
 a.reserve=true;b.routed=true;
 assert.equal(battle.fieldClick(100,100),false);
 a.reserve=false;
 issueGroupMoveOrder(a,5,5);
 for(let i=0;i<8;i++)assert.ok(issueGroupMoveOrder(a,i,8,{queue:true}));
 assert.equal(issueGroupMoveOrder(a,9,9,{queue:true}),false);
 assert.equal(a.waypoints.length,8);
 assert.equal(issueGroupTargetOrder(a,b),false);
});
test('A rear strike causes more shock and damage than a frontal strike',()=>{
 const hit=facingZ=>{
  const a=unit('a'),e=unit('e','defender',0,-2);
  e.facingZ=facingZ;
  stepField({simpleField:true,groups:[a,e]},1/30);return e
 };
 const rear=hit(-1),front=hit(1);
 assert.ok(rear.life<front.life&&rear.morale<front.morale);
});
test('Delegation yields to direct orders and route cancellation',()=>{
 const {battle,a}=fixture();
 battle.fieldCommand('delegate');assert.equal(battle.delegated,true);
 battle.fieldClick(0,100);assert.equal(battle.delegated,false);
 battle.fieldCommand('hold');assert.equal(a.fieldOrder,'hold');
 battle.fieldCommand('fallback');
 for(let i=0;i<180;i++)stepField(battle,1/30);
 assert.equal(a.fieldOrder,'hold');assert.ok(a.z>15)
});
test('Each arm has line, column, deep and loose formations for real-time command',()=>{
 for(const type of ['infantry','cavalry','archers']){
  const forms=cardFormationChoices({type},availableFormations({id:'france'},true));
  for(const id of ['line','column','deep','loose'])assert.ok(forms.some(f=>f.id===id&&f.speed>0));
 }
});
test('Delegated formations advance and resolve identically on replay',()=>{
 const play=()=>{
  const {battle,a,b,enemy}=fixture();
  const s={groups:[a,b,enemy],simpleField:true,battleSeed:71};
  for(let i=0;i<=3000;i++){
   s.elapsed=i/30;
   if(i%75===0)for(const side of ['attacker','defender'])coordinateCardBattleAI(s,{side});
   stepField(s,1/30);
   const r=cardBattleOutcome(s.groups,s.elapsed);
   if(r){assert.ok(r.attacker+r.defender<360);return r}
  }
  throw Error('timeout');
 };
 assert.deepEqual(play(),play());
});
test('Urgent alerts sort first and duplicates retain all details',()=>{
 const a={tab:'economy',level:'attention',label:'Food',detail:'Low'};
 const b={tab:'military',level:'urgent',label:'March',detail:'East'};
 const rows=groupPriorities([a,b,{...b,detail:'West'}]);
 assert.equal(rows.length,2);assert.equal(rows[0].count,2);
 assert.equal(rows[0].detail,'East · West');
});
test('Outliner includes local besieged districts, owned projects and player plots only',()=>{
 const g={turn:3,player:'france',factions:{france:{}},provinces:{p:{owner:'france'}},
  deepSystems:{sieges:{a:{attacker:'england',defender:'france',status:'active',provinceId:'p',progress:45,garrison:25}},
  greatWorks:{w:{status:'constructing',provinceId:'p',stage:2,maxStage:3,name:'Palace'}}},
  intrigue:{plots:{one:{realm:'france',status:'active',target:'c',kind:'spy',due:6},two:{realm:'england',status:'active'}}}};
 const o=campaignOutliner(g,{provinces:[{id:'p',name:'Paris'}]});
 assert.equal(o.count,3);assert.equal(o.sieges[0].name,'Paris');
 assert.equal(o.works.length,1);assert.equal(o.plots.length,1);
});
import {battleRoster} from '../src/battle-presentation.js';
import {applyFieldForceLosses} from '../src/field-forces.js';
import {validateFieldResult} from '../src/simulation.js';
test('A copied deployment report cannot be replayed after the campaign revision advances',()=>{
 const g=JSON.parse(JSON.stringify({turn:5,fieldRevision:3}));
 const battle={type:'battle',campaignTurn:5,fieldRevision:2};
 const result={fieldBattle:true,victory:false,attackerRemaining:1,enemyRemaining:1};
 assert.equal(validateFieldResult(g,battle,result).ok,false);
});
test('A field roster transfers survivor-weighted morale without creating troops',()=>{
 const a=unit('a'),b=unit('b');
 a.morale=80;b.morale=20;b.life=50;
 const report=battleRoster([a,b],'attacker');
 assert.equal(report.morale,60);
 const armies=[{id:'first',infantry:240,archers:0,cavalry:0,morale:80}];
 applyFieldForceLosses(armies,{fieldBattle:true,roster:{attacker:report}},'attacker',0);
 assert.equal(armies[0].infantry,180);assert.equal(armies[0].morale,70);
});
test('The field record counts actual volleys once, for the firing side',()=>{
 const {battle,a,b,enemy}=fixture();
 b.reserve=true;a.type='archers';a.range=18;enemy.x=0;enemy.z=-10;
 stepField(battle,1/30);stepField(battle,1/30);
 assert.equal(battle.tacticalStats.volleyHits,1);
 assert.equal(battle.tacticalBySide.attacker.volleyHits,1);
});
import {sovereignHeir,successionWarningSummary} from '../src/campaign-hud.js';
test('the sovereign badge respects a designated heir and an explicitly vacant succession',()=>{
 const child={name:'Lina',alive:true};
 const g={player:'home',politics:{people:{child},realms:{home:{heir:'child'}}}};
 assert.equal(sovereignHeir(g),child);
 assert.equal(successionWarningSummary(g),null);
 g.politics.realms.home.heir=null;
 assert.equal(sovereignHeir(g),null);
 assert.equal(successionWarningSummary(g).level,'urgent');
});
