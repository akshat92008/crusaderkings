// Run with Node 22. Timings exclude module loading, setup and rendering.
import {initializeFieldGroup,stepField} from '../src/field-tactics.js';
import {coordinateCardBattleAI} from '../src/simple-card-battle.js';
import os from 'node:os';
function run(){
 const s={simpleField:true,groups:[],battleSeed:1450,terrainType:'hills'};
 for(let i=0;i<32;i++)for(const side of ['attacker','defender']){
  const type=['infantry','cavalry','archers','infantry'][i%4];
  s.groups.push(initializeFieldGroup({
   id:side+i,side,type,troopCount:200,life:100,morale:85,
   range:type==='archers'?13:2.5,damage:11,speed:4,x:(i%8-3.5)*10,
   z:(side==='attacker'?1:-1)*(12+Math.floor(i/8)*8),simpleField:true
  }));
 }
 const start=performance.now();
 for(let i=0;i<300;i++){
  s.elapsed=i/30;
  if(i%75===0)coordinateCardBattleAI(s,{side:'defender'});
  stepField(s,1/30);
 }
 const duration=performance.now()-start;
 if(s.groups.some(g=>![g.x,g.z,g.life,g.morale].every(Number.isFinite)))throw Error('Nonfinite state');
 return [duration,s.groups.reduce((a,g)=>a+g.troops,0)];
}
run();
const runs=Array.from({length:8},run);
const durations=runs.map(([ms])=>ms).sort((a,b)=>a-b);
const median=(durations[3]+durations[4])/2;
if(new Set(runs.map(([,survivors])=>survivors)).size!==1)throw Error("Survivor totals diverged");
console.log(JSON.stringify({node:process.version,cpu:os.cpus()[0].model,memory:os.totalmem(),regiments:64,steps:300,medianMs:median,msPerStep:median/300,runs}));
